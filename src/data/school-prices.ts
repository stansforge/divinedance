import { resolve } from 'node:path';
import { listPhotoFiles } from './photo-files';

export const schoolPricesDirectory = resolve('media', 'school_prices');

export function listSchoolPricePhotos(): Promise<string[]> {
  return listPhotoFiles(schoolPricesDirectory);
}

export function schoolPriceAlt(name: string): string {
  if (name === 'Group_price.png') return 'Абонементы на групповые занятия';
  if (name === 'Indiv_price.png') return 'Абонементы на индивидуальные занятия';
  return 'Промо абонемента школы танцев';
}
