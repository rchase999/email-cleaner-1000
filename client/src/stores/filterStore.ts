import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { FilterConfig, FilterGroup, FilterCondition } from '@shared/types';

function newId() { return Math.random().toString(36).substring(2, 10); }

function emptyFilter(): FilterConfig {
  return {
    id: newId(), name: '', root: { id: newId(), type: 'group', operator: 'AND', negate: false, children: [] },
    createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  };
}

interface FilterState {
  currentFilter: FilterConfig;
  savedFilters: FilterConfig[];
  matchCount: number | null;
  matchSize: number | null;
  setFilter: (filter: FilterConfig) => void;
  addCondition: (condition: FilterCondition) => void;
  removeCondition: (conditionId: string) => void;
  clearFilter: () => void;
  saveCurrentFilter: (name: string) => void;
  loadSavedFilter: (id: string) => void;
  deleteSavedFilter: (id: string) => void;
  setMatchCount: (count: number, size: number) => void;
}

export const useFilterStore = create<FilterState>()(
  persist(
    (set, get) => ({
      currentFilter: emptyFilter(),
      savedFilters: [],
      matchCount: null,
      matchSize: null,
      setFilter: (filter) => set({ currentFilter: filter, matchCount: null, matchSize: null }),
      addCondition: (condition) => {
        const f = get().currentFilter;
        set({ currentFilter: { ...f, root: { ...f.root, children: [...f.root.children, condition] }, updatedAt: new Date().toISOString() } });
      },
      removeCondition: (conditionId) => {
        const f = get().currentFilter;
        set({ currentFilter: { ...f, root: { ...f.root, children: f.root.children.filter((c) => c.id !== conditionId) }, updatedAt: new Date().toISOString() } });
      },
      clearFilter: () => set({ currentFilter: emptyFilter(), matchCount: null, matchSize: null }),
      saveCurrentFilter: (name) => {
        const f = { ...get().currentFilter, name, id: newId() };
        set((s) => ({ savedFilters: [...s.savedFilters, f] }));
      },
      loadSavedFilter: (id) => {
        const f = get().savedFilters.find((s) => s.id === id);
        if (f) set({ currentFilter: { ...f }, matchCount: null, matchSize: null });
      },
      deleteSavedFilter: (id) => set((s) => ({ savedFilters: s.savedFilters.filter((f) => f.id !== id) })),
      setMatchCount: (count, size) => set({ matchCount: count, matchSize: size }),
    }),
    { name: 'email-cleanup-filters', storage: createJSONStorage(() => localStorage), partialize: (state) => ({ savedFilters: state.savedFilters }) }
  )
);
