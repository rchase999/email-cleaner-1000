import { useActionStore } from '../../stores/actionStore';
import { useFilterStore } from '../../stores/filterStore';
import { useUIStore } from '../../stores/uiStore';
import { Card } from '../common/Card';
import { Button } from '../common/Button';
import { ProgressBar } from '../common/ProgressBar';
import { EmptyState } from '../common/EmptyState';
import type { BatchActionType } from '@shared/types';
import { Trash2, Archive, FolderInput, Mail, Flag, Download, Skull, Star, Zap, CheckCircle, Search } from 'lucide-react';

const ACTION_CARDS: { type: BatchActionType; label: string; icon: React.ElementType; desc: string; variant?: 'danger' }[] = [
  { type: 'moveToTrash', label: 'Move to Trash', icon: Trash2, desc: 'Soft delete - recoverable' },
  { type: 'archive', label: 'Archive', icon: Archive, desc: 'Move to Archive folder' },
  { type: 'moveToFolder', label: 'Move to Folder', icon: FolderInput, desc: 'Move to a specific folder' },
  { type: 'markAsRead', label: 'Mark as Read', icon: Mail, desc: 'Set read flag' },
  { type: 'markAsUnread', label: 'Mark Unread', icon: Mail, desc: 'Remove read flag' },
  { type: 'flag', label: 'Flag', icon: Flag, desc: 'Star/flag emails' },
  { type: 'unflag', label: 'Unflag', icon: Star, desc: 'Remove flag' },
  { type: 'exportCsv', label: 'Export CSV', icon: Download, desc: 'Download metadata' },
  { type: 'permanentDelete', label: 'PERM DELETE', icon: Skull, desc: 'Cannot be undone!', variant: 'danger' },
];

export function ActionPage() {
  const { selectedAction, selectAction, executionStatus, progress, result, dryRunMode, setDryRunMode } = useActionStore();
  const matchCount = useFilterStore((s) => s.matchCount);
  const conditions = useFilterStore((s) => s.currentFilter.root.children);
  const setActiveView = useUIStore((s) => s.setActiveView);

  if (!conditions.length) return <EmptyState icon={<Zap className="w-12 h-12" />} title="No filter configured" description="Build a filter first." action={<Button onClick={() => setActiveView('filter')}>Go to Filter</Button>} />;

  if (executionStatus === 'running' && progress) return (
    <div className="max-w-2xl mx-auto space-y-6"><Card>
      <h2 className="text-lg font-semibold text-text-primary mb-4">Processing...</h2>
      <ProgressBar value={progress.percentComplete} size="lg" showLabel animated label={`${Math.round(progress.percentComplete)}% - ${progress.processed.toLocaleString()} / ${progress.total.toLocaleString()}`} />
      <div className="mt-4 grid grid-cols-3 gap-4 text-center text-sm">
        <div><p className="font-semibold text-text-primary">{progress.processed.toLocaleString()}</p><p className="text-text-tertiary text-xs">Processed</p></div>
        <div><p className="font-semibold text-text-primary">{Math.round(progress.emailsPerSecond)}/s</p><p className="text-text-tertiary text-xs">Speed</p></div>
        <div><p className="font-semibold text-text-primary">{Math.round(progress.estimatedSecondsRemaining)}s</p><p className="text-text-tertiary text-xs">Remaining</p></div>
      </div>
    </Card></div>
  );

  if (executionStatus === 'complete' && result) return (
    <div className="max-w-2xl mx-auto space-y-6"><Card className="text-center py-8">
      <CheckCircle className="w-12 h-12 text-[var(--color-success)] mx-auto mb-3" />
      <h2 className="text-lg font-semibold text-text-primary">Operation Complete!</h2>
      <p className="text-sm text-text-secondary mt-1">Processed {result.totalProcessed.toLocaleString()} emails in {(result.durationMs / 1000).toFixed(1)}s</p>
      <div className="mt-6 flex justify-center gap-3">
        <Button variant="secondary" onClick={() => { useActionStore.getState().clearResult(); setActiveView('filter'); }}>New Filter</Button>
        <Button onClick={() => { useActionStore.getState().clearResult(); setActiveView('dashboard'); }}>Dashboard</Button>
      </div>
    </Card></div>
  );

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-text-primary">Batch Actions</h1>
      <Card className="bg-accent/5 border-accent/20">
        <p className="text-sm text-text-secondary">Filter matches <span className="font-bold text-accent">{(matchCount || 0).toLocaleString()}</span> emails. <button onClick={() => setActiveView('filter')} className="ml-2 text-accent hover:underline">Edit</button></p>
      </Card>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {ACTION_CARDS.map(({ type, label, icon: Icon, desc, variant }) => (
          <button key={type} onClick={() => selectAction(type)} className={`p-4 rounded-xl border text-left transition-all ${selectedAction === type ? 'border-accent bg-accent/10 ring-1 ring-accent' : variant === 'danger' ? 'border-[var(--color-error)]/30 hover:border-[var(--color-error)]/50' : 'border-border hover:border-border-hover hover:bg-bg-hover'}`}>
            <Icon className={`w-6 h-6 mb-2 ${variant === 'danger' ? 'text-[var(--color-error)]' : selectedAction === type ? 'text-accent' : 'text-text-secondary'}`} />
            <p className={`text-sm font-medium ${variant === 'danger' ? 'text-[var(--color-error)]' : 'text-text-primary'}`}>{label}</p>
            <p className="text-xs text-text-tertiary mt-0.5">{desc}</p>
          </button>
        ))}
      </div>
      {selectedAction && (
        <Card>
          <div className="flex items-center gap-4 mb-4">
            <label className="flex items-center gap-2 text-sm"><input type="radio" checked={dryRunMode} onChange={() => setDryRunMode(true)} /> Dry Run</label>
            <label className="flex items-center gap-2 text-sm"><input type="radio" checked={!dryRunMode} onChange={() => setDryRunMode(false)} /> Execute</label>
          </div>
          <Button icon={dryRunMode ? <Search className="w-4 h-4" /> : <Zap className="w-4 h-4" />} fullWidth size="lg">
            {dryRunMode ? 'Preview' : `Execute: ${ACTION_CARDS.find(a => a.type === selectedAction)?.label}`}
          </Button>
        </Card>
      )}
    </div>
  );
}
