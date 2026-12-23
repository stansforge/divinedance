import { hallBookingFallback, hallBookingUrls } from '../config/appevent';
import type { RentalHalls } from '../data/rental';
import { publicRoomPhotoName, roomPhotoSlug } from '../data/room-photos';
import { html } from './html';
import { renderPhotoViewer } from './photo-viewer';

type RentalHall = NonNullable<RentalHalls>[number];

const photoSteps = [
  { delta: -1, label: 'Предыдущее фото', arrow: '‹' },
  { delta: 1, label: 'Следующее фото', arrow: '›' },
];

function renderPhotoControls(trackId?: string) {
  return `<div class="room-photo-controls" ${trackId ? 'data-carousel-controls' : 'data-viewer-controls'} hidden>
    ${photoSteps.map(({ delta, label, arrow }) => `<button type="button" ${trackId ? `aria-controls="${trackId}" ` : ''}aria-label="${label}" data-step="${delta}">
      <span aria-hidden="true">${arrow}</span>
    </button>`).join('')}
  </div>`;
}

function renderRoomPhotos({ folder, name, photos }: RentalHall, filenameToUrl: (file: string) => string) {
  const trackId = `room-photos-${folder}`;
  return `<div class="room-photos" role="group" aria-label="Фотографии зала ${html(name)}">
    <div class="room-photo-track" id="${trackId}" tabindex="0">
      ${photos.map(({ file, alt, caption }) => {
        const src = `/rooms-photo/${folder}/${filenameToUrl(file)}`;
        return `<a href="${src}"><img src="${src}" alt="${html(alt)}" loading="lazy" decoding="async">${
          caption ? `<span class="room-photo-caption">${html(caption)}</span>` : ''}</a>`;
      }).join('')}
    </div>
    <p class="room-photo-placeholder">Фото зала скоро появятся</p>
    ${renderPhotoControls(trackId)}
    ${renderPhotoViewer(`room-photo-viewer-${folder}`, `Просмотр фотографий зала ${name}`, renderPhotoControls())}
  </div>`;
}

export function renderRentalHalls(halls: RentalHalls, photoUrls: 'static' | 'public') {
  if (!halls) return '';
  const filenameToUrl = photoUrls === 'public' ? publicRoomPhotoName : roomPhotoSlug;
  return `<section class="available-halls" id="rental-halls" aria-labelledby="rental-halls-title" tabindex="-1">
    <h2 id="rental-halls-title">Выберите зал</h2>
    <p class="rental-note">В AppEvent можно проверить свободные часы и выбрать удобное время.</p>
    <noscript>
      <p><a class="action-button" href="${html(hallBookingFallback)}">Открыть AppEvent</a> и выбрать «Арендовать помещение».</p>
    </noscript>
    <div class="rental-halls">
      ${halls.map((hall) => {
        const { folder, name, areaSquareMeters, description, bookingLabel } = hall;
        const id = `${folder}-hall` as const;
        return `<section class="rental-card" aria-labelledby="rent-${id}">
          ${renderRoomPhotos(hall, filenameToUrl)}
          <div class="rental-card-content">
            <h3 id="rent-${id}">${html(name)} <span class="rental-card-area"><span aria-hidden="true">·</span> ${areaSquareMeters}&nbsp;м²</span></h3>
            <div class="rental-card-description" id="rent-description-${id}">
              ${description.map((paragraph) => `<p>${html(paragraph)}</p>`).join('')}
            </div>
            <button class="rental-description-toggle" type="button" aria-controls="rent-description-${id}" aria-expanded="false" hidden>
              Читать полностью
            </button>
            <a class="action-button" href="${html(hallBookingUrls[id])}" aria-label="${html(bookingLabel)}" data-metrika-goal="hall_booking_click">Забронировать <span aria-hidden="true">↗</span></a>
          </div>
        </section>`;
      }).join('')}
    </div>
  </section>`;
}

export function renderRentalTariffColumns(halls: RentalHalls) {
  if (!halls) return '<th scope="col">Divine</th><th scope="col">Dance</th>';
  return halls.map(({ name, areaSquareMeters }) =>
    `<th scope="col">${html(name)}<span class="tariff-area">${areaSquareMeters}&nbsp;м²</span></th>`).join('');
}
