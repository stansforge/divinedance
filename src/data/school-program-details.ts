import { schoolPrograms, type SchoolProgram } from './school';
import {
  hasUniqueIds, isImagePosition, isRecord, isSchoolImage, isText, isTextList, schoolJsonReader, schoolSlug,
} from './school-media';

function isBookingUrl(value: unknown) {
  if (typeof value !== 'string') return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password
      && (url.hostname === 'appevent.ru' || url.hostname.endsWith('.appevent.ru'));
  } catch {
    return false;
  }
}

function isDetails(value: unknown): value is Partial<SchoolProgram> {
  return isRecord(value)
    && (value.schedule === undefined || typeof value.schedule === 'string')
    && (value.durationMinutes === undefined || (typeof value.durationMinutes === 'number'
      && Number.isSafeInteger(value.durationMinutes) && value.durationMinutes > 0))
    && (value.prices === undefined || isTextList(value.prices))
    && (value.teacherIds === undefined || isTextList(value.teacherIds));
}

function isProgram(value: unknown): value is SchoolProgram {
  if (!isRecord(value) || !isDetails(value)) return false;
  return typeof value.id === 'string' && schoolSlug.test(value.id)
    && isText(value.name) && isText(value.description) && isText(value.details)
    && (value.seoTitle === undefined || typeof value.seoTitle === 'string')
    && (value.seoDescription === undefined || typeof value.seoDescription === 'string')
    && (value.photoAlt === undefined || typeof value.photoAlt === 'string')
    && (value.hidden === undefined || typeof value.hidden === 'boolean')
    && (value.bookingUrl === undefined || isBookingUrl(value.bookingUrl))
    && [value.cover, value.thumbnail].every((field) => field == null || isSchoolImage(field))
    && [value.coverPosition, value.thumbnailPosition].every((position) => position === undefined || isImagePosition(position))
    && (value.sections === undefined || isSectionOrder(value.sections, programSections));
}

function isSectionOrder<T extends string>(value: unknown, options: readonly T[]): value is T[] {
  return Array.isArray(value) && value.every((section) => options.includes(section))
    && new Set(value).size === value.length;
}

export const programSections = ['teachers', 'schedule', 'prices', 'actions'] as const;
export type ProgramSection = typeof programSections[number];

export const readSchoolPrograms = schoolJsonReader<readonly SchoolProgram[]>('school-programs.json', schoolPrograms, (value) => {
  if (Array.isArray(value)) {
    return value.every(isProgram) && hasUniqueIds(value) ? value : undefined;
  }
  if (!isRecord(value) || !Object.values(value).every(isDetails)) return undefined;
  // Earlier versions stored only schedule, prices and teacher references by direction ID.
  return schoolPrograms.map((program) => {
    if (!Object.hasOwn(value, program.id)) return program;
    const { schedule, durationMinutes, prices, teacherIds } = value[program.id] as Partial<SchoolProgram>;
    return { ...program, schedule, durationMinutes, prices, teacherIds: teacherIds ?? program.teacherIds };
  });
});

const overviewSections = ['directions', 'teachers', 'booking'] as const;
type OverviewSection = typeof overviewSections[number];

interface SchoolOverview {
  eyebrow: string;
  title: string;
  description: string;
  sections: readonly OverviewSection[];
}

const defaultOverview: SchoolOverview = {
  eyebrow: 'Танцевальное движение Divine Dance by Kristina',
  title: 'Студия танца',
  description: 'Развиваем женские и парные направления. Проводим групповые и индивидуальные занятия.',
  sections: overviewSections,
};

export const readSchoolOverview = schoolJsonReader('school-page.json', defaultOverview, (value) => {
  if (!isRecord(value) || !['eyebrow', 'title', 'description'].every((field) => value[field] === undefined || isText(value[field]))) {
    return undefined;
  }
  if (value.sections !== undefined && !isSectionOrder(value.sections, overviewSections)) return undefined;
  return {
    eyebrow: typeof value.eyebrow === 'string' ? value.eyebrow : defaultOverview.eyebrow,
    title: typeof value.title === 'string' ? value.title : defaultOverview.title,
    description: typeof value.description === 'string' ? value.description : defaultOverview.description,
    sections: value.sections ?? overviewSections,
  };
});
