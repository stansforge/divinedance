import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

interface SchoolProgramDetails {
  schedule?: string;
  durationMinutes?: number;
  prices?: string[];
  teacherIds?: string[];
}

let lastValidDetails: Readonly<Record<string, SchoolProgramDetails>> = {};

function isTextList(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string' && item.trim().length > 0);
}

function isProgramDetails(value: unknown): value is SchoolProgramDetails {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    && (!('schedule' in value) || typeof value.schedule === 'string')
    && (!('durationMinutes' in value) || (typeof value.durationMinutes === 'number'
      && Number.isSafeInteger(value.durationMinutes) && value.durationMinutes > 0))
    && (!('prices' in value) || isTextList(value.prices))
    && (!('teacherIds' in value) || isTextList(value.teacherIds));
}

export async function readSchoolProgramDetails() {
  try {
    const raw = await readFile(resolve('media', 'school-programs.json'), 'utf8');
    const details: unknown = JSON.parse(raw.replace(/^\uFEFF/, ''));
    if (details && typeof details === 'object' && !Array.isArray(details)
      && Object.values(details).every(isProgramDetails)) {
      lastValidDetails = details as Record<string, SchoolProgramDetails>;
    }
  } catch {
    // Serve the previous valid details if the local JSON is absent or being edited.
  }
  return lastValidDetails;
}
