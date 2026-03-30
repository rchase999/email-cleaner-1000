import { create } from 'zustand';
import { api } from '../api';
import type { EmailProvider } from '@shared/constants';

interface ConnectionError {
  code: string;
  message: string;
  help?: string;
  retryable: boolean;
}

interface ConnectionState {
  isConnected: boolean;
  isConnecting: boolean;
  email: string | null;
  provider: EmailProvider | null;
  sessionId: string | null;
  connectedAt: number | null;
  error: ConnectionError | null;
  connect: (provider: EmailProvider, email: string, authMethod: string, password?: string, oauthToken?: string, imapHost?: string, imapPort?: number) => Promise<void>;
  connectFromOAuth: (sessionId: string, email: string, provider: EmailProvider) => void;
  disconnect: () => Promise<void>;
  clearError: () => void;
}

export const useConnectionStore = create<ConnectionState>((set, get) => ({
  isConnected: false,
  isConnecting: false,
  email: null,
  provider: null,
  sessionId: null,
  connectedAt: null,
  error: null,

  connect: async (provider, email, authMethod, password, oauthToken, imapHost, imapPort) => {
    set({ isConnecting: true, error: null });
    try {
      const data = await api.post<any>('/connect', {
        provider,
        email,
        authMethod,
        appPassword: password,
        oauthToken,
        imapHost,
        imapPort,
      });
      if (data.success) {
        set({
          isConnected: true, isConnecting: false,
          email, provider, sessionId: data.sessionId,
          connectedAt: Date.now(), error: null,
        });
      } else {
        set({
          isConnecting: false,
          error: { code: data.error, message: data.message, help: data.help, retryable: data.error !== 'AUTHENTICATION_FAILED' },
        });
      }
    } catch (err: any) {
      set({
        isConnecting: false,
        error: {
          code: err.code || 'NETWORK_ERROR',
          message: err.data?.message || err.message || 'Could not reach the backend server.',
          help: err.data?.help,
          retryable: true,
        },
      });
    }
  },

  connectFromOAuth: (sessionId, email, provider) => {
    set({
      isConnected: true, isConnecting: false,
      email, provider, sessionId,
      connectedAt: Date.now(), error: null,
    });
  },

  disconnect: async () => {
    const { sessionId } = get();
    if (sessionId) {
      try { await api.delete('/disconnect', sessionId); } catch {}
    }
    set({ isConnected: false, isConnecting: false, email: null, provider: null, sessionId: null, connectedAt: null, error: null });
  },

  clearError: () => set({ error: null }),
}));
