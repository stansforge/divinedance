# Архитектура и технологический стек

## Принцип
Простой статический сайт сейчас, расширяемость в будущем. Не строить платформу раньше, чем появятся подтверждённые бизнес-требования. Выбранные ниже технологии — рабочее предложение владельцу, не утверждение о уже существующем коде.

| Слой | MVP | В перспективе |
|---|---|---|
| Frontend | Astro static, TypeScript, CSS | Astro + React islands, при необходимости SSR |
| Онлайн-запись | AppEvent iframe / внешние ссылки | Собственный API или официальная интеграция |
| Backend | Нет | FastAPI (Python), Pydantic, SQLAlchemy, Alembic |
| Данные | Типизированные локальные файлы/контент Astro | PostgreSQL, миграции, резервные копии |
| Очереди / кэш | Нет | Redis/worker только по требованиям |
| PWA | Manifest, icons, HTTPS, ограниченное offline | Расширенные функции после проверки сценариев |
| Сборка | npm, lockfile, Node LTS | GitHub Actions, GHCR по необходимости |
| Runtime | Nginx в Docker | Compose: web + api + db, опциональные сервисы |
| Вход на VPS | Существующий reverse proxy | Маршрутизация по домену и `/api/` |

Не фиксировать устаревшие номера версий заранее. При инициализации проверить совместимость Astro и Node LTS, выбрать конкретные версии и записать их в README; lockfile обязателен. Не добавлять лишние зависимости.

## Предлагаемая структура репозитория
```text
.
├── AGENTS.md
├── README.md
├── docs/
│   ├── PROJECT.md
│   ├── DESIGN.md
│   ├── ARCHITECTURE.md
│   ├── DEPLOYMENT.md
│   └── ROADMAP.md
├── src/
│   ├── pages/           # URL-страницы
│   ├── layouts/
│   ├── components/      # UI и интеграционные компоненты
│   │   └── booking/
│   ├── config/          # бренд, контакты, AppEvent
│   ├── data/            # публичные сведения о направлениях и залах
│   ├── styles/          # токены и глобальные стили
│   └── assets/          # оптимизируемые фото и графика
├── public/              # manifest, icons, robots, статические файлы
├── docker/
│   └── nginx.conf
├── Dockerfile
├── compose.yaml
├── .dockerignore
├── .gitignore
├── .env.example         # только если необходим
├── astro.config.mjs
├── package.json
├── package-lock.json
└── tsconfig.json
```
До появления backend не нужно заводить монорепозиторий или пустые сервисы. В будущем возможно перемещение frontend в `apps/web` и добавление `apps/api`, либо выделение отдельного репозитория; это решение отложено. Публичные URL сохраняются.

## Границы интеграции
- Типизированная конфигурация AppEvent отдельно от страниц, общие компоненты `BookingLink` и `BookingEmbed` (названия предлагаемые). Сайт не имеет прямой зависимости от закрытого API.
- В MVP форма бронирования не наша: не вводить универсальные интерфейсы провайдера, если они ничего не решают. Если появится собственное бронирование, заменить компоненты и добавить API, а не переписывать публичный контент.
- Публичные сведения о залах, направлениях, контактах — в одном источнике, без дублирования по страницам; для оперативных расписаний и наличия мест источник истины AppEvent. При расходящихся ценах не вводить клиента в заблуждение.
- React использовать для сложных интерактивных частей, обычные Astro-компоненты для статических страниц.

## PWA
- Название Divine Dance, short_name DDK; локальные иконки 192/512 и maskable, проверка установки на Android/iOS, безопасное отображение standalone, цвета темы из DESIGN.
- PWA — не отдельное приложение и не способ обойти ограничения iframe. Предусмотреть обычное открытие AppEvent по ссылке и проверку возврата в сайт. На iOS/Android проверить вход, cookies, переходы и подтверждение записи.
- Offline только для безопасных статических ресурсов и простой offline-страницы; не кэшировать динамические данные AppEvent, запись, платежи, персональные данные и будущие API. Не обещать offline-бронирование. Не включать service worker до проверки обновления и внешней записи.

## Локальная работа
Windows + Codex Desktop Local, Git, Node LTS/npm, Docker Desktop с Compose. Проверить `git --version`, `node -v`, `npm -v`, `docker version`, `docker compose version`. Не устанавливать глобальные инструменты или менять системные настройки без согласия. `npm run dev` для быстрой разработки, контейнер для production-проверки. Если Node на Windows отсутствует, согласовать контейнерный dev-профиль вместо установки. Проверка: `npm ci`, `npm run check`, `npm run build`, smoke test. Предусмотреть lint/форматирование разумного объёма; скрипты должны реально существовать.

## Источники технических решений
- Astro Docker: https://docs.astro.build/en/recipes/docker/
- Docker port publishing: https://docs.docker.com/engine/network/port-publishing/
- Docker Compose networking: https://docs.docker.com/compose/how-tos/networking/
- Codex project instructions: https://developers.openai.com/cookbook/examples/codex/iterating-development-workflows-with-codex
