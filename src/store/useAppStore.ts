import { create } from "zustand";
import { sections, builtinProfiles, clientScenarios, softwareApps, getAllConflicts, type Profile, type ClientScenario } from "@/data/settings";

interface UndoEntry {
  id: string;
  settingId: string;
  settingName: string;
  sectionName: string;
  timestamp: string;
  action: "enabled" | "disabled";
}

interface ApplyHistoryEntry {
  id: string;
  timestamp: string;
  enabledSettings: number;
  enabledSoftware: number;
  createRestorePoint: boolean;
  configFilename: string;
  mode: "tauri" | "browser";
  configJson?: string;
}

interface SafetyCounts {
  Safe: number;
  Moderate: number;
  Risky: number;
}

interface ApplyResult {
  success: boolean;
  message: string;
  configPath: string;
  stdout: string;
  stderr: string;
}

interface AppState {
  // Hydration flag
  hydrated: boolean;
  // Settings state: record of setting id -> enabled
  settings: Record<string, boolean>;
  // Software selections
  selectedSoftware: string[];
  // Profiles
  profiles: Profile[];
  activeProfileId: string | null;
  // Active scenario
  activeScenarioId: string | null;
  // Search
  searchQuery: string;
  // Undo log
  undoLog: UndoEntry[];
  // Apply history (tracked Apply actions with snapshots)
  applyHistory: ApplyHistoryEntry[];
  // Section detail panel
  activeSectionId: string | null;
  // Scenario picker visibility
  scenarioPickerOpen: boolean;
  // Execution state (Tauri live-apply)
  isApplying: boolean;
  applyResult: ApplyResult | null;
  applyResultDialogOpen: boolean;
  // Execution view (live progress + streaming logs)
  executionProgress: number;
  executionLogs: { timestamp: string; level: string; message: string }[];
  executionSections: { id: string; name: string; status: "pending" | "running" | "completed" | "failed"; changed: number; total: number; errors: string[] }[];
  setExecutionProgress: (progress: number) => void;
  setExecutionLogs: (logs: { timestamp: string; level: string; message: string }[]) => void;
  setExecutionSections: (sections: { id: string; name: string; status: "pending" | "running" | "completed" | "failed"; changed: number; total: number; errors: string[] }[]) => void;
  setApplyResult: (result: ApplyResult | null) => void;
  clearApplyResult: () => void;
  setApplyResultDialogOpen: (open: boolean) => void;
  // Execution view management
  startExecution: () => void;
  pauseExecution: () => void;
  cancelExecution: () => void;
  restartExecution: () => void;

  // Actions
  hydrate: () => void;
  toggleSetting: (settingId: string) => void;
  toggleSectionAll: (sectionId: string, enabled: boolean) => void;
  toggleBySafety: (safetyLevels: Array<"Safe" | "Moderate" | "Risky">, enabled: boolean) => void;
  toggleSectionBySafety: (sectionId: string, safetyLevels: Array<"Safe" | "Moderate" | "Risky">, enabled: boolean) => void;
  toggleAllSettings: (enabled: boolean) => void;
  toggleSoftware: (softwareId: string) => void;
  setSearchQuery: (query: string) => void;
  setActiveSectionId: (sectionId: string | null) => void;
  loadProfile: (profileId: string) => void;
  saveProfile: (name: string, description: string) => void;
  deleteProfile: (profileId: string) => void;
  exportProfile: (profileId: string) => string;
  importProfile: (json: string) => boolean;
  exportFullConfig: () => string;
  importFullConfig: (json: string) => boolean;
  applyChanges: (createRestorePoint?: boolean) => Promise<boolean>;
  updateProfile: (profileId: string) => void;
  applyScenario: (scenarioId: string) => void;
  setScenarioPickerOpen: (open: boolean) => void;
  undoChange: (undoId: string) => void;
  undoAll: () => void;
  undoBySafety: (safetyLevels: Array<"Safe" | "Moderate" | "Risky">) => void;
  getActiveProfileId: () => string | null;
  getDefaultConfig: () => object;
  getEnabledCount: (sectionId: string) => number;
  getTotalCount: (sectionId: string) => number;
  getGlobalSafetyCounts: () => SafetyCounts;
  getGlobalEnabledSafetyCounts: () => SafetyCounts;
  getSectionSafetyCounts: (sectionId: string) => SafetyCounts;
  getSectionEnabledSafetyCounts: (sectionId: string) => SafetyCounts;
  generateConfig: () => object;
  resolveConflicts: () => { settings: Record<string, boolean>; resolvedCount: number; remainingConflicts: number };
}

const STORAGE_KEY = "winpostinstall-profiles";
const SETTINGS_KEY = "winpostinstall-settings";
const SOFTWARE_KEY = "winpostinstall-software";
const UNDO_KEY = "winpostinstall-undo";
const ACTIVE_PROFILE_KEY = "winpostinstall-active-profile";
const APPLY_HISTORY_KEY = "winpostinstall-apply-history";

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const stored = localStorage.getItem(key);
    if (stored) return JSON.parse(stored);
  } catch {
    // ignore
  }
  return fallback;
}

function saveToStorage(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore
  }
}

// Initialize default settings (all off)
function getDefaultSettings(): Record<string, boolean> {
  const settings: Record<string, boolean> = {};
  sections.forEach((section) => {
    section.settings.forEach((s) => {
      settings[s.id] = false;
    });
  });
  return settings;
}

/**
 * Apply settings with exclusive-group and conflict awareness.
 * When enabling: only one setting per exclusiveGroup, and resolve non-exclusive
 * conflicts by disabling the target. When disabling: disable all matching.
 */
function applySettingsFiltered(
  current: Record<string, boolean>,
  settingsToChange: string[],
  enabled: boolean
): Record<string, boolean> {
  const newSettings = { ...current };

  // Collect settings to change
  if (enabled) {
    settingsToChange.forEach((id) => {
      newSettings[id] = true;
    });
  } else {
    settingsToChange.forEach((id) => {
      newSettings[id] = false;
    });
  }

  // Resolve conflicts and exclusive groups
  return resolveSettingsConflicts(newSettings);
}

/**
 * Resolve conflicts in a settings object without touching store state.
 * Ensures exclusive groups have at most one enabled and resolves non-exclusive
 * conflicts by disabling the target.
 */
function resolveSettingsConflicts(settings: Record<string, boolean>): Record<string, boolean> {
  const newSettings = { ...settings };

  // Ensure exclusive groups have at most one enabled
  const exclusiveGroups: Record<string, string[]> = {};
  sections.forEach((section) => {
    section.settings.forEach((s) => {
      if (s.exclusiveGroup) {
        if (!exclusiveGroups[s.exclusiveGroup]) {
          exclusiveGroups[s.exclusiveGroup] = [];
        }
        exclusiveGroups[s.exclusiveGroup].push(s.id);
      }
    });
  });

  Object.entries(exclusiveGroups).forEach(([, ids]) => {
    const enabledIds = ids.filter((id) => newSettings[id]);
    if (enabledIds.length > 1) {
      // Keep only the first (recommended), disable the rest
      enabledIds.slice(1).forEach((id) => {
        newSettings[id] = false;
      });
    }
  });

  // Resolve non-exclusive conflicts
  const conflicts = getAllConflicts(newSettings);
  conflicts.forEach((conflict) => {
    if (conflict.type === "conflict") {
      if (newSettings[conflict.targetId]) {
        newSettings[conflict.targetId] = false;
      }
    } else if (conflict.type === "unmet_require") {
      if (!newSettings[conflict.targetId]) {
        newSettings[conflict.targetId] = true;
      }
    }
  });

  // Re-check after conflict resolution for cascading conflicts
  const remaining = getAllConflicts(newSettings);
  if (remaining.length > 0) {
    remaining.forEach((conflict) => {
      if (conflict.type === "conflict") {
        if (newSettings[conflict.targetId]) {
          newSettings[conflict.targetId] = false;
        }
      } else if (conflict.type === "unmet_require") {
        if (!newSettings[conflict.targetId]) {
          newSettings[conflict.targetId] = true;
        }
      }
    });
  }

  return newSettings;
}

export const useAppStore = create<AppState>((set, get) => ({
  hydrated: false,
  settings: getDefaultSettings(),
  selectedSoftware: [] as string[],
  profiles: [...builtinProfiles],
  activeProfileId: null,
  activeScenarioId: null,
  searchQuery: "",
  undoLog: [] as UndoEntry[],
  applyHistory: [] as ApplyHistoryEntry[],
  activeSectionId: null,
  scenarioPickerOpen: false,
  isApplying: false,
  applyResult: null,
  applyResultDialogOpen: false,
  executionProgress: 0,
  executionLogs: [] as { timestamp: string; level: string; message: string }[],
  executionSections: [] as { id: string; name: string; status: "pending" | "running" | "completed" | "failed"; changed: number; total: number; errors: string[] }[],

  hydrate: () => {
    if (get().hydrated) return;
    const savedSettings = loadFromStorage(SETTINGS_KEY, getDefaultSettings());
    const savedSoftware = loadFromStorage<string[]>(SOFTWARE_KEY, []);
    const savedUndo = loadFromStorage<UndoEntry[]>(UNDO_KEY, []);
    const savedApplyHistory = loadFromStorage<ApplyHistoryEntry[]>(APPLY_HISTORY_KEY, []);
    const customProfiles = loadFromStorage<Profile[]>(STORAGE_KEY, []);
    const savedActiveProfileId = loadFromStorage<string | null>(ACTIVE_PROFILE_KEY, null);

    set({
      hydrated: true,
      settings: savedSettings,
      selectedSoftware: savedSoftware,
      undoLog: savedUndo,
      applyHistory: savedApplyHistory,
      profiles: [...builtinProfiles, ...customProfiles],
      activeProfileId: savedActiveProfileId,
    });
  },

  toggleSetting: (settingId: string) => {
    set((state) => {
      const current = state.settings[settingId] ?? false;
      const newSettings = { ...state.settings, [settingId]: !current };

      // Enforce exclusive groups (radio behavior):
      // When enabling a setting that belongs to an exclusiveGroup,
      // auto-disable all other settings in the same group.
      if (!current) {
        let exclusiveGroup: string | undefined;
        for (const section of sections) {
          const found = section.settings.find((s) => s.id === settingId);
          if (found?.exclusiveGroup) {
            exclusiveGroup = found.exclusiveGroup;
            break;
          }
        }
        if (exclusiveGroup) {
          for (const section of sections) {
            for (const s of section.settings) {
              if (s.exclusiveGroup === exclusiveGroup && s.id !== settingId) {
                newSettings[s.id] = false;
              }
            }
          }
        }
      }

      saveToStorage(SETTINGS_KEY, newSettings);

      // Find setting info for undo log
      let settingName = settingId;
      let sectionName = "";
      for (const section of sections) {
        const found = section.settings.find((s) => s.id === settingId);
        if (found) {
          settingName = found.name;
          sectionName = section.name;
          break;
        }
      }

      const undoEntry: UndoEntry = {
        id: `undo_${Date.now()}_${Math.random().toString(36).slice(2)}`,
        settingId,
        settingName,
        sectionName,
        timestamp: new Date().toISOString(),
        action: current ? "disabled" : "enabled",
      };

      const newUndoLog = [undoEntry, ...state.undoLog].slice(0, 100);
      saveToStorage(UNDO_KEY, newUndoLog);

      return { settings: newSettings, undoLog: newUndoLog };
    });
  },

  toggleSectionAll: (sectionId: string, enabled: boolean) => {
    set((state) => {
      const section = sections.find((s) => s.id === sectionId);
      if (!section) return state;
      const ids = section.settings.map((s) => s.id);
      const newSettings = applySettingsFiltered(state.settings, ids, enabled);
      saveToStorage(SETTINGS_KEY, newSettings);
      return { settings: newSettings };
    });
  },

  toggleBySafety: (safetyLevels: Array<"Safe" | "Moderate" | "Risky">, enabled: boolean) => {
    set((state) => {
      const ids = sections
        .flatMap((section) => section.settings)
        .filter((s) => safetyLevels.includes(s.safety))
        .map((s) => s.id);
      const newSettings = applySettingsFiltered(state.settings, ids, enabled);
      saveToStorage(SETTINGS_KEY, newSettings);
      return { settings: newSettings };
    });
  },

  toggleSectionBySafety: (sectionId: string, safetyLevels: Array<"Safe" | "Moderate" | "Risky">, enabled: boolean) => {
    set((state) => {
      const section = sections.find((s) => s.id === sectionId);
      if (!section) return state;
      const ids = section.settings
        .filter((s) => safetyLevels.includes(s.safety))
        .map((s) => s.id);
      const newSettings = applySettingsFiltered(state.settings, ids, enabled);
      saveToStorage(SETTINGS_KEY, newSettings);
      return { settings: newSettings };
    });
  },

  toggleAllSettings: (enabled: boolean) => {
    set((state) => {
      const ids = sections.flatMap((section) => section.settings.map((s) => s.id));
      const newSettings = applySettingsFiltered(state.settings, ids, enabled);
      saveToStorage(SETTINGS_KEY, newSettings);
      return { settings: newSettings };
    });
  },

  toggleSoftware: (softwareId: string) => {
    set((state) => {
      const current = state.selectedSoftware.includes(softwareId);
      const newSelected = current
        ? state.selectedSoftware.filter((id) => id !== softwareId)
        : [...state.selectedSoftware, softwareId];
      saveToStorage(SOFTWARE_KEY, newSelected);
      return { selectedSoftware: newSelected };
    });
  },

  setSearchQuery: (query: string) => set({ searchQuery: query }),
  setActiveSectionId: (sectionId: string | null) => set({ activeSectionId: sectionId }),
  setScenarioPickerOpen: (open: boolean) => set({ scenarioPickerOpen: open }),

  applyScenario: (scenarioId: string) => {
    const scenario = clientScenarios.find((s) => s.id === scenarioId);
    if (!scenario) return;

    // Load the associated profile
    const profile = builtinProfiles.find((p) => p.id === scenario.profileId);
    if (!profile) return;

    const newSettings = getDefaultSettings();
    Object.entries(profile.settings).forEach(([key, value]) => {
      if (key in newSettings) {
        newSettings[key] = value;
      }
    });

    // Resolve conflicts/exclusive groups in the loaded settings
    const resolved = resolveSettingsConflicts(newSettings);

    saveToStorage(SETTINGS_KEY, resolved);
    saveToStorage(SOFTWARE_KEY, profile.software);
    saveToStorage(ACTIVE_PROFILE_KEY, scenario.profileId);
    set({
      settings: resolved,
      selectedSoftware: [...profile.software],
      activeProfileId: scenario.profileId,
      activeScenarioId: scenarioId,
      scenarioPickerOpen: false,
    });
  },

  loadProfile: (profileId: string) => {
    const state = get();
    if (!profileId) {
      saveToStorage(ACTIVE_PROFILE_KEY, null);
      set({ activeProfileId: null });
      return;
    }
    const profile = state.profiles.find((p) => p.id === profileId);
    if (!profile) return;

    const newSettings = getDefaultSettings();
    Object.entries(profile.settings).forEach(([key, value]) => {
      if (key in newSettings) {
        newSettings[key] = value;
      }
    });

    // Resolve conflicts/exclusive groups in the loaded settings
    const resolved = resolveSettingsConflicts(newSettings);

    saveToStorage(SETTINGS_KEY, resolved);
    saveToStorage(SOFTWARE_KEY, profile.software);
    saveToStorage(ACTIVE_PROFILE_KEY, profileId);
    set({
      settings: resolved,
      selectedSoftware: [...profile.software],
      activeProfileId: profileId,
    });
  },

  saveProfile: (name: string, description: string) => {
    set((state) => {
      const enabledSettings: Record<string, boolean> = {};
      Object.entries(state.settings).forEach(([key, value]) => {
        if (value) enabledSettings[key] = true;
      });

      const newProfile: Profile = {
        id: `custom_${Date.now()}`,
        name,
        description,
        isBuiltin: false,
        settings: enabledSettings,
        software: [...state.selectedSoftware],
      };

      const customProfiles = loadFromStorage<Profile[]>(STORAGE_KEY, []);
      customProfiles.push(newProfile);
      saveToStorage(STORAGE_KEY, customProfiles);
      saveToStorage(ACTIVE_PROFILE_KEY, newProfile.id);

      return {
        profiles: [...builtinProfiles, ...customProfiles],
        activeProfileId: newProfile.id,
      };
    });
  },

  deleteProfile: (profileId: string) => {
    set((state) => {
      const customProfiles = loadFromStorage<Profile[]>(STORAGE_KEY, []);
      const filtered = customProfiles.filter((p) => p.id !== profileId);
      saveToStorage(STORAGE_KEY, filtered);
      const newActiveId = state.activeProfileId === profileId ? null : state.activeProfileId;
      if (state.activeProfileId === profileId) {
        saveToStorage(ACTIVE_PROFILE_KEY, null);
      }
      return {
        profiles: [...builtinProfiles, ...filtered],
        activeProfileId: newActiveId,
      };
    });
  },

  updateProfile: (profileId: string) => {
    set((state) => {
      const enabledSettings: Record<string, boolean> = {};
      Object.entries(state.settings).forEach(([key, value]) => {
        if (value) enabledSettings[key] = true;
      });

      const customProfiles = loadFromStorage<Profile[]>(STORAGE_KEY, []);
      const profileIndex = customProfiles.findIndex((p) => p.id === profileId);
      if (profileIndex === -1) return state;

      customProfiles[profileIndex] = {
        ...customProfiles[profileIndex],
        settings: enabledSettings,
        software: [...state.selectedSoftware],
      };
      saveToStorage(STORAGE_KEY, customProfiles);

      return {
        profiles: [...builtinProfiles, ...customProfiles],
      };
    });
  },

  exportProfile: (profileId: string) => {
    const state = get();
    const profile = state.profiles.find((p) => p.id === profileId);
    if (!profile) return "{}";
    return JSON.stringify(profile, null, 2);
  },

  importProfile: (json: string) => {
    try {
      const profile = JSON.parse(json) as Profile;
      if (!profile.name || !profile.settings) return false;
      profile.id = `imported_${Date.now()}`;
      profile.isBuiltin = false;

      const customProfiles = loadFromStorage<Profile[]>(STORAGE_KEY, []);
      customProfiles.push(profile);
      saveToStorage(STORAGE_KEY, customProfiles);

      set({ profiles: [...builtinProfiles, ...customProfiles] });
      return true;
    } catch {
      return false;
    }
  },

  exportFullConfig: () => {
    const state = get();
    const fullState = {
      settings: state.settings,
      selectedSoftware: state.selectedSoftware,
      exportedAt: new Date().toISOString(),
      version: "4.2.0",
    };
    return JSON.stringify(fullState, null, 2);
  },

  importFullConfig: (json: string) => {
    try {
      const parsed = JSON.parse(json) as { settings?: Record<string, boolean>; selectedSoftware?: string[] };
      if (!parsed.settings) return false;
      if (typeof parsed.settings !== "object") return false;

      // Validate settings keys are strings
      for (const key of Object.keys(parsed.settings)) {
        if (typeof key !== "string" || !Array.isArray(parsed.settings)) return false;
      }

      const settings = parsed.settings;
      const selectedSoftware = Array.isArray(parsed.selectedSoftware)
        ? parsed.selectedSoftware.filter((s): s is string => typeof s === "string")
        : [];

      saveToStorage(SETTINGS_KEY, settings);
      saveToStorage(SOFTWARE_KEY, selectedSoftware);

      set({ settings, selectedSoftware });
      return true;
    } catch {
      return false;
    }
  },

  setApplyResultDialogOpen: (open: boolean) => set({ applyResultDialogOpen: open }),

  setApplyResult: (result: ApplyResult | null) => set({ applyResult: result }),

  clearApplyResult: () => set({ applyResult: null, applyResultDialogOpen: false }),

  applyChanges: async (createRestorePoint: boolean = true) => {
    const state = get();
    const totalEnabled = Object.values(state.settings).filter(Boolean).length;
    if (totalEnabled === 0 && state.selectedSoftware.length === 0) return false;

    // Safety guard: refuse to apply if there are unresolved conflicts
    const conflicts = getAllConflicts(state.settings);
    if (conflicts.length > 0) {
      return false as unknown as boolean; // callers should check for false
    }

    const config = state.generateConfig();
    const fullConfig = { ...config, createRestorePoint };
    const configJson = JSON.stringify(fullConfig, null, 2);

    // Generate timestamped filename for receipt/download
    const now = new Date();
    const ts = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}_${String(now.getHours()).padStart(2,'0')}${String(now.getMinutes()).padStart(2,'0')}${String(now.getSeconds()).padStart(2,'0')}`;
    const filename = `WinPostInstall-Config_${ts}.json`;

    const downloadConfig = (json: string, fname: string) => {
      try {
        const blob = new Blob([json], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.style.display = "none";
        a.href = url;
        a.download = fname;
        document.body.appendChild(a);
        a.click();
        setTimeout(() => {
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
        }, 100);
      } catch (err) {
        console.error("Download failed:", err);
      }
    };

    // Log apply history entry
    const mode = typeof window !== "undefined" && "__TAURI_INTERNALS__" in window ? "tauri" as const : "browser" as const;
    const historyEntry: ApplyHistoryEntry = {
      id: `apply_${Date.now()}`,
      timestamp: now.toISOString(),
      enabledSettings: totalEnabled,
      enabledSoftware: state.selectedSoftware.length,
      createRestorePoint,
      configFilename: filename,
      mode,
      configJson,
    };
    const newHistory = [historyEntry, ...state.applyHistory].slice(0, 50);
    saveToStorage(APPLY_HISTORY_KEY, newHistory);
    set({ applyHistory: newHistory });

    // ──── Tauri desktop mode: save config AND execute the PowerShell script ────
    if (typeof window !== "undefined" && "__TAURI_INTERNALS__" in window) {
      set({ isApplying: true, applyResult: null });
      try {
        const { invoke } = await import("@tauri-apps/api/core");

        // Call the apply_config Tauri command: saves JSON + runs WinPostInstall.ps1
        const result = await invoke<ApplyResult>("apply_config", {
          configJson,
          createRestorePoint,
        });

        // Also download a timestamped receipt copy
        downloadConfig(configJson, filename);

        set({
          isApplying: false,
          applyResult: result,
          applyResultDialogOpen: true,
        });
        return result.success;
      } catch (err) {
        // Tauri invoke failed — fall back to just saving + downloading
        console.error("Tauri apply_config failed, falling back to save-only:", err);
        try {
          const { invoke } = await import("@tauri-apps/api/core");
          await invoke("save_config", { configJson, filename: "WinPostInstall-Config.json" });
        } catch {
          // ignore
        }
        downloadConfig(configJson, filename);
        set({ isApplying: false });
        return true;
      }
    }

    // ──── Web/browser mode: download config JSON (manual apply) ────
    downloadConfig(configJson, filename);
    return true;
  },

  undoChange: (undoId: string) => {
    set((state) => {
      const entry = state.undoLog.find((e) => e.id === undoId);
      if (!entry) return state;

      const wasEnabled = entry.action === "enabled";
      const newSettings = { ...state.settings, [entry.settingId]: !wasEnabled };
      saveToStorage(SETTINGS_KEY, newSettings);

      const newUndoLog = state.undoLog.filter((e) => e.id !== undoId);
      saveToStorage(UNDO_KEY, newUndoLog);

      return { settings: newSettings, undoLog: newUndoLog };
    });
  },

  undoAll: () => {
    const newSettings = getDefaultSettings();
    saveToStorage(SETTINGS_KEY, newSettings);
    saveToStorage(UNDO_KEY, []);
    saveToStorage(SOFTWARE_KEY, []);
    set({ settings: newSettings, undoLog: [], selectedSoftware: [] });
  },

  undoBySafety: (safetyLevels: Array<"Safe" | "Moderate" | "Risky">) => {
    set((state) => {
      const newSettings = { ...state.settings };
      sections.forEach((section) => {
        section.settings.forEach((s) => {
          if (safetyLevels.includes(s.safety) && newSettings[s.id]) {
            newSettings[s.id] = false;
          }
        });
      });
      saveToStorage(SETTINGS_KEY, newSettings);
      return { settings: newSettings };
    });
  },

  getActiveProfileId: () => get().activeProfileId,

  getDefaultConfig: () => {
    const state = get();
    return state.generateConfig();
  },

  getEnabledCount: (sectionId: string) => {
    const state = get();
    const section = sections.find((s) => s.id === sectionId);
    if (!section) return 0;
    return section.settings.filter((s) => state.settings[s.id]).length;
  },

  getTotalCount: (sectionId: string) => {
    const section = sections.find((s) => s.id === sectionId);
    return section?.settings.length ?? 0;
  },

  getGlobalSafetyCounts: () => {
    const counts: SafetyCounts = { Safe: 0, Moderate: 0, Risky: 0 };
    sections.forEach((section) => {
      section.settings.forEach((s) => {
        counts[s.safety]++;
      });
    });
    return counts;
  },

  getGlobalEnabledSafetyCounts: () => {
    const state = get();
    const counts: SafetyCounts = { Safe: 0, Moderate: 0, Risky: 0 };
    sections.forEach((section) => {
      section.settings.forEach((s) => {
        if (state.settings[s.id]) counts[s.safety]++;
      });
    });
    return counts;
  },

  getSectionSafetyCounts: (sectionId: string) => {
    const section = sections.find((s) => s.id === sectionId);
    const counts: SafetyCounts = { Safe: 0, Moderate: 0, Risky: 0 };
    if (section) {
      section.settings.forEach((s) => counts[s.safety]++);
    }
    return counts;
  },

  getSectionEnabledSafetyCounts: (sectionId: string) => {
    const state = get();
    const section = sections.find((s) => s.id === sectionId);
    const counts: SafetyCounts = { Safe: 0, Moderate: 0, Risky: 0 };
    if (section) {
      section.settings.forEach((s) => {
        if (state.settings[s.id]) counts[s.safety]++;
      });
    }
    return counts;
  },

  generateConfig: () => {
    const state = get();
    const configSections: Record<string, Record<string, boolean>> = {};

    sections.forEach((section) => {
      const sectionSettings: Record<string, boolean> = {};
      section.settings.forEach((s) => {
        sectionSettings[s.id] = state.settings[s.id] ?? false;
      });
      configSections[section.id] = sectionSettings;
    });

    // Build software list with wingetId mapping so the PS1 can install them
    const enabledSoftware = state.selectedSoftware;
    const softwareWithIds = enabledSoftware
      .map((id) => {
        const app = softwareApps.find((a) => a.id === id);
        if (!app) return null;
        return { id: app.id, name: app.name, wingetId: app.wingetId, category: app.category };
      })
      .filter(Boolean);

    return {
      version: "4.1.7",
      generatedAt: new Date().toISOString(),
      sections: configSections,
      software: softwareWithIds,
      activeProfile: state.activeProfileId,
      activeScenario: state.activeScenarioId,
    };
  },
  // ─── Conflict resolution ───
  resolveConflicts: () => {
    const state = get();
    let current = { ...state.settings };
    let resolvedCount = 0;

    // Safety order: lower index = riskier (should be disabled when in conflict)
    const safetyOrder: Record<string, number> = { Risky: 0, Moderate: 1, Safe: 2 };

    // Helper: get safety level for a setting ID
    const getSafety = (id: string): "Safe" | "Moderate" | "Risky" => {
      for (const section of sections) {
        const found = section.settings.find((s) => s.id === id);
        if (found) return found.safety;
      }
      return "Safe";
    };

    // Iterate up to 50 times to resolve cascading conflicts
    for (let iteration = 0; iteration < 50; iteration++) {
      const conflicts = getAllConflicts(current);
      if (conflicts.length === 0) {
        saveToStorage(SETTINGS_KEY, current);
        return { settings: current, resolvedCount, remainingConflicts: 0 };
      }

      // Resolve each conflict in this iteration
      for (const conflict of conflicts) {
        if (conflict.type === "conflict") {
          // Two settings can't both be enabled.
          // Disable the riskier one; if equal safety, disable the target
          // (the one that was enabled first / the primary one).
          const settingSafety = getSafety(conflict.settingId);
          const targetSafety = getSafety(conflict.targetId);
          const settingRank = safetyOrder[settingSafety];
          const targetRank = safetyOrder[targetSafety];

          let toDisable: string;
          if (settingRank < targetRank) {
            toDisable = conflict.settingId;
          } else if (targetRank < settingRank) {
            toDisable = conflict.targetId;
          } else {
            // Equal safety — disable the target (the "second" setting)
            toDisable = conflict.targetId;
          }

          if (current[toDisable]) {
            current[toDisable] = false;
            resolvedCount++;
          }
        } else if (conflict.type === "unmet_require") {
          // Enable the required dependency
          const reqId = conflict.targetId;
          if (!current[reqId]) {
            current[reqId] = true;
            resolvedCount++;
          }
        }
      }

      // Re-check after all changes in this iteration
      const remaining = getAllConflicts(current);
      if (remaining.length === 0) {
        saveToStorage(SETTINGS_KEY, current);
        return { settings: current, resolvedCount, remainingConflicts: 0 };
      }
    }

    // Max iterations reached — return current state with remaining conflicts
    saveToStorage(SETTINGS_KEY, current);
    return { settings: current, resolvedCount, remainingConflicts: getAllConflicts(current).length };
  },
  // ─── Execution view management ───
  setExecutionLogs: (logs: { timestamp: string; level: string; message: string }[]) => set({ executionLogs: logs }),
  setExecutionSections: (sections: { id: string; name: string; status: "pending" | "running" | "completed" | "failed"; changed: number; total: number; errors: string[] }[]) => set({ executionSections: sections }),
  setExecutionProgress: (progress: number) => set({ executionProgress: progress }),
  startExecution: () => set({ isApplying: true, applyResult: null, executionProgress: 0, executionLogs: [], executionSections: [] }),
  pauseExecution: () => set({ isApplying: false }),
  cancelExecution: () => set({ isApplying: false, applyResult: null, executionProgress: 0, executionLogs: [], executionSections: [] }),
  restartExecution: () => set({ isApplying: true, applyResult: null, executionProgress: 0, executionLogs: [], executionSections: [] }),
}));
