import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent, type KeyboardEvent, type PointerEvent, type WheelEvent } from 'react';
import { ArrowDown, ArrowDownRight, ArrowUp, ArrowUpRight, Check, FileBadge, Minus, MoveUpRight, Plus, X } from 'lucide-react';
import fallbackCatalog from './data/catalog.json';
import faqData from './data/faq.json';

const AdminApp = lazy(() => import('./AdminApp'));
const API = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:3001').replace(/\/+$/, '');
const sectionLinks = [['Услуги', '#services'], ['О нас', '#about'], ['Врачи', '#doctors'], ['Контакты', '#location']] as const;

type Service = { id: string; name: string; shortName: string; description: string; price: number; image: string };
type Category = { id: string; name: string; title: string; services: Service[] };
type Doctor = { id: string; firstName: string; lastName: string; specialty: string; experience: number; note: string };
type AppointmentBody = { requestId: string; name: string; phone: string; directionId: string; preferredDate: string; consent: true };
const initialCatalog = fallbackCatalog as { categories: Category[] };
const clamp = (value: number, min = 0, max = 1) => Math.max(min, Math.min(max, value));

function moscowToday() {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Moscow', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value && value >= moscowToday();
}

function years(value: number) {
  const form = new Intl.PluralRules('ru-RU').select(value);
  return `${value} ${form === 'one' ? 'год' : form === 'few' ? 'года' : 'лет'}`;
}

function App() {
  if (window.location.pathname.startsWith('/admin')) return <Suspense fallback={<div className="admin-loading">Загрузка…</div>}><AdminApp /></Suspense>;
  return <PublicSite />;
}

function Header() {
  return <header className="site-header">
    <a className="wordmark" href="#top" aria-label="Эмаль — на главную">эмаль<sup>+</sup></a>
    <nav className="top-nav" aria-label="Основная навигация">{sectionLinks.map(([label, href]) => <a href={href} key={href}>{label}</a>)}</nav>
    <a className="header-book" href="#appointment">Записаться <MoveUpRight size={18} strokeWidth={1.5} /></a>
  </header>;
}

const heroObjects = [
  { file: 'spatula.png', name: 'Шпатель', x: 7, y: 38, size: 54, desktopX: 10, desktopY: 42, desktopSize: 34, max: 500, rotate: 28, opacity: .85, layer: 2, float: 'float-a', delay: '-2s', px: -1, py: -.35 },
  { file: 'tweezers.png', name: 'Пинцет', x: 94, y: 36, size: 56, desktopX: 90, desktopY: 36, desktopSize: 32, max: 480, rotate: 28, opacity: .9, layer: 2, float: 'float-b', delay: '0s', px: 1, py: -.25 },
  { file: 'braces.png', name: 'Брекеты', x: 27, y: 72, size: 43, desktopX: 27, desktopY: 76, desktopSize: 24, max: 360, rotate: -18, opacity: 1, layer: 4, float: 'float-a reverse', delay: '0s', px: -.8, py: .9 },
  { file: 'clamp.png', name: 'Зажим', x: 32, y: 28, size: 23, desktopX: 34, desktopY: 29, desktopSize: 14, max: 200, rotate: -24, opacity: .9, layer: 2, float: 'float-b', delay: '-3s', px: -.6, py: -.8 },
  { file: 'impression-tray.png', name: 'Слепочная ложка', x: 79, y: 66, size: 46, desktopX: 76, desktopY: 68, desktopSize: 25, max: 360, rotate: 22, opacity: 1, layer: 2, float: 'float-a', delay: '-4s', px: .9, py: .85 },
];

function Hero() {
  const sectionRef = useRef<HTMLElement>(null);
  const [progress, setProgress] = useState(0);
  const [reduce, setReduce] = useState(false);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduce(media.matches);
    update(); media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (reduce) { setProgress(0); return; }
        const rect = sectionRef.current?.getBoundingClientRect();
        if (!rect) return;
        setProgress(clamp(-rect.top / Math.max(1, rect.height - window.innerHeight)));
      });
    };
    update(); window.addEventListener('scroll', update, { passive: true }); window.addEventListener('resize', update);
    return () => { cancelAnimationFrame(frame); window.removeEventListener('scroll', update); window.removeEventListener('resize', update); };
  }, [reduce]);

  const reveal = reduce ? 1 : clamp((progress - .4) / .35);
  return <section id="top" className="hero-scroll" ref={sectionRef}>
    <div className="hero-scene">
      <Header />
      <HeroBackdrop />
      <div className="hero-objects" aria-hidden="true">{heroObjects.map((item) => {
        const dx = reduce ? 0 : item.px * progress * 130;
        const dy = reduce ? 0 : item.py * progress * 75;
        const scale = reduce ? 1 : 1 + progress * 3.5;
        const opacity = reduce ? item.opacity : item.opacity * (1 - clamp((progress - .45) / .35));
        const style = {
          '--x': `${item.x}%`, '--y': `${item.y}%`, '--s': `${item.size}vw`, '--dx': `${dx}vw`, '--dy': `${dy}vh`,
          '--scale': scale, '--rot': `${item.rotate + (reduce ? 0 : progress * 12)}deg`, '--alpha': opacity,
          '--layer': item.layer, '--float-delay': item.delay, '--max': `${item.max}px`,
          '--desktop-x': `${item.desktopX}%`, '--desktop-y': `${item.desktopY}%`, '--desktop-s': `${item.desktopSize}vw`,
        } as CSSProperties;
        return <div className={`hero-object ${item.float}`} style={style} key={item.file}><img src={`/images/instruments/${item.file}`} alt="" aria-hidden="true" fetchPriority="high" /></div>;
      })}</div>
      <h1 className="hero-title" style={{ transform: `translateY(calc(-50% - ${reduce ? 25 : progress * 30}svh)) scale(${reduce ? .66 : 1 - progress * .34})` }}>ЭМАЛЬ</h1>
      <div className="hero-slogan" style={{ opacity: reveal, transform: `translateY(${(1 - reveal) * 40}px)`, visibility: reveal === 0 ? 'hidden' : 'visible' }}>
        <h2>Здоровье начинается<br />с <span>улыбки</span></h2>
        <div className="hero-slogan-bottom"><p>Забота о зубах.<br />Внимание к человеку.</p><a href="#services" className="round-light" aria-label="Перейти к услугам"><ArrowDownRight size={22} /></a></div>
      </div>
      <div className="hero-bottom">
        <a href="#services" className="hero-scroll-link"><span className="scroll-capsule"><ArrowDown size={17} /></span><span>{progress >= .5 ? 'Найдём вашу улыбку' : 'Листайте. Улыбайтесь.'}</span></a>
        <p>Ваши зубы —<br />в центре внимания</p>
      </div>
      <div className="hero-progress" style={{ transform: `scaleX(${progress})` }} />
    </div>
  </section>;
}

function HeroBackdrop() {
  return <svg className="hero-backdrop" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id="arc-a" x1="0" x2="1" y1="0" y2="1"><stop stopColor="#fff" stopOpacity=".02" /><stop offset=".48" stopColor="#fff" stopOpacity=".11" /><stop offset="1" stopColor="#2d9ffd" stopOpacity=".22" /></linearGradient>
      <linearGradient id="arc-b" x1="0" x2="1" y1="1" y2="0"><stop stopColor="#fff" stopOpacity=".01" /><stop offset=".5" stopColor="#74caff" stopOpacity=".16" /><stop offset="1" stopColor="#fff" stopOpacity=".03" /></linearGradient>
      <radialGradient id="arc-mask"><stop offset=".05" stopColor="white" stopOpacity="0" /><stop offset=".24" stopColor="white" stopOpacity="1" /><stop offset=".78" stopColor="white" stopOpacity="1" /><stop offset=".98" stopColor="white" stopOpacity="0" /></radialGradient>
      <mask id="arc-fade"><rect width="1440" height="900" fill="url(#arc-mask)" /></mask>
    </defs>
    <g mask="url(#arc-fade)" fill="none" strokeWidth="2">
      <path d="M-130 570C70 220 290 45 560 110c270 66 412 388 688 210 145-94 226-230 358-196" stroke="url(#arc-a)" strokeWidth="112" />
      <path d="M-130 570C70 220 290 45 560 110c270 66 412 388 688 210 145-94 226-230 358-196" stroke="#fff" strokeOpacity=".11" />
      <path d="M-170 732C110 410 365 310 630 389c232 70 403 156 632 17 144-88 239-169 369-170" stroke="url(#arc-b)" strokeWidth="84" />
      <path d="M-190 790C136 519 374 437 631 481c278 48 379 107 622-5 120-55 236-125 360-121" stroke="#a8d9ff" strokeOpacity=".17" />
      <path d="M-165 390C110 160 405 112 675 202c258 86 404 208 656 77 121-63 201-154 302-158" stroke="#fff" strokeOpacity=".12" />
    </g>
  </svg>;
}

function SectionEyebrow({ label, number }: { label: string; number: string }) {
  return <div className="section-eyebrow"><span><b>+</b> {label}</span><span>{number}</span></div>;
}

function PublicSite() {
  const [catalog, setCatalog] = useState<Category[]>(initialCatalog.categories);
  const [catalogOffline, setCatalogOffline] = useState(false);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [doctorsState, setDoctorsState] = useState<'loading' | 'ready' | 'error'>('loading');
  const loadCatalog = useCallback(async (signal?: AbortSignal) => {
    try {
      const response = await fetch(`${API}/api/catalog`, signal ? { signal } : {});
      if (!response.ok) throw new Error('catalog');
      const data = await response.json() as { categories?: Category[] };
      if (!Array.isArray(data.categories) || data.categories.length !== 7 || data.categories.some((category) => !Array.isArray(category.services) || !category.services.length)) throw new Error('catalog');
      setCatalog(data.categories); setCatalogOffline(false);
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      setCatalogOffline(true);
    }
  }, []);
  const loadDoctors = useCallback(async (signal?: AbortSignal) => {
    setDoctorsState('loading');
    try {
      const response = await fetch(`${API}/api/doctors`, signal ? { signal } : {});
      if (!response.ok) throw new Error('doctors');
      const data = await response.json() as { items?: Doctor[] };
      if (!Array.isArray(data.items)) throw new Error('doctors');
      setDoctors(data.items); setDoctorsState('ready');
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      setDoctorsState('error');
    }
  }, []);
  useEffect(() => {
    const controller = new AbortController(); void loadCatalog(controller.signal); void loadDoctors(controller.signal);
    const refresh = () => { void loadCatalog(); void loadDoctors(); };
    const channel = 'BroadcastChannel' in window ? new BroadcastChannel('emal-content') : null;
    if (channel) channel.onmessage = (event) => { if (event.data === 'updated') refresh(); };
    window.addEventListener('focus', refresh);
    return () => { controller.abort(); channel?.close(); window.removeEventListener('focus', refresh); };
  }, [loadCatalog, loadDoctors]);

  return <>
    <a className="skip-link" href="#services">Перейти к услугам</a>
    <Hero />
    <main>
      <Services categories={catalog} offline={catalogOffline} />
      <About />
      <Certificates />
      <Doctors doctors={doctors} state={doctorsState} retry={() => void loadDoctors()} />
      <Location />
      <Appointment categories={catalog} />
      <Faq />
    </main>
    <Footer />
  </>;
}

function Services({ categories, offline }: { categories: Category[]; offline: boolean }) {
  const [categoryIndex, setCategoryIndex] = useState(0);
  const [serviceIndex, setServiceIndex] = useState(0);
  const wheelSum = useRef(0);
  const lastWheel = useRef(0);
  const [pointerStart, setPointerStart] = useState<number | null>(null);
  const [suppressClick, setSuppressClick] = useState(false);
  const tabs = useRef<Array<HTMLButtonElement | null>>([]);
  const wheel = useRef<HTMLDivElement>(null);
  const category = categories[categoryIndex] ?? categories[0];
  const service = category?.services[serviceIndex] ?? category?.services[0];
  if (!category || !service) return null;
  const selectCategory = (index: number) => { setCategoryIndex(index); setServiceIndex(0); };
  const move = (delta: number) => setServiceIndex((value) => clamp(value + delta, 0, category.services.length - 1));
  const onTabKey = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let next = index;
    if (event.key === 'ArrowRight') next = (index + 1) % categories.length;
    else if (event.key === 'ArrowLeft') next = (index - 1 + categories.length) % categories.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = categories.length - 1;
    else return;
    event.preventDefault(); selectCategory(next); tabs.current[next]?.focus();
  };
  const onWheel = (event: WheelEvent<HTMLDivElement>) => {
    if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    if ((serviceIndex === 0 && event.deltaY < 0) || (serviceIndex === category.services.length - 1 && event.deltaY > 0)) return;
    event.preventDefault();
    wheelSum.current += event.deltaY;
    const now = Date.now();
    if (Math.abs(wheelSum.current) > 36 && now - lastWheel.current > 320) {
      move(wheelSum.current > 0 ? 1 : -1); wheelSum.current = 0; lastWheel.current = now;
    }
  };
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => { setPointerStart(event.clientY); };
  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (pointerStart === null) return;
    const delta = pointerStart - event.clientY;
    if (Math.abs(delta) > 32) { move(delta > 0 ? 1 : -1); setSuppressClick(true); window.setTimeout(() => setSuppressClick(false), 250); }
    setPointerStart(null);
  };
  const onWheelKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowDown') { event.preventDefault(); move(1); }
    if (event.key === 'ArrowUp') { event.preventDefault(); move(-1); }
    if (event.key === 'Home') { event.preventDefault(); setServiceIndex(0); }
    if (event.key === 'End') { event.preventDefault(); setServiceIndex(category.services.length - 1); }
  };
  const serviceIdx = String(serviceIndex + 1).padStart(2, '0');
  const categoryIdx = String(categoryIndex + 1).padStart(2, '0');

  return <section id="services" className="services-section">
    <div className="page-pad services-heading">
      <SectionEyebrow label="Забота в деталях" number="02 / Услуги" />
      <div className="services-title-row"><h2>Всё для вашей<br /><span>улыбки</span><i>.</i></h2><p>От первого знакомства<br />до новой привычки улыбаться.<br /><span>Выберите то, что нужно вам.</span></p></div>
      <div className="service-tabs" role="tablist" aria-label="Категории услуг">{categories.map((item, index) => <button
        type="button" role="tab" aria-selected={index === categoryIndex} aria-controls="service-panel" tabIndex={index === categoryIndex ? 0 : -1}
        className={index === categoryIndex ? 'service-tab active' : 'service-tab'} key={item.id} ref={(node) => { tabs.current[index] = node; }}
        onKeyDown={(event) => onTabKey(event, index)} onClick={() => selectCategory(index)}
      ><small>{String(index + 1).padStart(2, '0')}</small><span>{item.name}</span><sup>{item.services.length}</sup></button>)}</div>
    </div>
    <div className="service-display page-pad">
      <div className="service-wheel-wrap">
        <div ref={wheel} className="service-wheel" role="region" aria-label="Выбор услуги" onWheel={onWheel} onPointerDown={onPointerDown} onPointerUp={onPointerUp} onPointerCancel={() => setPointerStart(null)}>
          <div className="wheel-dial" style={{ transform: `translateY(-50%) rotate(${-serviceIndex * 24}deg)` }} aria-hidden="true"><div className="wheel-inner" />{Array.from({ length: 72 }, (_, index) => <i key={index} className={index % 3 === 0 ? 'wheel-mark long' : 'wheel-mark'} style={{ transform: `rotate(${index * 5}deg)` }} />)}</div>
          <span className="wheel-dot" aria-hidden="true" />
          <div className="wheel-list" role="listbox" aria-label="Услуги категории" aria-activedescendant={`service-${service.id}`} tabIndex={0} onKeyDown={onWheelKey}>
            {category.services.map((item, index) => { const offset = index - serviceIndex; const isSelected = index === serviceIndex; return <div
              id={`service-${item.id}`} role="option" aria-selected={isSelected} key={item.id}
              className={`wheel-option${isSelected ? ' selected' : ''}${Math.abs(offset) > 2 ? ' hidden-option' : ''}`}
              style={{ transform: `translate3d(${-Math.abs(offset) * 28}px, ${offset * 92}px, 0) rotate(${offset * 4}deg)`, opacity: Math.abs(offset) > 2 ? 0 : Math.abs(offset) === 2 ? .38 : 1 }}
              onClick={() => { if (!suppressClick) setServiceIndex(index); }}
            ><small>{String(index + 1).padStart(2, '0')}</small><span>{item.shortName}</span>{isSelected && <ArrowUpRight size={20} strokeWidth={1.6} />}</div>; })}
          </div>
          <div className="wheel-controls"><button type="button" aria-label="Предыдущая услуга" disabled={serviceIndex === 0} onClick={() => move(-1)}><ArrowUp size={16} /></button><span>{serviceIdx} / {String(category.services.length).padStart(2, '0')}</span><button type="button" aria-label="Следующая услуга" disabled={serviceIndex === category.services.length - 1} onClick={() => move(1)}><ArrowDown size={16} /></button></div>
          <p className="wheel-hint">{category.services.length === 1 ? 'Одна цель — гармоничная улыбка' : 'Прокрутите, чтобы выбрать услугу'}</p>
        </div>
      </div>
      <article id="service-panel" role="tabpanel" className="service-card" key={`${category.id}-${service.id}`} aria-live="polite" aria-atomic="true">
        <div className="service-art">
          <span className="art-corner tl" /><span className="art-corner br" />
          <img src={service.image} alt="" />
          <span className="art-caption">Эмаль / {categoryIdx}.{serviceIdx}</span>
        </div>
        <div className="service-copy"><div className="service-meta"><span>{category.title}</span><span>{serviceIdx} — {String(category.services.length).padStart(2, '0')}</span></div>
          <h3>{service.name}</h3><p className="service-description">{service.description}</p>
          <div className="service-price"><strong>от {new Intl.NumberFormat('ru-RU').format(service.price)} ₽</strong><span>{service.id === 'implant' ? 'за установку имплантата' : service.id === 'braces' ? 'за одну челюсть' : 'за услугу'}</span></div>
        </div>
      </article>
    </div>
    <div className="page-pad service-foot"><span>Красота улыбки начинается со здоровья</span><p>Цены демонстрационные. Окончательная стоимость определяется после осмотра.{offline && <><br />Показана сохранённая версия каталога.</>}</p></div>
  </section>;
}

function About() {
  const points = [
    ['Сначала слушаем', 'Ваши ощущения и пожелания — отправная точка для разговора о лечении.'],
    ['Объясняем по делу', 'Обсуждаем варианты, последовательность и стоимость до начала работы.'],
    ['Думаем о будущем', 'Уделяем внимание сохранению зубов и привычкам, которые помогают им оставаться здоровыми.'],
  ];
  return <section id="about" className="about-section page-pad"><SectionEyebrow label="О нас" number="03 / Эмаль" />
    <div className="about-grid"><div className="about-intro"><h2>Здесь вас<br /><span>услышат.</span></h2><p className="about-lead">Стоматология начинается<br />с доверия, а не с кресла.</p><a className="text-link" href="#doctors">Познакомиться с командой <ArrowDownRight size={18} /></a></div>
      <div className="about-copy"><p className="about-quote">«ЭМАЛЬ» — место, где можно спокойно задать вопросы, разобраться в лечении и выбрать свой следующий шаг.</p><p className="about-paragraph">Для нас важно относиться к человеку так же внимательно, как к каждому зубу. Без сложных слов там, где можно объяснить просто. С понятным планом, уважением к вашему времени и заботой о том, как вы себя чувствуете.</p>
        <ol className="care-points">{points.map(([title, text], index) => <li key={title}><small>{String(index + 1).padStart(2, '0')}</small><div><h3>{title}</h3><p>{text}</p></div></li>)}</ol>
      </div></div>
  </section>;
}

const documentCards = [['Дипломы специалистов', 'Базовое образование'], ['Повышение квалификации', 'Обучение и профессиональный рост'], ['Грамоты и награды', 'Профессиональное признание']];
function Certificates() {
  return <section id="certificates" className="certificates-section page-pad"><SectionEyebrow label="Грамоты и документы" number="04 / Эмаль" />
    <div className="section-heading"><h2>За заботой —<br /><span>знания</span></h2><p>Здесь появятся документы об образовании специалистов и грамоты клиники.</p></div>
    <div className="documents-grid">{documentCards.map(([title, subtitle], index) => <article className={`document-card doc-${index + 1}`} key={title}><div className="paper-document"><small>Эмаль / 0{index + 1}</small><FileBadge size={40} strokeWidth={1} /><h3>Здесь будет<br />документ</h3><div className="doc-lines"><i /><i /><i /></div><span>Изображение-заглушка</span></div><h4>{title}</h4><p>{subtitle}</p></article>)}</div>
  </section>;
}

function DoctorPortrait({ doctor, index }: { doctor: Doctor; index: number }) {
  const initials = `${doctor.firstName.slice(0, 1)}${doctor.lastName.slice(0, 1)}`;
  return <svg className="doctor-portrait" viewBox="0 0 320 400" role="img" aria-label={`Заглушка портрета: ${doctor.firstName} ${doctor.lastName}`}>
    <rect width="320" height="400" fill="#e5e7e9" /><text x="20" y="30" className="portrait-meta">Эмаль / {String(index + 1).padStart(2, '0')}</text><text x="238" y="90" className="portrait-initials">{initials}</text>
    <ellipse cx="160" cy="153" rx="58" ry="68" fill="#cbd0d5" /><path d="M72 399c8-102 33-157 88-157s80 55 88 157" fill="#cbd0d5" /><path d="M129 248l31 36 31-36" fill="none" stroke="#e5e7e9" strokeWidth="14" />
    <text x="294" y="378" textAnchor="end" className="portrait-meta">Фото врача</text>
  </svg>;
}

function Doctors({ doctors, state, retry }: { doctors: Doctor[]; state: 'loading' | 'ready' | 'error'; retry: () => void }) {
  return <section id="doctors" className="doctors-section page-pad"><SectionEyebrow label="Наши врачи" number="05 / Эмаль" />
    <div className="section-heading"><h2>Внимательные люди.<br /><span>Точная работа.</span></h2><p>Знакомство с врачом — первый шаг<br />к спокойному лечению.</p></div>
    {state === 'loading' && <p className="doctors-message">Знакомимся с командой…</p>}
    {state === 'error' && <div className="doctors-message">Не удалось загрузить врачей. <button type="button" onClick={retry}>Повторить</button></div>}
    {state === 'ready' && doctors.length === 0 && <p className="doctors-message">Информация о специалистах скоро появится</p>}
    {state === 'ready' && doctors.length > 0 && <div className="doctors-grid">{doctors.map((doctor, index) => <article className="doctor-card" key={doctor.id}>
      <DoctorPortrait doctor={doctor} index={index} /><h3>{doctor.firstName}<br />{doctor.lastName}</h3><p className="doctor-specialty">{doctor.specialty}</p><p className="doctor-experience">Стаж {years(doctor.experience)}</p><p className="doctor-note">{doctor.note}</p><a href="#appointment" className="doctor-book">Записаться <ArrowUpRight size={18} /></a>
    </article>)}</div>}
    <p className="placeholder-note">Вместо фотографий используются изображения-заглушки.</p>
  </section>;
}

function LocationMap() {
  return <svg className="location-map" viewBox="0 0 700 520" role="img" aria-label="Схема района, не предназначенная для навигации">
    <rect width="700" height="520" fill="#e4e6e7" />
    <path d="M0 100h700M0 310h700M130 0v520M345 0v520M560 0v520" stroke="#f5f5f5" strokeWidth="56" />
    <path d="M0 100h700M0 310h700M130 0v520M345 0v520M560 0v520" stroke="#cfd2d3" strokeWidth="1" />
    <path d="M155 125h168v150H155zM368 125h168v150H368zM155 337h168v145H155zM368 337h168v145H368z" fill="#d5d8d9" />
    <path d="M560 0v100h-75v83h-95v127h75v78h95v132" fill="none" stroke="#2d9ffd" strokeDasharray="7 8" strokeWidth="4" />
    <rect x="392" y="159" width="112" height="112" rx="5" fill="#bfd9c8" /><text x="448" y="220" textAnchor="middle" className="map-label">Сквер</text>
    <text x="18" y="89" className="map-label">ул. Трубецкая</text><text x="18" y="299" className="map-label">ул. Усачёва</text>
    <text x="24" y="32" className="map-label map-small">Москва / схема района</text><text x="24" y="502" className="map-label map-small">Схема-заглушка</text>
    <circle cx="386" cy="218" r="40" fill="#2d9ffd" /><circle cx="386" cy="218" r="49" fill="none" stroke="#fff" strokeWidth="1.5" /><text x="386" y="227" textAnchor="middle" className="map-mark">э</text>
    <rect x="329" y="281" width="114" height="29" rx="3" fill="#fff" /><text x="386" y="300" textAnchor="middle" className="map-small">Вы рядом с улыбкой</text>
  </svg>;
}

function Location() {
  return <section id="location" className="location-section page-pad"><SectionEyebrow label="Где нас найти" number="06 / Эмаль" />
    <div className="location-grid"><div className="location-copy"><h2>Улыбка<br /><span>ближе.</span></h2><address>Москва,<br />ул. Усачёва, 18, стр. 2</address>
      <dl className="hours-list"><div><dt>Понедельник — суббота</dt><dd>09:00 — 21:00</dd></div><div><dt>Воскресенье</dt><dd>10:00 — 18:00</dd></div></dl>
      <a className="text-link" target="_blank" rel="noreferrer" href={`https://yandex.ru/maps/?text=${encodeURIComponent('Москва, ул. Усачёва, 18, стр. 2')}`}>Открыть в Яндекс Картах <ArrowUpRight size={18} /></a>
      <p className="address-note">Адрес и расписание вымышлены для демонстрации. Схема не предназначена для навигации.</p>
    </div><LocationMap /></div>
  </section>;
}

function Appointment({ categories }: { categories: Category[] }) {
  const [form, setForm] = useState({ name: '', phone: '', directionId: '', preferredDate: '', consent: false });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [networkError, setNetworkError] = useState('');
  const requestRef = useRef<{ key: string; id: string } | null>(null);
  const refs = useRef<Record<string, HTMLElement | null>>({});
  const setField = (key: keyof typeof form, value: string | boolean) => setForm((current) => ({ ...current, [key]: value }));
  const validate = () => {
    const next: Record<string, string> = {};
    const cleanName = form.name.trim();
    const digits = form.phone.replace(/\D/g, '');
    if (cleanName.length < 2) next.name = 'Укажите имя — не меньше двух букв';
    if (digits.length !== 11 || !['7', '8'].includes(digits[0] ?? '')) next.phone = 'Введите телефон в формате +7 (999) 123-45-67';
    if (form.preferredDate && !validDate(form.preferredDate)) next.preferredDate = 'Выберите сегодняшнюю или будущую дату';
    if (!form.consent) next.consent = 'Подтвердите согласие, чтобы оставить заявку';
    setErrors(next);
    const first = Object.keys(next)[0]; if (first) refs.current[first]?.focus();
    return Object.keys(next).length === 0;
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setNetworkError('');
    if (!validate()) return;
    const normalized = { name: form.name.trim(), phone: `+7${form.phone.replace(/\D/g, '').slice(1)}`, directionId: form.directionId, preferredDate: form.preferredDate, consent: true as const };
    const key = JSON.stringify(normalized);
    if (!requestRef.current || requestRef.current.key !== key) requestRef.current = { key, id: crypto.randomUUID() };
    const body: AppointmentBody = { requestId: requestRef.current.id, ...normalized };
    setPending(true);
    const controller = new AbortController(); const timeout = window.setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch(`${API}/api/appointments`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: controller.signal });
      const data = await response.json() as { id?: string; status?: string; error?: string };
      if (!response.ok || !data.id || data.status !== 'received') throw new Error(data.error || 'Не удалось сохранить заявку. Попробуйте ещё раз.');
      setSuccess(data.id);
    } catch (error) {
      setNetworkError(error instanceof DOMException && error.name === 'AbortError' ? 'Не удалось дождаться ответа. Проверьте соединение и попробуйте ещё раз.' : error instanceof Error ? error.message : 'Не удалось сохранить заявку. Попробуйте ещё раз.');
    } finally { window.clearTimeout(timeout); setPending(false); }
  };
  const reset = () => { setForm({ name: '', phone: '', directionId: '', preferredDate: '', consent: false }); setErrors({}); setSuccess(null); setNetworkError(''); requestRef.current = null; };
  const errorId = (key: string) => `${key}-error`;
  return <section id="appointment" className="appointment-section">
    <div className="appointment-intro page-pad"><SectionEyebrow label="Запись на приём" number="07 / Эмаль" /><h2>Первый шаг —<br /><span>познакомиться.</span></h2><p className="appointment-lead">Оставьте имя и телефон. Мы обсудим, что вас беспокоит, поможем сориентироваться и подберём удобное время для визита.</p><div className="appointment-mantra"><i />Спокойно. Понятно. С вниманием к вам.</div><p className="appointment-disclaimer">Демонстрационная запись: заявка сохраняется на сайте, реальный приём не бронируется.</p></div>
    <div className="appointment-form-panel page-pad"><div className="form-inner">{success ? <div className="form-success"><span className="success-mark"><Check size={28} /></span><h3>Заявка сохранена</h3><p>Номер заявки</p><strong>{success.slice(0, 8).toUpperCase()}</strong><p className="success-note">Это демонстрационная запись. Реальный приём и звонок администратора не назначены.</p><button type="button" onClick={reset}>Оставить ещё одну заявку</button></div> : <>
      <h3>Давайте начнём</h3><p className="form-subtitle">Достаточно пары слов о себе</p>
      <form noValidate onSubmit={submit} aria-busy={pending}>
        <fieldset disabled={pending} className="form-fields">
          <div className="form-field"><label htmlFor="patient-name">Ваше имя</label><input id="patient-name" ref={(node) => { refs.current.name = node; }} autoComplete="given-name" maxLength={80} placeholder="Как к вам обращаться" value={form.name} aria-invalid={!!errors.name} aria-describedby={errors.name ? errorId('name') : undefined} onChange={(event) => setField('name', event.target.value)} />{errors.name && <span className="field-error" id={errorId('name')} role="alert">{errors.name}</span>}</div>
          <div className="form-field"><label htmlFor="patient-phone">Телефон</label><input id="patient-phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={25} placeholder="+7 (999) 123-45-67" value={form.phone} aria-invalid={!!errors.phone} aria-describedby={errors.phone ? errorId('phone') : undefined} onChange={(event) => setField('phone', event.target.value)} />{errors.phone && <span className="field-error" id={errorId('phone')} role="alert">{errors.phone}</span>}</div>
          <div className="form-field"><label htmlFor="patient-direction">Что вас интересует <span>Необязательно</span></label><select id="patient-direction" value={form.directionId} onChange={(event) => setField('directionId', event.target.value)}><option value="">Нужна консультация</option>{categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></div>
          <div className="form-field"><label htmlFor="patient-date">Удобная дата <span>Необязательно</span></label><input id="patient-date" ref={(node) => { refs.current.preferredDate = node; }} type="date" min={moscowToday()} value={form.preferredDate} aria-invalid={!!errors.preferredDate} aria-describedby={errors.preferredDate ? errorId('preferredDate') : undefined} onChange={(event) => setField('preferredDate', event.target.value)} />{errors.preferredDate && <span className="field-error" id={errorId('preferredDate')} role="alert">{errors.preferredDate}</span>}</div>
          <div className="consent-field"><label><input ref={(node) => { refs.current.consent = node; }} type="checkbox" checked={form.consent} aria-invalid={!!errors.consent} aria-describedby={errors.consent ? errorId('consent') : undefined} onChange={(event) => setField('consent', event.target.checked)} /><span>Согласен на обработку имени и телефона для связи по заявке</span></label>{errors.consent && <span className="field-error" id={errorId('consent')} role="alert">{errors.consent}</span>}</div>
          {networkError && <p className="submit-error" role="alert">{networkError}</p>}
          <button className="submit-button" type="submit">{pending ? 'Сохраняем заявку…' : 'Оставить заявку'} {!pending && <ArrowUpRight size={20} />}</button>
        </fieldset>
      </form>
    </>}</div></div>
  </section>;
}

function Faq() {
  const questions = faqData.questions;
  const [open, setOpen] = useState<number | null>(0);
  return <section id="faq" className="faq-section page-pad"><SectionEyebrow label="Частые вопросы" number="08 / Эмаль" />
    <div className="faq-grid"><div className="faq-intro"><h2>Можно<br /><span>спросить.</span></h2><p>Отвечаем на то, что важно знать<br />до первого визита.</p><a className="text-link" href="#appointment">Обсудить свой вопрос <ArrowUpRight size={18} /></a></div>
      <div className="faq-list">{questions.map(({ question, answer }, index) => <article className="faq-item" key={question}><h3><button type="button" aria-expanded={open === index} aria-controls={`faq-panel-${index}`} onClick={() => setOpen(open === index ? null : index)}><small>{String(index + 1).padStart(2, '0')}</small><span>{question}</span>{open === index ? <Minus size={18} /> : <Plus size={18} />}</button></h3><div id={`faq-panel-${index}`} className="faq-answer" role="region" aria-label={question} hidden={open !== index}><p>{answer}</p></div></article>)}</div>
    </div>
  </section>;
}

function Footer() {
  const links = [['Услуги', '#services'], ['О нас', '#about'], ['Грамоты', '#certificates'], ['Врачи', '#doctors'], ['Контакты', '#location'], ['Запись', '#appointment'], ['Вопросы', '#faq']] as const;
  return <footer className="site-footer page-pad"><div className="footer-main"><a className="wordmark" href="#top" aria-label="Эмаль — на главную">эмаль<sup>+</sup></a><nav aria-label="Навигация в подвале">{links.map(([label, href]) => <a href={href} key={href}>{label}</a>)}</nav><a href="#top" className="back-top">Наверх <ArrowUp size={17} /></a></div><div className="footer-bottom"><span>Эмаль / Здоровье начинается с улыбки</span><p>Демонстрационный сайт. Сведения о врачах, адресе и стоимости вымышлены. Изображения документов и портретов — заглушки.</p></div></footer>;
}

export default App;
