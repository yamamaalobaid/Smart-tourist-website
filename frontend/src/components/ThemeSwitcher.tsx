import { useEffect, useState } from 'react';
import { Check, Palette, Sparkles } from 'lucide-react';
import { useI18n } from '../services/i18n';

type ThemeName = 'damascus' | 'emerald' | 'royal' | 'terracotta';

const themes: Array<{ id: ThemeName; labelKey: string; descriptionKey: string; colors: string[] }> = [
  { id: 'damascus', labelKey: 'damascus_theme', descriptionKey: 'damascus_theme_desc', colors: ['#d4af37', '#239b97', '#070b11'] },
  { id: 'emerald', labelKey: 'emerald_theme', descriptionKey: 'emerald_theme_desc', colors: ['#55c58a', '#d5b875', '#07120f'] },
  { id: 'royal', labelKey: 'royal_theme', descriptionKey: 'royal_theme_desc', colors: ['#a78bfa', '#5b8cff', '#080a18'] },
  { id: 'terracotta', labelKey: 'terracotta_theme', descriptionKey: 'terracotta_theme_desc', colors: ['#e58b67', '#b5c77a', '#17100d'] },
];

const STORAGE_KEY = 'damascus-theme';

export default function ThemeSwitcher() {
  const [open, setOpen] = useState(false);
  const [theme, setTheme] = useState<ThemeName>('damascus');
  const { t } = useI18n();

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY) as ThemeName | null;
    const selected = themes.some((item) => item.id === saved) ? saved! : 'damascus';
    setTheme(selected);
    document.documentElement.dataset.theme = selected;
  }, []);

  const selectTheme = (nextTheme: ThemeName) => {
    setTheme(nextTheme);
    document.documentElement.dataset.theme = nextTheme;
    localStorage.setItem(STORAGE_KEY, nextTheme);
  };

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((value) => !value)}
        className="icon-action"
        title={t('change_theme')}
        aria-label={t('change_theme')}
      >
        <Palette size={18} />
      </button>
      {open && (
        <>
          <button className="fixed inset-0 z-40 cursor-default" aria-label="إغلاق" onClick={() => setOpen(false)} />
          <div className="theme-picker-panel absolute left-0 top-full z-50 mt-3 w-72 rounded-2xl border border-white/10 p-3 shadow-2xl">
            <div className="mb-3 flex items-center gap-2 border-b border-white/10 px-2 pb-3">
              <Sparkles size={16} className="text-accent" />
              <div>
                <p className="text-sm font-bold text-white">{t('theme_title')}</p>
                <p className="text-[11px] text-gray-500">{t('theme_hint')}</p>
              </div>
            </div>
            <div className="space-y-1">
              {themes.map((item) => (
                <button
                  key={item.id}
                  onClick={() => selectTheme(item.id)}
                  className={`flex w-full items-center gap-3 rounded-xl p-3 text-right transition ${
                    theme === item.id ? 'bg-accent/10' : 'hover:bg-white/5'
                  }`}
                >
                  <span className="flex shrink-0 gap-1">
                    {item.colors.map((color) => <span key={color} className="h-4 w-4 rounded-full border border-white/20" style={{ backgroundColor: color }} />)}
                  </span>
                  <span className="flex-1">
                    <span className={`block text-sm font-bold ${theme === item.id ? 'text-accent' : 'text-gray-200'}`}>{t(item.labelKey)}</span>
                    <span className="block text-[11px] text-gray-500">{t(item.descriptionKey)}</span>
                  </span>
                  {theme === item.id && <Check size={17} className="text-accent" />}
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
