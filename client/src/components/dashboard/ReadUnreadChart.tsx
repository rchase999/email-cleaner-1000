import { Card } from '../common/Card';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';

export function ReadUnreadChart({ readUnread }: { readUnread: { read: number; unread: number } }) {
  const total = readUnread.read + readUnread.unread;
  const readPercent = total > 0 ? Math.round((readUnread.read / total) * 100) : 0;
  const data = [
    { name: 'Read', value: readUnread.read, color: 'var(--color-success)' },
    { name: 'Unread', value: readUnread.unread, color: 'var(--color-warning)' },
  ];

  return (
    <Card>
      <h3 className="text-base font-semibold text-text-primary mb-4">Read / Unread</h3>
      <div className="relative">
        <ResponsiveContainer width="100%" height={180}>
          <PieChart>
            <Pie data={data} cx="50%" cy="50%" innerRadius={50} outerRadius={75} dataKey="value" paddingAngle={2}>
              {data.map((d, i) => <Cell key={i} fill={d.color} />)}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center">
            <p className="text-2xl font-bold text-text-primary">{readPercent}%</p>
            <p className="text-xs text-text-tertiary">Read</p>
          </div>
        </div>
      </div>
      <div className="flex justify-center gap-6 mt-2">
        <span className="flex items-center gap-1.5 text-xs text-text-secondary"><span className="w-2 h-2 rounded-full bg-[var(--color-success)]" /> Read: {readUnread.read.toLocaleString()}</span>
        <span className="flex items-center gap-1.5 text-xs text-text-secondary"><span className="w-2 h-2 rounded-full bg-[var(--color-warning)]" /> Unread: {readUnread.unread.toLocaleString()}</span>
      </div>
    </Card>
  );
}
