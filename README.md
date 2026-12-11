# Divine Dance by Kristina

Статический сайт школы танцев и почасовой аренды залов в Санкт-Петербурге. На этапе 0 доступна техническая стартовая страница.

## Локальная разработка

Для сборки используются Node.js 26.15.0 LTS и npm 11.21.3. Версия Node указана в `.node-version`. Astro 7.5.1, TypeScript 6.0.3 и `@astrojs/check` 0.9.12 зафиксированы в `package.json`. `package-lock.json` фиксирует полное дерево зависимостей.

```powershell
npm.cmd ci
npm.cmd run dev
```

Адрес dev-сервера — [http://127.0.0.1:4321/](http://127.0.0.1:4321/). Чтобы остановить сервер, нажмите Ctrl+C в терминале запуска. В Linux используйте `npm` вместо `npm.cmd`.

## Проверка и статическая сборка

```powershell
npm.cmd run check
npm.cmd run build
npm.cmd run preview -- --port 4322
```

Сборка находится в `dist/`. Для просмотра собранных страниц откройте [http://127.0.0.1:4322/](http://127.0.0.1:4322/).

## Запуск в Docker

Для production-сборки локально нужен запущенный Docker Desktop с Linux-контейнерами и Docker Compose. Node собирает `dist/`, Nginx 1.30.9 раздаёт HTML и ресурсы.

```powershell
docker compose config
docker compose up -d --build --wait
docker compose ps
```

Сайт в контейнере доступен по адресу [http://127.0.0.1:8082/](http://127.0.0.1:8082/). Если порт занят, задайте другой, например `$env:WEB_PORT = '8083'`, перед запуском. Остановить сервис можно командой `docker compose stop`.

Ход работ описан в [дорожной карте](docs/ROADMAP.md).
