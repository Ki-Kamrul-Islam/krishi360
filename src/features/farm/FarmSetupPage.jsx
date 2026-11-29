import { useState } from 'react';
import { Sprout } from 'lucide-react';
import { Button, Card, Input } from '../../components/ui';
import { useI18n } from '../../i18n/I18nProvider';
import { useFarm } from './FarmProvider';

export default function FarmSetupPage() {
  const { t, lang, setLang } = useI18n();
  const { createFarm } = useFarm();
  const [form, setForm] = useState({ name: '', ownerName: '', district: '', upazila: '', village: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    if (!form.name.trim()) {
      setError(t('common.required'));
      return;
    }
    setBusy(true);
    try {
      await createFarm({ ...form, name: form.name.trim() });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2 text-primary">
            <Sprout size={26} />
            <span className="text-xl font-semibold">{t('app.name')}</span>
          </div>
          <button
            className="h-8 rounded-lg border border-line px-2 text-xs font-semibold hover:bg-surface"
            onClick={() => setLang(lang === 'bn' ? 'en' : 'bn')}
          >
            {lang === 'bn' ? 'EN' : 'বাং'}
          </button>
        </div>
        <h1 className="text-lg font-semibold">{t('farmSetup.title')}</h1>
        <p className="mb-4 mt-1 text-sm text-muted">{t('farmSetup.subtitle')}</p>
        <form onSubmit={submit} className="space-y-3" noValidate>
          <Input label={t('farmSetup.name')} value={form.name} onChange={set('name')} error={error} autoFocus />
          <Input label={t('farmSetup.owner')} value={form.ownerName} onChange={set('ownerName')} />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Input label={t('farmSetup.district')} value={form.district} onChange={set('district')} />
            <Input label={t('farmSetup.upazila')} value={form.upazila} onChange={set('upazila')} />
            <Input label={t('farmSetup.village')} value={form.village} onChange={set('village')} />
          </div>
          <Button type="submit" className="w-full" disabled={busy}>
            {t('farmSetup.create')}
          </Button>
        </form>
      </Card>
    </div>
  );
}
