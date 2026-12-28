import { useI18n } from '../services/i18n';

export default function Loading() {
  const { t } = useI18n();
  return (
    <div className="mx-auto grid min-h-[50vh] max-w-6xl gap-6 px-4 py-10 md:grid-cols-3" role="status" aria-label={t('loading_experience')}>
      {[1, 2, 3].map((item) => (
        <div key={item} className="glass-panel overflow-hidden animate-pulse">
          <div className="h-48 bg-white/10" />
          <div className="space-y-4 p-5">
            <div className="h-5 w-3/4 rounded bg-white/10" />
            <div className="h-3 w-full rounded bg-white/10" />
            <div className="h-3 w-5/6 rounded bg-white/10" />
            <div className="h-10 rounded-xl bg-white/10" />
          </div>
        </div>
      ))}
      <p className="sr-only">{t('loading_experience')}</p>
    </div>
  );
}
