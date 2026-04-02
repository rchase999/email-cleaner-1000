import { Router, Request, Response } from 'express';
import type { EmailMetadata, FilterCondition, FilterGroup } from '@email-cleanup/shared';

export const searchRouter = Router();

searchRouter.post('/search', (req: Request, res: Response) => {
  const session = (req as any).session;
  const { filter, page = 1, pageSize = 50, sortBy = 'dateSent', sortOrder = 'desc' } = req.body;

  if (session.scan.status !== 'complete' && session.scan.emails.size === 0) {
    return res.status(400).json({ success: false, error: 'NO_SCAN_DATA', message: 'No scan data available. Please scan first.' });
  }

  // Collect all emails
  const allEmails: EmailMetadata[] = [];
  for (const [, folderMap] of session.scan.emails) {
    for (const [, email] of folderMap) {
      allEmails.push(email);
    }
  }

  // Apply filter if provided
  let matched = allEmails;
  if (filter?.root?.children?.length > 0) {
    matched = allEmails.filter((e) => evaluateGroup(e, filter.root));
  }

  // Sort
  matched.sort((a: any, b: any) => {
    const av = a[sortBy];
    const bv = b[sortBy];
    if (av < bv) return sortOrder === 'asc' ? -1 : 1;
    if (av > bv) return sortOrder === 'asc' ? 1 : -1;
    return 0;
  });

  // Paginate
  const totalMatched = matched.length;
  const totalSize = matched.reduce((s, e) => s + e.sizeBytes, 0);
  const start = (page - 1) * pageSize;
  const paged = matched.slice(start, start + pageSize);

  res.json({
    totalMatched,
    totalSize,
    page,
    pageSize,
    totalPages: Math.ceil(totalMatched / pageSize),
    emails: paged.map((e) => ({
      uid: e.uid, folder: e.folder, from: e.from, subject: e.subject,
      dateSent: e.dateSent, sizeBytes: e.sizeBytes, flags: { seen: e.flags.seen, flagged: e.flags.flagged },
      hasAttachments: e.hasAttachments, category: e.category, categoryConfidence: e.categoryConfidence,
    })),
  });
});

function evaluateGroup(email: EmailMetadata, group: FilterGroup): boolean {
  if (!group.children || group.children.length === 0) return true;
  let result: boolean;
  if (group.operator === 'AND') {
    result = group.children.every((child) => {
      if ('type' in child && child.type === 'condition') return evaluateCondition(email, child as FilterCondition);
      return evaluateGroup(email, child as FilterGroup);
    });
  } else {
    result = group.children.some((child) => {
      if ('type' in child && child.type === 'condition') return evaluateCondition(email, child as FilterCondition);
      return evaluateGroup(email, child as FilterGroup);
    });
  }
  return group.negate ? !result : result;
}

function evaluateCondition(email: EmailMetadata, cond: FilterCondition): boolean {
  let fv: any;
  switch (cond.field) {
    case 'senderEmail': fv = email.from?.email ?? ''; break;
    case 'senderDomain': fv = email.from?.domain ?? ''; break;
    case 'senderName': fv = email.from?.name ?? ''; break;
    case 'subject': fv = email.subject ?? ''; break;
    case 'dateSent': fv = email.dateSent; break;
    case 'dateReceived': fv = email.dateReceived; break;
    case 'size': fv = email.sizeBytes ?? 0; break;
    case 'readStatus': fv = email.flags?.seen ? 'read' : 'unread'; break;
    case 'flaggedStatus': fv = email.flags?.flagged ?? false; break;
    case 'hasAttachments': fv = email.hasAttachments ?? false; break;
    case 'attachmentSize': fv = email.attachmentSizeBytes ?? 0; break;
    case 'folder': fv = email.folder ?? ''; break;
    case 'category': fv = email.category ?? ''; break;
    case 'categoryConfidence': fv = email.categoryConfidence ?? 0; break;
    case 'hasUnsubscribe': fv = !!email.unsubscribe; break;
    case 'to': fv = (email.to || []).map(a => a.email).join(', '); break;
    case 'cc': fv = (email.cc || []).map(a => a.email).join(', '); break;
    default: fv = '';
  }

  const v = cond.value;
  const fvStr = (fv == null) ? '' : String(fv);
  let result: boolean;
  switch (cond.operator) {
    case 'equals': result = fvStr.toLowerCase() === String(v).toLowerCase(); break;
    case 'notEquals': result = fvStr.toLowerCase() !== String(v).toLowerCase(); break;
    case 'contains': result = fvStr.toLowerCase().includes(String(v).toLowerCase()); break;
    case 'notContains': result = !fvStr.toLowerCase().includes(String(v).toLowerCase()); break;
    case 'startsWith': result = fvStr.toLowerCase().startsWith(String(v).toLowerCase()); break;
    case 'endsWith': result = fvStr.toLowerCase().endsWith(String(v).toLowerCase()); break;
    case 'is': result = typeof v === 'boolean' ? fv === v : fvStr.toLowerCase() === String(v).toLowerCase(); break;
    case 'in': result = Array.isArray(v) && v.some(x => fvStr.toLowerCase() === x.toLowerCase()); break;
    case 'notIn': result = Array.isArray(v) && !v.some(x => fvStr.toLowerCase() === x.toLowerCase()); break;
    case 'isEmpty': result = fv == null || fvStr.trim() === ''; break;
    case 'isNotEmpty': result = fv != null && fvStr.trim() !== ''; break;
    case 'greaterThan': {
      const n = typeof v === 'object' && v !== null && 'value' in v ? toBytes((v as any).value, (v as any).unit) : Number(v);
      result = Number(fv) > n; break;
    }
    case 'lessThan': {
      const n = typeof v === 'object' && v !== null && 'value' in v ? toBytes((v as any).value, (v as any).unit) : Number(v);
      result = Number(fv) < n; break;
    }
    case 'olderThan': {
      if (typeof v !== 'object' || v === null || !('value' in v)) { result = false; break; }
      const d = subtractDuration(new Date(), (v as any).value, (v as any).unit);
      result = new Date(fv) < d; break;
    }
    case 'newerThan': {
      if (typeof v !== 'object' || v === null || !('value' in v)) { result = false; break; }
      const d = subtractDuration(new Date(), (v as any).value, (v as any).unit);
      result = new Date(fv) > d; break;
    }
    case 'before': result = new Date(fv) < new Date(String(v)); break;
    case 'after': result = new Date(fv) > new Date(String(v)); break;
    case 'regex': try { result = new RegExp(String(v), 'i').test(fvStr); } catch { result = false; } break;
    default: result = true;
  }
  return cond.negate ? !result : result;
}

function toBytes(v: number, u: string) { return u === 'KB' ? v * 1024 : u === 'MB' ? v * 1048576 : u === 'GB' ? v * 1073741824 : v; }

function subtractDuration(d: Date, val: number, unit: string): Date {
  const r = new Date(d);
  switch (unit) {
    case 'days': r.setDate(r.getDate() - val); break;
    case 'weeks': r.setDate(r.getDate() - val * 7); break;
    case 'months': r.setMonth(r.getMonth() - val); break;
    case 'years': r.setFullYear(r.getFullYear() - val); break;
  }
  return r;
}
