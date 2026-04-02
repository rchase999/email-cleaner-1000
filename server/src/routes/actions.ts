import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { sseManager } from '../services/sseService';
import { PROVIDERS } from '@email-cleanup/shared';
import type { EmailMetadata, BatchActionType, BatchActionParams, EmailProvider } from '@email-cleanup/shared';

export const actionsRouter = Router();

actionsRouter.post('/action', async (req: Request, res: Response) => {
  const session = (req as any).session;
  const sessionId = (req as any).sessionId;
  const { actionType, filter, specificUids, dryRun = true, batchSize: rawBatchSize = 200, delayMs = 1000, params } = req.body;
  const batchSize = Math.min(Math.max(Number(rawBatchSize) || 200, 1), 1000);

  if (!actionType) return res.status(400).json({ success: false, error: 'MISSING_ACTION', message: 'Action type is required.' });

  // Collect matching emails
  const allEmails: EmailMetadata[] = [];
  for (const [, folderMap] of session.scan.emails) {
    for (const [, email] of folderMap) allEmails.push(email);
  }

  // Group UIDs by folder
  const uidsByFolder = new Map<string, number[]>();
  for (const e of allEmails) {
    if (!uidsByFolder.has(e.folder)) uidsByFolder.set(e.folder, []);
    uidsByFolder.get(e.folder)!.push(e.uid);
  }

  const totalEmails = allEmails.length;
  const totalBatches = Math.ceil(totalEmails / batchSize);
  const actionId = `action-${uuidv4().substring(0, 8)}`;

  if (dryRun) {
    return res.json({
      success: true, actionId, actionType, dryRun: true, totalEmails,
      totalSizeBytes: allEmails.reduce((s, e) => s + e.sizeBytes, 0),
      affectedFolders: Array.from(uidsByFolder.keys()),
      preview: Array.from(uidsByFolder.entries()).map(([folder, uids]) => ({ folder, count: uids.length })),
    });
  }

  session.action.status = 'running';
  session.action.actionId = actionId;
  session.action.abortController = new AbortController();

  res.status(202).json({ success: true, actionId, actionType, totalEmails, totalBatches, dryRun: false, message: 'Action initiated.' });

  // Execute in background
  executeAction(session, sessionId, actionType, uidsByFolder, batchSize, delayMs, session.action.abortController.signal, actionId, params).catch((err) => {
    session.action.status = 'error';
    sseManager.sendEvent(sessionId, 'action_error', { actionId, error: err.message });
  });
});

actionsRouter.get('/action/progress', (req: Request, res: Response) => {
  sseManager.addClient((req as any).sessionId, res);
});

actionsRouter.post('/action/cancel', (req: Request, res: Response) => {
  const session = (req as any).session;
  if (session.action.abortController) { session.action.abortController.abort(); session.action.status = 'cancelled'; }
  res.json({ success: true, message: 'Action cancelled.' });
});

actionsRouter.post('/action/undo', async (req: Request, res: Response) => {
  res.json({ success: false, error: 'NOT_IMPLEMENTED', message: 'Undo will be implemented in a future update.' });
});

async function executeAction(session: any, sessionId: string, actionType: BatchActionType, uidsByFolder: Map<string, number[]>, batchSize: number, delayMs: number, signal: AbortSignal, actionId: string, params?: BatchActionParams) {
  const client = session.imapClient;
  const provider: EmailProvider = session.provider || 'other';
  const folderMapping = PROVIDERS[provider]?.folderMapping || PROVIDERS.other.folderMapping;
  const startTime = Date.now();
  let totalProcessed = 0;
  let totalFailed = 0;
  let batchNumber = 0;
  const totalEmails = Array.from(uidsByFolder.values()).reduce((s, u) => s + u.length, 0);

  // exportCsv is not an IMAP operation - reject it here rather than silently doing nothing
  if (actionType === 'exportCsv') {
    throw new Error('exportCsv should use the /export endpoint, not the batch action handler.');
  }

  for (const [folder, uids] of uidsByFolder) {
    if (signal.aborted) break;

    for (let i = 0; i < uids.length; i += batchSize) {
      if (signal.aborted) break;
      const batch = uids.slice(i, i + batchSize);
      batchNumber++;

      try {
        const lock = await client.getMailboxLock(folder);
        try {
          switch (actionType) {
            case 'moveToTrash': {
              const trashFolder = folderMapping.trash || 'Trash';
              await client.messageMove(batch, trashFolder, { uid: true });
              break;
            }
            case 'permanentDelete': {
              await client.messageFlagsAdd(batch, ['\\Deleted'], { uid: true });
              await client.messageDelete(batch, { uid: true });
              break;
            }
            case 'archive': {
              const archiveFolder = folderMapping.archive || 'Archive';
              await client.messageMove(batch, archiveFolder, { uid: true });
              break;
            }
            case 'moveToFolder': {
              const targetFolder = params?.targetFolder;
              if (!targetFolder) throw new Error('Target folder is required for moveToFolder action.');
              await client.messageMove(batch, targetFolder, { uid: true });
              break;
            }
            case 'markAsRead': {
              await client.messageFlagsAdd(batch, ['\\Seen'], { uid: true });
              break;
            }
            case 'markAsUnread': {
              await client.messageFlagsRemove(batch, ['\\Seen'], { uid: true });
              break;
            }
            case 'flag': {
              await client.messageFlagsAdd(batch, ['\\Flagged'], { uid: true });
              break;
            }
            case 'unflag': {
              await client.messageFlagsRemove(batch, ['\\Flagged'], { uid: true });
              break;
            }
            default: {
              throw new Error(`Unsupported action type: ${actionType}`);
            }
          }
          totalProcessed += batch.length;
        } finally {
          lock.release();
        }
      } catch (err: any) {
        totalFailed += batch.length;
        console.error(`[action] Batch error in ${folder}:`, err.message);
      }

      const elapsed = Date.now() - startTime;
      const throughput = totalProcessed / (elapsed / 1000);
      sseManager.sendEvent(sessionId, 'action_progress', {
        actionId, actionType, currentFolder: folder,
        processed: totalProcessed, total: totalEmails,
        percentComplete: (totalProcessed / totalEmails) * 100,
        batchNumber, totalBatches: Math.ceil(totalEmails / batchSize),
        estimatedSecondsRemaining: (totalEmails - totalProcessed) / throughput,
        emailsPerSecond: throughput, errors: totalFailed,
      });

      if (delayMs > 0 && i + batchSize < uids.length) await new Promise(r => setTimeout(r, delayMs));
    }
  }

  const result = {
    actionId, status: signal.aborted ? 'cancelled' : 'completed' as const,
    totalMatched: totalEmails, totalProcessed, totalFailed, batchesCompleted: batchNumber,
    durationMs: Date.now() - startTime, throughput: totalProcessed / ((Date.now() - startTime) / 1000),
    errors: [], completedAt: new Date().toISOString(),
  };
  session.action.status = result.status;
  session.action.result = result;
  sseManager.sendEvent(sessionId, 'action_complete', result);
}
