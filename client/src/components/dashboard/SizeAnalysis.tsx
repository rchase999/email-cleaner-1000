import { Card } from '../common/Card';
import type { ScanResults } from '@shared/types';

function formatBytes(bytes: number): string {
  if (bytes >= 1073741824) return `${(bytes / 1073741824).toFixed(1)} GB`;
  if (bytes >= 1048576) return `${(bytes / 1048576).toFixed(1)} MB`;
  return `${(bytes / 1024).toFixed(0)} KB`;
}

export function SizeAnalysis({ analytics }: { analytics: ScanResults }) {
  const attachTypes = Object.entries(analytics.attachmentStats.byType).sort(([,a], [,b]) => b.sizeBytes - a.sizeBytes);

  return (
    <Card>
      <h3 className="text-base font-semibold text-text-primary mb-4">Size Analysis</h3>
      <div className="space-y-3">
        <div className="flex justify-between text-sm">
          <span className="text-text-secondary">Total mailbox size</span>
          <span className="text-text-primary font-medium">{formatBytes(analytics.totalSizeBytes)}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-text-secondary">Emails with attachments</span>
          <span className="text-text-primary font-medium">{analytics.attachmentStats.emailsWithAttachments.toLocaleString()}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-text-secondary">Total attachment size</span>
          <span className="text-text-primary font-medium">{formatBytes(analytics.attachmentStats.totalAttachmentSizeBytes)}</span>
        </div>
        {attachTypes.length > 0 && (
          <div className="pt-3 border-t border-border">
            <p className="text-xs font-medium text-text-secondary mb-2">Attachments by type</p>
            {attachTypes.slice(0, 5).map(([type, stats]) => (
              <div key={type} className="flex justify-between text-xs py-1">
                <span className="text-text-tertiary capitalize">{type}</span>
                <span className="text-text-secondary">{stats.count} files, {formatBytes(stats.sizeBytes)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </Card>
  );
}
