import React from 'react';
import { AquaGuardProvider, useAquaGuard } from './context/AquaGuardContext';
import { AppShell } from './components/layout/AppShell';
import { HomePage } from './pages/HomePage';
import { SensorMonitoringPage } from './pages/SensorMonitoringPage';
import { ManualWaterTestingPage } from './pages/ManualWaterTestingPage';
import { PondHealthPage } from './pages/PondHealthPage';
import { AlertCallsPage } from './pages/others/AlertCallsPage';
import { AlertHistoryPage } from './pages/others/AlertHistoryPage';
import { PondManagementPage } from './pages/others/PondManagementPage';
import { MLPredictionsPage } from './pages/others/MLPredictionsPage';
import { SettingsPage } from './pages/others/SettingsPage';
import { RangeConfigurationPage } from './pages/others/RangeConfigurationPage';

const PageRouter: React.FC = () => {
  const { currentPage } = useAquaGuard();

  switch (currentPage) {
    case 'home':
      return <HomePage />;
    case 'sensor-monitoring':
      return <SensorMonitoringPage />;
    case 'manual-testing':
      return <ManualWaterTestingPage />;
    case 'pond-health':
      return <PondHealthPage />;
    case 'alert-calls':
      return <AlertCallsPage />;
    case 'alert-history':
      return <AlertHistoryPage />;
    case 'pond-management':
      return <PondManagementPage />;
    case 'ml-predictions':
      return <MLPredictionsPage />;
    case 'settings':
      return <SettingsPage />;
    case 'range-configuration':
      return <RangeConfigurationPage />;
    default:
      return <HomePage />;
  }
};

export default function App() {
  return (
    <AquaGuardProvider>
      <AppShell>
        <PageRouter />
      </AppShell>
    </AquaGuardProvider>
  );
}
