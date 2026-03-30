import { Router, Request, Response } from 'express';
import { listFolders } from '../services/imapService';

export const foldersRouter = Router();

foldersRouter.get('/folders', async (req: Request, res: Response) => {
  try {
    const session = (req as any).session;
    const folders = await listFolders(session.imapClient);
    session.folders = folders;

    const flat = flattenFolders(folders);
    const totalMessages = flat.reduce((sum: number, f: any) => sum + f.totalMessages, 0);
    const totalUnseen = flat.reduce((sum: number, f: any) => sum + f.unseenMessages, 0);

    res.json({
      folders,
      totalFolders: flat.length,
      totalMessages,
      totalUnseen,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: 'FOLDER_LIST_FAILED', message: err.message });
  }
});

function flattenFolders(folders: any[]): any[] {
  const result: any[] = [];
  for (const f of folders) {
    result.push(f);
    if (f.children) result.push(...flattenFolders(f.children));
  }
  return result;
}
