import { useState, useEffect, useRef } from 'react';
import { useConnectionStore } from '../../stores/connectionStore';
import { useEmailStore } from '../../stores/emailStore';
import { useUIStore } from '../../stores/uiStore';
import { api } from '../../api';
import { Button } from '../common/Button';
import { Card } from '../common/Card';
import { ProgressBar } from '../common/ProgressBar';
import { Spinner } from '../common/Spinner';
import { Badge } from '../common/Badge';
import type { FolderInfo } from '@shared/types';
import { Radar, FolderOpen, CheckSquare, Square, RefreshCw } from 'lucide-react';

export function ScanPage() {
  const sessionId = useConnectionStore((s) => s.sessionId);
  const { folders, setFolders, selectedFolders, setSelectedFolders, scanStatus, setScanStatus, scanProgress, setScanProgress, setAnalytics, addEmailBatch, clearAll } = useEmailStore();
  const setActiveView = useUIStore((s) => s.setActiveView);
  const [loading, setLoading] = useState(false);
  const [scannedFolders, setScannedFolders] = useState<{ folder: string; emailCount: number; duration: number; status: 'scanning' | 'done' | 'error' }[]>([]);
  const eventSourceRef = useRef<EventSource | null>(null);

  useEffect(() => {
    if (folders.length === 0 && sessionId) loadFolders();
  }, [sessionId]);

  useEffect(() => {
    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
      }
    };
  }, []);

  async function loadFolders() {
    setLoading(true);
    try {
      const data = await api.get<any>('/folders', sessionId!);
      const flat = flattenFolders(data.folders);
      setFolders(flat);
      const defaults = flat.filter((f: FolderInfo) => f.type !== 'trash' && f.type !== 'spam').map((f: FolderInfo) => f.path);
      setSelectedFolders(defaults);
    } catch (err: any) {
      console.error('Failed to load folders:', err);
    } finally {
      setLoading(false);
    }
  }

  function flattenFolders(folders: FolderInfo[]): FolderInfo[] {
    const result: FolderInfo[] = [];
    for (const f of folders) { result.push(f); if (f.children) result.push(...flattenFolders(f.children)); }
    return result;
  }

  function toggleFolder(path: string) {
    setSelectedFolders(
      selectedFolders.includes(path)
        ? selectedFolders.filter((p) => p !== path)
        : [...selectedFolders, path]
    );
  }

  async function startScan() {
    if (!sessionId || selectedFolders.length === 0) return;
    clearAll();
    setFolders(folders);
    setSelectedFolders(selectedFolders);
    setScanStatus('running');
    setScannedFolders([]);

    try {
      await api.post<any>('/scan', { folders: selectedFolders }, sessionId);

      // Close any previous EventSource before opening a new one
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
      }

      const es = new EventSource(`/api/scan/progress?sessionId=${sessionId}`);
      eventSourceRef.current = es;
      let sseErrorCount = 0;

      es.addEventListener('scan_progress', (e) => {
        try { setScanProgress(JSON.parse(e.data)); sseErrorCount = 0; } catch {}
      });

      es.addEventListener('scan_folder_started', (e) => {
        try {
          const d = JSON.parse(e.data);
          setScannedFolders(prev => [...prev.filter(f => f.status !== 'scanning'), { folder: d.folder, emailCount: 0, duration: 0, status: 'scanning' }]);
        } catch {}
      });

      es.addEventListener('scan_folder_complete', (e) => {
        try {
          const d = JSON.parse(e.data);
          setScannedFolders(prev => prev.map(f => f.folder === d.folder ? { ...f, emailCount: d.emailCount, duration: d.duration, status: 'done' as const } : f));
        } catch {}
      });

      es.addEventListener('scan_complete', (e) => {
        try {
          const d = JSON.parse(e.data);
          setScanStatus('complete');
          if (d.analytics) setAnalytics(d.analytics);
        } catch {}
        es.close();
        eventSourceRef.current = null;
      });

      es.addEventListener('scan_error', (e) => {
        try {
          const d = JSON.parse(e.data);
          if (d.folder) {
            setScannedFolders(prev => prev.map(f => f.folder === d.folder ? { ...f, status: 'error' as const } : f));
          }
        } catch {}
      });

      es.onerror = () => {
        sseErrorCount++;
        // Close if scan is no longer running or if we've had too many consecutive errors
        if (useEmailStore.getState().scanStatus !== 'running' || sseErrorCount > 5) {
          es.close();
          eventSourceRef.current = null;
          if (sseErrorCount > 5 && useEmailStore.getState().scanStatus === 'running') {
            setScanStatus('error');
          }
        }
      };
    } catch (err) {
      setScanStatus('error');
    }
  }

  const totalSelected = folders.filter((f) => selectedFolders.includes(f.path)).reduce((s, f) => s + f.totalMessages, 0);

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Scan Mailbox</h1>
          <p className="text-sm text-text-secondary mt-1">Select folders to scan and analyze your email.</p>
        </div>
        <Button variant="ghost" size="sm" icon={<RefreshCw className="w-4 h-4" />} onClick={loadFolders} disabled={loading}>
          Refresh
        </Button>
      </div>

      {loading ? (
        <Card className="flex items-center justify-center py-12"><Spinner size="lg" /></Card>
      ) : (
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-text-primary flex items-center gap-2">
              <FolderOpen className="w-5 h-5 text-accent" /> Folders
            </h2>
            <div className="flex gap-2">
              <Button variant="ghost" size="sm" onClick={() => setSelectedFolders(folders.map((f) => f.path))}>Select All</Button>
              <Button variant="ghost" size="sm" onClick={() => setSelectedFolders([])}>Deselect All</Button>
            </div>
          </div>
          <div className="space-y-1 max-h-64 overflow-y-auto">
            {folders.map((f) => (
              <label key={f.path} className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-bg-hover cursor-pointer transition-colors">
                <button type="button" onClick={() => toggleFolder(f.path)} className="text-accent">
                  {selectedFolders.includes(f.path) ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4 text-text-tertiary" />}
                </button>
                <span className="text-sm text-text-primary flex-1">{f.displayName}</span>
                <Badge variant={f.type === 'inbox' ? 'info' : 'default'}>{f.type}</Badge>
                <span className="text-xs text-text-tertiary">{f.totalMessages.toLocaleString()} emails</span>
              </label>
            ))}
          </div>
          <div className="mt-4 pt-4 border-t border-border flex items-center justify-between">
            <p className="text-sm text-text-secondary">
              Selected: <span className="text-text-primary font-medium">{selectedFolders.length} folders</span>, <span className="text-text-primary font-medium">{totalSelected.toLocaleString()} emails</span>
            </p>
            <Button onClick={startScan} disabled={scanStatus === 'running' || selectedFolders.length === 0} loading={scanStatus === 'running'} icon={<Radar className="w-4 h-4" />}>
              {scanStatus === 'running' ? 'Scanning...' : 'Start Scan'}
            </Button>
          </div>
        </Card>
      )}

      {scanStatus === 'running' && (
        <Card>
          <h2 className="text-base font-semibold text-text-primary mb-3">Scan Progress</h2>
          {scanProgress && (
            <>
              <ProgressBar value={scanProgress.percentComplete} size="lg" showLabel animated label={`${Math.round(scanProgress.percentComplete)}% — ${scanProgress.totalProcessed.toLocaleString()} emails scanned`} />
              <div className="mt-3 grid grid-cols-3 gap-4 text-center">
                <div><p className="text-lg font-semibold text-text-primary">{scanProgress.totalProcessed.toLocaleString()}</p><p className="text-xs text-text-tertiary">Processed</p></div>
                <div><p className="text-lg font-semibold text-text-primary">{scanProgress.foldersCompleted}/{scanProgress.totalFolders}</p><p className="text-xs text-text-tertiary">Folders</p></div>
                <div><p className="text-lg font-semibold text-text-primary">{scanProgress.throughput > 0 ? `${Math.round(scanProgress.throughput)}/s` : '—'}</p><p className="text-xs text-text-tertiary">Speed</p></div>
              </div>
            </>
          )}
          {/* Folder-by-folder progress */}
          {scannedFolders.length > 0 && (
            <div className="mt-4 space-y-1 max-h-48 overflow-y-auto">
              {scannedFolders.map((f) => (
                <div key={f.folder} className="flex items-center gap-2 px-2 py-1.5 rounded text-sm">
                  {f.status === 'scanning' && <Spinner size="sm" />}
                  {f.status === 'done' && <CheckSquare className="w-4 h-4 text-[var(--color-success)]" />}
                  {f.status === 'error' && <span className="w-4 h-4 text-[var(--color-error)]">!</span>}
                  <span className={`flex-1 ${f.status === 'scanning' ? 'text-accent font-medium' : 'text-text-secondary'}`}>{f.folder}</span>
                  <span className="text-xs text-text-tertiary">
                    {f.status === 'scanning' ? 'scanning...' : f.status === 'error' ? 'error' : `${f.emailCount.toLocaleString()} emails`}
                  </span>
                  {f.status === 'done' && f.duration > 0 && (
                    <span className="text-xs text-text-tertiary">{(f.duration / 1000).toFixed(1)}s</span>
                  )}
                </div>
              ))}
            </div>
          )}
          {!scanProgress && scannedFolders.length === 0 && (
            <div className="flex items-center gap-2 justify-center py-4 text-text-secondary">
              <Spinner size="sm" /> Initializing scan...
            </div>
          )}
        </Card>
      )}

      {scanStatus === 'complete' && (
        <Card className="text-center">
          <div className="py-4">
            <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-[var(--color-success-bg)] flex items-center justify-center">
              <CheckSquare className="w-6 h-6 text-[var(--color-success)]" />
            </div>
            <h2 className="text-lg font-semibold text-text-primary">Scan Complete!</h2>
            <p className="text-sm text-text-secondary mt-1">Your mailbox has been analyzed. View the dashboard for insights.</p>
            <div className="mt-4">
              <Button onClick={() => setActiveView('dashboard')}>View Dashboard</Button>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
