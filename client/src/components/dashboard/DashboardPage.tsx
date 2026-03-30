import { useEmailStore } from '../../stores/emailStore';
import { EmptyState } from '../common/EmptyState';
import { SummaryCard } from './SummaryCard';
import { TopSendersTable } from './TopSendersTable';
import { TopSendersChart } from './TopSendersChart';
import { AgeDistribution } from './AgeDistribution';
import { CategoryBreakdown } from './CategoryBreakdown';
import { SizeAnalysis } from './SizeAnalysis';
import { ReadUnreadChart } from './ReadUnreadChart';
import { TemporalPatterns } from './TemporalPatterns';
import { BarChart3 } from 'lucide-react';

export function DashboardPage() {
  const analytics = useEmailStore((s) => s.analytics);
  const totalEmails = useEmailStore((s) => s.totalEmails);

  if (!analytics || totalEmails === 0) {
    return <EmptyState icon={<BarChart3 className="w-12 h-12" />} title="No scan data" description="Scan your mailbox first to see analytics." />;
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <SummaryCard analytics={analytics} />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-6">
          <TopSendersTable senders={analytics.topSendersByCount.slice(0, 25)} />
          <TopSendersChart senders={analytics.topSendersByCount.slice(0, 15)} />
        </div>
        <div className="space-y-6">
          <AgeDistribution buckets={analytics.ageBuckets} />
          <CategoryBreakdown breakdown={analytics.categoryBreakdown} totalEmails={analytics.totalEmails} />
          <SizeAnalysis analytics={analytics} />
          <ReadUnreadChart readUnread={analytics.readUnread} />
        </div>
      </div>
      <TemporalPatterns dayOfWeek={analytics.dayOfWeekCounts} hourOfDay={analytics.hourOfDayCounts} />
    </div>
  );
}
