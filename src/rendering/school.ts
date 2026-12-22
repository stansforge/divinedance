import { schoolBookingUrl, schoolScheduleWidgetHash, schoolStoreWidgetHash } from '../config/appevent';
import { sitePages } from '../config/site';
import { defaultSchoolPortraits, schoolArtworkName } from '../data/school-artwork';
import type { SchoolContent } from '../data/school-content';
import { programSections } from '../data/school-program-details';
import { schoolProgramPath, type SchoolProgram } from '../data/school';
import type { ImagePosition } from '../data/school-media';
import type { SchoolTeacher } from '../data/school-teachers';
import { html } from './html';

function portrait(path: string, alt: string, position: ImagePosition | undefined, eager = false) {
  const crop = position ? ` style="object-position:${position.x}% ${position.y}%"` : '';
  return `<img class="school-portrait" src="${html(path)}" alt="${html(alt)}"
    width="${eager ? 960 : 480}" height="${eager ? 1440 : 720}"${crop}
    ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
}

function renderTeacher(teacher: SchoolTeacher, school: SchoolContent) {
  const { id, name, role, bio, portraitPosition, photoAlt } = teacher;
  const source = teacher.portrait === undefined ? id + '.webp' : teacher.portrait;
  let path: string | undefined;
  if (source && school.portraits.includes(source)) path = '/school-teachers/' + source;
  else if (teacher.portrait === undefined && Object.hasOwn(defaultSchoolPortraits, id)) {
    path = '/school-portrait-defaults/' + defaultSchoolPortraits[id];
  }
  return `<section class="school-teacher${path ? '' : ' school-teacher-text'}" aria-labelledby="teacher-${id}">
    ${path ? portrait(path, photoAlt ?? 'На фото ' + name, portraitPosition) : ''}
    <div><h3 id="teacher-${id}">${html(name)}</h3><p>${html(role)}</p>${bio?.trim() ? `<p>${html(bio)}</p>` : ''}</div>
  </section>`;
}

function renderBooking(url: string | undefined, label: string) {
  const link = `<a class="action-button" href="${html(url ?? schoolScheduleWidgetHash)}" data-metrika-goal="class_booking_click"${url ? '' : ' data-school-schedule'}>
    ${label} <span aria-hidden="true">↗</span>
  </a>`;
  return url ? link : renderWidgetAction(link,
    `<a href="${html(schoolBookingUrl)}">Открыть расписание в AppEvent</a>`);
}

function renderWidgetAction(link: string, withoutScript: string) {
  return `<div class="school-widget-action">
    ${link}
    <span class="school-widget-status" role="status" data-school-widget-status></span>
    <noscript>${withoutScript}</noscript>
  </div>`;
}

function renderStoreLink() {
  return renderWidgetAction(`<a class="action-button" href="${html(schoolStoreWidgetHash)}" data-school-store data-metrika-goal="subscription_store_click">
    Купить абонемент <span aria-hidden="true">↗</span>
  </a>`, 'Для просмотра абонементов включите JavaScript.');
}

export function renderSchoolOverview(school: SchoolContent) {
  const { overview, artwork, programs, teachers } = school;
  const blocks = {
    directions: () => `<ul class="school-directions" aria-label="Направления">
      ${programs.map((program) => {
        const { id } = program;
        const thumbnail = schoolArtworkName(program, 'thumb');
        return `<li id="${id}">
          <a class="school-direction" href="${schoolProgramPath(id)}" aria-labelledby="${id}-title">
            ${thumbnail && artwork.includes(thumbnail)
              ? portrait('/school-covers/' + thumbnail, '', program.thumbnailPosition) : ''}
            <div class="school-direction-copy">
              <h2 id="${id}-title">${html(program.name)}</h2>
              <p>${html(program.description)}</p>
              <span class="school-direction-more" aria-hidden="true">Подробнее <span>→</span></span>
            </div>
          </a>
        </li>`;
      }).join('')}
    </ul>`,
    teachers: () => teachers.length ? `<section class="school-section" aria-labelledby="school-teachers-title">
      <h2 id="school-teachers-title">Наставники</h2>
      <p class="school-teachers-description">Профессиональные танцоры</p>
      <div class="school-teachers">${teachers.map((teacher) => renderTeacher(teacher, school)).join('')}</div>
    </section>` : '',
    booking: () => `<div class="school-booking">
      ${renderBooking(undefined, 'Расписание и запись')}
      ${renderStoreLink()}
    </div>`,
  };
  return `<div class="container school-page">
    <header class="school-intro">
      <p class="school-eyebrow">${html(overview.eyebrow)}</p>
      <h1>${html(overview.title)}</h1>
      <p>${html(overview.description)}</p>
    </header>
    ${overview.sections.map((section) => blocks[section]()).join('')}
  </div>`;
}

const durationFormat = new Intl.NumberFormat('ru-RU', { style: 'unit', unit: 'minute', unitDisplay: 'long' });

export function renderSchoolProgram(program: SchoolProgram, school: SchoolContent) {
  const cover = schoolArtworkName(program, 'cover');
  const coverHtml = cover && school.artwork.includes(cover)
    ? `<figure class="program-cover">${portrait('/school-covers/' + cover, program.photoAlt ?? program.name, program.coverPosition, true)}</figure>`
    : '';
  const teachers = school.teachers.filter((teacher) => program.teacherIds?.includes(teacher.id));
  const minutes = program.durationMinutes ?? 60;
  const prices = program.prices ?? [];
  const visibleSections = program.sections ?? programSections;
  const showActions = visibleSections.includes('actions');
  const bookingLink = showActions ? renderBooking(program.bookingUrl, 'Записаться на занятие') : '';
  const galleryLink = showActions ? `<a class="action-button action-button-outline program-gallery-link" href="${sitePages.gallery.path}?direction=${program.id}">
    Смотреть галерею <span aria-hidden="true">→</span>
  </a>` : '';
  const hasSchedule = visibleSections.includes('schedule');
  const sections = {
    teachers: () => `<section class="program-staff" aria-labelledby="program-teachers-title">
      <h2 id="program-teachers-title">${teachers.length > 1 ? 'Наставники' : 'Наставник'}</h2>
      ${teachers.length ? `<div class="program-teachers">${teachers.map((teacher) => renderTeacher(teacher, school)).join('')}</div>`
        : '<p>На уточнении</p>'}
    </section>`,
    schedule: () => `<section class="program-schedule" aria-labelledby="program-schedule-title">
      <h2 id="program-schedule-title">Расписание</h2>
      <p>${html(program.schedule?.trim() || 'По предварительной записи')}</p>
      <p>Продолжительность — <time datetime="PT${minutes}M">${durationFormat.format(minutes)}</time></p>
      ${bookingLink}
    </section>`,
    prices: () => `<section class="program-prices" aria-labelledby="program-prices-title">
      <h2 id="program-prices-title">Стоимость и абонементы</h2>
      ${prices.length ? `<ul class="program-price-list">${prices.map((price) => `<li>${html(price)}</li>`).join('')}</ul>`
        : '<p>Актуальные цены на занятия и абонементы можно уточнить по телефону или в мессенджере.</p>'}
      ${renderStoreLink()}
    </section>`,
    actions: () => hasSchedule ? '' : bookingLink,
  };

  return `<div class="container program-page">
    <a class="program-back" href="/school/"><span aria-hidden="true">←</span> Назад</a>
    <article class="program-layout${coverHtml ? ' program-layout-with-cover' : ''}" aria-labelledby="program-title">
      ${coverHtml ? `<div class="program-media">${coverHtml}${galleryLink}</div>` : ''}
      <div class="program-copy">
        <header class="program-intro">
          <h1 id="program-title">${html(program.name)}</h1>
          <p class="program-lead">${html(program.description)}</p>
          <p>${html(program.details)}</p>
        </header>
        ${coverHtml ? '' : galleryLink}
        ${visibleSections.map((section) => sections[section]()).join('')}
      </div>
    </article>
  </div>`;
}
