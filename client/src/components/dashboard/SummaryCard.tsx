import { Card } from '../common/Card';
import { CountUp } from '../common/CountUp';
import type { ScanResults } from '@shared/types';
import { Mail, HardDrive, Clock, Users, Rss, BookOpen, Paperclip, Crown } from 'lucide-react';

function formatBytes(bytes: number): { value: number; unit: string } {
  if (bytes >= 1073741824) return { value: bytes / 1073741824, unit: 'GB' };
  if (bytes >= 1048576) return { value: bytes / 1048576, unit: 'MB' };
  return { value: bytes / 1024, unit: 'KB' };
}

export function SummaryCard({ analytics }: { analytics: ScanResults }) {
  const size = formatBytes(analytics.totalSizeBytes);
  const oldPercent = analytics.ageBuckets.filter((b) => b.minDays > 365).reduce((s, b) => s + b.percentOfTotal, 0);
  const topSender = analytics.topSendersByCount[0];
  const readPercent = analytics.totalEmails > 0 ? Math.round((analytics.readUnread.read / analytics.totalEmails) * 100) : 0;

  const stats = [
    { icon: Mail, label: 'Emails', value: analytics.totalEmails, suffix: '' },
    { icon: HardDrive, label: 'Total Size', value: size.value, suffix: ' ' + size.unit, decimals: 1 },
    { icon: Clock, label: 'Older 1yr', value: oldPercent, suffix: '%', decimals: 0 },
    { icon: Users, label: 'Unique Senders', value: analytics.uniqueSenderCount, suffix: '' },
    { icon: Rss, label: 'Subscriptions', value: analytics.subscriptionCount, suffix: '' },
    { icon: BookOpen, label: 'Read Rate', value: readPercent, suffix: '%' },
    { icon: Paperclip, label: 'With Attachments', value: analytics.attachmentStats.emailsWithAttachments, suffix: '' },
    { icon: Crown, label: 'Top Sender', value: 0, suffix: '', custom: topSender ? `${topSender.name || topSender.email} (${topSender.count.toLocaleString()})` : 'N/A' },
  ];

  return (
    <Card className="bg-gradient-to-br from-bg-secondary to-bg-tertiary">
      <p className="text-lg text-text-primary mb-4">
        You have <span className="font-bold text-accent">{analytics.totalEmails.toLocaleString()}</span> emails across {Object.keys(analytics.folderCounts).length} folders.
      </p>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {stats.map(({ icon: Icon, label, value, suffix, decimals, custom }, i) => (
          <div key={label} className="bg-bg-primary/50 rounded-lg p-3 text-center animate-slide-up" style={{ animationDelay: `${i * 60}ms` }}>
            <Icon className="w-5 h-5 text-accent mx-auto mb-1" />
            <p className="text-xl font-bold text-text-primary">
              {custom || <CountUp end={value} decimals={decimals} suffix={suffix} />}
            </p>
            <p className="text-xs text-text-tertiary">{label}</p>
          </div>
        ))}
      </div>
    </Card>
  );
}
