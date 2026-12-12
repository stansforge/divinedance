import { readdir } from 'node:fs/promises';
import { extname, resolve } from 'node:path';

export const schoolPricesDirectory = resolve('school_prices');

export const schoolPriceMimeTypes: Readonly<Record<string, string>> = {
  '.avif': 'image/avif',
  '.gif': 'image/gif',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

export async function listSchoolPricePhotos(): Promise<string[]> {
  const entries = await readdir(schoolPricesDirectory, { withFileTypes: true }).catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT') return [];
    throw error;
  });

  return entries
    .filter((entry) => entry.isFile() && !entry.name.startsWith('.')
      && Object.hasOwn(schoolPriceMimeTypes, extname(entry.name).toLowerCase()))
    .map((entry) => entry.name)
    .sort();
}

export function schoolPriceAlt(name: string): string {
  if (name === 'Group_price.png') return 'Абонементы на групповые занятия';
  if (name === 'Indiv_price.png') return 'Абонементы на индивидуальные занятия';
  return 'Промо абонемента школы танцев';
}
