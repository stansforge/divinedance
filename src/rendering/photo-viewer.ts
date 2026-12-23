import { html } from './html';

export function renderPhotoViewer(id: string, label: string, controls = '') {
  return `<dialog id="${html(id)}" class="photo-viewer" aria-label="${html(label)}">
  <form method="dialog">
    <button type="submit" class="photo-viewer-close" aria-label="Закрыть просмотр" autofocus>×</button>
  </form>
  <div class="photo-viewer-stage"></div>
  ${controls}
</dialog>`;
}
