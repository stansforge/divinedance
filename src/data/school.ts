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
