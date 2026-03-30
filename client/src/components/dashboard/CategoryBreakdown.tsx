import { Card } from '../common/Card';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { CATEGORY_COLORS } from '@shared/constants';
import type { EmailCategory } from '@shared/types';

export function CategoryBreakdown({ breakdown, totalEmails }: { breakdown: Record<EmailCategory, number>; totalEmails: number }) {
  const data = Object.entries(breakdown)
    .filter(([, count]) => count > 0)
    .map(([name, count]) => ({ name, value: count, percent: ((count / totalEmails) * 100).toFixed(1) }))
    .sort((a, b) => b.value - a.value);

  return (
    <Card>
      <h3 className="text-base font-semibold text-text-primary mb-4">Category Breakdown</h3>
      <ResponsiveContainer width="100%" height={280}>
        <PieChart>
          <Pie data={data} cx="50%" cy="50%" innerRadius={60} outerRadius={100} dataKey="value" nameKey="name" paddingAngle={2}>
            {data.map((d) => <Cell key={d.name} fill={CATEGORY_COLORS[d.name] || '#374151'} />)}
          </Pie>
          <Tooltip contentStyle={{ background: 'var(--color-bg-elevated)', border: '1px solid var(--color-border-default)', borderRadius: 8, color: 'var(--color-text-primary)' }} formatter={(value: number, name: string) => [`${value.toLocaleString()} (${((value/totalEmails)*100).toFixed(1)}%)`, name]} />
        </PieChart>
      </ResponsiveContainer>
      <div className="flex flex-wrap gap-2 mt-2 justify-center">
        {data.map((d) => (
          <span key={d.name} className="flex items-center gap-1.5 text-xs text-text-secondary">
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: CATEGORY_COLORS[d.name] }} />
            {d.name} ({d.percent}%)
          </span>
        ))}
      </div>
    </Card>
  );
}
