import { useState, useEffect } from 'react';
import { useFilterStore } from '../../stores/filterStore';
import { useEmailStore } from '../../stores/emailStore';
import { useUIStore } from '../../stores/uiStore';
import { Card } from '../common/Card';
import { Button } from '../common/Button';
import { Select } from '../common/Select';
import { Input } from '../common/Input';
import { Badge } from '../common/Badge';
import { EmptyState } from '../common/EmptyState';
import type { FilterCondition, FilterField, FilterOperator, FilterValue } from '@shared/types';
import { FIELD_OPERATORS } from '@shared/types';
import { Filter, Plus, Trash2, Zap, RotateCcw } from 'lucide-react';

const FIELD_OPTIONS: { value: FilterField; label: string }[] = [
  { value: 'senderEmail', label: 'Sender Email' },
  { value: 'senderDomain', label: 'Sender Domain' },
  { value: 'senderName', label: 'Sender Name' },
  { value: 'subject', label: 'Subject' },
  { value: 'dateSent', label: 'Date Sent' },
  { value: 'size', label: 'Size' },
  { value: 'readStatus', label: 'Read Status' },
  { value: 'hasAttachments', label: 'Has Attachments' },
  { value: 'folder', label: 'Folder' },
  { value: 'category', label: 'Category' },
  { value: 'hasUnsubscribe', label: 'Has Unsubscribe' },
];

const OPERATOR_LABELS: Record<string, string> = {
  equals: 'is', notEquals: 'is not', contains: 'contains', notContains: 'does not contain',
  startsWith: 'starts with', endsWith: 'ends with', regex: 'matches regex',
  greaterThan: 'greater than', lessThan: 'less than', between: 'between',
  before: 'before', after: 'after', olderThan: 'older than', newerThan: 'newer than',
  is: 'is', isNot: 'is not', isEmpty: 'is empty', isNotEmpty: 'is not empty',
  in: 'is in', notIn: 'is not in',
};

const QUICK_FILTERS = [
  { label: 'Old Newsletters', conditions: [{ field: 'category' as FilterField, operator: 'in' as FilterOperator, value: ['newsletter'] as FilterValue }, { field: 'dateSent' as FilterField, operator: 'olderThan' as FilterOperator, value: { value: 6, unit: 'months' } as FilterValue }] },
  { label: 'Large Attachments', conditions: [{ field: 'hasAttachments' as FilterField, operator: 'is' as FilterOperator, value: true as FilterValue }, { field: 'size' as FilterField, operator: 'greaterThan' as FilterOperator, value: { value: 10, unit: 'MB' } as FilterValue }] },
  { label: 'Unread Promos', conditions: [{ field: 'category' as FilterField, operator: 'in' as FilterOperator, value: ['promotion'] as FilterValue }, { field: 'readStatus' as FilterField, operator: 'is' as FilterOperator, value: 'unread' as FilterValue }] },
  { label: 'Social Noise', conditions: [{ field: 'category' as FilterField, operator: 'in' as FilterOperator, value: ['social'] as FilterValue }, { field: 'dateSent' as FilterField, operator: 'olderThan' as FilterOperator, value: { value: 3, unit: 'months' } as FilterValue }] },
  { label: 'Ancient Emails', conditions: [{ field: 'dateSent' as FilterField, operator: 'olderThan' as FilterOperator, value: { value: 5, unit: 'years' } as FilterValue }] },
  { label: 'Read & Old', conditions: [{ field: 'readStatus' as FilterField, operator: 'is' as FilterOperator, value: 'read' as FilterValue }, { field: 'dateSent' as FilterField, operator: 'olderThan' as FilterOperator, value: { value: 1, unit: 'years' } as FilterValue }] },
];

function newId() { return Math.random().toString(36).substring(2, 10); }

export function FilterPage() {
  const { currentFilter, setFilter, addCondition, removeCondition, clearFilter, matchCount, matchSize, setMatchCount } = useFilterStore();
  const emails = useEmailStore((s) => s.emails);
  const totalEmails = useEmailStore((s) => s.totalEmails);
  const setActiveView = useUIStore((s) => s.setActiveView);

  useEffect(() => {
    if (emails.length === 0) return;
    const timer = setTimeout(() => {
      const conditions = currentFilter.root.children as FilterCondition[];
      if (conditions.length === 0) { setMatchCount(totalEmails, emails.reduce((s, e) => s + e.sizeBytes, 0)); return; }
      let matched = emails;
      for (const cond of conditions) {
        matched = matched.filter((e) => evaluateCondition(e, cond));
      }
      setMatchCount(matched.length, matched.reduce((s, e) => s + e.sizeBytes, 0));
    }, 200);
    return () => clearTimeout(timer);
  }, [currentFilter, emails]);

  function applyQuickFilter(qf: typeof QUICK_FILTERS[0]) {
    const conds: FilterCondition[] = qf.conditions.map((c) => ({
      id: newId(), type: 'condition' as const, field: c.field, operator: c.operator, value: c.value, negate: false,
    }));
    setFilter({ ...currentFilter, root: { ...currentFilter.root, children: conds }, updatedAt: new Date().toISOString() });
  }

  function addNewCondition() {
    addCondition({ id: newId(), type: 'condition', field: 'senderDomain', operator: 'equals', value: '', negate: false });
  }

  function updateCondition(id: string, updates: Partial<FilterCondition>) {
    const children = currentFilter.root.children.map((c) =>
      c.id === id ? { ...c, ...updates } : c
    ) as (FilterCondition | import('@shared/types').FilterGroup)[];
    setFilter({ ...currentFilter, root: { ...currentFilter.root, children }, updatedAt: new Date().toISOString() });
  }

  const conditions = currentFilter.root.children as FilterCondition[];

  if (totalEmails === 0) return <EmptyState icon={<Filter className="w-12 h-12" />} title="No scan data" description="Scan your mailbox first to build filters." />;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-text-primary">Filter Builder</h1>
      <div className="flex flex-wrap gap-2">
        {QUICK_FILTERS.map((qf) => (
          <button key={qf.label} onClick={() => applyQuickFilter(qf)} className="px-3 py-1.5 rounded-full text-xs font-medium bg-bg-secondary border border-border text-text-secondary hover:text-accent hover:border-accent transition-colors">{qf.label}</button>
        ))}
      </div>
      <Card>
        <div className="flex items-center justify-between mb-4">
          <p className="text-sm text-text-secondary">Match <span className="font-medium text-text-primary">ALL</span> of the following conditions:</p>
        </div>
        <div className="space-y-2">
          {conditions.map((cond) => (
            <div key={cond.id} className="flex items-center gap-2 p-3 rounded-lg bg-bg-tertiary">
              <Select options={FIELD_OPTIONS} value={cond.field} onChange={(e) => { const field = e.target.value as FilterField; updateCondition(cond.id, { field, operator: FIELD_OPERATORS[field][0], value: '' }); }} className="w-40" />
              <Select options={(FIELD_OPERATORS[cond.field] || []).map((op) => ({ value: op, label: OPERATOR_LABELS[op] || op }))} value={cond.operator} onChange={(e) => updateCondition(cond.id, { operator: e.target.value as FilterOperator })} className="w-36" />
              <ConditionValueInput condition={cond} onChange={(value) => updateCondition(cond.id, { value })} />
              <button onClick={() => removeCondition(cond.id)} className="p-1.5 text-text-tertiary hover:text-[var(--color-error)] transition-colors"><Trash2 className="w-4 h-4" /></button>
            </div>
          ))}
        </div>
        <div className="mt-3"><Button variant="ghost" size="sm" icon={<Plus className="w-4 h-4" />} onClick={addNewCondition}>Add Condition</Button></div>
      </Card>
      <Card className="bg-accent/5 border-accent/20">
        <div className="flex items-center gap-2">
          <Zap className="w-5 h-5 text-accent" />
          <p className="text-sm text-text-primary">
            {matchCount !== null ? (<>This filter matches <span className="font-bold text-accent">{matchCount.toLocaleString()}</span> emails ({totalEmails > 0 ? ((matchCount / totalEmails) * 100).toFixed(1) : 0}%{matchSize ? `, ${formatBytes(matchSize)}` : ''})</>) : ('Calculating...')}
          </p>
        </div>
      </Card>
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" icon={<RotateCcw className="w-4 h-4" />} onClick={clearFilter}>Clear All</Button>
        <Button icon={<Zap className="w-4 h-4" />} onClick={() => setActiveView('actions')} disabled={conditions.length === 0}>Proceed to Actions</Button>
      </div>
    </div>
  );
}

function ConditionValueInput({ condition, onChange }: { condition: FilterCondition; onChange: (value: FilterValue) => void }) {
  const { field, operator } = condition;
  if (operator === 'isEmpty' || operator === 'isNotEmpty') return null;
  if (field === 'readStatus') return <Select options={[{ value: 'read', label: 'Read' }, { value: 'unread', label: 'Unread' }]} value={String(condition.value)} onChange={(e) => onChange(e.target.value)} className="flex-1" />;
  if (field === 'hasAttachments' || field === 'hasUnsubscribe' || field === 'flaggedStatus') return <Select options={[{ value: 'true', label: 'Yes' }, { value: 'false', label: 'No' }]} value={String(condition.value)} onChange={(e) => onChange(e.target.value === 'true')} className="flex-1" />;
  if (field === 'category') return <Input placeholder="e.g. newsletter, social" value={Array.isArray(condition.value) ? condition.value.join(', ') : String(condition.value || '')} onChange={(e) => onChange(e.target.value.split(',').map(s => s.trim()).filter(Boolean))} className="flex-1" />;
  if ((field === 'dateSent' || field === 'dateReceived') && (operator === 'olderThan' || operator === 'newerThan')) {
    const val = (typeof condition.value === 'object' && condition.value !== null && 'value' in condition.value) ? condition.value as { value: number; unit: string } : { value: 1, unit: 'months' };
    return (<div className="flex gap-2 flex-1"><Input type="number" value={String(val.value)} onChange={(e) => onChange({ value: parseInt(e.target.value) || 1, unit: val.unit as any })} className="w-20" /><Select options={[{ value: 'days', label: 'days' }, { value: 'weeks', label: 'weeks' }, { value: 'months', label: 'months' }, { value: 'years', label: 'years' }]} value={val.unit} onChange={(e) => onChange({ value: val.value, unit: e.target.value as any })} className="w-28" /></div>);
  }
  if (field === 'size' || field === 'attachmentSize') {
    const val = (typeof condition.value === 'object' && condition.value !== null && 'value' in condition.value) ? condition.value as { value: number; unit: string } : { value: 1, unit: 'MB' };
    return (<div className="flex gap-2 flex-1"><Input type="number" value={String(val.value)} onChange={(e) => onChange({ value: parseInt(e.target.value) || 1, unit: val.unit as any })} className="w-20" /><Select options={[{ value: 'KB', label: 'KB' }, { value: 'MB', label: 'MB' }, { value: 'GB', label: 'GB' }]} value={val.unit} onChange={(e) => onChange({ value: val.value, unit: e.target.value as any })} className="w-20" /></div>);
  }
  return <Input placeholder="Value..." value={String(condition.value || '')} onChange={(e) => onChange(e.target.value)} className="flex-1" />;
}

function evaluateCondition(email: any, condition: FilterCondition): boolean {
  const { field, operator, value } = condition;
  let fv: any;
  switch (field) {
    case 'senderEmail': fv = email.from?.email || ''; break;
    case 'senderDomain': fv = email.from?.domain || ''; break;
    case 'senderName': fv = email.from?.name || ''; break;
    case 'subject': fv = email.subject || ''; break;
    case 'dateSent': fv = email.dateSent; break;
    case 'size': fv = email.sizeBytes; break;
    case 'readStatus': fv = email.flags?.seen ? 'read' : 'unread'; break;
    case 'hasAttachments': fv = email.hasAttachments; break;
    case 'folder': fv = email.folder; break;
    case 'category': fv = email.category; break;
    case 'hasUnsubscribe': fv = !!email.unsubscribe; break;
    default: fv = '';
  }
  switch (operator) {
    case 'equals': return String(fv).toLowerCase() === String(value).toLowerCase();
    case 'contains': return String(fv).toLowerCase().includes(String(value).toLowerCase());
    case 'is': return typeof value === 'boolean' ? fv === value : String(fv).toLowerCase() === String(value).toLowerCase();
    case 'in': return Array.isArray(value) && value.some(v => String(fv).toLowerCase() === v.toLowerCase());
    case 'greaterThan': { const n = typeof value === 'object' && value !== null && 'value' in value ? toBytes((value as any).value, (value as any).unit) : Number(value); return Number(fv) > n; }
    case 'lessThan': { const n = typeof value === 'object' && value !== null && 'value' in value ? toBytes((value as any).value, (value as any).unit) : Number(value); return Number(fv) < n; }
    case 'olderThan': { if (typeof value !== 'object' || value === null || !('value' in value)) return false; const v = value as any; const c = new Date(); if (v.unit === 'days') c.setDate(c.getDate() - v.value); else if (v.unit === 'weeks') c.setDate(c.getDate() - v.value * 7); else if (v.unit === 'months') c.setMonth(c.getMonth() - v.value); else if (v.unit === 'years') c.setFullYear(c.getFullYear() - v.value); return new Date(fv) < c; }
    case 'newerThan': { if (typeof value !== 'object' || value === null || !('value' in value)) return false; const v = value as any; const c = new Date(); if (v.unit === 'days') c.setDate(c.getDate() - v.value); else if (v.unit === 'weeks') c.setDate(c.getDate() - v.value * 7); else if (v.unit === 'months') c.setMonth(c.getMonth() - v.value); else if (v.unit === 'years') c.setFullYear(c.getFullYear() - v.value); return new Date(fv) > c; }
    default: return true;
  }
}

function toBytes(v: number, u: string) { return u === 'KB' ? v * 1024 : u === 'MB' ? v * 1048576 : u === 'GB' ? v * 1073741824 : v; }
function formatBytes(b: number) { return b >= 1073741824 ? `${(b / 1073741824).toFixed(1)} GB` : b >= 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${(b / 1024).toFixed(0)} KB`; }
