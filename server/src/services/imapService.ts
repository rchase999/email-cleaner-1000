import { ImapFlow } from 'imapflow';
import type { FolderInfo, FolderType } from '@email-cleanup/shared';
import { PROVIDERS, type EmailProvider, type AuthMethod } from '@email-cleanup/shared';

export interface ImapConnectionOptions {
  provider: EmailProvider;
  email: string;
  authMethod: AuthMethod;
  password?: string;
  oauthAccessToken?: string;
  // For custom IMAP
  imapHost?: string;
  imapPort?: number;
}

export async function createImapClient(options: ImapConnectionOptions): Promise<ImapFlow> {
  const providerConfig = PROVIDERS[options.provider];
  const host = options.imapHost || providerConfig.imapHost;
  const port = options.imapPort || providerConfig.imapPort;

  const auth: any = { user: options.email };

  if (options.authMethod === 'oauth2' && options.oauthAccessToken) {
    auth.accessToken = options.oauthAccessToken;
  } else {
    auth.pass = options.password || '';
  }

  console.log(`[imap] Connecting to ${host}:${port} as ${options.email} via ${options.authMethod}`);

  const client = new ImapFlow({
    host,
    port,
    secure: providerConfig.secure,
    auth,
    logger: false,
    greetingTimeout: 15000,
    socketTimeout: 60000,
  });

  // Prevent unhandled error events from crashing the server
  client.on('error', (err: Error) => {
    console.error(`[imap] Connection error for ${options.email}:`, err.message);
  });

  await client.connect();
  console.log(`[imap] Connected successfully to ${host} as ${options.email}`);
  return client;
}

export function classifyFolder(name: string, specialUse?: string, provider?: EmailProvider): FolderType {
  if (specialUse) {
    if (specialUse === '\\Inbox') return 'inbox';
    if (specialUse === '\\Sent') return 'sent';
    if (specialUse === '\\Drafts') return 'drafts';
    if (specialUse === '\\Trash') return 'trash';
    if (specialUse === '\\Junk') return 'spam';
    if (specialUse === '\\Archive') return 'archive';
    if (specialUse === '\\All') return 'archive';
  }

  const lower = name.toLowerCase();
  const path = lower;

  // Gmail-specific folder names
  if (provider === 'gmail') {
    if (path.includes('[gmail]/trash')) return 'trash';
    if (path.includes('[gmail]/spam')) return 'spam';
    if (path.includes('[gmail]/drafts')) return 'drafts';
    if (path.includes('[gmail]/sent mail')) return 'sent';
    if (path.includes('[gmail]/all mail')) return 'archive';
    if (path.includes('[gmail]/starred')) return 'custom';
    if (path.includes('[gmail]/important')) return 'custom';
  }

  // Outlook-specific folder names
  if (provider === 'outlook') {
    if (lower === 'deleted items') return 'trash';
    if (lower === 'junk email' || lower === 'junk') return 'spam';
    if (lower === 'sent items') return 'sent';
  }

  // Generic folder name matching
  if (lower === 'inbox') return 'inbox';
  if (lower === 'sent' || lower === 'sent items' || lower === 'sent messages') return 'sent';
  if (lower === 'draft' || lower === 'drafts') return 'drafts';
  if (lower === 'trash' || lower === 'deleted items' || lower === 'deleted messages') return 'trash';
  if (lower === 'bulk mail' || lower === 'spam' || lower === 'junk' || lower === 'junk email') return 'spam';
  if (lower === 'archive' || lower === 'all mail') return 'archive';

  return 'custom';
}

export function getFolderDisplayName(type: FolderType, originalName: string): string {
  const map: Record<string, string> = {
    inbox: 'Inbox', sent: 'Sent', drafts: 'Drafts',
    trash: 'Trash', spam: 'Spam', archive: 'Archive',
  };
  return map[type] || originalName;
}

export async function listFolders(client: ImapFlow, provider?: EmailProvider): Promise<FolderInfo[]> {
  const allMailboxes = await client.list();
  // Filter out non-selectable namespace folders (e.g. Gmail's "[Gmail]" container)
  const mailboxes = allMailboxes.filter((mb: any) => {
    const flags = mb.flags ? Array.from(mb.flags).map((f: any) => String(f).toLowerCase()) : [];
    return !flags.includes('\\noselect') && !flags.includes('\\nonexistent');
  });

  // Build folder info without counts first (instant)
  const folders: FolderInfo[] = mailboxes.map((mb) => {
    const type = classifyFolder(mb.name, mb.specialUse as string | undefined, provider);
    return {
      name: mb.name,
      path: mb.path,
      delimiter: mb.delimiter || '/',
      parent: mb.parentPath || null,
      type,
      displayName: getFolderDisplayName(type, mb.name),
      totalMessages: 0,
      unseenMessages: 0,
      recentMessages: 0,
      specialUse: (mb.specialUse as string) || null,
      children: [],
    };
  });

  // Fetch status for all folders in parallel batches of 5
  // (IMAP is single-connection, but pipelining status commands is faster than sequential awaits)
  const BATCH = 5;
  for (let i = 0; i < folders.length; i += BATCH) {
    const batch = folders.slice(i, i + BATCH);
    await Promise.all(batch.map(async (folder) => {
      try {
        const status = await client.status(folder.path, { messages: true, unseen: true });
        folder.totalMessages = status.messages || 0;
        folder.unseenMessages = status.unseen || 0;
      } catch (err: any) {
        console.warn(`[imap] Failed to get status for folder "${folder.path}":`, err.message);
      }
    }));
  }

  return buildFolderTree(folders);
}

function buildFolderTree(flat: FolderInfo[]): FolderInfo[] {
  const map = new Map<string, FolderInfo>();
  for (const f of flat) map.set(f.path, f);

  const roots: FolderInfo[] = [];
  for (const f of flat) {
    if (f.parent && map.has(f.parent)) {
      map.get(f.parent)!.children.push(f);
    } else {
      roots.push(f);
    }
  }
  return roots;
}
