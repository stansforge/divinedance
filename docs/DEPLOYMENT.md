# Docker, Git и развёртывание

## Действующая конфигурация VPS

Боевой Compose-проект называется `divinedance-preview`, сервис — `web`. Первый переход на образ из GHCR сохраняет это имя, чтобы Compose заменил существующий контейнер. Исторический релиз запущен с `compose.yaml`, `compose.preview.yaml` и `compose.release.yaml` из собственного каталога. Сохраните этот комплект для аварийного восстановления.

Хостовый Nginx проксирует `divinedance.ru` на `127.0.0.1:8082`. В [production Compose](../compose.production.yaml) сохранены порт, политика `unless-stopped` и проверка готовности. Проект `tinaborke.ru` обслуживается отдельно.

В production Compose монтирует `/opt/divinedance/media/` в `/var/www-school` и `/var/www-tariffs` только для чтения. Из этого каталога основной сайт читает школьные JSON и `rent_tariffs.json`. Для фото используются существующие монтирования `school_prices/`, `rooms_photo/large/` и `rooms_photo/small/`. Dev-контейнер подключает `/opt/divinedance/media/dev/` со своими JSON и фотографиями.

Перед слиянием первого релиза с `rent_tariffs.json` в `main` установите обновлённый `compose.production.yaml` по пути `/opt/divinedance/deploy/compose.production.yaml` и поместите согласованный файл тарифов в `/opt/divinedance/media/rent_tariffs.json`. Проверьте конфигурацию Compose: источником для `/var/www-tariffs` и `/var/www-school` должен быть `/opt/divinedance/media`. Автодеплой передаёт серверу digest образа. Серверный скрипт использует уже установленный Compose-файл, поэтому push обновляет образ, а установка Compose выполняется отдельно. При первом запуске с этим монтированием Compose пересоздаст `web`. Дальше достаточно заменить JSON, подождать несколько секунд и обновить страницу аренды. [Формат файла тарифов](MEDIA.md#тарифы-аренды).

## Локальная разработка

[Локальный Compose](../compose.yaml) собирает образ из исходников через `build: .`. Проверки выполняются командами `npm ci`, `npm run check`, `npm run build` и `docker compose config`. Для обычной разработки используется `npm run dev`. Новые URL направлений проверяйте в Nginx через `docker compose up -d --build`. `astro dev` читает актуальные данные, но сохраняет список динамических маршрутов в кэше.

Для локального стенда с контентом из `media/dev/` выполните команды ниже из корня репозитория в PowerShell. [Дополнение Compose](../compose.local-dev.yaml) подключает эту папку и её подпапки только для чтения. Если контент ещё не скопирован после клонирования, Compose создаст нужные каталоги. После сохранения файлов подождите несколько секунд и обновите страницу.

```powershell
$env:WEB_PORT = '4326'
docker compose -p divinedance-school-stage4 -f compose.yaml -f compose.local-dev.yaml up -d --build --wait
```

Адрес локального стенда — [http://127.0.0.1:4326/](http://127.0.0.1:4326/).

## Отдельный стенд dev.divinedance.ru

[Dev Compose](../compose.dev.yaml) запускает проект `divinedance-dev` на `127.0.0.1:8083`. Укажите `DIVINEDANCE_DEV_IMAGE` с готовым образом редизайна. На сервере используйте его digest. Для локальной проверки можно указать имя собранного локального образа.

[Публикация dev-образа](../.github/workflows/publish-dev-image.yml) запускается при push тега `dev-<полный SHA коммита>`. Workflow проверяет Astro, публикует образ с этим тегом в GHCR и указывает проверенный digest в отчёте. Запуск на VPS проводится отдельно. Боевой workflow по push в `main` обслуживает production.

По умолчанию контейнер читает только `/opt/divinedance/media/dev/`. Перед запуском должны существовать сам каталог и подпапки `school_prices/`, `rooms_photo/large/` и `rooms_photo/small/`. JSON школы, галереи, афиши и тарифов кладите в `/opt/divinedance/media/dev/`, фотографии — в его подпапки. Опубликованный dev-образ коммита `3f065bf` читает `tariffs.json`. После обновления образа используется только `rent_tariffs.json`. [Формат тарифов](MEDIA.md#тарифы-аренды). Для Windows передайте полный путь через `DIVINEDANCE_DEV_MEDIA_DIR`. В локальной основной копии подготовленные файлы находятся в `E:\Documents\PythonProjects\DivineDance\media\dev`.

[Конфиг хостового Nginx](../deploy/nginx/dev.divinedance.ru.conf) перенаправляет HTTP на HTTPS, а HTTPS защищает Basic Auth. Для выпуска сертификата через HTTP-01 сначала подключите только блок HTTP и настройте DNS. После появления файлов сертификата и ключа в `/etc/letsencrypt/live/dev.divinedance.ru/` установите полный конфиг. Проверяйте синтаксис через `nginx -t` перед каждой перезагрузкой конфигурации.

Пользователь Basic Auth — `admin`. На сервере файл `/etc/nginx/auth/dev.divinedance.ru.htpasswd` можно создать командой `htpasswd -cB /etc/nginx/auth/dev.divinedance.ru.htpasswd admin`. Пароль вводится интерактивно. Для смены пароля существующего пользователя уберите `-c`, чтобы сохранить остальных пользователей. У рабочего процесса Nginx должен быть доступ на чтение. Файл доступа хранится отдельно от репозитория и `media/`.

При проверке убедитесь, что HTTPS без пароля и с неверным паролем возвращает `401`, а с верным открываются `/school/`, `/gallery/`, `/rent/` и прямые ссылки на медиа. Основной сайт обслуживается своим проектом на `8082`.

## Публикация образа и автоматический деплой

После push в `main` workflow [Publish Divine Dance image](../.github/workflows/publish-image.yml) проверяет Astro, собирает и публикует образ `ghcr.io/stansforge/divinedance:<SHA коммита>`. После успеха задача `deploy` получает digest от задачи `publish` и передаёт его серверу. Production Compose загружает образ по адресу `ghcr.io/stansforge/divinedance@sha256:…`. Digest также указан в отчёте запуска для повторной выкладки и отката.

Перед первой публикацией сверьте архитектуру Docker на VPS. Для `amd64` подходит значение по умолчанию. Для `arm64` задайте переменную репозитория `DIVINEDANCE_VPS_ARCH=arm64`. Право `packages: write` есть только у задачи `publish`. Оба способа деплоя используют Environment `production`, его правила защиты и один ограниченный SSH-вызов. Доступ для загрузки приватного образа на сервере настраивается отдельно.

## Подготовка первого запуска

Серверную настройку выполняет Лина после согласования. До запуска проверьте наличие одного работающего контейнера `web` в проекте `divinedance-preview`, текущее подключение Nginx и доступность хотя бы одного фото на публичной странице школы или аренды.

1. Установить `compose.production.yaml` в постоянный каталог `/opt/divinedance/deploy/`. Файл, каталог и серверные скрипты должны принадлежать root, с правом записи только у root. Установить [скрипт деплоя](../deploy/divinedance-deploy.sh) в `/usr/local/sbin/divinedance-deploy` и [SSH-обёртку](../deploy/divinedance-deploy-ssh.sh) в `/usr/local/libexec/divinedance-deploy-ssh`. Для обоих скриптов нужен режим `0755`. На сервере используются Bash, curl, grep, flock и Docker Compose с поддержкой `--wait`.
2. Для приватного пакета настроить чтение GHCR от имени root через конфигурацию Docker в `/opt/divinedance/deploy/docker-config`. Токен с правом `read:packages` хранится на сервере, отдельно от репозитория и SSH-ключа.
3. Создать выделенную учётную запись для SSH-деплоя. В её `authorized_keys` привязать отдельный ключ к обёртке через `restrict,command="/usr/local/libexec/divinedance-deploy-ssh"`. Обёртка принимает только команду `deploy sha256:…` и передаёт digest на stdin серверному скрипту. Учётной записи требуется только узкое разрешение sudo на этот скрипт без аргументов. Доступ к группе `docker` и root-shell для этой учётной записи не предусмотрен.

   Пример правила sudoers для учётной записи `divinedance-deploy`.

   ```sudoers
   divinedance-deploy ALL=(root) NOPASSWD: /usr/local/sbin/divinedance-deploy ""
   ```

4. Настроить GitHub Environment `production` для ветки `main`. В переменных среды указать `DIVINEDANCE_SSH_HOST` и `DIVINEDANCE_SSH_USER`. Если порт SSH отличается от 22, задать `DIVINEDANCE_SSH_PORT`. В секреты среды добавить закрытый ключ `DIVINEDANCE_SSH_KEY` и заранее проверенную запись ключа сервера `DIVINEDANCE_SSH_KNOWN_HOSTS`. Для нестандартного порта имя сервера в записи имеет вид `[хост]:порт`.
5. Проверить доступ с ключом к выделенной команде и сценарий отката в согласованной тестовой среде. На первом боевом запуске Compose пересоздаст один контейнер, поэтому возможна короткая пауза в работе сайта.

## Ручной деплой и откат

Для повторной выкладки или возврата к уже опубликованному образу запустите [Deploy Divine Dance production](../.github/workflows/deploy-production.yml) вручную с ветки `main`. Передайте нужный `sha256:…` из отчёта публикации и отметьте `confirm_production`.

Оба workflow используют группу `divinedance-production` с `cancel-in-progress: false`. Текущий запуск завершается, прежде чем начнётся следующий. Если в группе уже есть ожидающий запуск, новый может занять его место. Серверный скрипт также берёт локальную блокировку. Он определяет образ работающего контейнера, сохраняет его под локальным тегом `divinedance-rollback:<ID образа>` и загружает новый образ. Затем команда `docker compose up -d --no-deps --no-build --pull never --wait web` обновляет только `web`. После healthcheck скрипт проверяет публичный HTTPS для `/`, `/rent/`, `/school/` и одного изображения из галереи. Изображение должно вернуться с HTTP 200, типом `image/*` и непустым телом.

При сбое запуска или HTTPS-проверки скрипт возвращает предыдущий локальный образ и повторяет проверку. Workflow завершится ошибкой даже после успешного отката. Если проверка после отката тоже не прошла, Лина проверяет `divinedance-preview` на сервере. Сохранённые файлы предыдущего релиза позволяют вручную восстановить его Compose-конфигурацию, если требуется откат конфигурации.

## Альтернативный домен

При SEO-аудите HTTP-запросы к `divine-dance.ru` и `www.divine-dance.ru` получили 301 на основной домен. Запросы по HTTPS остановились из-за несовпадения имени в TLS-сертификате. На входном прокси нужен сертификат для обоих имён и 301 на `https://divinedance.ru` с сохранением пути и параметров. После настройки проверьте HTTPS для корня и вложенного URL на обоих именах.

## Будущий backend

FastAPI и PostgreSQL — отдельные сервисы Compose, БД только во внутренней сети, API по `/api/` через reverse proxy, отдельный persistent volume и политика backup/restore. Реализация зависит от утверждённых требований. Не помещать персональные данные во frontend или PWA-кэш.
