import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { AppSettings, PerformanceSettings, SafetySettings, AppearanceSettings, CategorizationSettings } from '@shared/types';
import { DEFAULT_SETTINGS } from '@shared/types';

interface SettingsState {
  settings: AppSettings;
  updatePerformance: (u: Partial<PerformanceSettings>) => void;
  updateSafety: (u: Partial<SafetySettings>) => void;
  updateAppearance: (u: Partial<AppearanceSettings>) => void;
  updateCategorization: (u: Partial<CategorizationSettings>) => void;
  resetToDefaults: () => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      settings: DEFAULT_SETTINGS,
      updatePerformance: (u) => set((s) => ({ settings: { ...s.settings, performance: { ...s.settings.performance, ...u } } })),
      updateSafety: (u) => set((s) => ({ settings: { ...s.settings, safety: { ...s.settings.safety, ...u } } })),
      updateAppearance: (u) => set((s) => ({ settings: { ...s.settings, appearance: { ...s.settings.appearance, ...u } } })),
      updateCategorization: (u) => set((s) => ({ settings: { ...s.settings, categorization: { ...s.settings.categorization, ...u } } })),
      resetToDefaults: () => set({ settings: DEFAULT_SETTINGS }),
    }),
    { name: 'email-cleanup-settings', storage: createJSONStorage(() => localStorage) }
  )
);
