import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import defaultTariffs from './tariffs-default.json';

type RentalTariffs = typeof defaultTariffs;
type TariffPeriod = RentalTariffs['morning'];
export const rentalTariffPeriods = ['morning', 'daytime', 'evening', 'weekend'] as const;
let lastValid = defaultTariffs;

const clockTime = /^(?:[01][0-9]|2[0-3]):[0-5][0-9]$/;
const dayLabels = ['Будни', 'Выходные', 'Ежедневно'];

function isRate(rate: unknown): rate is number {
  return typeof rate === 'number' && Number.isSafeInteger(rate) && rate > 0;
}

function isClockTime(time: unknown): time is string {
  return typeof time === 'string' && time.length === 5 && clockTime.test(time);
}

function validPeriod(period: TariffPeriod | undefined): boolean {
  return Boolean(period && dayLabels.includes(period.days)
    && isClockTime(period.from) && isClockTime(period.to) && period.from < period.to
    && isRate(period.largeHall) && isRate(period.smallHall));
}

export function readRentalTariffs(): RentalTariffs {
  try {
    const raw = readFileSync(resolve('media', 'rent_tariffs.json'), 'utf8').replace(/^\uFEFF/, '');
    const tariffs = JSON.parse(raw) as RentalTariffs | null;
    if (tariffs && rentalTariffPeriods.every((period) => validPeriod(tariffs[period]))) {
      lastValid = tariffs;
    }
  } catch {
    // Keep serving the last valid data while the file is absent or being edited.
  }

  return lastValid;
}
