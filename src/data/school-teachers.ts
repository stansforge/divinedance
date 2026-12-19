import defaultTeachers from './school-teachers-default.json';
import {
  hasUniqueIds, isImagePosition, isRecord, isSchoolImage, isText, schoolJsonReader, schoolSlug, type ImagePosition,
} from './school-media';

export interface SchoolTeacher {
  id: string;
  name: string;
  role: string;
  bio?: string;
  portrait?: string | null;
  portraitPosition?: ImagePosition;
  photoAlt?: string;
  hidden?: boolean;
}

function isTeacher(value: unknown): value is SchoolTeacher {
  return isRecord(value) && typeof value.id === 'string' && schoolSlug.test(value.id)
    && isText(value.name) && isText(value.role)
    && (value.bio === undefined || typeof value.bio === 'string')
    && (value.portrait == null || isSchoolImage(value.portrait))
    && (value.portraitPosition === undefined || isImagePosition(value.portraitPosition))
    && (value.photoAlt === undefined || typeof value.photoAlt === 'string')
    && (value.hidden === undefined || typeof value.hidden === 'boolean');
}

export const readSchoolTeachers = schoolJsonReader<readonly SchoolTeacher[]>('school-teachers.json', defaultTeachers, (value) =>
  Array.isArray(value) && value.every(isTeacher) && hasUniqueIds(value) ? value : undefined);
