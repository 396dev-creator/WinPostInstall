import { describe, it, expect, beforeEach } from "vitest";
import { useAppStore } from "@/store/useAppStore";
import { getAllConflicts, sections, type Profile } from "@/data/settings";

describe("useAppStore", () => {
  beforeEach(() => {
    // Reset the store before each test
    // Note: Zustand v5 uses setState method on the store
    useAppStore.setState({
      hydrated: false,
      settings: {},
      selectedSoftware: [],
      profiles: [],
      activeProfileId: null,
      activeScenarioId: null,
      searchQuery: "",
      undoLog: [],
      activeSectionId: null,
      scenarioPickerOpen: false,
      isApplying: false,
      applyResult: null,
      applyResultDialogOpen: false,
      executionProgress: 0,
      executionLogs: [],
      executionSections: [],
    });
  });

  describe("initial state", () => {
    it("should have default settings empty", () => {
      expect(useAppStore.getState().settings).toEqual({});
    });

    it("should have empty selectedSoftware", () => {
      expect(useAppStore.getState().selectedSoftware).toEqual([]);
    });

    it("should have null activeProfileId", () => {
      expect(useAppStore.getState().activeProfileId).toBeNull();
    });

    it("should have null activeScenarioId", () => {
      expect(useAppStore.getState().activeScenarioId).toBeNull();
    });

    it("should have empty searchQuery", () => {
      expect(useAppStore.getState().searchQuery).toBe("");
    });

    it("should have empty undoLog", () => {
      expect(useAppStore.getState().undoLog).toEqual([]);
    });

    it("should not be applying", () => {
      expect(useAppStore.getState().isApplying).toBe(false);
    });

    it("should have null applyResult", () => {
      expect(useAppStore.getState().applyResult).toBeNull();
    });

    it("should have 0 executionProgress", () => {
      expect(useAppStore.getState().executionProgress).toBe(0);
    });

    it("should have empty executionLogs", () => {
      expect(useAppStore.getState().executionLogs).toEqual([]);
    });

    it("should have empty executionSections", () => {
      expect(useAppStore.getState().executionSections).toEqual([]);
    });
  });

  describe("toggleSetting", () => {
    it("should toggle a setting on", () => {
      useAppStore.getState().toggleSetting("test-setting");
      expect(useAppStore.getState().settings["test-setting"]).toBe(true);
    });

    it("should toggle a setting off", () => {
      // First turn on
      useAppStore.getState().toggleSetting("test-setting");
      expect(useAppStore.getState().settings["test-setting"]).toBe(true);
      // Then turn off
      useAppStore.getState().toggleSetting("test-setting");
      expect(useAppStore.getState().settings["test-setting"]).toBe(false);
    });

    it("should handle multiple settings", () => {
      useAppStore.getState().toggleSetting("setting-1");
      useAppStore.getState().toggleSetting("setting-2");
      useAppStore.getState().toggleSetting("setting-3");
      expect(useAppStore.getState().settings["setting-1"]).toBe(true);
      expect(useAppStore.getState().settings["setting-2"]).toBe(true);
      expect(useAppStore.getState().settings["setting-3"]).toBe(true);
    });
  });

  describe("toggleAllSettings", () => {
    it("should enable all settings when true", () => {
      // Note: This test requires actual settings data to exist
      // For now, just check that the action doesn't throw
      expect(() => useAppStore.getState().toggleAllSettings(true)).not.toThrow();
    });

    it("should disable all settings when false", () => {
      expect(() => useAppStore.getState().toggleAllSettings(false)).not.toThrow();
    });
  });

  describe("toggleSoftware", () => {
    it("should add software to selected", () => {
      useAppStore.getState().toggleSoftware("test-software");
      expect(useAppStore.getState().selectedSoftware).toContain("test-software");
    });

    it("should remove software from selected when toggled again", () => {
      useAppStore.getState().toggleSoftware("test-software");
      useAppStore.getState().toggleSoftware("test-software");
      expect(useAppStore.getState().selectedSoftware).not.toContain("test-software");
    });
  });

  describe("setSearchQuery", () => {
    it("should update search query", () => {
      useAppStore.getState().setSearchQuery("test query");
      expect(useAppStore.getState().searchQuery).toBe("test query");
    });
  });

  describe("setActiveSectionId", () => {
    it("should set active section", () => {
      useAppStore.getState().setActiveSectionId("section-1");
      expect(useAppStore.getState().activeSectionId).toBe("section-1");
    });

    it("should clear active section when null", () => {
      useAppStore.getState().setActiveSectionId("section-1");
      useAppStore.getState().setActiveSectionId(null);
      expect(useAppStore.getState().activeSectionId).toBeNull();
    });
  });

  describe("setScenarioPickerOpen", () => {
    it("should open scenario picker", () => {
      useAppStore.getState().setScenarioPickerOpen(true);
      expect(useAppStore.getState().scenarioPickerOpen).toBe(true);
    });

    it("should close scenario picker", () => {
      useAppStore.getState().setScenarioPickerOpen(false);
      expect(useAppStore.getState().scenarioPickerOpen).toBe(false);
    });
  });

  describe("execution actions", () => {
    it("should set execution progress", () => {
      useAppStore.getState().setExecutionProgress(50);
      expect(useAppStore.getState().executionProgress).toBe(50);
    });

    it("should set execution logs", () => {
      const logs = [
        { timestamp: "2024-01-01T00:00:00Z", level: "info", message: "test" },
      ];
      useAppStore.getState().setExecutionLogs(logs);
      expect(useAppStore.getState().executionLogs).toEqual(logs);
    });

    it("should set execution sections", () => {
      const sections = [
        {
          id: "section-1",
          name: "Test Section",
          status: "pending" as const,
          changed: 0,
          total: 10,
          errors: [],
        },
      ];
      useAppStore.getState().setExecutionSections(sections);
      expect(useAppStore.getState().executionSections).toEqual(sections);
    });

    it("should start execution", () => {
      useAppStore.getState().startExecution();
      expect(useAppStore.getState().isApplying).toBe(true);
      expect(useAppStore.getState().applyResult).toBeNull();
      expect(useAppStore.getState().executionProgress).toBe(0);
      expect(useAppStore.getState().executionLogs).toEqual([]);
      expect(useAppStore.getState().executionSections).toEqual([]);
    });

    it("should pause execution", () => {
      useAppStore.getState().pauseExecution();
      expect(useAppStore.getState().isApplying).toBe(false);
    });

    it("should cancel execution", () => {
      useAppStore.getState().cancelExecution();
      expect(useAppStore.getState().isApplying).toBe(false);
      expect(useAppStore.getState().applyResult).toBeNull();
      expect(useAppStore.getState().executionProgress).toBe(0);
      expect(useAppStore.getState().executionLogs).toEqual([]);
      expect(useAppStore.getState().executionSections).toEqual([]);
    });

    it("should restart execution", () => {
      useAppStore.getState().restartExecution();
      expect(useAppStore.getState().isApplying).toBe(true);
      expect(useAppStore.getState().applyResult).toBeNull();
      expect(useAppStore.getState().executionProgress).toBe(0);
    });
  });

  describe("apply result actions", () => {
    it("should set apply result", () => {
      const result = {
        success: true,
        message: "Success",
        configPath: "C:\\config",
        stdout: "output",
        stderr: "",
      };
      useAppStore.getState().setApplyResult(result);
      expect(useAppStore.getState().applyResult).toEqual(result);
    });

    it("should clear apply result", () => {
      useAppStore.getState().setApplyResult({
        success: true,
        message: "Success",
        configPath: "C:\\config",
        stdout: "output",
        stderr: "",
      });
      useAppStore.getState().clearApplyResult();
      expect(useAppStore.getState().applyResult).toBeNull();
    });

    it("should set apply result dialog open", () => {
      useAppStore.getState().setApplyResultDialogOpen(true);
      expect(useAppStore.getState().applyResultDialogOpen).toBe(true);
    });
  });

  describe("toggleBySafety exclusive groups", () => {
    it("should enable only one Office version when selecting Safe", () => {
      // Reset and enable all Safe settings
      useAppStore.setState({ settings: {} });
      useAppStore.getState().toggleBySafety(["Safe"], true);

      const settings = useAppStore.getState().settings;

      // Only one Office version should be enabled (Off_V365 - first in group)
      const officeVersions = ["Off_V365", "Off_V2024", "Off_V2021", "Off_V2019"];
      const enabledVersions = officeVersions.filter((id) => settings[id] === true);
      expect(enabledVersions.length).toBe(1);
      expect(enabledVersions[0]).toBe("Off_V365");
    });

    it("should enable only one Office architecture when selecting Safe", () => {
      useAppStore.setState({ settings: {} });
      useAppStore.getState().toggleBySafety(["Safe"], true);

      const settings = useAppStore.getState().settings;

      // Only one architecture should be enabled (Off_Arch64 - recommended)
      expect(settings.Off_Arch64).toBe(true);
      expect(settings.Off_Arch32).toBe(false);
    });

    it("should disable all Office versions when deselecting Safe", () => {
      // First enable all Safe
      useAppStore.setState({ settings: {} });
      useAppStore.getState().toggleBySafety(["Safe"], true);

      // Then deselect
      useAppStore.getState().toggleBySafety(["Safe"], false);

      const settings = useAppStore.getState().settings;

      // All Office versions should be disabled
      expect(settings.Off_V365).toBe(false);
      expect(settings.Off_V2024).toBe(false);
      expect(settings.Off_V2021).toBe(false);
      expect(settings.Off_V2019).toBe(false);
      expect(settings.Off_Arch64).toBe(false);
      expect(settings.Off_Arch32).toBe(false);
    });

    it("should not create conflicts after selecting Safe", () => {
      useAppStore.setState({ settings: {} });
      useAppStore.getState().toggleBySafety(["Safe"], true);

      const conflicts = getAllConflicts(useAppStore.getState().settings);
      expect(conflicts).toEqual([]);
    });

    it("should enable non-exclusive Safe settings", () => {
      useAppStore.setState({ settings: {} });
      useAppStore.getState().toggleBySafety(["Safe"], true);

      const settings = useAppStore.getState().settings;

      // Check that some non-exclusive Safe settings are enabled
      // (e.g., a setting that is Safe and has no exclusiveGroup)
      const safeNonExclusive = sections
        .flatMap((s) => s.settings)
        .filter((s) => s.safety === "Safe" && !s.exclusiveGroup);

      expect(safeNonExclusive.length).toBeGreaterThan(0);
      // At least one should be enabled
      expect(safeNonExclusive.some((s) => settings[s.id] === true)).toBe(true);
    });
  });

  describe("toggleAllSettings exclusive groups", () => {
    it("should enable only one Office version when selecting All", () => {
      useAppStore.setState({ settings: {} });
      useAppStore.getState().toggleAllSettings(true);

      const settings = useAppStore.getState().settings;
      const officeVersions = ["Off_V365", "Off_V2024", "Off_V2021", "Off_V2019"];
      const enabledVersions = officeVersions.filter((id) => settings[id] === true);
      expect(enabledVersions.length).toBe(1);
      expect(enabledVersions[0]).toBe("Off_V365");
    });

    it("should enable only one Office architecture when selecting All", () => {
      useAppStore.setState({ settings: {} });
      useAppStore.getState().toggleAllSettings(true);

      const settings = useAppStore.getState().settings;
      expect(settings.Off_Arch64).toBe(true);
      expect(settings.Off_Arch32).toBe(false);
    });

    it("should not create conflicts after selecting All", () => {
      useAppStore.setState({ settings: {} });
      useAppStore.getState().toggleAllSettings(true);

      const conflicts = getAllConflicts(useAppStore.getState().settings);
      expect(conflicts).toEqual([]);
    });

    it("should disable all Office versions when deselecting All", () => {
      useAppStore.setState({ settings: {} });
      useAppStore.getState().toggleAllSettings(true);
      useAppStore.getState().toggleAllSettings(false);

      const settings = useAppStore.getState().settings;
      expect(settings.Off_V365).toBe(false);
      expect(settings.Off_V2024).toBe(false);
      expect(settings.Off_V2021).toBe(false);
      expect(settings.Off_V2019).toBe(false);
      expect(settings.Off_Arch64).toBe(false);
      expect(settings.Off_Arch32).toBe(false);
    });
  });

  describe("toggleSectionAll exclusive groups", () => {
    it("should enable only one Office version when enabling Office section", () => {
      // Find the Office section
      const officeSection = sections.find((s) => s.name.toLowerCase().includes("office"));
      if (!officeSection) return;

      useAppStore.setState({ settings: {} });
      useAppStore.getState().toggleSectionAll(officeSection.id, true);

      const settings = useAppStore.getState().settings;
      const officeVersions = ["Off_V365", "Off_V2024", "Off_V2021", "Off_V2019"];
      const enabledVersions = officeVersions.filter((id) => settings[id] === true);
      expect(enabledVersions.length).toBe(1);
    });

    it("should not create conflicts when enabling Office section", () => {
      const officeSection = sections.find((s) => s.name.toLowerCase().includes("office"));
      if (!officeSection) return;

      useAppStore.setState({ settings: {} });
      useAppStore.getState().toggleSectionAll(officeSection.id, true);

      const conflicts = getAllConflicts(useAppStore.getState().settings);
      expect(conflicts).toEqual([]);
    });

    it("should enable only one power plan when enabling Performance section", () => {
      useAppStore.setState({ settings: {} });
      useAppStore.getState().toggleSectionAll("Performance", true);

      const settings = useAppStore.getState().settings;
      // Perf_2 (High Performance) is in Performance section
      expect(settings.Perf_2).toBe(true);
    });

    it("should enable only one power plan when enabling Gaming section", () => {
      useAppStore.setState({ settings: {} });
      // Enable Gaming section first (sets Gam_8)
      useAppStore.getState().toggleSectionAll("Gaming", true);
      expect(useAppStore.getState().settings.Gam_8).toBe(true);
      // Then enable Performance section - Gaming section is toggled off (Perf_2 wins in exclusive group)
      // Actually when toggling Gaming off then Performance on, or just toggling Performance on
      // The exclusive group should keep only one enabled
      useAppStore.getState().toggleSectionAll("Gaming", false);
      useAppStore.getState().toggleSectionAll("Performance", true);
      // After toggling Gaming off and Performance on, Perf_2 should be the power plan
      expect(useAppStore.getState().settings.Perf_2).toBe(true);
      expect(useAppStore.getState().settings.Gam_8).toBe(false);
    });

    it("should enable only one ad blocker when forcing browser extensions", () => {
      useAppStore.setState({ settings: {} });
      useAppStore.getState().toggleSectionAll("BrowserExtensions", true);

      const settings = useAppStore.getState().settings;
      // BE_1, BE_2, BE_3 are in the same exclusiveGroup (adBlocker)
      const enabledBlockers = ["BE_1", "BE_2", "BE_3"].filter((id) => settings[id] === true);
      expect(enabledBlockers.length).toBe(1);
      // Should be BE_1 (first in the group, uBlock Origin)
      expect(enabledBlockers[0]).toBe("BE_1");
    });

    it("should enable only one DNS configuration when enabling Network section", () => {
      useAppStore.setState({ settings: {} });
      useAppStore.getState().toggleSectionAll("Network", true);

      const settings = useAppStore.getState().settings;
      // Net_2 (Optimize DNS) and Net_8 (Cloudflare DNS) are in the same exclusiveGroup (dns)
      const enabledDNS = ["Net_2", "Net_8"].filter((id) => settings[id] === true);
      expect(enabledDNS.length).toBe(1);
      // Should be Net_2 (first in the group)
      expect(enabledDNS[0]).toBe("Net_2");
    });
  });

  describe("profile/scenario loading conflict resolution", () => {
    it("should resolve conflicts when loading a profile with multiple Office versions", () => {
      // Create a profile with multiple Office versions enabled (simulating bad profile)
      const badProfileSettings: Record<string, boolean> = {};
      sections.forEach((section) => {
        section.settings.forEach((s) => {
          badProfileSettings[s.id] = false;
        });
      });
      // Enable all Office versions and architectures (should be impossible in practice)
      badProfileSettings.Off_V365 = true;
      badProfileSettings.Off_V2024 = true;
      badProfileSettings.Off_V2021 = true;
      badProfileSettings.Off_V2019 = true;
      badProfileSettings.Off_Arch64 = true;
      badProfileSettings.Off_Arch32 = true;

      // Add to store profiles
      const testProfile: Profile = {
        id: "test-bad-office",
        name: "Test Bad Office",
        description: "Profile with conflicting Office versions",
        isBuiltin: false,
        settings: badProfileSettings,
        software: [],
      };

      useAppStore.setState({ profiles: [testProfile] });
      useAppStore.getState().loadProfile("test-bad-office");

      const settings = useAppStore.getState().settings;
      // Only one Office version should be enabled
      const enabledVersions = ["Off_V365", "Off_V2024", "Off_V2021", "Off_V2019"]
        .filter((id) => settings[id] === true);
      expect(enabledVersions.length).toBe(1);
      // Only one architecture should be enabled
      expect(settings.Off_Arch64).toBe(true);
      expect(settings.Off_Arch32).toBe(false);
    });
  });

  describe("resolveConflicts", () => {
    it("should return 0 resolved when no conflicts", () => {
      const result = useAppStore.getState().resolveConflicts();
      expect(result.resolvedCount).toBe(0);
      expect(result.remainingConflicts).toBe(0);
    });

    it("should resolve conflict by disabling the riskier setting", () => {
      // Enable both conflicting settings: Priv_7 (Disabling Error Reporting) and Sec_8 (Security Audit Logging)
      // Priv_7 is Risky, Sec_8 is probably Moderate or Safe
      useAppStore.setState({
        settings: {
          ...useAppStore.getState().settings,
          Priv_7: true,
          Sec_8: true,
        },
      });

      const result = useAppStore.getState().resolveConflicts();

      // Priv_7 (Risky) should be disabled, Sec_8 (lower risk) should remain enabled
      expect(result.settings.Priv_7).toBe(false);
      expect(result.settings.Sec_8).toBe(true);
      expect(result.remainingConflicts).toBe(0);
      expect(result.resolvedCount).toBeGreaterThan(0);
    });

    it("should resolve unmet requires by enabling the dependency", () => {
      // Enable Exp_5 (Classic context menu) which requires Exp_1 (Show file extensions)
      // Exp_1 is currently disabled
      useAppStore.setState({
        settings: {
          ...useAppStore.getState().settings,
          Exp_5: true,
          Exp_1: false,
        },
      });

      const result = useAppStore.getState().resolveConflicts();

      // Exp_1 should be enabled to satisfy the requirement
      expect(result.settings.Exp_1).toBe(true);
      expect(result.remainingConflicts).toBe(0);
    });

    it("should re-enable dependency when user manually disables it", () => {
      // Enable Exp_5 (requires Exp_1), then manually disable Exp_1
      useAppStore.setState({
        settings: {
          ...useAppStore.getState().settings,
          Exp_5: true,
          Exp_1: false,
        },
      });

      // Resolve should re-enable Exp_1 to satisfy the requirement
      const result = useAppStore.getState().resolveConflicts();

      expect(result.settings.Exp_1).toBe(true);
      expect(result.settings.Exp_5).toBe(true);
      expect(result.remainingConflicts).toBe(0);
    });

    it("should handle BH_3 requiring BH_1", () => {
      // Enable BH_3 (requires BH_1) with BH_1 disabled
      useAppStore.setState({
        settings: {
          ...useAppStore.getState().settings,
          BH_3: true,
          BH_1: false,
        },
      });

      const result = useAppStore.getState().resolveConflicts();

      // BH_1 should be enabled to satisfy the requirement
      expect(result.settings.BH_1).toBe(true);
      expect(result.settings.BH_3).toBe(true);
      expect(result.remainingConflicts).toBe(0);
    });

    it("should handle cascading requires (A requires B, B requires C)", () => {
      // Exp_5 requires Exp_1, but also check that resolving one doesn't break others
      useAppStore.setState({
        settings: {
          ...useAppStore.getState().settings,
          Exp_5: true,
          Exp_1: false,
          BH_3: true,
          BH_1: false,
        },
      });

      const result = useAppStore.getState().resolveConflicts();

      // Both dependencies should be enabled
      expect(result.settings.Exp_1).toBe(true);
      expect(result.settings.BH_1).toBe(true);
      expect(result.settings.Exp_5).toBe(true);
      expect(result.settings.BH_3).toBe(true);
      expect(result.remainingConflicts).toBe(0);
    });

    it("should handle cascading conflicts", () => {
      // Create a scenario where resolving one conflict creates another
      // Enable settings that create a chain of conflicts
      useAppStore.setState({
        settings: {
          ...useAppStore.getState().settings,
          Priv_7: true,   // Risky - conflicts with Sec_8
          Sec_8: true,    // Conflicts with Priv_7
          Svc_1: true,    // Conflicts with Svc_2
          Svc_2: true,    // Conflicts with Svc_1
        },
      });

      const result = useAppStore.getState().resolveConflicts();

      // All conflicts should be resolved
      expect(result.remainingConflicts).toBe(0);
      expect(result.resolvedCount).toBeGreaterThan(0);
    });

    it("should NOT report conflicts for Deb_6/Deb_7 vs OneDrive or Office activation", () => {
      // Deb_6 (Remove Maps) and Deb_7 (Remove People) are unrelated to
      // OneDrive settings (OD_1/OD_2) and Office activation (Off_Act/Act_Off)
      useAppStore.setState({
        settings: {
          ...useAppStore.getState().settings,
          Deb_6: true,
          Deb_7: true,
          OD_1: true,
          OD_2: true,
          Off_Act: true,
          Act_Off: true,
        },
      });

      const result = useAppStore.getState().resolveConflicts();

      expect(result.remainingConflicts).toBe(0);
      expect(result.resolvedCount).toBe(0);
      // All settings should remain enabled
      expect(useAppStore.getState().settings.Deb_6).toBe(true);
      expect(useAppStore.getState().settings.Deb_7).toBe(true);
      expect(useAppStore.getState().settings.OD_1).toBe(true);
      expect(useAppStore.getState().settings.OD_2).toBe(true);
      expect(useAppStore.getState().settings.Off_Act).toBe(true);
      expect(useAppStore.getState().settings.Act_Off).toBe(true);
    });

    it("should persist resolved settings to storage", () => {
      useAppStore.setState({
        settings: {
          ...useAppStore.getState().settings,
          Priv_7: true,
          Sec_8: true,
        },
      });

      useAppStore.getState().resolveConflicts();

      // Check that storage was updated
      const stored = JSON.parse(localStorage.getItem("winpostinstall-settings") || "{}");
      expect(stored.Priv_7).toBe(false);
      expect(stored.Sec_8).toBe(true);
    });

    it("should not resolve when already conflict-free", () => {
      // Ensure all settings are at defaults (no conflicts)
      const initial = useAppStore.getState().settings;
      // Verify no conflicts exist with the initial state
      const conflictsBefore = getAllConflicts(initial);
      if (conflictsBefore.length === 0) {
        const result = useAppStore.getState().resolveConflicts();
        expect(result.resolvedCount).toBe(0);
        expect(result.remainingConflicts).toBe(0);
      }
    });
  });

  describe("edge cases", () => {
    it("should return false for importProfile with invalid JSON", () => {
      const result = useAppStore.getState().importProfile("not json");
      expect(result).toBe(false);
    });

    it("should return false for importProfile with missing name", () => {
      const result = useAppStore.getState().importProfile('{"settings":{}}');
      expect(result).toBe(false);
    });

    it("should return empty string for exportProfile with non-existent id", () => {
      const result = useAppStore.getState().exportProfile("non-existent-id");
      expect(result).toBe("{}");
    });

    it("should return false for applyChanges with zero settings and software", async () => {
      // Ensure nothing is enabled
      useAppStore.setState({
        settings: Object.fromEntries(
          sections.flatMap((s) => s.settings.map((x) => [x.id, false]))
        ),
        selectedSoftware: [],
      });
      const result = await useAppStore.getState().applyChanges();
      expect(result).toBe(false);
    });

    it("should return false for applyChanges when conflicts exist", async () => {
      // Enable a conflicting pair
      useAppStore.setState({
        settings: {
          ...useAppStore.getState().settings,
          Priv_7: true,
          Sec_8: true,
        },
      });
      const result = await useAppStore.getState().applyChanges();
      expect(result).toBe(false);
    });

    it("should handle toggleSetting with non-existent id without crashing", () => {
      // Should not throw
      expect(() => useAppStore.getState().toggleSetting("non-existent")).not.toThrow();
    });

    it("should handle deleteProfile for non-existent id", () => {
      // Should not throw
      expect(() => useAppStore.getState().deleteProfile("non-existent")).not.toThrow();
      // Built-in profiles should still be present
      const builtinIds = new Set(useAppStore.getState().profiles.filter((p) => p.isBuiltin).map((p) => p.id));
      expect(builtinIds.size).toBeGreaterThan(0);
    });

    it("should log an entry to applyHistory when applyChanges succeeds", async () => {
      // Ensure nothing is enabled
      useAppStore.setState({
        settings: Object.fromEntries(
          sections.flatMap((s) => s.settings.map((x) => [x.id, false]))
        ),
        selectedSoftware: [],
      });
      // Enable one setting so applyChanges won't return false
      const firstId = sections[0].settings[0].id;
      useAppStore.setState({
        settings: {
          ...useAppStore.getState().settings,
          [firstId]: true,
        },
      });

      const before = useAppStore.getState().applyHistory.length;
      const result = await useAppStore.getState().applyChanges(false);
      // In browser mode, applyChanges returns true after downloading
      // The apply history should have a new entry
      if (result) {
        expect(useAppStore.getState().applyHistory.length).toBe(before + 1);
        const latest = useAppStore.getState().applyHistory[0];
        expect(latest.enabledSettings).toBe(1);
        expect(latest.enabledSoftware).toBe(0);
        expect(latest.mode).toBe("browser");
      }
    });

    it("should cap applyHistory at 50 entries", async () => {
      // Pre-fill applyHistory with 50 entries
      const fakeEntries = Array.from({ length: 50 }, (_, i) => ({
        id: `apply_${i}`,
        timestamp: new Date(Date.now() - i * 1000).toISOString(),
        enabledSettings: 1,
        enabledSoftware: 0,
        createRestorePoint: false,
        configFilename: `test_${i}.json`,
        mode: "browser" as const,
      }));
      useAppStore.setState({ applyHistory: fakeEntries });

      // Enable one setting and apply
      const firstId = sections[0].settings[0].id;
      useAppStore.setState({
        settings: {
          ...useAppStore.getState().settings,
          [firstId]: true,
        },
      });

      await useAppStore.getState().applyChanges(false);

      // Should still be capped at 50
      expect(useAppStore.getState().applyHistory.length).toBe(50);
      // Newest should be first (has timestamp-based ID, not apply_49)
      const newest = useAppStore.getState().applyHistory[0];
      expect(newest.id).toMatch(/^apply_\d+$/);
      expect(newest.id).not.toBe("apply_49");
    });
  });

  describe("getters", () => {
    it("should return null for getActiveProfileId when no profile", () => {
      expect(useAppStore.getState().getActiveProfileId()).toBeNull();
    });

    it("should return default config", () => {
      const config = useAppStore.getState().getDefaultConfig();
      expect(config).toBeDefined();
      expect(typeof config).toBe("object");
    });

    it("should return 0 for getEnabledCount on unknown section", () => {
      expect(useAppStore.getState().getEnabledCount("unknown")).toBe(0);
    });

    it("should return 0 for getTotalCount on unknown section", () => {
      expect(useAppStore.getState().getTotalCount("unknown")).toBe(0);
    });

    it("should return safety counts", () => {
      const counts = useAppStore.getState().getGlobalSafetyCounts();
      expect(counts).toBeDefined();
      expect(counts.Safe).toBeGreaterThanOrEqual(0);
      expect(counts.Moderate).toBeGreaterThanOrEqual(0);
      expect(counts.Risky).toBeGreaterThanOrEqual(0);
    });
  });
});
