import { useEffect } from 'react';
import { useConnectionStore } from './stores/connectionStore';
import { useSettingsStore } from './stores/settingsStore';
import { useUIStore } from './stores/uiStore';
import { LoginPage } from './components/auth/LoginPage';
import { AppLayout } from './components/layout/AppLayout';
import { ScanPage } from './components/scan/ScanPage';
import { DashboardPage } from './components/dashboard/DashboardPage';
import { FilterPage } from './components/filter/FilterPage';
import { ActionPage } from './components/actions/ActionPage';
import { UnsubscribePage } from './components/unsubscribe/UnsubscribePage';
import { RulesPage } from './components/rules/RulesPage';
import { SettingsPage } from './components/settings/SettingsPage';
import { Toaster } from 'react-hot-toast';

export default function App() {
  const isConnected = useConnectionStore((s) => s.isConnected);
  const activeView = useUIStore((s) => s.activeView);
  const theme = useSettingsStore((s) => s.settings.appearance.theme);
  const accentColor = useSettingsStore((s) => s.settings.appearance.accentColor);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') { root.classList.add('dark'); root.classList.remove('light'); }
    else if (theme === 'light') { root.classList.remove('dark'); root.classList.add('light'); }
    else {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      root.classList.toggle('dark', prefersDark);
      root.classList.toggle('light', !prefersDark);
    }
    root.setAttribute('data-accent', accentColor);
  }, [theme, accentColor]);

  if (!isConnected) return <><LoginPage /><Toaster position="bottom-right" /></>;

  return (
    <>
      <AppLayout>
        {activeView === 'scan' && <ScanPage />}
        {activeView === 'dashboard' && <DashboardPage />}
        {activeView === 'filter' && <FilterPage />}
        {activeView === 'actions' && <ActionPage />}
        {activeView === 'unsubscribe' && <UnsubscribePage />}
        {activeView === 'rules' && <RulesPage />}
        {activeView === 'settings' && <SettingsPage />}
      </AppLayout>
      <Toaster position="bottom-right" toastOptions={{
        style: { background: 'var(--color-bg-elevated)', color: 'var(--color-text-primary)', border: '1px solid var(--color-border-default)' },
      }} />
    </>
  );
}
