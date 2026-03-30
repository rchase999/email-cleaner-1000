// Email metadata types
export interface EmailMetadata {
  uid: number;
  folder: string;
  messageId: string;
  from: EmailAddress;
  to: EmailAddress[];
  cc: EmailAddress[];
  subject: string;
  dateSent: string;
  dateReceived: string;
  sizeBytes: number;
  flags: EmailFlags;
  hasAttachments: boolean;
  attachmentCount: number;
  attachmentSizeBytes: number;
  attachments: AttachmentInfo[];
  contentType: string;
  category: EmailCategory;
  categoryConfidence: number;
  categoryIsUserOverride: boolean;
  unsubscribe: UnsubscribeInfo | null;
  hasOneClickUnsubscribe: boolean;
  rawHeaders: Record<string, string>;
}

export interface EmailAddress {
  email: string;
  name: string;
  domain: string;
  raw: string;
}

export interface EmailFlags {
  seen: boolean;
  flagged: boolean;
  answered: boolean;
  deleted: boolean;
  draft: boolean;
  custom: string[];
}

export interface AttachmentInfo {
  filename: string;
  mimeType: string;
  sizeBytes: number;
  disposition: 'attachment' | 'inline';
  partNumber: string;
}

export type EmailCategory =
  | 'newsletter' | 'promotion' | 'social' | 'transactional'
  | 'finance' | 'travel' | 'work' | 'personal' | 'automated' | 'unknown';

export interface UnsubscribeInfo {
  url: string | null;
  mailto: string | null;
  oneClick: boolean;
  raw: string;
}

// Filter types
export interface FilterConfig {
  id: string;
  name: string;
  root: FilterGroup;
  createdAt: string;
  updatedAt: string;
}

export interface FilterGroup {
  id: string;
  type: 'group';
  operator: 'AND' | 'OR';
  negate: boolean;
  children: (FilterCondition | FilterGroup)[];
}

export interface FilterCondition {
  id: string;
  type: 'condition';
  field: FilterField;
  operator: FilterOperator;
  value: FilterValue;
  negate: boolean;
}

export type FilterField =
  | 'senderEmail' | 'senderDomain' | 'senderName' | 'subject'
  | 'dateSent' | 'dateReceived' | 'size' | 'readStatus'
  | 'flaggedStatus' | 'hasAttachments' | 'attachmentSize'
  | 'folder' | 'category' | 'categoryConfidence' | 'hasUnsubscribe'
  | 'to' | 'cc';

export type FilterOperator =
  | 'equals' | 'notEquals' | 'contains' | 'notContains'
  | 'startsWith' | 'endsWith' | 'regex'
  | 'greaterThan' | 'lessThan' | 'between'
  | 'before' | 'after' | 'olderThan' | 'newerThan'
  | 'is' | 'isNot' | 'isEmpty' | 'isNotEmpty' | 'in' | 'notIn';

export type FilterValue =
  | string | number | boolean | string[]
  | { value: number; unit: 'days' | 'weeks' | 'months' | 'years' }
  | { start: string; end: string }
  | { value: number; unit: 'KB' | 'MB' | 'GB' }
  | { min: number; max: number; unit: 'KB' | 'MB' | 'GB' };

// Batch action types
export type BatchActionType =
  | 'moveToTrash' | 'permanentDelete' | 'archive' | 'moveToFolder'
  | 'markAsRead' | 'markAsUnread' | 'flag' | 'unflag' | 'exportCsv';

export interface BatchAction {
  id: string;
  type: BatchActionType;
  params: BatchActionParams;
  filter: FilterConfig;
  specificUids?: { folder: string; uids: number[] }[];
  dryRun: boolean;
  batchConfig: { batchSize: number; delayMs: number; maxRetries: number; };
}

export interface BatchActionParams {
  targetFolder?: string;
  createFolderIfMissing?: boolean;
  exportColumns?: string[];
}

export interface BatchActionResult {
  actionId: string;
  status: 'completed' | 'cancelled' | 'failed';
  totalMatched: number;
  totalProcessed: number;
  totalFailed: number;
  batchesCompleted: number;
  durationMs: number;
  throughput: number;
  errors: ActionError[];
  completedAt: string;
}

export interface ActionError {
  folder: string;
  uid: number;
  error: string;
  timestamp: string;
}

export interface ActionProgress {
  actionId: string;
  actionType: BatchActionType;
  currentFolder: string;
  processed: number;
  total: number;
  percentComplete: number;
  batchNumber: number;
  totalBatches: number;
  estimatedSecondsRemaining: number;
  emailsPerSecond: number;
  errors: number;
}

// Scan types
export interface ScanConfig {
  folders: string[];
  batchSize: number;
}

export interface ScanProgress {
  status: 'initializing' | 'scanning' | 'computing' | 'complete' | 'error' | 'cancelled';
  currentFolder: string;
  folderProcessed: number;
  folderTotal: number;
  totalProcessed: number;
  totalEmails: number;
  percentComplete: number;
  foldersCompleted: number;
  totalFolders: number;
  elapsedMs: number;
  estimatedRemainingMs: number;
  throughput: number;
}

export interface ScanResults {
  totalEmails: number;
  totalSizeBytes: number;
  folderCounts: Record<string, number>;
  folderSizes: Record<string, number>;
  topSendersByCount: SenderStats[];
  topSendersBySize: SenderStats[];
  topDomainsByCount: DomainStats[];
  ageBuckets: AgeBucket[];
  dayOfWeekCounts: number[];
  hourOfDayCounts: number[];
  readUnread: { read: number; unread: number };
  flaggedCount: number;
  attachmentStats: {
    emailsWithAttachments: number;
    totalAttachmentSizeBytes: number;
    byType: Record<string, { count: number; sizeBytes: number }>;
  };
  categoryBreakdown: Record<EmailCategory, number>;
  subscriptionCount: number;
  uniqueSenderCount: number;
  scanDurationMs: number;
  scannedAt: string;
}

export interface SenderStats {
  email: string;
  name: string;
  domain: string;
  count: number;
  totalSizeBytes: number;
  oldestDate: string;
  newestDate: string;
  category: EmailCategory;
  readCount: number;
  unreadCount: number;
}

export interface DomainStats {
  domain: string;
  count: number;
  totalSizeBytes: number;
  uniqueSenders: number;
  categories: Record<EmailCategory, number>;
}

export interface AgeBucket {
  label: string;
  minDays: number;
  maxDays: number | null;
  count: number;
  sizeBytes: number;
  percentOfTotal: number;
  cumulativePercent: number;
}

// Subscription types
export interface Subscription {
  id: string;
  senderName: string;
  senderEmail: string;
  domain: string;
  emailCount: number;
  frequencyPerWeek: number;
  frequencyPerMonth: number;
  firstReceivedDate: string;
  lastReceivedDate: string;
  totalSizeBytes: number;
  unsubscribe: UnsubscribeInfo;
  category: EmailCategory;
  unsubscribeStatus: UnsubscribeStatus;
  lastUnsubscribeAttempt: string | null;
}

export type UnsubscribeStatus = 'not_attempted' | 'initiated' | 'confirmed' | 'failed' | 'manual_required';

// Folder types
export interface FolderInfo {
  name: string;
  path: string;
  delimiter: string;
  parent: string | null;
  type: FolderType;
  displayName: string;
  totalMessages: number;
  unseenMessages: number;
  recentMessages: number;
  specialUse: string | null;
  children: FolderInfo[];
}

export type FolderType = 'inbox' | 'sent' | 'drafts' | 'trash' | 'spam' | 'archive' | 'custom';

// Settings types
export interface AppSettings {
  performance: PerformanceSettings;
  safety: SafetySettings;
  appearance: AppearanceSettings;
  categorization: CategorizationSettings;
}

export interface PerformanceSettings {
  scanBatchSize: 100 | 250 | 500 | 1000;
  actionBatchSize: 50 | 100 | 200 | 500;
  actionDelayMs: 0 | 500 | 1000 | 2000 | 5000;
  maxConcurrentConnections: 1 | 2 | 3;
  sseReconnectTimeoutMs: 5000 | 10000 | 30000;
}

export interface SafetySettings {
  dryRunDefault: boolean;
  undoTimeoutSeconds: 15 | 30 | 60 | 120;
  requireTypingForDelete: boolean;
  protectedFolders: string[];
  maxEmailsPerAction: 500 | 1000 | 5000 | 10000 | -1;
}

export interface AppearanceSettings {
  theme: 'dark' | 'light' | 'system';
  accentColor: 'cyan' | 'green' | 'blue' | 'purple' | 'orange' | 'red';
  fontSize: 'small' | 'medium' | 'large';
  animationSpeed: 'off' | 'reduced' | 'normal' | 'fast';
  numberFormat: 'comma' | 'period';
  dateFormat: 'MM/DD/YYYY' | 'DD/MM/YYYY' | 'YYYY-MM-DD' | 'relative';
}

export interface CategorizationSettings {
  enabled: boolean;
  customDomainRules: Record<string, EmailCategory>;
  customSenderPatternRules: { pattern: string; category: EmailCategory }[];
  customSubjectRules: { keyword: string; category: EmailCategory }[];
  disabledBuiltinRules: string[];
}

export const DEFAULT_SETTINGS: AppSettings = {
  performance: {
    scanBatchSize: 500,
    actionBatchSize: 200,
    actionDelayMs: 1000,
    maxConcurrentConnections: 1,
    sseReconnectTimeoutMs: 10000,
  },
  safety: {
    dryRunDefault: true,
    undoTimeoutSeconds: 30,
    requireTypingForDelete: true,
    protectedFolders: ['Sent', 'Draft'],
    maxEmailsPerAction: 5000,
  },
  appearance: {
    theme: 'dark',
    accentColor: 'cyan',
    fontSize: 'medium',
    animationSpeed: 'normal',
    numberFormat: 'comma',
    dateFormat: 'relative',
  },
  categorization: {
    enabled: true,
    customDomainRules: {},
    customSenderPatternRules: [],
    customSubjectRules: [],
    disabledBuiltinRules: [],
  },
};

// View types
export type ViewType = 'scan' | 'dashboard' | 'filter' | 'actions' | 'unsubscribe' | 'rules' | 'settings' | 'history';

// Connection types
export interface ConnectRequest {
  provider: import('./constants').EmailProvider;
  email: string;
  authMethod: import('./constants').AuthMethod;
  appPassword?: string;
  oauthToken?: string;
  // For 'other' provider
  imapHost?: string;
  imapPort?: number;
}

export interface ConnectResponse {
  success: boolean;
  sessionId: string;
  connectedAt: string;
  provider: import('./constants').EmailProvider;
  serverInfo: {
    host: string;
    port: number;
    tls: boolean;
  };
}

export interface OAuthStartResponse {
  authUrl: string;
  state: string;
}

// FIELD_OPERATORS mapping
export const FIELD_OPERATORS: Record<FilterField, FilterOperator[]> = {
  senderEmail: ['equals', 'notEquals', 'contains', 'notContains', 'startsWith', 'endsWith', 'regex'],
  senderDomain: ['equals', 'notEquals', 'contains', 'in', 'notIn'],
  senderName: ['contains', 'notContains', 'startsWith', 'endsWith', 'isEmpty', 'isNotEmpty'],
  subject: ['contains', 'notContains', 'startsWith', 'endsWith', 'regex', 'isEmpty', 'isNotEmpty'],
  dateSent: ['before', 'after', 'between', 'olderThan', 'newerThan'],
  dateReceived: ['before', 'after', 'between', 'olderThan', 'newerThan'],
  size: ['greaterThan', 'lessThan', 'between'],
  readStatus: ['is'],
  flaggedStatus: ['is'],
  hasAttachments: ['is'],
  attachmentSize: ['greaterThan', 'lessThan', 'between'],
  folder: ['in', 'notIn'],
  category: ['in', 'notIn'],
  categoryConfidence: ['greaterThan', 'lessThan'],
  hasUnsubscribe: ['is'],
  to: ['contains', 'notContains'],
  cc: ['contains', 'notContains'],
};
