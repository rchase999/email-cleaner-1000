import { useUIStore } from '../../stores/uiStore';
import { useEmailStore } from '../../stores/emailStore';
import type { ViewType } from '@shared/types';
import {
  Radar, BarChart3, Filter, Zap, BellOff, ListChecks, Settings, History,
} from 'lucide-react';

const navItems: { key: ViewType; label: string; icon: React.ElementType }[] = [
  { key: 'scan', label: 'Scan', icon: Radar },
  { key: 'dashboard', label: 'Dashboard', icon: BarChart3 },
  { key: 'filter', label: 'Filter', icon: Filter },
  { key: 'actions', label: 'Actions', icon: Zap },
  { key: 'unsubscribe', label: 'Unsubscribe', icon: BellOff },
  { key: 'rules', label: 'Rules', icon: ListChecks },
  { key: 'settings', label: 'Settings', icon: Settings },
  { key: 'history', label: 'History', icon: History },
];

export function Sidebar() {
  const { activeView, setActiveView } = useUIStore();
  const totalEmails = useEmailStore((s) => s.totalEmails);

  return (
    <aside className="w-56 flex-shrink-0 bg-bg-secondary border-r border-border flex flex-col">
      <nav className="flex-1 py-3 px-2 space-y-0.5" aria-label="Main navigation">
        {navItems.map(({ key, label, icon: Icon }) => {
          const isActive = activeView === key;
          return (
            <button
              key={key}
              onClick={() => setActiveView(key)}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-accent/10 text-accent'
                  : 'text-text-secondary hover:text-text-primary hover:bg-bg-hover'
              }`}
            >
              <Icon className="w-[18px] h-[18px] flex-shrink-0" />
              <span>{label}</span>
              {key === 'dashboard' && totalEmails > 0 && (
                <span className="ml-auto text-xs text-text-tertiary">{totalEmails.toLocaleString()}</span>
              )}
            </button>
          );
        })}
      </nav>
      <div className="px-4 py-3 border-t border-border">
        <p className="text-xs text-text-tertiary">v1.0.0</p>
      </div>
    </aside>
  );
}
