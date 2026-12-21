import { posterMediaPath, type SchoolPoster } from '../data/school-posters';
import { html } from './html';

const dateFormat = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'long', timeZone: 'UTC' });

function posterDate(date: string) {
  return `<time datetime="${date}">${dateFormat.format(new Date(date))}</time>`;
}

export function renderSchoolPosters(posters: readonly SchoolPoster[]) {
  if (posters.length === 0) return '<p class="poster-empty">Сейчас нет ближайших анонсов и действующих акций.</p>';

  return `<ul class="poster-list">${posters.map((poster) => {
    const { id, title, type, description, date, endDate, time, image, alt, href, linkLabel } = poster;
    const period = date && endDate && date !== endDate ? `${posterDate(date)} — ${posterDate(endDate)}`
      : date ? posterDate(date)
      : endDate ? `До ${posterDate(endDate)}` : '';
    const schedule = [period, time ? html(time) : ''].filter(Boolean).join(' · ');
    return `<li>
      <article class="poster-card" id="${id}" aria-labelledby="poster-title-${id}">
        ${image ? `<a class="poster-image-link" href="${posterMediaPath}${html(image)}" aria-label="Увеличить афишу «${html(title)}»">
          <img class="poster-image" src="${posterMediaPath}${html(image)}" alt="${html(alt ?? '')}" loading="lazy" decoding="async">
        </a>` : ''}
        <div class="poster-copy">
          <p class="poster-kind">${type === 'event' ? 'Анонс' : 'Акция'}</p>
          <h2 id="poster-title-${id}">${html(title)}</h2>
          ${schedule ? `<p class="poster-date">${schedule}</p>` : ''}
          <p class="poster-description">${html(description)}</p>
          ${href ? `<a class="action-button action-button-outline" href="${html(href)}">${html(linkLabel ?? 'Подробнее')} <span aria-hidden="true">→</span></a>` : ''}
        </div>
      </article>
    </li>`;
  }).join('')}</ul>`;
}
