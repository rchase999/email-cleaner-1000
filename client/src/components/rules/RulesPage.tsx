import { Card } from '../common/Card';
import { EmptyState } from '../common/EmptyState';
import { Button } from '../common/Button';
import { ListChecks, Plus } from 'lucide-react';

export function RulesPage() {
  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-text-primary">Cleanup Rules</h1>
        <Button icon={<Plus className="w-4 h-4" />} size="sm">New Rule</Button>
      </div>
      <EmptyState icon={<ListChecks className="w-12 h-12" />} title="No saved rules" description="Create cleanup rules by combining filters with actions." />
    </div>
  );
}
