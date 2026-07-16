import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Settings } from '../types';

const DEFAULTS: Settings = {
  bosMode: 'aggressive',
  tradeDirection: 'long',
  volumeToMcMin: 0.50,
  oiChangeMin: 0.20,
  priceChangeMax: 0.10,
  priceChangeMin: 0.00,
  autoRefreshMin: 3,
  require1HConfluence: false,
  coinglaassApiKey: '',
  telegramBotToken: '',
  telegramChatId: '',
  oiLookbackPeriod: '1h',
  oiLookbackLimit: 25,
  maxFundingRateAbs: 0.001,
  swingWindow: 5,
};

interface SettingsStore {
  settings: Settings;
  update: (patch: Partial<Settings>) => void;
  reset: () => void;
}

export const useSettingsStore = create<SettingsStore>()(
  persist(
    set => ({
      settings: DEFAULTS,
      update: patch => set(s => ({ settings: { ...s.settings, ...patch } })),
      reset: () => set({ settings: DEFAULTS }),
    }),
    {
      name: 'msscan-settings',
    }
  )
);
