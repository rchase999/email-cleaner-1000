import { create } from 'zustand';
import type { ViewType } from '@shared/types';

interface UIState {
  activeView: ViewType;
  activeModal: string | null;
  modalData: any;
  previewPanelOpen: boolean;
  previewEmail: { folder: string; uid: number } | null;
  setActiveView: (view: ViewType) => void;
  openModal: (modal: string, data?: any) => void;
  closeModal: () => void;
  openPreview: (folder: string, uid: number) => void;
  closePreview: () => void;
}

export const useUIStore = create<UIState>((set) => ({
  activeView: 'scan',
  activeModal: null,
  modalData: null,
  previewPanelOpen: false,
  previewEmail: null,
  setActiveView: (activeView) => set({ activeView }),
  openModal: (activeModal, modalData = null) => set({ activeModal, modalData }),
  closeModal: () => set({ activeModal: null, modalData: null }),
  openPreview: (folder, uid) => set({ previewPanelOpen: true, previewEmail: { folder, uid } }),
  closePreview: () => set({ previewPanelOpen: false, previewEmail: null }),
}));
