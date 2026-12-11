export const schoolBookingUrl = 'https://appevent.ru/w/21781';

const hallWidget = 'https://appevent.ru/widget/embeded?widget_key=50941f81dd72f84071f0d0ea129af092';

export const hallBookingUrls = {
  'large-hall': `${hallWidget}&hall_id=29331`,
  'small-hall': `${hallWidget}&hall_id=29332`,
} as const;
