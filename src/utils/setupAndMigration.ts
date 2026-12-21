import { CURRENT_DATA_VERSION, STORAGE_KEY } from '../data/coachingData';
import type { AppData, SetupWizardState } from '../types';
import { DEFAULT_PREFERRED_TIMEZONE } from './dateSystem';
import { parseAndValidateBackup } from './coachingLogic';

export const SETUP_STATE_KEY = 'batchfee_setup_state_v1';
export const PRE_MIGRATION_BACKUP_PREFIX = 'batchfee_pre_migration_backup_v';
export const LAST_MIGRATION_INFO_KEY = 'batchfee_last_migration_v1';

export interface MigrationResult {
  migrated: boolean;
  fromVersion: number;
  toVersion: number;
  backupKey?: string;
  backupVerified: boolean;
  data: AppData | null;
  message?: string;
}

export function createInitialSetupState(): SetupWizardState {
  return {
    completed: false,
    currentStep: 0,
    skippedOptionalSteps: [],
    schemaVersion: CURRENT_DATA_VERSION,
    draftSubjects: [],
    draftClassesTaught: [],
    draftTimeZone: DEFAULT_PREFERRED_TIMEZONE,
    draftTimeFormat: '12h',
    draftLanguage: 'bn',
    draftThemeMode: 'light',
    draftSecurityConfigured: false,
  };
}

export function loadSetupState(): SetupWizardState {
  const base = createInitialSetupState();
  try {
    if (typeof localStorage === 'undefined') return base;
    const raw = localStorage.getItem(SETUP_STATE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<SetupWizardState>;
    return {
      ...base,
      ...parsed,
      skippedOptionalSteps: Array.isArray(parsed.skippedOptionalSteps)
        ? parsed.skippedOptionalSteps.filter((n) => typeof n === 'number')
        : [],
      draftSubjects: Array.isArray(parsed.draftSubjects)
        ? parsed.draftSubjects.map(String).filter(Boolean)
        : [],
      draftClassesTaught: Array.isArray(parsed.draftClassesTaught)
        ? parsed.draftClassesTaught.map(String).filter(Boolean)
        : [],
    };
  } catch {
    return base;
  }
}

export function saveSetupState(state: SetupWizardState): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(
      SETUP_STATE_KEY,
      JSON.stringify({
        ...state,
        draftUpdatedAtISO: new Date().toISOString(),
        schemaVersion: CURRENT_DATA_VERSION,
      })
    );
  } catch {
    // ignore storage quota errors
  }
}

export function markSetupCompleted(
  state: SetupWizardState,
  autoCompletedFromExistingData = false
): SetupWizardState {
  const next: SetupWizardState = {
    ...state,
    completed: true,
    completedAtISO: state.completedAtISO || new Date().toISOString(),
    autoCompletedFromExistingData,
    schemaVersion: CURRENT_DATA_VERSION,
  };
  saveSetupState(next);
  return next;
}

/**
 * Checks whether an AppData object contains real existing user records or profile setup.
 * Used so APK updates/existing installations NEVER get forced back into the First-Time Setup Wizard.
 */
export function hasMeaningfulExistingData(data?: AppData | null): boolean {
  if (!data) return false;
  if (
    data.students.length > 0 ||
    data.batches.length > 0 ||
    data.payments.length > 0 ||
    data.expenses.length > 0 ||
    (data.incomes && data.incomes.length > 0) ||
    data.otherFeeItems.length > 0 ||
    (data.teachers && data.teachers.length > 0) ||
    (data.refunds && data.refunds.length > 0)
  ) {
    return true;
  }
  const dirName = (data.settings?.directorName || '').trim();
  const phone = (data.settings?.phone || '').trim();
  const bio = (data.settings?.bio || '').trim();
  const subjects = data.settings?.subjects || [];
  const securityEnabled = Boolean(
    data.settings?.security?.appLockEnabled || data.settings?.security?.transactionPinEnabled
  );
  if (dirName.length > 0 || phone.length > 0 || bio.length > 0 || subjects.length > 0 || securityEnabled) {
    return true;
  }
  return false;
}

/**
 * Determines whether the app is launching for the very first time.
 * Existing installations (even before this wizard feature existed) are auto-migrated
 * with setup marked complete so users keep all data and go straight to login/dashboard.
 */
export function detectAndResolveSetupState(
  existingAppData: AppData | null,
  savedSetupState?: SetupWizardState
): { isFirstTimeInstall: boolean; resolvedState: SetupWizardState } {
  const current = savedSetupState || loadSetupState();
  if (current.completed) {
    return { isFirstTimeInstall: false, resolvedState: current };
  }
  if (hasMeaningfulExistingData(existingAppData)) {
    const autoDone = markSetupCompleted(current, true);
    return { isFirstTimeInstall: false, resolvedState: autoDone };
  }
  return { isFirstTimeInstall: true, resolvedState: current };
}

/**
 * Safely creates and verifies a pre-migration backup snapshot in localStorage
 * before upgrading stored schema versions so zero records can be lost during updates.
 */
export function runSafeDataMigrationWithBackup(
  rawJson: string | null,
  targetVersion = CURRENT_DATA_VERSION,
  storageKey = STORAGE_KEY
): MigrationResult {
  if (!rawJson) {
    return {
      migrated: false,
      fromVersion: targetVersion,
      toVersion: targetVersion,
      backupVerified: false,
      data: null,
    };
  }

  let rawVersion = 1;
  try {
    const parsedRaw = JSON.parse(rawJson) as { version?: unknown };
    if (typeof parsedRaw?.version === 'number' && Number.isFinite(parsedRaw.version)) {
      rawVersion = parsedRaw.version;
    }
  } catch {
    return {
      migrated: false,
      fromVersion: 0,
      toVersion: targetVersion,
      backupVerified: false,
      data: null,
      message: 'Stored data JSON could not be parsed',
    };
  }

  const backupKey = `${PRE_MIGRATION_BACKUP_PREFIX}${rawVersion}`;
  let backupVerified = false;

  const validated = parseAndValidateBackup(rawJson);
  if (!validated.valid || !validated.data) {
    return {
      migrated: false,
      fromVersion: rawVersion,
      toVersion: targetVersion,
      backupVerified: false,
      data: null,
      message: validated.error,
    };
  }

  const needsMigration = rawVersion < targetVersion;
  if (needsMigration) {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(backupKey, rawJson);
        const verifyRead = localStorage.getItem(backupKey);
        backupVerified = verifyRead === rawJson && verifyRead.length === rawJson.length;
        if (backupVerified) {
          localStorage.setItem(
            LAST_MIGRATION_INFO_KEY,
            JSON.stringify({
              fromVersion: rawVersion,
              toVersion: targetVersion,
              backupKey,
              migratedAtISO: new Date().toISOString(),
            })
          );
          const upgraded = { ...validated.data, version: targetVersion };
          localStorage.setItem(storageKey, JSON.stringify(upgraded));
          return {
            migrated: true,
            fromVersion: rawVersion,
            toVersion: targetVersion,
            backupKey,
            backupVerified: true,
            data: upgraded,
          };
        }
      }
    } catch {
      // Keep original data intact in memory without destroying storage
    }
  }

  return {
    migrated: false,
    fromVersion: rawVersion,
    toVersion: targetVersion,
    backupKey: needsMigration ? backupKey : undefined,
    backupVerified,
    data: validated.data,
  };
}
