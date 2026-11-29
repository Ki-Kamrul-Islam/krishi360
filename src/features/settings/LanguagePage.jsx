import { Check } from 'lucide-react';
import { Card, PageHeader } from '../../components/ui';
import { useI18n } from '../../i18n/I18nProvider';

const LANGS = [
  { code: 'bn', label: 'বাংলা' },
  { code: 'en', label: 'English' },
];

export default function LanguagePage() {
  const { t, lang, setLang } = useI18n();
  return (
    <div className="max-w-xl">
      <PageHeader title={t('lang.title')} description={t('lang.desc')} />
      <Card>
        <div className="grid gap-3 sm:grid-cols-2">
          {LANGS.map((l) => (
            <button
              key={l.code}
              onClick={() => setLang(l.code)}
              aria-pressed={lang === l.code}
              className={`flex items-center justify-between rounded-xl border px-4 py-4 text-left text-base font-medium ${
                lang === l.code ? 'border-primary bg-primary/10' : 'border-line hover:bg-surface'
              }`}
            >
              {l.label}
              {lang === l.code && <Check size={18} className="text-primary" />}
            </button>
          ))}
        </div>
      </Card>
    </div>
  );
}
