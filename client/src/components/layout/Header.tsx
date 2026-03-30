import { useConnectionStore } from '../../stores/connectionStore';
import { Button } from '../common/Button';
import { Wifi, WifiOff, LogOut, Mail } from 'lucide-react';

export function Header() {
  const { email, isConnected, disconnect } = useConnectionStore();

  return (
    <header className="h-14 flex items-center justify-between px-6 border-b border-border bg-bg-secondary flex-shrink-0">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center">
            <Mail className="w-4 h-4 text-white" />
          </div>
          <span className="text-base font-semibold text-text-primary hidden sm:block">Email Cleaner 1000</span>
        </div>
      </div>
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2 text-sm">
          {isConnected ? (
            <>
              <span className="relative flex h-2.5 w-2.5"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--color-success)] opacity-75" /><span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[var(--color-success)]" /></span>
              <span className="text-text-secondary hidden sm:block">{email}</span>
            </>
          ) : (
            <><WifiOff className="w-4 h-4 text-[var(--color-error)]" /><span className="text-text-secondary">Disconnected</span></>
          )}
        </div>
        {isConnected && (
          <Button variant="ghost" size="sm" icon={<LogOut className="w-4 h-4" />} onClick={disconnect}>
            Disconnect
          </Button>
        )}
      </div>
    </header>
  );
}
