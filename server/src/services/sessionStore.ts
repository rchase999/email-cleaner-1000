import { v4 as uuidv4 } from 'uuid';
import type { ImapFlow } from 'imapflow';
import type { EmailMetadata, ScanResults, BatchActionResult, FolderInfo } from '@email-cleanup/shared';

export interface Session {
  id: string;
  email: string;
  provider: import('@email-cleanup/shared').EmailProvider;
  imapClient: ImapFlow;
  connectedAt: number;
  lastActivity: number;
  inactivityTimer: ReturnType<typeof setTimeout> | null;
  scan: {
    status: 'idle' | 'running' | 'complete' | 'cancelled' | 'error';
    scanId: string | null;
    abortController: AbortController | null;
    results: ScanResults | null;
    emails: Map<string, Map<number, EmailMetadata>>;
  };
  action: {
    status: 'idle' | 'running' | 'complete' | 'cancelled' | 'error';
    actionId: string | null;
    abortController: AbortController | null;
    result: BatchActionResult | null;
    undoData: Map<string, { originalFolders: Map<number, string>; result: BatchActionResult }>;
  };
  folders: FolderInfo[] | null;
}

class SessionStore {
  private sessions: Map<string, Session> = new Map();
  private timeoutMs: number;

  constructor() {
    this.timeoutMs = parseInt(process.env.SESSION_TIMEOUT_MS || '900000', 10);
  }

  create(email: string, provider: import('@email-cleanup/shared').EmailProvider, imapClient: ImapFlow): Session {
    const id = uuidv4();
    const session: Session = {
      id,
      email,
      provider,
      imapClient,
      connectedAt: Date.now(),
      lastActivity: Date.now(),
      inactivityTimer: null,
      scan: {
        status: 'idle',
        scanId: null,
        abortController: null,
        results: null,
        emails: new Map(),
      },
      action: {
        status: 'idle',
        actionId: null,
        abortController: null,
        result: null,
        undoData: new Map(),
      },
      folders: null,
    };

    session.inactivityTimer = this.startInactivityTimer(id);
    this.sessions.set(id, session);
    return session;
  }

  get(id: string): Session | undefined {
    return this.sessions.get(id);
  }

  getAll(): Session[] {
    return Array.from(this.sessions.values());
  }

  updateActivity(id: string): void {
    const session = this.sessions.get(id);
    if (session) {
      session.lastActivity = Date.now();
      if (session.inactivityTimer) clearTimeout(session.inactivityTimer);
      session.inactivityTimer = this.startInactivityTimer(id);
    }
  }

  destroy(id: string): void {
    const session = this.sessions.get(id);
    if (!session) return;

    // Cancel operations
    session.scan.abortController?.abort();
    session.action.abortController?.abort();

    // Close IMAP
    try { session.imapClient.logout(); } catch {}

    // Clear timer
    if (session.inactivityTimer) clearTimeout(session.inactivityTimer);

    // Clear data
    session.scan.emails.clear();
    session.scan.results = null;
    session.action.undoData.clear();

    this.sessions.delete(id);
    console.log(`[session] Destroyed session ${id.substring(0, 8)}`);
  }

  private startInactivityTimer(id: string): ReturnType<typeof setTimeout> {
    return setTimeout(() => {
      console.log(`[session] Session ${id.substring(0, 8)} timed out due to inactivity`);
      this.destroy(id);
    }, this.timeoutMs);
  }
}

export const sessionStore = new SessionStore();
