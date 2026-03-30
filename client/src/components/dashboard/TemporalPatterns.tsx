import { Card } from '../common/Card';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function getIntensity(value: number, max: number): string {
  if (max === 0) return 'bg-bg-hover';
  const ratio = value / max;
  if (ratio > 0.75) return 'bg-accent opacity-90';
  if (ratio > 0.5) return 'bg-accent opacity-60';
  if (ratio > 0.25) return 'bg-accent opacity-35';
  if (ratio > 0) return 'bg-accent opacity-15';
  return 'bg-bg-hover';
}

export function TemporalPatterns({ dayOfWeek, hourOfDay }: { dayOfWeek: number[]; hourOfDay: number[] }) {
  const maxDay = Math.max(...dayOfWeek);
  const maxHour = Math.max(...hourOfDay);

  return (
    <Card>
      <h3 className="text-base font-semibold text-text-primary mb-4">Email Patterns</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <p className="text-xs font-medium text-text-secondary mb-2">By Day of Week</p>
          <div className="flex gap-1.5">
            {dayOfWeek.map((count, i) => (
              <div key={i} className="flex-1 text-center">
                <div className={`h-8 rounded ${getIntensity(count, maxDay)}`} title={`${DAYS[i]}: ${count.toLocaleString()}`} />
                <p className="text-[10px] text-text-tertiary mt-1">{DAYS[i]}</p>
              </div>
            ))}
          </div>
        </div>
        <div>
          <p className="text-xs font-medium text-text-secondary mb-2">By Hour of Day</p>
          <div className="flex gap-0.5">
            {hourOfDay.map((count, i) => (
              <div key={i} className="flex-1" title={`${i}:00 — ${count.toLocaleString()}`}>
                <div className={`h-8 rounded-sm ${getIntensity(count, maxHour)}`} />
              </div>
            ))}
          </div>
          <div className="flex justify-between mt-1">
            <p className="text-[10px] text-text-tertiary">12am</p>
            <p className="text-[10px] text-text-tertiary">12pm</p>
            <p className="text-[10px] text-text-tertiary">11pm</p>
          </div>
        </div>
      </div>
    </Card>
  );
}
