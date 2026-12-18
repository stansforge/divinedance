import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import defaultTeachers from './school-teachers-default.json';

export interface SchoolTeacher {
  id: string;
  name: string;
  role: string;
}

let lastValidTeachers: SchoolTeacher[] = defaultTeachers;

function isTeacher(value: unknown): value is SchoolTeacher {
  return typeof value === 'object' && value !== null
    && 'id' in value && typeof value.id === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value.id)
    && 'name' in value && typeof value.name === 'string' && value.name.trim().length > 0
    && 'role' in value && typeof value.role === 'string' && value.role.trim().length > 0;
}

export async function readSchoolTeachers(): Promise<readonly SchoolTeacher[]> {
  try {
    const raw = await readFile(resolve('media', 'school-teachers.json'), 'utf8');
    const teachers: unknown = JSON.parse(raw.replace(/^\uFEFF/, ''));
    if (Array.isArray(teachers) && teachers.every(isTeacher)
      && new Set(teachers.map(({ id }) => id)).size === teachers.length) {
      lastValidTeachers = teachers;
    }
  } catch {
    // Serve the previous valid list if the local JSON is absent or being edited.
  }
  return lastValidTeachers;
}
