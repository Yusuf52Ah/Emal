# «ЭМАЛЬ» — сайт клиники

Самостоятельный проект на React, Vite, Tailwind CSS 4, Fastify, Prisma и SQLite. Оригинальные изображения и Manrope находятся в `frontend/public`; начальные каталог и FAQ — в `backend/data` и `frontend/src/data`.

## Запуск

Нужен Node.js 22.13 или новее.

```powershell
npm ci
npm run db:setup
npm run admin:setup
npm run dev
```

После `admin:setup` логин и случайный пароль записываются в `backend/data/admin-access.txt`. Файл локальный и исключён из Git. Можно задать `ADMIN_USERNAME` и `ADMIN_PASSWORD` (не менее 12 символов) в `backend/.env` перед созданием первого администратора.

- Сайт: <http://127.0.0.1:5173>
- Управление: <http://127.0.0.1:5173/admin>
- API: <http://127.0.0.1:3001>

API-адрес фронтенда задаётся через `VITE_API_URL` в `frontend/.env`. CORS-источники задаются списком `FRONTEND_ORIGINS` в `backend/.env`.

## Проверки и сборка

```powershell
npm test
npm run build
```

`npm test` проверяет нормализацию российских телефонов и даты с учётом `Europe/Moscow`. `npm run db:setup` применяет SQL миграции и добавляет недостающие услуги. Врачи создаются только начальной миграцией, а изменения цен и заявки хранятся в локальной базе `backend/data/emal.db`.

Визуальная проверка требует установленного Microsoft Edge или Chromium:

```powershell
npm run test:visual
```

Скриншоты появятся в `.visual-output/`. Если браузер находится в другом месте, укажите путь через `BROWSER_PATH`.

## Важно

В переданном комплекте отсутствовала папка `reference/source/` и упомянутый в промте lock-файл исходного проекта. Поэтому компоненты восстановлены по подробной спецификации, исходным данным и скриншотам. В демонстрации не выполняются звонки, бронирование времени, оплата, SMS или рассылка; форма сохраняет только заявку.
