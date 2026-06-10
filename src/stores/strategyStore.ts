import { create } from 'zustand';

interface StrategyState {
  strategies: any[];
  currentStrategy: any | null;
  loading: boolean;
  error: string | null;
  setStrategies: (s: any[]) => void;
  setCurrentStrategy: (s: any) => void;
  setLoading: (l: boolean) => void;
  setError: (e: string | null) => void;
}

export const useStrategyStore = create<StrategyState>((set) => ({
  strategies: [],
  currentStrategy: null,
  loading: false,
  error: null,
  setStrategies: (s) => set({ strategies: s }),
  setCurrentStrategy: (s) => set({ currentStrategy: s }),
  setLoading: (l) => set({ loading: l }),
  setError: (e) => set({ error: e }),
}));
