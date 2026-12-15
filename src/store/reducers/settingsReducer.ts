import { createSlice, PayloadAction } from "@reduxjs/toolkit";

interface SettingsState {
  currentPluginId?: string;
  corsProxyUrl?: string;
  disableAutoUpdatePlugins?: boolean;
  useMiniPlayer?: boolean;
  pluginsPreinstalled?: boolean;
  /** Analytics is opt-in: undefined means never asked. See lib/analytics. */
  shareAnalytics?: boolean;
  /**
   * Over-the-air updates from GitHub in the native app. Opt-in: they bypass the
   * store the app came from. See lib/ota-update.
   */
  otaUpdates?: boolean;
  /**
   * No longer written. Analytics used to be on unless this was true, and
   * persisted state still carries it: true is a "no" that shouldn't be asked
   * again, but false was never a "yes".
   */
  disableAnalytics?: boolean;
  cloudSync?: CloudSyncSettings;
}

export interface CloudSyncSettings {
  /** The sync plugin chosen in Settings; sync is off without one. */
  pluginId?: string;
  autoSync: boolean;
  syncIntervalSeconds: number;
}

export const defaultCloudSync: CloudSyncSettings = {
  autoSync: true,
  syncIntervalSeconds: 60,
};

const initialState: SettingsState = {};

const settingsSlice = createSlice({
  name: "settings",
  initialState,
  reducers: {
    setCurrentPluginId: (state, action: PayloadAction<string>) => {
      return {
        ...state,
        currentPluginId: action.payload,
      };
    },
    saveCorsProxyUrl: (state, action: PayloadAction<string | undefined>) => {
      return {
        ...state,
        corsProxyUrl: action.payload,
      };
    },
    toggleDisableAutoUpdatePlugins: (state) => {
      return {
        ...state,
        disableAutoUpdatePlugins: !state.disableAutoUpdatePlugins,
      };
    },
    toggleUseMiniPlayer: (state) => {
      return {
        ...state,
        useMiniPlayer: !state.useMiniPlayer,
      };
    },
    setPluginsPreInstalled: (state) => {
      return { ...state, pluginsPreinstalled: true };
    },
    setShareAnalytics: (state, action: PayloadAction<boolean>) => {
      return { ...state, shareAnalytics: action.payload };
    },
    setOtaUpdates: (state, action: PayloadAction<boolean>) => {
      return { ...state, otaUpdates: action.payload };
    },
    updateCloudSync: (
      state,
      action: PayloadAction<Partial<CloudSyncSettings>>
    ) => {
      return {
        ...state,
        cloudSync: {
          ...defaultCloudSync,
          ...state.cloudSync,
          ...action.payload,
        },
      };
    },
  },
});

export const {
  setCurrentPluginId,
  saveCorsProxyUrl,
  toggleDisableAutoUpdatePlugins,
  toggleUseMiniPlayer,
  setPluginsPreInstalled,
  setShareAnalytics,
  setOtaUpdates,
  updateCloudSync,
} = settingsSlice.actions;
export default settingsSlice.reducer;
