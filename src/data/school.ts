export const schoolDirections = [
  { id: 'bachata', name: 'Бачата Lady Style', description: 'Женский сольный стиль бачаты.' },
  { id: 'zumba', name: 'Zumba', description: 'Групповое танцевальное занятие под музыку.' },
  { id: 'stretching', name: 'Растяжка', description: 'Упражнения на гибкость и подвижность.' },
] as const;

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
