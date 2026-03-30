import { Router, Request, Response } from 'express';
import type { EmailMetadata } from '@email-cleanup/shared';

export const subscriptionsRouter = Router();

subscriptionsRouter.get('/subscriptions', (req: Request, res: Response) => {
  const session = (req as any).session;
  const subsMap = new Map<string, any>();

  for (const [, folderMap] of session.scan.emails) {
    for (const [, email] of folderMap as Map<number, EmailMetadata>) {
      if (!email.unsubscribe) continue;
      const key = email.from.email.toLowerCase();
      if (!subsMap.has(key)) {
        subsMap.set(key, {
          id: `sub-${key.replace(/[^a-z0-9]/g, '-')}`,
          senderName: email.from.name, senderEmail: email.from.email,
          domain: email.from.domain, emailCount: 0,
          firstReceivedDate: email.dateSent, lastReceivedDate: email.dateSent,
          totalSizeBytes: 0, unsubscribe: email.unsubscribe, category: email.category,
          unsubscribeStatus: 'not_attempted', lastUnsubscribeAttempt: null,
        });
      }
      const s = subsMap.get(key)!;
      s.emailCount++;
      s.totalSizeBytes += email.sizeBytes;
      if (email.dateSent < s.firstReceivedDate) s.firstReceivedDate = email.dateSent;
      if (email.dateSent > s.lastReceivedDate) s.lastReceivedDate = email.dateSent;
    }
  }

  const subs = Array.from(subsMap.values()).map((s) => {
    const days = Math.max(1, (new Date(s.lastReceivedDate).getTime() - new Date(s.firstReceivedDate).getTime()) / 86400000);
    s.frequencyPerWeek = (s.emailCount / days) * 7;
    s.frequencyPerMonth = (s.emailCount / days) * 30;
    return s;
  }).sort((a, b) => b.emailCount - a.emailCount);

  res.json({
    subscriptions: subs,
    totalSubscriptions: subs.length,
    totalEmailsFromSubscriptions: subs.reduce((s: number, sub: any) => s + sub.emailCount, 0),
    totalSizeFromSubscriptions: subs.reduce((s: number, sub: any) => s + sub.totalSizeBytes, 0),
  });
});

subscriptionsRouter.post('/unsubscribe', async (req: Request, res: Response) => {
  const { subscriptionId, method } = req.body;
  // One-click unsubscribe would be implemented here with HTTP POST
  res.json({ success: true, subscriptionId, method, status: 'initiated', message: 'Unsubscribe request noted. Full implementation requires HTTP POST to unsubscribe URL.' });
});
