import { chromium } from 'playwright-core';
import { readFile, mkdir } from 'node:fs/promises';
import Database from 'better-sqlite3';
const browser = await chromium.launch({ headless: true, executablePath: process.env.BROWSER_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
page.setDefaultTimeout(8000);
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));
await mkdir('.visual-output', { recursive: true });
try {
  await page.goto('http://127.0.0.1:5173/', { waitUntil: 'networkidle' });
  const brokenImages = await page.locator('img').evaluateAll((images) => images.filter((image) => !image.complete || image.naturalWidth === 0).length);
  if (brokenImages) throw new Error(`${brokenImages} image(s) failed to load`);
  await page.screenshot({ path: '.visual-output/hero-desktop.png' });
  const widths = [];
  for (const width of [320, 390, 768, 1440, 1920]) {
    await page.setViewportSize({ width, height: width < 500 ? 844 : 900 });
    await page.waitForTimeout(100);
    widths.push(await page.evaluate(() => ({ viewport: innerWidth, page: document.documentElement.scrollWidth, body: document.body.scrollWidth, offenders: [...document.querySelectorAll('body *')].filter((element) => !element.closest('.hero-scene,.service-tabs')).map((element) => { const rect = element.getBoundingClientRect(); return { tag: element.tagName.toLowerCase(), parent: element.parentElement?.className, text: element.textContent?.trim().slice(0, 40), right: Math.round(rect.right), width: Math.round(rect.width) }; }).filter((item) => item.width > 0 && item.right > innerWidth + 2).slice(0, 12) })));
  }
  if (widths.some((item) => item.page > item.viewport)) throw new Error(`Horizontal page overflow: ${JSON.stringify(widths)}`);
  const heroBounds = [];
  const instantScroll = await page.addStyleTag({ content: 'html { scroll-behavior: auto !important; }' });
  for (const width of [390, 1440]) {
    for (const height of [568, 844, 900, 1080]) {
      await page.setViewportSize({ width, height });
      const sectionHeight = await page.locator('#top').evaluate((section) => section.getBoundingClientRect().height);
      for (const progress of [0, .4, .8, 1]) {
        await page.evaluate((p) => { const section = document.querySelector('#top'); window.scrollTo(0, section.offsetTop + p * (section.offsetHeight - innerHeight)); }, progress);
        await page.waitForTimeout(40);
        const result = await page.evaluate(() => {
          const scene = document.querySelector('.hero-scene').getBoundingClientRect();
          const titleElement = document.querySelector('.hero-title'); const title = titleElement.getBoundingClientRect();
          return { left: title.left, right: title.right, top: title.top, bottom: title.bottom, sceneTop: scene.top, sceneWidth: scene.width, sceneHeight: scene.height, scrollY, transform: titleElement.style.transform };
        });
        if (result.left < -1 || result.right > width + 1 || result.top < result.sceneTop - 1 || result.bottom > result.sceneTop + result.sceneHeight + 1) throw new Error(`Hero title clipped at ${width}x${height}, progress ${progress}: ${JSON.stringify(result)}`);
        heroBounds.push({ width, height, progress, visible: true, sectionHeight });
      }
    }
  }
  await instantScroll.evaluate((style) => style.remove());
  await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(60);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(60);
  await page.screenshot({ path: '.visual-output/hero-mobile.png' });
  await page.locator('#services').scrollIntoViewIfNeeded(); await page.waitForTimeout(600);
  await page.screenshot({ path: '.visual-output/services-mobile.png' });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.locator('#services').scrollIntoViewIfNeeded(); await page.waitForTimeout(600);
  await page.screenshot({ path: '.visual-output/services-desktop.png' });
  await page.getByRole('tab', { name: /Лечение зубов/ }).click();
  const wheel = page.getByRole('listbox', { name: 'Услуги категории' }); await wheel.focus(); await wheel.press('ArrowDown');
  await page.waitForFunction(() => document.querySelector('[role="listbox"]')?.getAttribute('aria-activedescendant') === 'service-root');
  const wheelBox = await page.locator('.service-wheel').boundingBox();
  await page.mouse.move(wheelBox.x + wheelBox.width / 2, wheelBox.y + wheelBox.height / 2);
  await page.mouse.wheel(0, 80);
  await page.waitForFunction(() => document.querySelector('[role="listbox"]')?.getAttribute('aria-activedescendant') === 'service-restoration');
  await wheel.focus(); await wheel.press('ArrowUp');
  await page.mouse.move(wheelBox.x + wheelBox.width / 2, wheelBox.y + wheelBox.height / 2 + 40);
  await page.mouse.down(); await page.mouse.move(wheelBox.x + wheelBox.width / 2, wheelBox.y + wheelBox.height / 2 - 40, { steps: 3 }); await page.mouse.up();
  await page.waitForFunction(() => document.querySelector('[role="listbox"]')?.getAttribute('aria-activedescendant') === 'service-restoration');
  const faq = page.locator('#faq'); await faq.scrollIntoViewIfNeeded();
  await page.getByRole('button', { name: /Я не знаю, к какому врачу записаться/ }).click();
  if (await page.getByRole('button', { name: /Что будет на первом приёме/ }).getAttribute('aria-expanded') !== 'false') throw new Error('FAQ accordion did not close the previous answer');
  await page.locator('#appointment').scrollIntoViewIfNeeded();
  await page.getByLabel('Ваше имя').fill('Visual check patient');
  await page.locator('#patient-phone').fill('8 (999) 123-45-67');
  await page.getByLabel(/Согласен на обработку/).check();
  await page.getByRole('button', { name: /Оставить заявку/ }).click();
  await page.getByRole('heading', { name: 'Заявка сохранена' }).waitFor();
  await page.goto('http://127.0.0.1:5173/admin', { waitUntil: 'networkidle' });
  const credentials = await readFile('backend/data/admin-access.txt', 'utf8');
  const username = credentials.match(/^Логин: (.+)$/m)?.[1]; const password = credentials.match(/^Пароль: (.+)$/m)?.[1];
  await page.locator('input[autocomplete="username"]').fill(username);
  await page.locator('input[autocomplete="current-password"]').fill(password);
  await page.getByRole('button', { name: 'Войти' }).click();
  await page.getByRole('heading', { name: 'Заявки' }).waitFor();
  if (!(await page.getByText('Visual check patient').count())) throw new Error('Submitted form was not present in admin appointments');
  const appointmentDb = new Database('backend/data/emal.db');
  appointmentDb.prepare('DELETE FROM "Appointment" WHERE "name"=?').run('Visual check patient');
  appointmentDb.close();
  await page.getByRole('button', { name: 'Обновить заявки' }).click();
  await page.getByText('Пока нет заявок').waitFor();
  await page.screenshot({ path: '.visual-output/admin-desktop.png' });
  await page.setViewportSize({ width: 390, height: 844 });
  const adminMobileOverflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
  if (adminMobileOverflow) throw new Error('Admin page has horizontal overflow at 390px');
  await page.screenshot({ path: '.visual-output/admin-mobile.png' });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.getByRole('button', { name: 'Цены' }).click();
  const firstPrice = page.locator('input[aria-label="Цена: Первичный осмотр"]');
  await firstPrice.waitFor(); await page.waitForFunction(() => document.querySelector('input[aria-label="Цена: Первичный осмотр"]')?.value === '2000');
  const priceButton = page.locator('.price-row').first().getByRole('button');
  await firstPrice.fill('2001');
  const priceResponse = page.waitForResponse((response) => response.url().endsWith('/api/admin/services/exam') && response.request().method() === 'PATCH');
  await priceButton.click(); await priceResponse;
  await firstPrice.fill('2000');
  const restoreResponse = page.waitForResponse((response) => response.url().endsWith('/api/admin/services/exam') && response.request().method() === 'PATCH');
  await priceButton.click(); await restoreResponse;
  await page.getByRole('button', { name: 'Врачи' }).click();
  await page.getByRole('button', { name: 'Добавить врача' }).click();
  await page.locator('dialog input[name="firstName"]').fill('Проверка');
  await page.locator('dialog input[name="lastName"]').fill('Смоук');
  await page.locator('dialog input[name="specialty"]').fill('Стоматолог-терапевт');
  await page.locator('dialog input[name="experience"]').fill('2');
  await page.locator('dialog button', { hasText: 'Добавить врача' }).click();
  await page.getByText('Проверка Смоук').waitFor();
  await page.getByRole('button', { name: 'Удалить Проверка Смоук' }).click();
  await page.getByRole('button', { name: 'Подтвердить удаление' }).click();
  await page.getByRole('heading', { name: 'Проверка Смоук' }).waitFor({ state: 'detached' });
  await page.getByRole('button', { name: 'Выйти' }).click();
  const reduced = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  await reduced.goto('http://127.0.0.1:5173/', { waitUntil: 'networkidle' });
  const reducedState = await reduced.evaluate(() => ({ heroHeight: Math.round(document.querySelector('#top').getBoundingClientRect().height), items: [...document.querySelectorAll('.hero-object')].map((item) => getComputedStyle(item).opacity), progressDisplay: getComputedStyle(document.querySelector('.hero-progress')).display, sloganVisibility: getComputedStyle(document.querySelector('.hero-slogan')).visibility }));
  await reduced.close();
  if (reducedState.items.some((opacity) => opacity === '0') || reducedState.progressDisplay !== 'none' || reducedState.sloganVisibility !== 'visible') throw new Error(`Reduced-motion state mismatch: ${JSON.stringify(reducedState)}`);
  console.log(JSON.stringify({ widths, heroChecks: heroBounds.length, brokenImages, reducedState, pageErrors: errors, form: 'saved and visible in admin', admin: 'login, price update/restore, doctor create/delete', screenshots: '.visual-output/' }, null, 2));
} finally {
  const db = new Database('backend/data/emal.db');
  db.prepare('DELETE FROM "Appointment" WHERE "name"=?').run('Visual check patient');
  db.prepare('DELETE FROM "Doctor" WHERE "firstName"=? AND "lastName"=?').run('Проверка', 'Смоук');
  db.prepare('UPDATE "Service" SET "price"=2000 WHERE "id"=\'exam\'').run();
  db.prepare('DELETE FROM "AdminSession"').run();
  db.close();
  await browser.close();
}
