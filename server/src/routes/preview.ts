import { Router, Request, Response } from 'express';

export const previewRouter = Router();

previewRouter.get('/preview/:folder/:uid', async (req: Request, res: Response) => {
  const session = (req as any).session;
  const { folder, uid } = req.params;
  const numUid = parseInt(uid, 10);

  try {
    const lock = await session.imapClient.getMailboxLock(folder);
    try {
      const msg = await session.imapClient.fetchOne(String(numUid), { source: true }, { uid: true });
      if (!msg || !msg.source) {
        return res.status(404).json({ success: false, error: 'NOT_FOUND', message: 'Email not found.' });
      }

      // Basic HTML sanitization
      const source = msg.source.toString();
      let bodyHtml = '';
      let bodyText = source;

      const htmlMatch = source.match(/<html[^>]*>([\s\S]*?)<\/html>/i);
      if (htmlMatch) {
        bodyHtml = htmlMatch[0]
          .replace(/<script[\s\S]*?<\/script>/gi, '')
          .replace(/<iframe[\s\S]*?<\/iframe>/gi, '')
          .replace(/<object[\s\S]*?<\/object>/gi, '')
          .replace(/<embed[\s\S]*?>/gi, '')
          .replace(/\bon\w+\s*=\s*"[^"]*"/gi, '')
          .replace(/\bon\w+\s*=\s*'[^']*'/gi, '');
      }

      res.json({ uid: numUid, folder, bodyHtml, bodyText: bodyText.substring(0, 5000), hasHtml: !!bodyHtml, hasText: true });
    } finally {
      lock.release();
    }
  } catch (err: any) {
    res.status(500).json({ success: false, error: 'PREVIEW_FAILED', message: err.message });
  }
});
