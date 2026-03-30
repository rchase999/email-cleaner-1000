export const MAX_SCAN_BATCH_SIZE = 1000;
export const DEFAULT_SCAN_BATCH_SIZE = 500;
export const DEFAULT_ACTION_BATCH_SIZE = 200;
export const DEFAULT_ACTION_DELAY_MS = 1000;
export const SESSION_TIMEOUT_MS = 15 * 60 * 1000;
export const UNDO_TIMEOUT_MS = 30 * 1000;
export const INACTIVITY_WARNING_MS = 2 * 60 * 1000;
export const MAX_RECONNECT_ATTEMPTS = 5;
export const RECONNECT_BASE_DELAY_MS = 1000;
export const RECONNECT_MAX_DELAY_MS = 30000;
export const SSE_KEEPALIVE_INTERVAL_MS = 30000;
export const FILTER_DEBOUNCE_MS = 200;
export const SEARCH_DEBOUNCE_MS = 150;
export const MAX_SAVED_FILTERS = 50;
export const MAX_SAVED_RULES = 50;
export const CATEGORY_COLORS: Record<string, string> = {
  newsletter: '#6366f1',
  promotion: '#f59e0b',
  social: '#3b82f6',
  transactional: '#10b981',
  finance: '#059669',
  travel: '#8b5cf6',
  work: '#0ea5e9',
  personal: '#ec4899',
  automated: '#6b7280',
  unknown: '#374151',
};

export type EmailProvider = 'yahoo' | 'gmail' | 'outlook' | 'other';
export type AuthMethod = 'app-password' | 'oauth2' | 'password';

export interface ProviderConfig {
  id: EmailProvider;
  name: string;
  imapHost: string;
  imapPort: number;
  secure: boolean;
  domains: string[];
  authMethods: AuthMethod[];
  oauthSupported: boolean;
  folderMapping: Record<string, string>;  // maps standard names to provider-specific
  setupGuideUrl: string;
}

export const PROVIDERS: Record<EmailProvider, ProviderConfig> = {
  yahoo: {
    id: 'yahoo',
    name: 'Yahoo Mail',
    imapHost: 'imap.mail.yahoo.com',
    imapPort: 993,
    secure: true,
    domains: [
      'yahoo.com', 'yahoo.co.uk', 'yahoo.ca', 'yahoo.com.au', 'yahoo.co.jp',
      'yahoo.co.in', 'yahoo.fr', 'yahoo.de', 'yahoo.it', 'yahoo.es',
      'yahoo.co.nz', 'yahoo.com.sg', 'yahoo.com.ph', 'yahoo.com.hk',
      'yahoo.com.tw', 'yahoo.com.br', 'yahoo.com.ar', 'yahoo.com.mx',
      'yahoo.com.co', 'ymail.com', 'rocketmail.com', 'aol.com',
    ],
    authMethods: ['app-password'],
    oauthSupported: false,
    folderMapping: { trash: 'Trash', spam: 'Bulk Mail', drafts: 'Draft', sent: 'Sent', archive: 'Archive' },
    setupGuideUrl: 'https://login.yahoo.com/account/security',
  },
  gmail: {
    id: 'gmail',
    name: 'Gmail',
    imapHost: 'imap.gmail.com',
    imapPort: 993,
    secure: true,
    domains: ['gmail.com', 'googlemail.com'],
    authMethods: ['oauth2', 'app-password'],
    oauthSupported: true,
    folderMapping: { trash: '[Gmail]/Trash', spam: '[Gmail]/Spam', drafts: '[Gmail]/Drafts', sent: '[Gmail]/Sent Mail', archive: '[Gmail]/All Mail' },
    setupGuideUrl: 'https://myaccount.google.com/apppasswords',
  },
  outlook: {
    id: 'outlook',
    name: 'Outlook',
    imapHost: 'outlook.office365.com',
    imapPort: 993,
    secure: true,
    domains: ['outlook.com', 'hotmail.com', 'live.com', 'msn.com', 'hotmail.co.uk', 'hotmail.fr', 'outlook.co.uk', 'live.co.uk'],
    authMethods: ['oauth2'],
    oauthSupported: true,
    folderMapping: { trash: 'Deleted Items', spam: 'Junk Email', drafts: 'Drafts', sent: 'Sent Items', archive: 'Archive' },
    setupGuideUrl: 'https://account.microsoft.com/security',
  },
  other: {
    id: 'other',
    name: 'Other IMAP',
    imapHost: '',
    imapPort: 993,
    secure: true,
    domains: [],
    authMethods: ['password', 'app-password'],
    oauthSupported: false,
    folderMapping: { trash: 'Trash', spam: 'Spam', drafts: 'Drafts', sent: 'Sent', archive: 'Archive' },
    setupGuideUrl: '',
  },
};
