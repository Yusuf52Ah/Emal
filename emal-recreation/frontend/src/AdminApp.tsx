import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, Inbox, List, LogOut, Plus, RefreshCw, Search, Stethoscope, Trash2, X } from 'lucide-react';

const API = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:3001').replace(/\/+$/, '');
type Tab = 'appointments' | 'prices' | 'doctors';
type Service = { id: string; name: string; price: number };
type Category = { id: string; name: string; title: string; services: Service[] };
type Doctor = { id: string; firstName: string; lastName: string; specialty: string; experience: number; note: string };
type Appointment = { id: string; name: string; phone: string; directionId: string; preferredDate: string; createdAt: string };
const categoryNames: Record<string, string> = { diagnostics: 'Диагностика', therapy: 'Лечение зубов', hygiene: 'Гигиена и профилактика', surgery: 'Хирургия', prosthetics: 'Протезирование', periodontics: 'Лечение дёсен', orthodontics: 'Ортодонтия' };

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
  const [username, setUsername] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>(tabFromUrl());
  const [checking, setChecking] = useState(true);
  useEffect(() => {
    document.title = 'ЭМАЛЬ — управление клиникой';
    void jsonFetch<{ username: string }>('/api/admin/session').then((data) => setUsername(data.username)).catch(() => setUsername(null)).finally(() => setChecking(false));
    const pop = () => setTab(tabFromUrl()); window.addEventListener('popstate', pop); return () => window.removeEventListener('popstate', pop);
  }, []);
  const chooseTab = (next: Tab) => { setTab(next); const url = new URL(window.location.href); url.searchParams.set('tab', next); window.history.pushState({}, '', url); };
  const logout = async () => { try { await jsonFetch('/api/admin/logout', { method: 'POST' }); } finally { setUsername(null); } };
  if (checking) return <div className="admin-loading">Загрузка…</div>;
  if (!username) return <Login onLogin={setUsername} />;
  return <div className="admin-shell">
    <aside className="admin-sidebar"><div className="admin-brand"><a className="admin-wordmark" href="/">эмаль<sup>+</sup></a><p>Управление клиникой</p></div>
      <AdminNav tab={tab} chooseTab={chooseTab} />
      <div className="admin-side-bottom"><a href="/" target="_blank" rel="noreferrer">Открыть сайт <ArrowUpRight size={16} /></a><button onClick={() => void logout()}>Выйти <LogOut size={16} /></button></div>
    </aside>
    <div className="admin-main"><div className="admin-mobile-head"><a className="admin-wordmark" href="/">эмаль<sup>+</sup></a><span>{username}</span><button aria-label="Выйти" onClick={() => void logout()}><LogOut size={17} /></button></div>
      <AdminNav tab={tab} chooseTab={chooseTab} mobile />
      <main className="admin-content">{tab === 'appointments' ? <Appointments /> : tab === 'prices' ? <Prices /> : <DoctorsAdmin />}</main>
    </div>
  </div>;
}

function AdminNav({ tab, chooseTab, mobile = false }: { tab: Tab; chooseTab: (tab: Tab) => void; mobile?: boolean }) {
  const items: Array<{ id: Tab; label: string; icon: typeof Inbox }> = [{ id: 'appointments', label: 'Заявки', icon: Inbox }, { id: 'prices', label: 'Цены', icon: List }, { id: 'doctors', label: 'Врачи', icon: Stethoscope }];
  return <nav className={`admin-nav${mobile ? ' mobile' : ''}`} aria-label="Разделы управления">{items.map(({ id, label, icon: Icon }) => <button key={id} className={tab === id ? 'selected' : ''} aria-current={tab === id ? 'page' : undefined} onClick={() => chooseTab(id)}><Icon size={18} strokeWidth={1.5} />{label}</button>)}</nav>;
}

function Login({ onLogin }: { onLogin: (username: string) => void }) {
  const [username, setUser] = useState(''); const [password, setPassword] = useState(''); const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setBusy(true); setError('');
    try { const data = await jsonFetch<{ username: string }>('/api/admin/login', { method: 'POST', body: JSON.stringify({ username, password }) }); onLogin(data.username); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Не удалось войти'); }
    finally { setBusy(false); }
  };
  return <main className="admin-login"><div className="admin-login-card"><a className="admin-wordmark" href="/">эмаль<sup>+</sup></a><h1>Управление клиникой</h1><p>Заявки, цены и команда — в одном месте.</p>
    <form onSubmit={submit}><label>Логин<input autoComplete="username" value={username} onChange={(event) => setUser(event.target.value)} disabled={busy} required /></label><label>Пароль<input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} disabled={busy} required /></label>{error && <div className="admin-error" role="alert">{error}</div>}<button className="admin-primary" disabled={busy}>{busy ? 'Входим…' : 'Войти'} {!busy && <ArrowUpRight size={18} />}</button></form>
    <small>Доступ только для сотрудников клиники</small>
  </div></main>;
}

function AdminHeading({ title, description }: { title: string; description: string }) { return <header className="admin-page-heading"><div><h1>{title}</h1><p>{description}</p></div><span>admin</span></header>; }

function Appointments() {
  const [search, setSearch] = useState(''); const [query, setQuery] = useState(''); const [page, setPage] = useState(1);
  const [items, setItems] = useState<Appointment[]>([]); const [total, setTotal] = useState(0); const [busy, setBusy] = useState(true); const [error, setError] = useState('');
  useEffect(() => { const timer = window.setTimeout(() => { setQuery(search.trim()); setPage(1); }, 300); return () => window.clearTimeout(timer); }, [search]);
  const load = useCallback(async () => { setBusy(true); setError(''); try { const data = await jsonFetch<{ items: Appointment[]; total: number }>(`/api/admin/appointments?page=${page}&search=${encodeURIComponent(query)}`); setItems(data.items); setTotal(data.total); } catch (cause) { setError(cause instanceof Error ? cause.message : 'Не удалось загрузить заявки'); } finally { setBusy(false); } }, [page, query]);
  useEffect(() => { void load(); }, [load]);
  const formatter = useMemo(() => new Intl.DateTimeFormat('ru-RU', { timeZone: 'Europe/Moscow', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }), []);
  return <><AdminHeading title="Заявки" description="Контакты пациентов и пожелания к визиту" />
    <div className="appointments-toolbar"><label className="admin-search"><Search size={18} /><input placeholder="Имя или телефон" value={search} onChange={(event) => setSearch(event.target.value)} /></label><span>Всего: {total}</span><button className="refresh-button" aria-label="Обновить заявки" onClick={() => void load()}><RefreshCw size={17} /></button></div>
    {error && <p className="admin-error" role="alert">{error}</p>}
    <div className="appointments-table-wrap"><table className="appointments-table"><thead><tr><th>Дата заявки</th><th>Пациент</th><th>Телефон</th><th>Направление</th><th>Пожелание по дате</th></tr></thead><tbody>{busy ? <tr><td colSpan={5} className="table-state">Загружаем заявки…</td></tr> : items.length === 0 ? <tr><td colSpan={5} className="table-state">{query ? 'По этому запросу ничего не найдено' : 'Пока нет заявок'}</td></tr> : items.map((item) => <tr key={item.id}><td>{formatter.format(new Date(item.createdAt))}</td><td>{item.name}</td><td><a href={`tel:${item.phone}`}>{item.phone}</a></td><td>{categoryNames[item.directionId] || item.directionId || 'Консультация'}</td><td>{item.preferredDate || 'Не указана'}</td></tr>)}</tbody></table></div>
    <div className="pagination"><span>{total ? `${(page - 1) * 20 + 1}–${Math.min(page * 20, total)} из ${total}` : '0 заявок'}</span><button disabled={page <= 1} onClick={() => setPage((value) => value - 1)} aria-label="Предыдущая страница"><ArrowLeft size={17} /></button><span>{page}</span><button disabled={page * 20 >= total} onClick={() => setPage((value) => value + 1)} aria-label="Следующая страница"><ArrowRight size={17} /></button></div>
  </>;
}

function Prices() {
  const [categories, setCategories] = useState<Category[]>([]); const [drafts, setDrafts] = useState<Record<string, string>>({}); const [saving, setSaving] = useState<string | null>(null); const [error, setError] = useState('');
  const load = useCallback(async () => { try { const data = await jsonFetch<{ categories: Category[] }>('/api/catalog'); setCategories(data.categories); setDrafts(Object.fromEntries(data.categories.flatMap((category) => category.services.map((service) => [service.id, String(service.price)])))); } catch (cause) { setError(cause instanceof Error ? cause.message : 'Не удалось загрузить цены'); } }, []);
  useEffect(() => { void load(); }, [load]);
  const save = async (service: Service) => { const raw = drafts[service.id] ?? ''; const price = Number(raw); if (!/^\d+$/.test(raw) || !Number.isInteger(price) || price < 0 || price > 10_000_000) { setError('Введите целую цену от 0 до 10 000 000 ₽'); return; } setSaving(service.id); setError(''); try { await jsonFetch(`/api/admin/services/${encodeURIComponent(service.id)}`, { method: 'PATCH', body: JSON.stringify({ price }) }); setCategories((current) => current.map((category) => ({ ...category, services: category.services.map((item) => item.id === service.id ? { ...item, price } : item) }))); if ('BroadcastChannel' in window) { const channel = new BroadcastChannel('emal-content'); channel.postMessage('updated'); channel.close(); } } catch (cause) { setError(cause instanceof Error ? cause.message : 'Не удалось сохранить цену'); } finally { setSaving(null); } };
  return <><AdminHeading title="Цены" description="Стоимость услуг, которая отображается на сайте" />{error && <p className="admin-error" role="alert">{error}</p>}
    <div className="price-groups">{categories.map((category) => <section className="price-group" key={category.id}><h2>{category.title}</h2>{category.services.map((service) => { const dirty = drafts[service.id] !== String(service.price); return <div className="price-row" key={service.id}><span>{service.name}</span><label className="price-input"><input type="number" min="0" max="10000000" step="1" value={drafts[service.id] ?? service.price} onChange={(event) => setDrafts((current) => ({ ...current, [service.id]: event.target.value }))} aria-label={`Цена: ${service.name}`} /><i>₽</i></label><button disabled={!dirty || saving === service.id} onClick={() => void save(service)}>{saving === service.id ? 'Сохраняем…' : dirty ? 'Сохранить' : <><Check size={15} /> Сохранить</>}</button></div>; })}</section>)}</div>
  </>;
}

function DoctorsAdmin() {
  const [doctors, setDoctors] = useState<Doctor[]>([]); const [error, setError] = useState(''); const [dialog, setDialog] = useState(false); const [busy, setBusy] = useState(false); const [deleting, setDeleting] = useState<string | null>(null); const [confirm, setConfirm] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const load = useCallback(async () => { setError(''); try { const data = await jsonFetch<{ items: Doctor[] }>('/api/admin/doctors'); setDoctors(data.items); } catch (cause) { setError(cause instanceof Error ? cause.message : 'Не удалось загрузить врачей'); } }, []);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => { if (dialog && dialogRef.current && !dialogRef.current.open) dialogRef.current.showModal(); }, [dialog]);
  const broadcast = () => { if ('BroadcastChannel' in window) { const channel = new BroadcastChannel('emal-content'); channel.postMessage('updated'); channel.close(); } };
  const add = async (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); const data = new FormData(event.currentTarget); setBusy(true); setError(''); try { await jsonFetch('/api/admin/doctors', { method: 'POST', body: JSON.stringify({ firstName: data.get('firstName'), lastName: data.get('lastName'), specialty: data.get('specialty'), experience: Number(data.get('experience')), note: data.get('note') }) }); setDialog(false); await load(); broadcast(); } catch (cause) { setError(cause instanceof Error ? cause.message : 'Не удалось добавить врача'); } finally { setBusy(false); } };
  const remove = async (doctor: Doctor) => { setDeleting(doctor.id); setError(''); try { await jsonFetch(`/api/admin/doctors/${encodeURIComponent(doctor.id)}`, { method: 'DELETE' }); setConfirm(null); await load(); broadcast(); } catch (cause) { setError(cause instanceof Error ? cause.message : 'Не удалось удалить врача'); } finally { setDeleting(null); } };
  return <><AdminHeading title="Врачи" description="Команда клиники на публичной странице" />
    <div className="doctors-admin-heading"><span>На сайте: {doctors.length}</span><button className="admin-primary compact" onClick={() => setDialog(true)}><Plus size={17} />Добавить врача</button></div>
    {error && <p className="admin-error" role="alert">{error}</p>}
    <div className="admin-doctor-list">{doctors.map((doctor) => <article className="admin-doctor-row" key={doctor.id}><div className="doctor-initials">{doctor.firstName.slice(0, 1)}{doctor.lastName.slice(0, 1)}</div><div className="admin-doctor-copy"><h2>{doctor.firstName} {doctor.lastName}</h2><p>{doctor.specialty} · стаж {doctor.experience} лет</p>{doctor.note && <small>{doctor.note}</small>}{confirm === doctor.id && <div className="delete-confirm"><span>Удалить {doctor.firstName} {doctor.lastName} с сайта?</span><button onClick={() => setConfirm(null)}>Отмена</button><button className="danger-button" disabled={deleting === doctor.id} onClick={() => void remove(doctor)}>{deleting === doctor.id ? 'Удаляем…' : 'Подтвердить удаление'}</button></div>}</div><button className="delete-button" aria-label={`Удалить ${doctor.firstName} ${doctor.lastName}`} onClick={() => setConfirm(doctor.id)}><Trash2 size={17} /></button></article>)}</div>
    {dialog && <dialog ref={dialogRef} className="doctor-dialog" onClose={() => setDialog(false)} onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) { dialogRef.current?.close(); setDialog(false); } }}><form onSubmit={add}><div className="dialog-title"><h2>Новый врач</h2><button type="button" aria-label="Закрыть" onClick={() => { dialogRef.current?.close(); setDialog(false); }}><X size={19} /></button></div>
      <label>Имя<input name="firstName" maxLength={50} required /></label><label>Фамилия<input name="lastName" maxLength={50} required /></label><label>Специализация<input name="specialty" minLength={2} maxLength={100} required /></label><label>Стаж, лет<input name="experience" type="number" min="0" max="70" step="1" required /></label><label>Краткое описание · необязательно<textarea name="note" maxLength={240} rows={3} /></label><p>Профиль появится на сайте с заглушкой вместо фотографии.</p>
      {error && <span className="admin-error" role="alert">{error}</span>}<div className="dialog-actions"><button type="button" onClick={() => { dialogRef.current?.close(); setDialog(false); }} disabled={busy}>Отмена</button><button className="admin-primary compact" disabled={busy}>{busy ? 'Добавляем…' : 'Добавить врача'}</button></div>
    </form></dialog>}
  </>;
}

export default AdminApp;
