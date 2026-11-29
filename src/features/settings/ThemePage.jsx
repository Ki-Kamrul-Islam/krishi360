import { Check } from 'lucide-react';
import { Button, Card, PageHeader } from '../../components/ui';
import { useI18n } from '../../i18n/I18nProvider';
import { useTheme } from '../../theme/ThemeProvider';
import { COLOR_KEYS, PRESETS } from '../../theme/themes';

const MODES = ['light', 'dark', 'system'];

export default function ThemePage() {
  const { t } = useI18n();
  const { preset, mode, palette, setPreset, setMode, setCustomColor, resetTheme } = useTheme();

  return (
    <div className="max-w-3xl space-y-5">
      <PageHeader
        title={t('theme.title')}
        actions={
          <Button variant="outline" onClick={resetTheme}>
            {t('common.reset')}
          </Button>
        }
      />

      <Card title={t('theme.presets')}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Object.entries(PRESETS).map(([key, p]) => (
            <button
              key={key}
              onClick={() => setPreset(key)}
              aria-pressed={preset === key}
              className={`rounded-xl border p-3 text-left ${preset === key ? 'border-primary bg-primary/10' : 'border-line hover:bg-surface'}`}
            >
              <div className="mb-2 flex gap-1">
                {[p.sidebar, p.primary, p.secondary, p.accent].map((c) => (
                  <span key={c} className="h-5 w-5 rounded-full border border-line" style={{ background: c }} />
                ))}
              </div>
              <span className="flex items-center justify-between text-sm font-medium">
                {t(`theme.preset.${key}`)}
                {preset === key && <Check size={16} className="text-primary" />}
              </span>
            </button>
          ))}
        </div>
      </Card>

      <Card title={t('theme.mode')}>
        <div className="flex flex-wrap gap-2">
          {MODES.map((m) => (
            <Button key={m} variant={mode === m ? 'primary' : 'outline'} onClick={() => setMode(m)} aria-pressed={mode === m}>
              {t(`theme.mode.${m}`)}
            </Button>
          ))}
        </div>
      </Card>

      <Card title={t('theme.custom')}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {COLOR_KEYS.map((k) => (
            <label key={k} className="flex items-center gap-3 rounded-lg border border-line p-2 text-sm">
              <input
                type="color"
                value={palette[k]}
                onChange={(e) => setCustomColor(k, e.target.value)}
                className="h-8 w-8 shrink-0 rounded"
              />
              {t(`theme.color.${k}`)}
            </label>
          ))}
        </div>
      </Card>

      <Card title={t('theme.preview')}>
        <p className="mb-3 text-sm">{t('theme.previewText')}</p>
        <div className="flex flex-wrap gap-2">
          <Button>{t('theme.previewButton')}</Button>
          <Button variant="secondary">{t('theme.previewButton')}</Button>
          <Button variant="outline">{t('theme.previewButton')}</Button>
        </div>
      </Card>
    </div>
  );
}
