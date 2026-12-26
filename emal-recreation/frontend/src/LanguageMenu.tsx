import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { localized, useLocaleControls, type Locale } from './i18n';

const languages: Array<{ code: Locale; label: string }> = [
  { code: 'uz', label: 'O‘zbekcha' },
  { code: 'ru', label: 'Русский' },
  { code: 'en', label: 'English' },
];

export default function LanguageMenu({ variant = 'public' }: { variant?: 'public' | 'admin' }) {
  const { locale, setLocale } = useLocaleControls();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const selected = languages.find((language) => language.code === locale) ?? { code: 'uz' as Locale, label: 'O‘zbekcha' };

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setOpen(false); trigger.current?.focus(); }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const label = localized(locale, 'Tilni tanlang', 'Выберите язык', 'Choose language');
  return <div className={`language-menu language-menu-${variant}`} ref={root}>
    <button ref={trigger} type="button" className="language-trigger" aria-label={`${label}: ${selected.label}`} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
      <span>{selected.label}</span><ChevronDown size={15} strokeWidth={1.7} className={open ? 'language-chevron open' : 'language-chevron'} />
    </button>
    {open && <div className="language-options" role="menu" aria-label={label}>{languages.map((language) => <button key={language.code} type="button" role="menuitemradio" aria-checked={locale === language.code} className={locale === language.code ? 'language-option selected' : 'language-option'} onClick={() => { setLocale(language.code); setOpen(false); trigger.current?.focus(); }}>
      <span>{language.label}</span>{locale === language.code && <Check size={16} strokeWidth={2} />}
    </button>)}</div>}
  </div>;
}
