export const rentalHalls = [
  {
    id: 'large-hall',
    name: 'Большой зал',
    hourlyRate: 1100,
    description: 'Длинная зеркальная стена и светлый пол.',
    photoLabel: 'Фото большого зала',
    bookingLabel: 'Забронировать большой зал',
  },
  {
    id: 'small-hall',
    name: 'Малый зал',
    hourlyRate: 1000,
    description: 'Зеркальная стена и светлый пол.',
    photoLabel: 'Фото малого зала',
    bookingLabel: 'Забронировать малый зал',
  },
] as const;

export const morningRental = { hourlyRate: 650, from: '10:00', to: '12:00' } as const;
