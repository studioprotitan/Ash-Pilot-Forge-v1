import { ForgePart, SDFParams, DeformationParams, ForgeConfigProfile } from '../types';

const STORAGE_KEYS = {
  CURRENT_PARTS: 'genesis_current_parts',
  CONFIG_PROFILES: 'genesis_forge_profiles',
};

export const localStorageService = {
  /**
   * Save the current active/material state of all parts (for auto-saving/session restoration).
   */
  saveCurrentPartsState(parts: ForgePart[]): void {
    try {
      localStorage.setItem(STORAGE_KEYS.CURRENT_PARTS, JSON.stringify(parts));
    } catch (e) {
      console.error('Failed to auto-save parts configuration to localStorage:', e);
    }
  },

  /**
   * Load the saved active/material state of parts.
   */
  loadCurrentPartsState(): ForgePart[] | null {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.CURRENT_PARTS);
      if (data) {
        const parsed = JSON.parse(data);
        if (Array.isArray(parsed)) {
          return parsed as ForgePart[];
        }
      }
    } catch (e) {
      console.error('Failed to load auto-saved parts configuration from localStorage:', e);
    }
    return null;
  },

  /**
   * Clears the current active parts from localStorage to allow resetting.
   */
  clearCurrentPartsState(): void {
    try {
      localStorage.removeItem(STORAGE_KEYS.CURRENT_PARTS);
    } catch (e) {
      console.error('Failed to clear current parts state:', e);
    }
  },

  /**
   * Retrieve all saved custom configuration profiles.
   */
  loadProfiles(): ForgeConfigProfile[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.CONFIG_PROFILES);
      if (data) {
        const parsed = JSON.parse(data);
        if (Array.isArray(parsed)) {
          return parsed as ForgeConfigProfile[];
        }
      }
    } catch (e) {
      console.error('Failed to load configuration profiles from localStorage:', e);
    }
    return [];
  },

  /**
   * Save a new named configuration profile.
   */
  saveProfile(
    name: string,
    parts: ForgePart[],
    sdfParams?: SDFParams,
    deformationParams?: DeformationParams
  ): ForgeConfigProfile[] {
    const profiles = this.loadProfiles();
    const newProfile: ForgeConfigProfile = {
      id: `profile_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      name: name.trim(),
      timestamp: new Date().toISOString(),
      parts,
      sdfParams,
      deformationParams,
    };

    const updated = [...profiles, newProfile];
    try {
      localStorage.setItem(STORAGE_KEYS.CONFIG_PROFILES, JSON.stringify(updated));
    } catch (e) {
      console.error('Failed to save configuration profile to localStorage:', e);
    }
    return updated;
  },

  /**
   * Delete a saved configuration profile by ID.
   */
  deleteProfile(id: string): ForgeConfigProfile[] {
    const profiles = this.loadProfiles();
    const updated = profiles.filter((p) => p.id !== id);
    try {
      localStorage.setItem(STORAGE_KEYS.CONFIG_PROFILES, JSON.stringify(updated));
    } catch (e) {
      console.error('Failed to update profiles in localStorage after deletion:', e);
    }
    return updated;
  },

  /**
   * Generate a downloadable JSON string and trigger a browser download.
   */
  exportConfig(
    parts: ForgePart[],
    sdfParams?: SDFParams,
    deformationParams?: DeformationParams,
    customName?: string
  ): void {
    try {
      const exportData = {
        application: 'Genesis Verse',
        version: '1.0',
        exportedAt: new Date().toISOString(),
        configName: customName || 'Unnamed Forge Config',
        configuration: {
          parts,
          sdfParams,
          deformationParams,
        },
      };

      const jsonString = JSON.stringify(exportData, null, 2);
      const blob = new Blob([jsonString], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      
      const link = document.createElement('a');
      link.href = url;
      const sanitizedName = (customName || 'genesis-config')
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, '_');
      link.download = `${sanitizedName}.json`;
      
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error('Failed to export configuration:', e);
    }
  },

  /**
   * Parse and validate imported configuration JSON data.
   */
  importConfig(jsonString: string): {
    parts: ForgePart[];
    sdfParams?: SDFParams;
    deformationParams?: DeformationParams;
    name?: string;
  } | null {
    try {
      const parsed = JSON.parse(jsonString);
      if (parsed && parsed.configuration && Array.isArray(parsed.configuration.parts)) {
        return {
          parts: parsed.configuration.parts,
          sdfParams: parsed.configuration.sdfParams,
          deformationParams: parsed.configuration.deformationParams,
          name: parsed.configName,
        };
      }
    } catch (e) {
      console.error('Failed to parse imported JSON configuration:', e);
    }
    return null;
  }
};
