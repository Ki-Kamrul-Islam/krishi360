import { Navigate, Route, Routes } from 'react-router-dom';
import { ALL_ITEMS } from './nav';
import { AppLayout } from '../components/layout/AppLayout';
import { Skeleton } from '../components/ui';
import { EmptyState } from '../components/ui/Misc';
import { useFarm } from '../features/farm/FarmProvider';
import FarmSetupPage from '../features/farm/FarmSetupPage';
import DashboardPage from '../features/dashboard/DashboardPage';
import ModulePlaceholder from '../features/placeholder/ModulePlaceholder';
import LandsPage from '../features/land/LandsPage';
import LandDetailPage from '../features/land/LandDetailPage';
import CropsPage from '../features/crops/CropsPage';
import CropDetailPage from '../features/crops/CropDetailPage';
import MaterialsPage from '../features/materials/MaterialsPage';
import IrrigationPage from '../features/irrigation/IrrigationPage';
import SoilPage from '../features/soil/SoilPage';
import LanguagePage from '../features/settings/LanguagePage';
import ThemePage from '../features/settings/ThemePage';
import FarmSettingsPage from '../features/settings/FarmSettingsPage';
import { useI18n } from '../i18n/I18nProvider';

// Pages that are actually built. Everything else in nav shows an honest placeholder.
const IMPLEMENTED = {
  '/dashboard': DashboardPage,
  '/land': LandsPage,
  '/crops': CropsPage,
  '/seeds': () => <MaterialsPage kind="seed" />,
  '/fertilizers': () => <MaterialsPage kind="fertilizer" />,
  '/pesticides': () => <MaterialsPage kind="pesticide" />,
  '/irrigation': IrrigationPage,
  '/soil': SoilPage,
  '/settings/language': LanguagePage,
  '/settings/theme': ThemePage,
  '/settings/farm': FarmSettingsPage,
};

function FarmGate({ children }) {
  const { loading, farm } = useFarm();
  if (loading) {
    return (
      <div className="space-y-3 p-6">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }
  if (!farm) return <FarmSetupPage />;
  return children;
}

function NotFound() {
  const { t } = useI18n();
  return <EmptyState title={t('notfound.title')} />;
}

export default function App() {
  return (
    <FarmGate>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          {ALL_ITEMS.map((item) => {
            const Page = IMPLEMENTED[item.path] || ModulePlaceholder;
            return <Route key={item.path} path={item.path.slice(1)} element={<Page />} />;
          })}
          <Route path="land/:id" element={<LandDetailPage />} />
          <Route path="crops/:id" element={<CropDetailPage />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </FarmGate>
  );
}
