import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { sseManager } from '../services/sseService';
import { sessionStore } from '../services/sessionStore';
import type { EmailMetadata, EmailAddress, AttachmentInfo, EmailFlags } from '@email-cleanup/shared';
import { categorizeEmail } from '../lib/categoryEngine';

export const scanRouter = Router();

scanRouter.post('/scan', async (req: Request, res: Response) => {
  const session = (req as any).session;
  const sessionId = (req as any).sessionId;

  if (session.scan.status === 'running') {
    return res.status(409).json({ success: false, error: 'SCAN_ALREADY_RUNNING', message: 'A scan is already in progress.' });
  }

  const { folders, batchSize: rawBatchSize = 1000 } = req.body;
  const batchSize = Math.min(Math.max(Number(rawBatchSize) || 1000, 1), 5000);
  if (!folders || !Array.isArray(folders) || folders.length === 0) {
    return res.status(400).json({ success: false, error: 'INVALID_REQUEST', message: 'At least one folder must be selected.' });
  }

  const scanId = `scan-${uuidv4().substring(0, 8)}`;
  session.scan.status = 'running';
  session.scan.scanId = scanId;
  session.scan.abortController = new AbortController();
  session.scan.emails.clear();

  res.status(202).json({ success: true, scanId, message: 'Scan initiated. Connect to /api/scan/progress for real-time updates.' });

  // Run scan in background
  runScan(session, sessionId, folders, batchSize, session.scan.abortController.signal).catch((err) => {
    console.error('[scan] Error:', err.message);
    session.scan.status = 'error';
    sseManager.sendEvent(sessionId, 'scan_error', { error: err.message });
  });
});

scanRouter.get('/scan/progress', (req: Request, res: Response) => {
  const sessionId = (req as any).sessionId;
  sseManager.addClient(sessionId, res);
});

scanRouter.post('/scan/cancel', (req: Request, res: Response) => {
  const session = (req as any).session;
  if (session.scan.abortController) {
    session.scan.abortController.abort();
    session.scan.status = 'cancelled';
  }
  const scanned = Array.from(session.scan.emails.values() as IterableIterator<Map<number, any>>).reduce((sum: number, m) => sum + m.size, 0);
  res.json({ success: true, message: `Scan cancelled. ${scanned} emails were scanned.`, emailsScanned: scanned });
});

async function runScan(session: any, sessionId: string, folders: string[], batchSize: number, signal: AbortSignal) {
  const client = session.imapClient;
  const startTime = Date.now();
  let totalProcessed = 0;
  let totalEmails = 0;
  let foldersCompleted = 0;

  // Filter out non-selectable folders
  const scannable = folders.filter(f => f !== '[Gmail]' && f !== '[Google Mail]');

  console.log(`[scan] Starting scan of ${scannable.length} folders for session ${sessionId.substring(0, 8)}`);

  // Send scan_started immediately — don't waste time estimating
  sseManager.sendEvent(sessionId, 'scan_started', { scanId: session.scan.scanId, folders: scannable, estimatedTotal: 0 });

  for (let fi = 0; fi < scannable.length; fi++) {
    if (signal.aborted) break;
    const folder = scannable[fi];
    const folderStart = Date.now();

    console.log(`[scan] Scanning folder ${fi + 1}/${scannable.length}: ${folder}`);

    sseManager.sendEvent(sessionId, 'scan_folder_started', { folder, folderIndex: fi + 1, totalFolders: scannable.length });

    // Send progress so the UI shows the current folder immediately
    sseManager.sendEvent(sessionId, 'scan_progress', {
      status: 'scanning',
      currentFolder: folder,
      folderProcessed: 0,
      folderTotal: 0,
      totalProcessed,
      totalEmails,
      percentComplete: scannable.length > 0 ? (fi / scannable.length) * 100 : 0,
      foldersCompleted,
      totalFolders: scannable.length,
      elapsedMs: Date.now() - startTime,
      estimatedRemainingMs: 0,
      throughput: 0,
    });

    let folderEmailCount = 0;

    try {
      const lock = await client.getMailboxLock(folder);
      try {
        const uids = await client.search({ all: true }, { uid: true });
        if (!uids || uids.length === 0) {
          console.log(`[scan] ${folder}: empty (0 emails)`);
          foldersCompleted++;
          sseManager.sendEvent(sessionId, 'scan_folder_complete', { folder, emailCount: 0, duration: Date.now() - folderStart, errors: 0 });
          continue;
        }

        const folderTotal = uids.length;
        totalEmails += folderTotal;
        const folderMap = new Map<number, EmailMetadata>();
        session.scan.emails.set(folder, folderMap);
        let folderProcessed = 0;

        console.log(`[scan] ${folder}: found ${folderTotal} emails, fetching...`);

        for (let i = 0; i < uids.length; i += batchSize) {
          if (signal.aborted) break;

          const batchUids = uids.slice(i, i + batchSize);
          const minUid = Math.min(...batchUids);
          const maxUid = Math.max(...batchUids);
          const uidRange = (maxUid - minUid + 1 === batchUids.length) ? `${minUid}:${maxUid}` : batchUids.join(',');

          try {
            const messages = client.fetch(uidRange, {
              uid: true,
              envelope: true,
              size: true,
              flags: true,
              bodyStructure: true,
              headers: ['list-unsubscribe', 'list-unsubscribe-post', 'content-type'],
            }, { uid: true });

            for await (const msg of messages) {
              try {
                const email = parseMessage(msg, folder);
                folderMap.set(email.uid, email);
                folderProcessed++;
                totalProcessed++;
              } catch (parseErr: any) {
                console.warn(`[scan] Failed to parse message uid=${msg?.uid} in ${folder}:`, parseErr.message);
              }
            }

            // Send progress after each batch
            const elapsed = Date.now() - startTime;
            const throughput = totalProcessed > 0 ? totalProcessed / (elapsed / 1000) : 0;
            const remaining = totalEmails > totalProcessed && throughput > 0 ? ((totalEmails - totalProcessed) / throughput) * 1000 : 0;

            sseManager.sendEvent(sessionId, 'scan_progress', {
              status: 'scanning',
              currentFolder: folder,
              folderProcessed,
              folderTotal,
              totalProcessed,
              totalEmails,
              percentComplete: totalEmails > 0 ? (totalProcessed / totalEmails) * 100 : (fi / scannable.length) * 100,
              foldersCompleted,
              totalFolders: scannable.length,
              elapsedMs: elapsed,
              estimatedRemainingMs: remaining,
              throughput,
            });
          } catch (fetchErr: any) {
            console.error(`[scan] Fetch error in ${folder}:`, fetchErr.message);
          }
        }
        folderEmailCount = folderProcessed;
        console.log(`[scan] ${folder}: done (${folderProcessed} emails in ${Date.now() - folderStart}ms)`);
      } finally {
        lock.release();
      }
    } catch (folderErr: any) {
      console.error(`[scan] Folder error ${folder}:`, folderErr.message);
      sseManager.sendEvent(sessionId, 'scan_error', { folder, error: folderErr.message, recoverable: true });
    }

    foldersCompleted++;
    sseManager.sendEvent(sessionId, 'scan_folder_complete', { folder, emailCount: folderEmailCount, duration: Date.now() - folderStart, errors: 0 });
  }

  // Compute analytics
  console.log(`[scan] Computing analytics for ${totalProcessed} emails...`);
  sseManager.sendEvent(sessionId, 'scan_analytics_computing', { message: 'Computing analytics...' });
  const analytics = computeAnalytics(session);

  session.scan.status = signal.aborted ? 'cancelled' : 'complete';
  session.scan.results = analytics;
  console.log(`[scan] Scan complete: ${totalProcessed} emails in ${Date.now() - startTime}ms`);

  sseManager.sendEvent(sessionId, 'scan_complete', {
    scanId: session.scan.scanId,
    totalEmails: totalProcessed,
    totalFolders: foldersCompleted,
    totalDuration: Date.now() - startTime,
    analytics,
  });
}

function parseMessage(msg: any, folder: string): EmailMetadata {
  const envelope = msg.envelope || {};
  const from = parseAddress(envelope.from);
  const to = (envelope.to || []).map((a: any) => parseAddressObj(a));
  const cc = (envelope.cc || []).map((a: any) => parseAddressObj(a));

  const flags = parseFlags(msg.flags);
  const attachments = parseAttachments(msg.bodyStructure);
  const unsubscribe = parseUnsubscribe(msg.headers);
  const rawHeaders = parseRawHeaders(msg.headers);

  const email: EmailMetadata = {
    uid: msg.uid,
    folder,
    messageId: envelope.messageId || '',
    from,
    to,
    cc,
    subject: envelope.subject || '',
    dateSent: envelope.date ? new Date(envelope.date).toISOString() : new Date().toISOString(),
    dateReceived: msg.internalDate ? new Date(msg.internalDate).toISOString() : (envelope.date ? new Date(envelope.date).toISOString() : new Date().toISOString()),
    sizeBytes: msg.size || 0,
    flags,
    hasAttachments: attachments.length > 0,
    attachmentCount: attachments.length,
    attachmentSizeBytes: attachments.reduce((s: number, a: AttachmentInfo) => s + a.sizeBytes, 0),
    attachments,
    contentType: '',
    category: 'unknown',
    categoryConfidence: 0,
    categoryIsUserOverride: false,
    unsubscribe,
    hasOneClickUnsubscribe: unsubscribe?.oneClick || false,
    rawHeaders,
  };

  // Categorize
  const cat = categorizeEmail(email);
  email.category = cat.category;
  email.categoryConfidence = cat.confidence;

  return email;
}

function parseAddress(addrs: any[]): EmailAddress {
  if (!addrs || addrs.length === 0) return { email: '', name: '', domain: '', raw: '' };
  const a = addrs[0];
  const email = (a.address || '').toLowerCase().trim();
  const name = a.name || '';
  const domain = email.includes('@') ? email.split('@')[1] : '';
  return { email, name, domain, raw: `${name} <${email}>` };
}

function parseAddressObj(a: any): EmailAddress {
  const email = (a.address || '').toLowerCase().trim();
  const name = a.name || '';
  const domain = email.includes('@') ? email.split('@')[1] : '';
  return { email, name, domain, raw: `${name} <${email}>` };
}

function parseFlags(flags: Set<string> | string[]): EmailFlags {
  const f = flags instanceof Set ? flags : new Set(flags || []);
  return {
    seen: f.has('\\Seen'),
    flagged: f.has('\\Flagged'),
    answered: f.has('\\Answered'),
    deleted: f.has('\\Deleted'),
    draft: f.has('\\Draft'),
    custom: [],
  };
}

function parseAttachments(structure: any): AttachmentInfo[] {
  if (!structure) return [];
  const attachments: AttachmentInfo[] = [];

  function walk(node: any, prefix: string) {
    if (!node) return;
    if (node.childNodes && node.childNodes.length > 0) {
      for (let i = 0; i < node.childNodes.length; i++) {
        walk(node.childNodes[i], prefix ? `${prefix}.${i + 1}` : `${i + 1}`);
      }
      return;
    }
    const type = `${node.type || ''}/${node.subtype || ''}`.toLowerCase();
    const disp = (node.disposition || '').toLowerCase();
    const filename = node.dispositionParameters?.filename || node.parameters?.name || '';
    if (disp === 'attachment' || (filename && disp !== 'inline') || (type !== 'text/plain' && type !== 'text/html' && !type.startsWith('multipart/'))) {
      if (node.size) {
        attachments.push({
          filename: filename || 'unnamed',
          mimeType: type,
          sizeBytes: node.size || 0,
          disposition: disp === 'inline' ? 'inline' : 'attachment',
          partNumber: prefix || '1',
        });
      }
    }
  }

  walk(structure, '');
  return attachments;
}

function parseUnsubscribe(headers: any): { url: string | null; mailto: string | null; oneClick: boolean; raw: string } | null {
  if (!headers) return null;
  let raw = '';
  if (headers instanceof Map) {
    raw = headers.get('list-unsubscribe') || '';
  } else if (typeof headers === 'object') {
    raw = headers['list-unsubscribe'] || '';
  }
  if (!raw) return null;

  let url: string | null = null;
  let mailto: string | null = null;
  const matches = raw.match(/<([^>]+)>/g);
  if (matches) {
    for (const m of matches) {
      const val = m.slice(1, -1);
      if (val.startsWith('http://') || val.startsWith('https://')) url = val;
      else if (val.startsWith('mailto:')) mailto = val.replace('mailto:', '');
    }
  }

  let oneClick = false;
  let postHeader = '';
  if (headers instanceof Map) postHeader = headers.get('list-unsubscribe-post') || '';
  else if (typeof headers === 'object') postHeader = headers['list-unsubscribe-post'] || '';
  if (postHeader.includes('List-Unsubscribe=One-Click')) oneClick = true;

  return { url, mailto, oneClick, raw };
}

function parseRawHeaders(headers: any): Record<string, string> {
  const result: Record<string, string> = {};
  if (!headers) return result;
  if (headers instanceof Map) {
    headers.forEach((v: string, k: string) => { result[k.toLowerCase()] = v; });
  } else if (typeof headers === 'object') {
    for (const [k, v] of Object.entries(headers)) {
      result[k.toLowerCase()] = String(v);
    }
  }
  return result;
}

function computeAnalytics(session: any) {
  const allEmails: EmailMetadata[] = [];
  for (const [, folderMap] of session.scan.emails) {
    for (const [, email] of folderMap) {
      allEmails.push(email);
    }
  }

  const now = Date.now();
  const senderMap = new Map<string, any>();
  const domainMap = new Map<string, any>();
  const folderCounts: Record<string, number> = {};
  const folderSizes: Record<string, number> = {};
  const categoryBreakdown: Record<string, number> = {};
  const dayOfWeekCounts = new Array(7).fill(0);
  const hourOfDayCounts = new Array(24).fill(0);
  let totalSize = 0, readCount = 0, unreadCount = 0, flaggedCount = 0;
  let emailsWithAttachments = 0, totalAttachmentSize = 0;
  const attachByType = new Map<string, { count: number; sizeBytes: number }>();
  const subSenders = new Set<string>();

  const ageBucketDefs = [
    { label: '0-7d', minDays: 0, maxDays: 7 },
    { label: '8-30d', minDays: 8, maxDays: 30 },
    { label: '1-3mo', minDays: 31, maxDays: 90 },
    { label: '3-6mo', minDays: 91, maxDays: 180 },
    { label: '6-12mo', minDays: 181, maxDays: 365 },
    { label: '1-2yr', minDays: 366, maxDays: 730 },
    { label: '2-5yr', minDays: 731, maxDays: 1825 },
    { label: '5yr+', minDays: 1826, maxDays: null },
  ];
  const ageCounts = new Array(ageBucketDefs.length).fill(0);
  const ageSizes = new Array(ageBucketDefs.length).fill(0);

  for (const e of allEmails) {
    totalSize += e.sizeBytes;
    folderCounts[e.folder] = (folderCounts[e.folder] || 0) + 1;
    folderSizes[e.folder] = (folderSizes[e.folder] || 0) + e.sizeBytes;
    if (e.flags.seen) readCount++; else unreadCount++;
    if (e.flags.flagged) flaggedCount++;
    categoryBreakdown[e.category] = (categoryBreakdown[e.category] || 0) + 1;

    const d = new Date(e.dateSent);
    dayOfWeekCounts[d.getDay()]++;
    hourOfDayCounts[d.getHours()]++;

    const ageDays = Math.floor((now - d.getTime()) / 86400000);
    for (let i = 0; i < ageBucketDefs.length; i++) {
      const b = ageBucketDefs[i];
      if (ageDays >= b.minDays && (b.maxDays === null || ageDays <= b.maxDays)) { ageCounts[i]++; ageSizes[i] += e.sizeBytes; break; }
    }

    const sk = e.from.email.toLowerCase();
    if (!senderMap.has(sk)) senderMap.set(sk, { email: e.from.email, name: e.from.name, domain: e.from.domain, count: 0, totalSizeBytes: 0, oldestDate: e.dateSent, newestDate: e.dateSent, category: e.category, readCount: 0, unreadCount: 0 });
    const s = senderMap.get(sk)!;
    s.count++; s.totalSizeBytes += e.sizeBytes;
    if (e.dateSent < s.oldestDate) s.oldestDate = e.dateSent;
    if (e.dateSent > s.newestDate) s.newestDate = e.dateSent;
    if (e.flags.seen) s.readCount++; else s.unreadCount++;

    const dk = e.from.domain.toLowerCase();
    if (!domainMap.has(dk)) domainMap.set(dk, { domain: e.from.domain, count: 0, totalSizeBytes: 0, uniqueSenders: 0, categories: {} });
    const dm = domainMap.get(dk)!;
    dm.count++; dm.totalSizeBytes += e.sizeBytes;
    dm.categories[e.category] = (dm.categories[e.category] || 0) + 1;

    if (e.hasAttachments) {
      emailsWithAttachments++;
      totalAttachmentSize += e.attachmentSizeBytes;
      for (const a of e.attachments) {
        const t = a.mimeType.split('/')[0];
        if (!attachByType.has(t)) attachByType.set(t, { count: 0, sizeBytes: 0 });
        const at = attachByType.get(t)!;
        at.count++; at.sizeBytes += a.sizeBytes;
      }
    }

    if (e.unsubscribe) subSenders.add(sk);
  }

  let cumCount = 0;
  const ageBuckets = ageBucketDefs.map((def, i) => {
    cumCount += ageCounts[i];
    return { label: def.label, minDays: def.minDays, maxDays: def.maxDays, count: ageCounts[i], sizeBytes: ageSizes[i], percentOfTotal: allEmails.length > 0 ? (ageCounts[i] / allEmails.length) * 100 : 0, cumulativePercent: allEmails.length > 0 ? (cumCount / allEmails.length) * 100 : 0 };
  });

  const topSendersByCount = Array.from(senderMap.values()).sort((a, b) => b.count - a.count).slice(0, 100);
  const topSendersBySize = Array.from(senderMap.values()).sort((a, b) => b.totalSizeBytes - a.totalSizeBytes).slice(0, 100);
  const topDomainsByCount = Array.from(domainMap.values()).sort((a, b) => b.count - a.count).slice(0, 100);

  return {
    totalEmails: allEmails.length, totalSizeBytes: totalSize, folderCounts, folderSizes,
    topSendersByCount, topSendersBySize, topDomainsByCount, ageBuckets,
    dayOfWeekCounts, hourOfDayCounts, readUnread: { read: readCount, unread: unreadCount },
    flaggedCount, attachmentStats: { emailsWithAttachments, totalAttachmentSizeBytes: totalAttachmentSize, byType: Object.fromEntries(attachByType) },
    categoryBreakdown: categoryBreakdown as any, subscriptionCount: subSenders.size,
    uniqueSenderCount: senderMap.size, scanDurationMs: 0, scannedAt: new Date().toISOString(),
  };
}
