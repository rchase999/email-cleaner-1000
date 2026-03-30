import { create } from 'zustand';
import type { EmailMetadata, FolderInfo, ScanProgress, ScanResults } from '@shared/types';

interface EmailState {
  emails: EmailMetadata[];
  emailIndex: Map<string, EmailMetadata>;
  totalEmails: number;
  folders: FolderInfo[];
  selectedFolders: string[];
  scanStatus: 'idle' | 'running' | 'complete' | 'cancelled' | 'error';
  scanProgress: ScanProgress | null;
  analytics: ScanResults | null;
  setFolders: (folders: FolderInfo[]) => void;
  setSelectedFolders: (folders: string[]) => void;
  addEmailBatch: (batch: EmailMetadata[]) => void;
  setScanStatus: (status: EmailState['scanStatus']) => void;
  setScanProgress: (progress: ScanProgress) => void;
  setAnalytics: (analytics: ScanResults) => void;
  clearAll: () => void;
}

export const useEmailStore = create<EmailState>((set, get) => ({
  emails: [],
  emailIndex: new Map(),
  totalEmails: 0,
  folders: [],
  selectedFolders: [],
  scanStatus: 'idle',
  scanProgress: null,
  analytics: null,

  setFolders: (folders) => set({ folders }),
  setSelectedFolders: (selectedFolders) => set({ selectedFolders }),

  addEmailBatch: (batch) => {
    const { emails, emailIndex } = get();
    const newEmails = [...emails, ...batch];
    const newIndex = new Map(emailIndex);
    for (const e of batch) newIndex.set(`${e.folder}:${e.uid}`, e);
    set({ emails: newEmails, emailIndex: newIndex, totalEmails: newEmails.length });
  },

  setScanStatus: (scanStatus) => set({ scanStatus }),
  setScanProgress: (scanProgress) => set({ scanProgress }),
  setAnalytics: (analytics) => set({ analytics }),
  clearAll: () => set({ emails: [], emailIndex: new Map(), totalEmails: 0, scanStatus: 'idle', scanProgress: null, analytics: null }),
}));
