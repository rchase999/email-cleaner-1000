import { useState, useEffect } from 'react';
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

  useEffect(() => {
    if (folders.length === 0 && sessionId) loadFolders();
  }, [sessionId]);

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

    try {
      await api.post<any>('/scan', { folders: selectedFolders }, sessionId);

      const es = new EventSource(`/api/scan/progress?sessionId=${sessionId}`);

      es.addEventListener('scan_progress', (e) => {
        try { setScanProgress(JSON.parse(e.data)); } catch {}
      });

      es.addEventListener('scan_complete', (e) => {
        try {
          const d = JSON.parse(e.data);
          setScanStatus('complete');
          if (d.analytics) setAnalytics(d.analytics);
        } catch {}
        es.close();
      });

      es.addEventListener('scan_cancelled', () => {
        setScanStatus('cancelled');
        es.close();
      });

      // scan_error is per-folder — don't close the connection, just log it
      es.addEventListener('scan_error', (e) => {
        console.warn('[scan] Folder error:', e.data);
      });

      // Don't close on transient errors — EventSource auto-reconnects
      es.onerror = () => {
        // Only close if scan is no longer running
        if (useEmailStore.getState().scanStatus !== 'running') {
          es.close();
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

      {scanStatus === 'running' && scanProgress && (
        <Card>
          <h2 className="text-base font-semibold text-text-primary mb-3">Scan Progress</h2>
          <ProgressBar value={scanProgress.percentComplete} size="lg" showLabel animated label={`${Math.round(scanProgress.percentComplete)}% — ${scanProgress.totalProcessed.toLocaleString()} / ${scanProgress.totalEmails.toLocaleString()} emails`} />
          <div className="mt-3 grid grid-cols-3 gap-4 text-center">
            <div><p className="text-lg font-semibold text-text-primary">{scanProgress.totalProcessed.toLocaleString()}</p><p className="text-xs text-text-tertiary">Processed</p></div>
            <div><p className="text-lg font-semibold text-text-primary">{scanProgress.foldersCompleted}/{scanProgress.totalFolders}</p><p className="text-xs text-text-tertiary">Folders</p></div>
            <div><p className="text-lg font-semibold text-text-primary">{Math.round(scanProgress.throughput)}/s</p><p className="text-xs text-text-tertiary">Speed</p></div>
          </div>
          {scanProgress.currentFolder && <p className="mt-3 text-xs text-text-tertiary text-center">Currently scanning: {scanProgress.currentFolder}</p>}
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
