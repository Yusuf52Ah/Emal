import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, Inbox, List, LogOut, Plus, RefreshCw, Search, Stethoscope, Trash2, X } from 'lucide-react';
import { catalogText, doctorText, localized, useLocale, type Locale } from './i18n';
import fallbackCatalog from './data/catalog.json';
import LanguageMenu from './LanguageMenu';
import { dollarsFromRubles, rublesFromDollars, RUB_PER_USD } from './currency';

const API = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:3001').replace(/\/+$/, '');
type Tab = 'appointments' | 'prices' | 'doctors';
type Service = { id: string; name: string; price: number };
type Category = { id: string; name: string; title: string; services: Service[] };
type Doctor = { id: string; firstName: string; lastName: string; specialty: string; experience: number; note: string };
type Appointment = { id: string; name: string; phone: string; directionId: string; preferredDate: string; createdAt: string };

function categoryNamesForAdmin(locale: Locale, id: string) {
  if (!id) return localized(locale, 'Maslahat', 'Консультация', 'Consultation');
  const category = (fallbackCatalog.categories as Category[]).find((item) => item.id === id);
  return category ? catalogText(locale, category).categoryName : id;
}

function experienceLabel(value: number, locale: Locale) {
  if (locale === 'uz') return `${value} yil tajriba`;
  if (locale === 'en') return `${value} ${value === 1 ? 'year' : 'years'} of experience`;
  const form = new Intl.PluralRules('ru-RU').select(value);
  return `стаж ${value} ${form === 'one' ? 'год' : form === 'few' ? 'года' : 'лет'}`;
}
async function jsonFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API}${path}`, { ...init, credentials: 'include', headers: { ...(init.body ? { 'Content-Type': 'application/json' } : {}), ...init.headers } });
  const data = await response.json().catch(() => ({})) as T & { error?: string };
  if (!response.ok) throw new Error(data.error || 'Не удалось выполнить запрос');
  return data;
}

function tabFromUrl(): Tab {
  const tab = new URLSearchParams(window.location.search).get('tab');
  return tab === 'prices' || tab === 'doctors' ? tab : 'appointments';
}

function AdminApp() {
  const locale = useLocale();
  const [username, setUsername] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>(tabFromUrl());
  const [checking, setChecking] = useState(true);
  useEffect(() => {
    document.title = localized(locale, 'Emal — klinikani boshqarish', 'Эмаль — управление клиникой', 'Emal — clinic admin');
    void jsonFetch<{ username: string }>('/api/admin/session').then((data) => setUsername(data.username)).catch(() => setUsername(null)).finally(() => setChecking(false));
    const pop = () => setTab(tabFromUrl()); window.addEventListener('popstate', pop); return () => window.removeEventListener('popstate', pop);
  }, [locale]);
  const chooseTab = (next: Tab) => { setTab(next); const url = new URL(window.location.href); url.searchParams.set('tab', next); window.history.pushState({}, '', url); };
  const logout = async () => { try { await jsonFetch('/api/admin/logout', { method: 'POST' }); } finally { setUsername(null); } };
  if (checking) return <div className="admin-loading">{localized(locale, 'Yuklanmoqda…', 'Загрузка…', 'Loading…')}</div>;
  if (!username) return <Login onLogin={setUsername} />;
  return <div className="admin-shell">
    <aside className="admin-sidebar"><div className="admin-brand"><a className="admin-wordmark" href="/">эмаль<sup>+</sup></a><p>{localized(locale, 'Klinikani boshqarish', 'Управление клиникой', 'Clinic admin')}</p></div>
      <AdminNav tab={tab} chooseTab={chooseTab} />
      <div className="admin-side-bottom"><AdminLanguageSelect /><a href="/" target="_blank" rel="noreferrer">{localized(locale, 'Saytni ochish', 'Открыть сайт', 'Open website')} <ArrowUpRight size={16} /></a><button onClick={() => void logout()}>{localized(locale, 'Chiqish', 'Выйти', 'Log out')} <LogOut size={16} /></button></div>
    </aside>
    <div className="admin-main"><div className="admin-mobile-head"><a className="admin-wordmark" href="/">эмаль<sup>+</sup></a><AdminLanguageSelect /><span>{username}</span><button aria-label={localized(locale, 'Chiqish', 'Выйти', 'Log out')} onClick={() => void logout()}><LogOut size={17} /></button></div>
      <AdminNav tab={tab} chooseTab={chooseTab} mobile />
      <main className="admin-content">{tab === 'appointments' ? <Appointments /> : tab === 'prices' ? <Prices /> : <DoctorsAdmin />}</main>
    </div>
  </div>;
}

function AdminNav({ tab, chooseTab, mobile = false }: { tab: Tab; chooseTab: (tab: Tab) => void; mobile?: boolean }) {
  const locale = useLocale();
  const items: Array<{ id: Tab; label: string; icon: typeof Inbox }> = [{ id: 'appointments', label: localized(locale, 'Arizalar', 'Заявки', 'Requests'), icon: Inbox }, { id: 'prices', label: localized(locale, 'Narxlar', 'Цены', 'Prices'), icon: List }, { id: 'doctors', label: localized(locale, 'Shifokorlar', 'Врачи', 'Dentists'), icon: Stethoscope }];
  return <nav className={`admin-nav${mobile ? ' mobile' : ''}`} aria-label={localized(locale, 'Boshqaruv bo‘limlari', 'Разделы управления', 'Admin sections')}>{items.map(({ id, label, icon: Icon }) => <button key={id} className={tab === id ? 'selected' : ''} aria-current={tab === id ? 'page' : undefined} onClick={() => chooseTab(id)}><Icon size={18} strokeWidth={1.5} />{label}</button>)}</nav>;
}

function AdminLanguageSelect() {
  return <LanguageMenu variant="admin" />;
}

function Login({ onLogin }: { onLogin: (username: string) => void }) {
  const locale = useLocale();
  const [username, setUser] = useState(''); const [password, setPassword] = useState(''); const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setBusy(true); setError('');
    try { const data = await jsonFetch<{ username: string }>('/api/admin/login', { method: 'POST', body: JSON.stringify({ username, password }) }); onLogin(data.username); }
    catch (cause) { setError(cause instanceof Error ? cause.message : localized(locale, 'Kirish amalga oshmadi', 'Не удалось войти', 'Could not sign in')); }
    finally { setBusy(false); }
  };
  return <main className="admin-login"><div className="admin-login-card"><a className="admin-wordmark" href="/">эмаль<sup>+</sup></a><AdminLanguageSelect /><h1>{localized(locale, 'Klinikani boshqarish', 'Управление клиникой', 'Clinic admin')}</h1><p>{localized(locale, 'Arizalar, narxlar va jamoa — bir joyda.', 'Заявки, цены и команда — в одном месте.', 'Requests, prices, and the team in one place.')}</p>
    <form onSubmit={submit}><label>{localized(locale, 'Login', 'Логин', 'Username')}<input autoComplete="username" value={username} onChange={(event) => setUser(event.target.value)} disabled={busy} required /></label><label>{localized(locale, 'Parol', 'Пароль', 'Password')}<input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} disabled={busy} required /></label>{error && <div className="admin-error" role="alert">{error}</div>}<button className="admin-primary" disabled={busy}>{busy ? localized(locale, 'Kirilmoqda…', 'Входим…', 'Signing in…') : localized(locale, 'Kirish', 'Войти', 'Sign in')} {!busy && <ArrowUpRight size={18} />}</button></form>
    <small>{localized(locale, 'Faqat klinika xodimlari uchun', 'Доступ только для сотрудников клиники', 'For clinic staff only')}</small>
  </div></main>;
}

function AdminHeading({ title, description }: { title: string; description: string }) { return <header className="admin-page-heading"><div><h1>{title}</h1><p>{description}</p></div><span>admin</span></header>; }

function Appointments() {
  const locale = useLocale();
  const [search, setSearch] = useState(''); const [query, setQuery] = useState(''); const [page, setPage] = useState(1);
  const [items, setItems] = useState<Appointment[]>([]); const [total, setTotal] = useState(0); const [busy, setBusy] = useState(true); const [error, setError] = useState('');
  useEffect(() => { const timer = window.setTimeout(() => { setQuery(search.trim()); setPage(1); }, 300); return () => window.clearTimeout(timer); }, [search]);
  const load = useCallback(async () => { setBusy(true); setError(''); try { const data = await jsonFetch<{ items: Appointment[]; total: number }>(`/api/admin/appointments?page=${page}&search=${encodeURIComponent(query)}`); setItems(data.items); setTotal(data.total); } catch (cause) { setError(cause instanceof Error ? cause.message : 'Не удалось загрузить заявки'); } finally { setBusy(false); } }, [page, query]);
  useEffect(() => { void load(); }, [load]);
  const formatter = useMemo(() => new Intl.DateTimeFormat(locale === 'uz' ? 'uz-UZ' : locale === 'ru' ? 'ru-RU' : 'en-US', { timeZone: 'Europe/Moscow', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }), [locale]);
  return <><AdminHeading title={localized(locale, 'Arizalar', 'Заявки', 'Requests')} description={localized(locale, 'Bemorlarning aloqa ma’lumotlari va tashrif istaklari', 'Контакты пациентов и пожелания к визиту', 'Patient contact details and visit preferences')} />
    <div className="appointments-toolbar"><label className="admin-search"><Search size={18} /><input placeholder={localized(locale, 'Ism yoki telefon', 'Имя или телефон', 'Name or phone')} value={search} onChange={(event) => setSearch(event.target.value)} /></label><span>{localized(locale, 'Jami', 'Всего', 'Total')}: {total}</span><button className="refresh-button" aria-label={localized(locale, 'Arizalarni yangilash', 'Обновить заявки', 'Refresh requests')} onClick={() => void load()}><RefreshCw size={17} /></button></div>
    {error && <p className="admin-error" role="alert">{error}</p>}
    <div className="appointments-table-wrap"><table className="appointments-table"><thead><tr><th>{localized(locale, 'Ariza sanasi', 'Дата заявки', 'Request date')}</th><th>{localized(locale, 'Bemor', 'Пациент', 'Patient')}</th><th>{localized(locale, 'Telefon', 'Телефон', 'Phone')}</th><th>{localized(locale, 'Yo‘nalish', 'Направление', 'Service')}</th><th>{localized(locale, 'Istalgan sana', 'Пожелание по дате', 'Preferred date')}</th></tr></thead><tbody>{busy ? <tr><td colSpan={5} className="table-state">{localized(locale, 'Arizalar yuklanmoqda…', 'Загружаем заявки…', 'Loading requests…')}</td></tr> : items.length === 0 ? <tr><td colSpan={5} className="table-state">{query ? localized(locale, 'Bu so‘rov bo‘yicha hech narsa topilmadi', 'По этому запросу ничего не найдено', 'No results for this search') : localized(locale, 'Hozircha arizalar yo‘q', 'Пока нет заявок', 'No requests yet')}</td></tr> : items.map((item) => <tr key={item.id}><td>{formatter.format(new Date(item.createdAt))}</td><td>{item.name}</td><td><a href={`tel:${item.phone}`}>{item.phone}</a></td><td>{categoryNamesForAdmin(locale, item.directionId)}</td><td>{item.preferredDate || localized(locale, 'Ko‘rsatilmagan', 'Не указана', 'Not specified')}</td></tr>)}</tbody></table></div>
    <div className="pagination"><span>{total ? `${(page - 1) * 20 + 1}–${Math.min(page * 20, total)} ${localized(locale, 'dan', 'из', 'of')} ${total}` : localized(locale, '0 ta ariza', '0 заявок', '0 requests')}</span><button disabled={page <= 1} onClick={() => setPage((value) => value - 1)} aria-label={localized(locale, 'Oldingi sahifa', 'Предыдущая страница', 'Previous page')}><ArrowLeft size={17} /></button><span>{page}</span><button disabled={page * 20 >= total} onClick={() => setPage((value) => value + 1)} aria-label={localized(locale, 'Keyingi sahifa', 'Следующая страница', 'Next page')}><ArrowRight size={17} /></button></div>
  </>;
}

function Prices() {
  const locale = useLocale();
  const [categories, setCategories] = useState<Category[]>([]); const [drafts, setDrafts] = useState<Record<string, string>>({}); const [saving, setSaving] = useState<string | null>(null); const [error, setError] = useState('');
  const load = useCallback(async () => { try { const data = await jsonFetch<{ categories: Category[] }>('/api/catalog'); setCategories(data.categories); setDrafts(Object.fromEntries(data.categories.flatMap((category) => category.services.map((service) => [service.id, dollarsFromRubles(service.price)])))); } catch (cause) { setError(cause instanceof Error ? cause.message : 'Не удалось загрузить цены'); } }, []);
  useEffect(() => { void load(); }, [load]);
  const save = async (service: Service) => { const raw = drafts[service.id] ?? ''; const dollars = Number(raw); const maxDollars = 10_000_000 / RUB_PER_USD; if (!/^\d+(?:\.\d{1,2})?$/.test(raw) || !Number.isFinite(dollars) || dollars < 0 || dollars > maxDollars) { setError(localized(locale, `0 dan $${maxDollars.toFixed(2)} gacha bo‘lgan narxni kiriting`, `Введите цену от $0 до $${maxDollars.toFixed(2)}`, `Enter a price from $0 to $${maxDollars.toFixed(2)}`)); return; } const price = rublesFromDollars(dollars); setSaving(service.id); setError(''); try { await jsonFetch(`/api/admin/services/${encodeURIComponent(service.id)}`, { method: 'PATCH', body: JSON.stringify({ price }) }); setCategories((current) => current.map((category) => ({ ...category, services: category.services.map((item) => item.id === service.id ? { ...item, price } : item) }))); setDrafts((current) => ({ ...current, [service.id]: dollarsFromRubles(price) })); if ('BroadcastChannel' in window) { const channel = new BroadcastChannel('emal-content'); channel.postMessage('updated'); channel.close(); } } catch (cause) { setError(cause instanceof Error ? cause.message : localized(locale, 'Narxni saqlab bo‘lmadi', 'Не удалось сохранить цену', 'Could not save the price')); } finally { setSaving(null); } };
  return <><AdminHeading title={localized(locale, 'Narxlar', 'Цены', 'Prices')} description={localized(locale, 'Saytda AQSh dollarida ko‘rsatiladigan xizmat narxlari', 'Стоимость услуг, отображаемая на сайте в долларах США', 'Service prices shown on the site in US dollars')} />{error && <p className="admin-error" role="alert">{error}</p>}
    <div className="price-groups">{categories.map((category) => <section className="price-group" key={category.id}><h2>{catalogText(locale, category).categoryTitle}</h2>{category.services.map((service) => { const usd = dollarsFromRubles(service.price); const dirty = drafts[service.id] !== usd; const text = catalogText(locale, category, { ...service, shortName: service.name, description: '' }); return <div className="price-row" key={service.id}><span>{text.serviceName}</span><label className="price-input"><input type="number" min="0" max={10_000_000 / RUB_PER_USD} step="0.01" value={drafts[service.id] ?? usd} onChange={(event) => setDrafts((current) => ({ ...current, [service.id]: event.target.value }))} aria-label={`${localized(locale, 'Narx', 'Цена', 'Price')}: ${text.serviceName}`} /><i>$</i></label><button disabled={!dirty || saving === service.id} onClick={() => void save(service)}>{saving === service.id ? localized(locale, 'Saqlanmoqda…', 'Сохраняем…', 'Saving…') : dirty ? localized(locale, 'Saqlash', 'Сохранить', 'Save') : <><Check size={15} />{localized(locale, ' Saqlash', ' Сохранить', ' Save')}</>}</button></div>; })}</section>)}</div>
  </>;
}

function DoctorsAdmin() {
  const locale = useLocale();
  const [doctors, setDoctors] = useState<Doctor[]>([]); const [error, setError] = useState(''); const [dialog, setDialog] = useState(false); const [busy, setBusy] = useState(false); const [deleting, setDeleting] = useState<string | null>(null); const [confirm, setConfirm] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const load = useCallback(async () => { setError(''); try { const data = await jsonFetch<{ items: Doctor[] }>('/api/admin/doctors'); setDoctors(data.items); } catch (cause) { setError(cause instanceof Error ? cause.message : 'Не удалось загрузить врачей'); } }, []);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => { if (dialog && dialogRef.current && !dialogRef.current.open) dialogRef.current.showModal(); }, [dialog]);
  const broadcast = () => { if ('BroadcastChannel' in window) { const channel = new BroadcastChannel('emal-content'); channel.postMessage('updated'); channel.close(); } };
  const add = async (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); const data = new FormData(event.currentTarget); setBusy(true); setError(''); try { await jsonFetch('/api/admin/doctors', { method: 'POST', body: JSON.stringify({ firstName: data.get('firstName'), lastName: data.get('lastName'), specialty: data.get('specialty'), experience: Number(data.get('experience')), note: data.get('note') }) }); setDialog(false); await load(); broadcast(); } catch (cause) { setError(cause instanceof Error ? cause.message : 'Не удалось добавить врача'); } finally { setBusy(false); } };
  const remove = async (doctor: Doctor) => { setDeleting(doctor.id); setError(''); try { await jsonFetch(`/api/admin/doctors/${encodeURIComponent(doctor.id)}`, { method: 'DELETE' }); setConfirm(null); await load(); broadcast(); } catch (cause) { setError(cause instanceof Error ? cause.message : 'Не удалось удалить врача'); } finally { setDeleting(null); } };
  return <><AdminHeading title={localized(locale, 'Shifokorlar', 'Врачи', 'Dentists')} description={localized(locale, 'Saytning ochiq sahifasidagi klinika jamoasi', 'Команда клиники на публичной странице', 'The clinic team shown on the public site')} />
    <div className="doctors-admin-heading"><span>{localized(locale, 'Saytda', 'На сайте', 'On site')}: {doctors.length}</span><button className="admin-primary compact" onClick={() => setDialog(true)}><Plus size={17} />{localized(locale, 'Shifokor qo‘shish', 'Добавить врача', 'Add dentist')}</button></div>
    {error && <p className="admin-error" role="alert">{error}</p>}
    <div className="admin-doctor-list">{doctors.map((doctor) => { const localizedDoctor = locale === 'ru' ? doctor : { ...doctor, ...doctorText[locale][doctor.id] }; return <article className="admin-doctor-row" key={doctor.id}><div className="doctor-initials">{doctor.firstName.slice(0, 1)}{doctor.lastName.slice(0, 1)}</div><div className="admin-doctor-copy"><h2>{doctor.firstName} {doctor.lastName}</h2><p>{localizedDoctor.specialty} · {experienceLabel(doctor.experience, locale)}</p>{localizedDoctor.note && <small>{localizedDoctor.note}</small>}{confirm === doctor.id && <div className="delete-confirm"><span>{localized(locale, 'Saytdan o‘chirilsinmi:', 'Удалить с сайта?', 'Remove from the site?')} {doctor.firstName} {doctor.lastName}?</span><button onClick={() => setConfirm(null)}>{localized(locale, 'Bekor qilish', 'Отмена', 'Cancel')}</button><button className="danger-button" disabled={deleting === doctor.id} onClick={() => void remove(doctor)}>{deleting === doctor.id ? localized(locale, 'O‘chirilmoqda…', 'Удаляем…', 'Deleting…') : localized(locale, 'O‘chirishni tasdiqlash', 'Подтвердить удаление', 'Confirm removal')}</button></div>}</div><button className="delete-button" aria-label={`${localized(locale, 'O‘chirish', 'Удалить', 'Remove')} ${doctor.firstName} ${doctor.lastName}`} onClick={() => setConfirm(doctor.id)}><Trash2 size={17} /></button></article>; })}</div>
    {dialog && <dialog ref={dialogRef} className="doctor-dialog" onClose={() => setDialog(false)} onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) { dialogRef.current?.close(); setDialog(false); } }}><form onSubmit={add}><div className="dialog-title"><h2>{localized(locale, 'Yangi shifokor', 'Новый врач', 'New dentist')}</h2><button type="button" aria-label={localized(locale, 'Yopish', 'Закрыть', 'Close')} onClick={() => { dialogRef.current?.close(); setDialog(false); }}><X size={19} /></button></div>
      <label>{localized(locale, 'Ism', 'Имя', 'First name')}<input name="firstName" maxLength={50} required /></label><label>{localized(locale, 'Familiya', 'Фамилия', 'Last name')}<input name="lastName" maxLength={50} required /></label><label>{localized(locale, 'Mutaxassisligi', 'Специализация', 'Specialty')}<input name="specialty" minLength={2} maxLength={100} required /></label><label>{localized(locale, 'Tajriba, yil', 'Стаж, лет', 'Experience, years')}<input name="experience" type="number" min="0" max="70" step="1" required /></label><label>{localized(locale, 'Qisqa tavsif · ixtiyoriy', 'Краткое описание · необязательно', 'Short description · optional')}<textarea name="note" maxLength={240} rows={3} /></label><p>{localized(locale, 'Profil saytda surat o‘rnidagi namuna tasvir bilan chiqadi.', 'Профиль появится на сайте с заглушкой вместо фотографии.', 'The profile will appear on the site with a placeholder instead of a photo.')}</p>
      {error && <span className="admin-error" role="alert">{error}</span>}<div className="dialog-actions"><button type="button" onClick={() => { dialogRef.current?.close(); setDialog(false); }} disabled={busy}>{localized(locale, 'Bekor qilish', 'Отмена', 'Cancel')}</button><button className="admin-primary compact" disabled={busy}>{busy ? localized(locale, 'Qo‘shilmoqda…', 'Добавляем…', 'Adding…') : localized(locale, 'Shifokor qo‘shish', 'Добавить врача', 'Add dentist')}</button></div>
    </form></dialog>}
  </>;
}

export default AdminApp;
