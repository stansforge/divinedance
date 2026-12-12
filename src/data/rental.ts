export const rentalHalls = [
  {
    id: 'large-hall',
    photoFolder: 'large',
    name: 'Большой зал',
    areaSquareMeters: 60,
    hourlyRate: 1100,
    description: 'Длинная зеркальная стена и светлый пол.',
    bookingLabel: 'Забронировать большой зал',
  },
  {
    id: 'small-hall',
    photoFolder: 'small',
    name: 'Малый зал',
    areaSquareMeters: 50,
    hourlyRate: 1000,
    description: 'Зеркальная стена и светлый пол.',
    bookingLabel: 'Забронировать малый зал',
  },
] as const;

export const morningRental = { hourlyRate: 650, from: '10:00', to: '12:00' } as const;
