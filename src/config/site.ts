import { schoolProgramPath, type SchoolProgram } from '../data/school';
import { studioContact } from './studio';

export const siteUrl = 'https://divinedance.ru';
export const siteName = 'Divine Dance by Kristina';

export const sitePages = {
  home: {
    path: '/',
    label: 'Главная',
    title: 'Divine Dance by Kristina — студия танца и аренда залов в СПб',
    description: 'Студия танца и почасовая аренда залов в Санкт-Петербурге рядом с метро «Садовая». Групповые и индивидуальные занятия, два зала для репетиций и мероприятий.',
  },
  school: {
    path: '/school/',
    label: 'Студия танца',
    title: 'Студия танца в СПб — Divine Dance by Kristina',
    description: 'Бачата Lady Style, Zumba, растяжка и индивидуальные занятия рядом с метро «Садовая» в Санкт-Петербурге. Наставники, абонементы и запись.',
  },
  gallery: {
    path: '/gallery/',
    label: 'Галерея',
    title: 'Галерея студии танца — Divine Dance by Kristina',
    description: 'Фотографии и видео танцевального движения Divine Dance. Выберите направление и тип материалов.',
  },
  posters: {
    path: '/posters/',
    label: 'Афиша',
    title: 'Афиша танцевальных мероприятий в СПб — Divine Dance by Kristina',
    description: 'Анонсы мастер-классов, открытых уроков, танцевальных мероприятий и акций студии Divine Dance by Kristina в Санкт-Петербурге.',
  },
  rent: {
    path: '/rent/',
    label: 'Аренда залов',
    title: 'Почасовая аренда танцевальных залов в СПб — Divine Dance',
    description: 'Два зала рядом с метро «Садовая» для танцев, репетиций, тренировок, лекций и мастер-классов. Почасовые тарифы и условия бронирования.',
  },
  contacts: {
    path: '/contacts/',
    label: 'Контакты',
    title: 'Контакты и адрес у метро «Садовая» — Divine Dance by Kristina',
    description: `Как добраться до Divine Dance by Kristina. ${studioContact.city}, ${studioContact.address}, метро «${studioContact.metro}». Телефон и способы связи со студией.`,
  },
} as const;

export type SitePage = keyof typeof sitePages;

export function schoolProgramMetadata(program: SchoolProgram) {
  const title = program.seoTitle?.trim() || `${program.name} в Санкт-Петербурге — ${siteName}`;
  const description = program.seoDescription?.trim()
    || `${program.description} Танцевальное движение Divine Dance у метро «Садовая».`;

  return {
    path: schoolProgramPath(program.id),
    label: program.name,
    title: title.replace(/\s+/g, ' ').trim(),
    description: description.replace(/\s+/g, ' ').trim(),
  };
}
