import type { ImagePosition } from './school-media';
import type { ProgramSection } from './school-program-details';

export interface SchoolProgram {
  id: string;
  name: string;
  description: string;
  details: string;
  seoTitle?: string;
  seoDescription?: string;
  teacherIds?: readonly string[];
  photoAlt?: string;
  schedule?: string;
  durationMinutes?: number;
  prices?: readonly string[];
  bookingUrl?: string;
  cover?: string | null;
  thumbnail?: string | null;
  coverPosition?: ImagePosition;
  thumbnailPosition?: ImagePosition;
  sections?: readonly ProgramSection[];
  hidden?: boolean;
}

export const schoolPrograms: readonly SchoolProgram[] = [
  {
    id: 'bachata',
    name: 'Bachata Lady Style',
    description: 'Женский стиль бачаты, пластика и музыкальность.',
    details: 'Сольное направление бачаты. На занятиях работают над базовыми шагами, пластикой рук и корпуса, акцентами и связками под музыку.',
    teacherIds: ['batenkova-borke'],
    photoAlt: 'Танцовщица в красной юбке',
  },
  {
    id: 'zumba',
    name: 'Zumba',
    description: 'Танцевальная тренировка под музыку в группе.',
    details: 'Групповая тренировка с танцевальными движениями под музыку. Движения соединяются в короткие повторяющиеся комбинации.',
    photoAlt: 'Участники групповой тренировки Zumba',
  },
  {
    id: 'couple-bachata',
    name: 'Парная бачата',
    description: 'Танец в паре, взаимодействие и музыкальность.',
    details: 'В парной бачате шаги и фигуры строятся на взаимодействии партнёров. В этом направлении важны общий ритм, ведение и следование.',
    photoAlt: 'Пара танцует на фоне кирпичной стены',
  },
  {
    id: 'stretching',
    name: 'Растяжка',
    description: 'Упражнения для гибкости и подвижности.',
    details: 'На занятиях работают с гибкостью и амплитудой движения. В основе — упражнения на растяжку и контроль положения тела.',
    photoAlt: 'Группа выполняет упражнения на растяжку',
  },
  {
    id: 'individual',
    name: 'Индивидуальные занятия',
    description: 'Занятия один на один для женщин и мужчин.',
    details: 'Формат для тех, кто хочет заниматься в своём темпе. С наставником можно разобрать основные движения или уделить внимание конкретной технике.',
    photoAlt: 'Наставник помогает ученице отработать движение',
  },
];

export function schoolProgramPath(id: string) {
  return '/school/' + id + '/';
}
