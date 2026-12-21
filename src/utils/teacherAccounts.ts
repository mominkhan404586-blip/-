import { STORAGE_KEY } from '../data/coachingData';
import type { TeacherAccount } from '../types';

export const TEACHER_REGISTRY_KEY = 'hishabi_teacher_accounts_v1';
export const DEFAULT_TEACHER_ID = 'teacher-default';

export interface TeacherRegistry {
  activeTeacherId: string;
  teachers: TeacherAccount[];
}

function getLocalDateISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTeacherStorageKey(teacherId: string): string {
  if (!teacherId || teacherId === DEFAULT_TEACHER_ID) {
    return STORAGE_KEY;
  }
  return `${STORAGE_KEY}__${teacherId}`;
}

export function createDefaultTeacherRegistry(defaultName = 'প্রধান শিক্ষক'): TeacherRegistry {
  return {
    activeTeacherId: DEFAULT_TEACHER_ID,
    teachers: [
      {
        id: DEFAULT_TEACHER_ID,
        name: defaultName.trim() || 'প্রধান শিক্ষক',
        createdAtISO: getLocalDateISO(),
      },
    ],
  };
}

export function loadTeacherRegistry(): TeacherRegistry {
  try {
    const raw = window.localStorage.getItem(TEACHER_REGISTRY_KEY);
    if (!raw) return createDefaultTeacherRegistry();
    const parsed = JSON.parse(raw) as Partial<TeacherRegistry>;
    if (!Array.isArray(parsed.teachers) || parsed.teachers.length === 0) {
      return createDefaultTeacherRegistry();
    }
    const teachers = parsed.teachers.filter(
      (t): t is TeacherAccount => Boolean(t && typeof t.id === 'string' && typeof t.name === 'string')
    );
    if (teachers.length === 0) return createDefaultTeacherRegistry();
    const activeTeacherId =
      typeof parsed.activeTeacherId === 'string' &&
      teachers.some((t) => t.id === parsed.activeTeacherId)
        ? parsed.activeTeacherId
        : teachers[0].id;
    return { activeTeacherId, teachers };
  } catch {
    return createDefaultTeacherRegistry();
  }
}

export function saveTeacherRegistry(registry: TeacherRegistry): void {
  try {
    window.localStorage.setItem(TEACHER_REGISTRY_KEY, JSON.stringify(registry));
  } catch {
    // ignore storage errors
  }
}

export function addTeacherAccount(
  registry: TeacherRegistry,
  name: string,
  phone?: string,
  academyName?: string
): { registry: TeacherRegistry; created: TeacherAccount } {
  const cleanName = name.trim() || 'নতুন শিক্ষক';
  const created: TeacherAccount = {
    id: `teacher-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    name: cleanName,
    phone: phone?.trim() || undefined,
    academyName: academyName?.trim() || undefined,
    createdAtISO: getLocalDateISO(),
  };
  const next: TeacherRegistry = {
    activeTeacherId: created.id,
    teachers: [...registry.teachers, created],
  };
  return { registry: next, created };
}

export function renameTeacherAccount(
  registry: TeacherRegistry,
  teacherId: string,
  name: string,
  phone?: string
): TeacherRegistry {
  const cleanName = name.trim();
  if (!cleanName) return registry;
  return {
    ...registry,
    teachers: registry.teachers.map((t) =>
      t.id === teacherId
        ? {
            ...t,
            name: cleanName,
            phone: phone !== undefined ? phone.trim() || undefined : t.phone,
          }
        : t
    ),
  };
}

export function updateTeacherProfile(
  registry: TeacherRegistry,
  teacherId: string,
  profile: {
    name?: string;
    phone?: string;
    academyName?: string;
    bio?: string;
    subjects?: string[];
    classFrom?: string;
    classTo?: string;
    classesTaught?: string[];
  }
): TeacherRegistry {
  return {
    ...registry,
    teachers: registry.teachers.map((t) =>
      t.id === teacherId
        ? {
            ...t,
            name: profile.name?.trim() || t.name,
            phone: profile.phone !== undefined ? profile.phone.trim() || undefined : t.phone,
            academyName:
              profile.academyName !== undefined
                ? profile.academyName.trim() || undefined
                : t.academyName,
            bio: profile.bio !== undefined ? profile.bio.trim() || undefined : t.bio,
            subjects: profile.subjects !== undefined ? profile.subjects : t.subjects,
            classFrom: profile.classFrom !== undefined ? profile.classFrom : t.classFrom,
            classTo: profile.classTo !== undefined ? profile.classTo : t.classTo,
            classesTaught:
              profile.classesTaught !== undefined ? profile.classesTaught : t.classesTaught,
          }
        : t
    ),
  };
}

