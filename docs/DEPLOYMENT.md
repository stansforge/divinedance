# Docker, Git и развёртывание

## Действующая конфигурация VPS

Боевой Compose-проект называется `divinedance-preview`, сервис — `web`. Первый переход на образ из GHCR сохраняет это имя, чтобы Compose заменил существующий контейнер. Исторический релиз запущен с `compose.yaml`, `compose.preview.yaml` и `compose.release.yaml` из собственного каталога. Сохраните этот комплект для аварийного восстановления.

Хостовый Nginx проксирует `divinedance.ru` на `127.0.0.1:8082`. В [production Compose](../compose.production.yaml) сохранены порт, политика `unless-stopped` и проверка готовности. Проект `tinaborke.ru` обслуживается отдельно.

В production подключаются существующие каталоги `/opt/divinedance/media/school_prices`, `/opt/divinedance/media/rooms_photo/large` и `/opt/divinedance/media/rooms_photo/small` в режиме только для чтения. Они уже находятся на своих местах. Поставка тарифов через `media/tariffs.json` проводится отдельно. Текущий переход возможен при отсутствии этого файла.

## Локальная разработка

[Локальный Compose](../compose.yaml) собирает образ из исходников через `build: .`. Проверки выполняются командами `npm ci`, `npm run check`, `npm run build` и `docker compose config`. Для запуска используются `npm run dev` или `docker compose up -d --build`.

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
