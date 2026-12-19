import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

export const schoolMediaDirectory = resolve(process.env.DIVINEDANCE_MEDIA_DIR ?? 'media');
export const schoolSlug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

export function isTextList(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(isText);
}

export function hasUniqueIds(items: readonly { id: string }[]) {
  return new Set(items.map(({ id }) => id)).size === items.length;
}

export function isSchoolImage(name: unknown): name is string {
  return typeof name === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*\.(?:avif|jpe?g|png|webp)$/.test(name);
}

export interface ImagePosition {
  x: number;
  y: number;
}

export function isImagePosition(value: unknown): value is ImagePosition {
  return isRecord(value) && [value.x, value.y].every((part) =>
    typeof part === 'number' && Number.isFinite(part) && part >= 0 && part <= 100);
}

export function schoolJsonReader<T>(filename: string, initial: T, parse: (data: unknown) => T | undefined) {
  const path = resolve(schoolMediaDirectory, filename);
  let snapshot = initial;
  let previousSource: string | undefined;
  return async () => {
    try {
      const source = await readFile(path, 'utf8');
      if (source !== previousSource) {
        previousSource = source;
        const value = parse(JSON.parse(source.replace(/^\uFEFF/, '')));
        if (value !== undefined) snapshot = value;
      }
    } catch (error) {
      // Keep the last valid snapshot during uploads, including a temporarily missing file.
      if (!(error instanceof SyntaxError) && (error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    }
    return snapshot;
  };
}
