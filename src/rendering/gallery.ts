import { galleryMediaPath } from '../data/gallery-media';
import type { GalleryContent } from '../data/school-content';
import { html } from './html';

const types = [{ id: '', name: 'Все материалы' }, { id: 'photo', name: 'Фото' }, { id: 'video', name: 'Видео' }];
// School direction IDs cannot include underscores, so this value is reserved for the filter.
const studioFilter = { id: '_studio', name: 'Студия' };

function renderChoices(field: string, options: readonly { id: string; name: string }[]) {
  return options.map(({ id, name }) => `<label>
    <input type="radio" name="${field}" value="${id}"${id ? '' : ' checked'}>
    <span>${html(name)}</span>
  </label>`).join('');
}

export function renderSchoolGallery({ programs, items }: GalleryContent) {
  const names = new Map(programs.map(({ id, name }) => [id, name]));
  const directions = [
    { id: '', name: 'Все направления' },
    ...programs.map(({ id, name }) => ({ id, name: name.trim().split(/[\r\n]/, 1)[0].trimEnd() })),
  ];
  if (items.some(({ direction }) => direction === undefined)) directions.push(studioFilter);
  return `<header class="gallery-heading"><h1>Галерея <strong>Divine Dance <em>by Kristina</em></strong></h1></header>
    <form class="gallery-filters" aria-label="Фильтры галереи" hidden>
      <fieldset><legend class="gallery-sr-only">Направление</legend>${renderChoices('direction', directions)}</fieldset>
      <fieldset><legend class="gallery-sr-only">Тип материала</legend>${renderChoices('type', types)}</fieldset>
    </form>
    <p class="gallery-sr-only" role="status" data-gallery-status></p>
    <p class="gallery-empty" data-gallery-empty${items.length ? ' hidden' : ''}>
      ${items.length ? 'По этим фильтрам ничего не найдено.' : 'Материалы галереи пока не добавлены.'}
    </p>
    <ul class="gallery-grid" aria-label="Материалы галереи">
      ${items.map(({ id, direction, type, src, thumbnail, title, alt }) => {
        const preview = thumbnail ?? (type === 'photo' ? src : undefined);
        const previewAlt = type === 'photo' ? alt ?? title : '';
        return `<li data-gallery-item data-direction="${direction ?? studioFilter.id}" data-type="${type}">
          <a class="gallery-card" href="${galleryMediaPath + src}"
            aria-labelledby="gallery-title-${id}" aria-describedby="gallery-type-${id}"
            data-title="${html(title)}" data-alt="${html(alt ?? title)}"${thumbnail ? ` data-poster="${galleryMediaPath + thumbnail}"` : ''}>
            <span class="gallery-preview">
              ${preview ? `<img src="${galleryMediaPath + preview}" alt="${html(previewAlt)}" width="480" height="640" loading="lazy" decoding="async">` : ''}
              ${type === 'video' ? '<span class="gallery-play" aria-hidden="true">▶</span>' : ''}
            </span>
            <span class="gallery-card-info">
              <strong id="gallery-title-${id}">${html(title)}</strong>
              <span id="gallery-type-${id}">${html(names.get(direction ?? '') ?? studioFilter.name)} · ${type === 'photo' ? 'Фото' : 'Видео'}</span>
            </span>
          </a>
        </li>`;
      }).join('')}
    </ul>`;
}
