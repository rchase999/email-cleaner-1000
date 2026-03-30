import { Router, Request, Response } from 'express';
import type { EmailMetadata } from '@email-cleanup/shared';

export const exportRouter = Router();

exportRouter.post('/export', (req: Request, res: Response) => {
  const session = (req as any).session;
  const { columns = ['uid', 'folder', 'fromEmail', 'fromName', 'subject', 'dateSent', 'sizeBytes', 'category'] } = req.body;

  const allEmails: EmailMetadata[] = [];
  for (const [, folderMap] of session.scan.emails) {
    for (const [, email] of folderMap) allEmails.push(email);
  }

  const header = columns.join(',');
  const rows = allEmails.map((e) => {
    return columns.map((col: string) => {
      let val: any;
      switch (col) {
        case 'uid': val = e.uid; break;
        case 'folder': val = e.folder; break;
        case 'fromEmail': val = e.from.email; break;
        case 'fromName': val = e.from.name; break;
        case 'subject': val = e.subject; break;
        case 'dateSent': val = e.dateSent; break;
        case 'dateReceived': val = e.dateReceived; break;
        case 'sizeBytes': val = e.sizeBytes; break;
        case 'category': val = e.category; break;
        case 'read': val = e.flags.seen; break;
        case 'flagged': val = e.flags.flagged; break;
        case 'hasAttachments': val = e.hasAttachments; break;
        default: val = '';
      }
      const s = String(val).replace(/"/g, '""');
      return s.includes(',') || s.includes('"') || s.includes('\n') ? `"${s}"` : s;
    }).join(',');
  });

  const csv = [header, ...rows].join('\n');
  const date = new Date().toISOString().split('T')[0];
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="email-export-${date}.csv"`);
  res.send(csv);
});
