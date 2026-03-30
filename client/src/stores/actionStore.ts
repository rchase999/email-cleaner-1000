import { create } from 'zustand';
import type { BatchActionType, BatchActionParams, ActionProgress, BatchActionResult } from '@shared/types';

interface ActionHistoryEntry {
  id: string; timestamp: string; actionType: BatchActionType;
  filterSummary: string; emailCount: number;
  status: 'completed' | 'cancelled' | 'failed'; durationMs: number; errors: number;
}

interface ActionState {
  selectedAction: BatchActionType | null;
  actionConfig: BatchActionParams;
  dryRunMode: boolean;
  batchSize: number;
  delayMs: number;
  executionStatus: 'idle' | 'running' | 'complete' | 'cancelled' | 'error';
  progress: ActionProgress | null;
  result: BatchActionResult | null;
  undoAvailable: boolean;
  undoTimeRemaining: number;
  actionHistory: ActionHistoryEntry[];
  selectAction: (action: BatchActionType) => void;
  setDryRunMode: (dryRun: boolean) => void;
  setBatchSize: (size: number) => void;
  setDelayMs: (delay: number) => void;
  setProgress: (progress: ActionProgress) => void;
  setResult: (result: BatchActionResult) => void;
  setExecutionStatus: (status: ActionState['executionStatus']) => void;
  addHistory: (entry: ActionHistoryEntry) => void;
  clearResult: () => void;
}

export const useActionStore = create<ActionState>((set) => ({
  selectedAction: null,
  actionConfig: {},
  dryRunMode: true,
  batchSize: 200,
  delayMs: 1000,
  executionStatus: 'idle',
  progress: null,
  result: null,
  undoAvailable: false,
  undoTimeRemaining: 0,
  actionHistory: [],
  selectAction: (selectedAction) => set({ selectedAction }),
  setDryRunMode: (dryRunMode) => set({ dryRunMode }),
  setBatchSize: (batchSize) => set({ batchSize }),
  setDelayMs: (delayMs) => set({ delayMs }),
  setProgress: (progress) => set({ progress }),
  setResult: (result) => set({ result, executionStatus: result.status === 'completed' ? 'complete' : result.status === 'cancelled' ? 'cancelled' : 'error' }),
  setExecutionStatus: (executionStatus) => set({ executionStatus }),
  addHistory: (entry) => set((s) => ({ actionHistory: [entry, ...s.actionHistory].slice(0, 100) })),
  clearResult: () => set({ executionStatus: 'idle', progress: null, result: null, undoAvailable: false }),
}));
