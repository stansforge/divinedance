export const artisticDirector = {
  id: 'batenkova-borke',
  name: 'Кристина Батенкова-Борке',
  role: 'Художественный руководитель женского танцевального движения DIVINE',
} as const;

export const schoolTeachers = [
  artisticDirector,
  {
    id: 'krivtsova',
    name: 'Кристина Кривцова',
    role: 'Хореограф женского танцевального движения DIVINE',
  },
] as const;

export const schoolPrograms = [
  {
    id: 'bachata',
    name: 'Бачата Lady Style',
    description: 'Сольная бачата с акцентом на пластику, технику движений и музыкальность.',
  },
  {
    id: 'zumba',
    name: 'Zumba',
    description: 'Групповая танцевальная тренировка под музыку.',
  },
  {
    id: 'stretching',
    name: 'Растяжка',
    description: 'Упражнения для развития гибкости и подвижности.',
  },
  {
    id: 'individual',
    name: 'Индивидуальные занятия',
    description: 'Занятия один на один с преподавателем.',
  },
] as const;
