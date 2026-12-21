# Гермесу — запуск dev.divinedance.ru

Эта инструкция относится к первоначальному образу и Compose-файлу коммита `3f065bf`. Требования актуальной версии перечислены в [документации развёртывания](DEPLOYMENT.md#отдельный-стенд-devdivinedanceru).

Поднимите отдельный закрытый стенд `dev.divinedance.ru`. Compose-проект `divinedance-dev`, сервис `web`, адрес контейнера на хосте `127.0.0.1:8083` и источник данных `/opt/divinedance/media/dev/`. Основной сайт `divinedance.ru` на `8082`, его контейнер, Nginx-конфиг и файлы в корне `/opt/divinedance/media/` не меняйте. [Отчёт о публикации dev-образа](https://github.com/stansforge/divinedance/actions/runs/50530062194)

## 1. Подготовить конфиги и файлы

Проверьте, что порт 8083 свободен, а основной сайт отвечает. При ошибке остановитесь на текущем шаге.

```bash
sudo ss -ltn 'sport = :8083'
curl -fsS -o /dev/null http://127.0.0.1:8082/
```

Скачайте конфиги согласованного коммита, создайте каталог dev и отдельный каталог для учётных данных GHCR.

```bash
sudo install -d -m 0755 /opt/divinedance/dev
sudo install -d -m 0700 /opt/divinedance/dev/docker-config
sudo install -d /opt/divinedance/media/dev/school_prices \
  /opt/divinedance/media/dev/rooms_photo/large \
  /opt/divinedance/media/dev/rooms_photo/small

release_base=https://raw.githubusercontent.com/stansforge/divinedance/3f065bf7474a75d80d91481863eae9f0cbb48f74
sudo curl -fLSs "$release_base/compose.dev.yaml" \
  -o /opt/divinedance/dev/compose.dev.yaml
sudo curl -fLSs "$release_base/deploy/nginx/dev.divinedance.ru.conf" \
  -o /opt/divinedance/dev/dev.divinedance.ru.conf
```

Перенесите **содержимое** подготовленной папки `E:\Documents\PythonProjects\DivineDance\media\dev` в `/opt/divinedance/media/dev/`. JSON должны лежать прямо в `/opt/divinedance/media/dev/`. Опубликованный образ с указанным ниже digest читает тарифы из `/opt/divinedance/media/dev/tariffs.json`. Оставьте это имя при установке данного образа. [Формат тарифов и переход на новое имя](MEDIA.md#тарифы-аренды). Сохраните подпапки `school_covers/`, `school_gallery/`, `school_teachers/`, `school_prices/` и `rooms_photo/`, которые есть в переданных материалах. Проверьте права чтения для контейнера. Если на сервере в `media/dev/` уже есть файлы, сохраните копию перед заменой.

## 2. Загрузить опубликованный образ и запустить dev

Используйте учётную запись с доступом к пакету `stansforge/divinedance` и классический токен с `read:packages`. Введите токен через stdin. При необходимости SSO авторизуйте токен для организации. Отдельный Docker-конфиг сохраняет действующий вход production. [Документация GitHub Container Registry](https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-container-registry#authenticating-to-the-container-registry)

```bash
read -r -p 'GitHub user: ' dev_ghcr_user
read -rs -p 'GHCR read token: ' dev_ghcr_token
printf '\n'
printf '%s' "$dev_ghcr_token" | sudo docker --config /opt/divinedance/dev/docker-config \
  login ghcr.io --username "$dev_ghcr_user" --password-stdin
unset dev_ghcr_token

sudo tee /opt/divinedance/dev/release.env >/dev/null <<'EOF'
DIVINEDANCE_DEV_IMAGE=ghcr.io/stansforge/divinedance@sha256:ce6b7554e7c8269b13e225fa2b78cbd3f04f203156a38abeaff14d7589c2346f
DIVINEDANCE_DEV_MEDIA_DIR=/opt/divinedance/media/dev
EOF

dev_compose() {
  sudo docker --config /opt/divinedance/dev/docker-config compose \
    -p divinedance-dev \
    -f /opt/divinedance/dev/compose.dev.yaml \
    --env-file /opt/divinedance/dev/release.env "$@"
}
dev_compose config
```

В выводе `config` должны быть `127.0.0.1:8083` и монтирования только из `/opt/divinedance/media/dev/`. Затем запустите dev и проверьте статус `healthy`. [Параметры Docker Compose](https://docs.docker.com/reference/cli/docker/compose/up/)

```bash
dev_compose pull web && dev_compose up -d --no-build --pull never --wait web
dev_compose ps
curl -fsS -o /dev/null http://127.0.0.1:8083/school/
```

## 3. Настроить DNS, HTTPS и пароль

Добавьте DNS-запись для `dev.divinedance.ru` на VPS. Команды установки vhost ниже рассчитаны на хостовый Nginx, подключающий `sites-enabled/*`. Если на сервере используется `conf.d/*.conf`, включите dev-файл там вместо создания ссылки. Проверьте, что для этого имени активен только один набор блоков.

**Первый выпуск сертификата.** Если сертификата dev ещё нет, сначала подключите только первый блок HTTP из скачанного конфига.

```bash
sudo mkdir -p /var/www/letsencrypt/.well-known/acme-challenge
sed -n '1,/^}$/p' /opt/divinedance/dev/dev.divinedance.ru.conf \
  | sudo tee /etc/nginx/sites-available/dev.divinedance.ru.conf >/dev/null
sudo ln -s /etc/nginx/sites-available/dev.divinedance.ru.conf \
  /etc/nginx/sites-enabled/dev.divinedance.ru.conf
sudo nginx -t && sudo systemctl reload nginx
sudo certbot certonly --webroot -w /var/www/letsencrypt \
  --cert-name dev.divinedance.ru -d dev.divinedance.ru
```

Файлы `fullchain.pem` и `privkey.pem` должны оказаться в `/etc/letsencrypt/live/dev.divinedance.ru/`. При наличии действующего сертификата по этим путям пропустите выпуск. Для HTTP-01 поддомен должен быть доступен снаружи на порту 80. [Инструкция Certbot по Webroot](https://eff-certbot.readthedocs.io/en/stable/using.html#webroot)

**Basic Auth.** Установите переданный bcrypt-файл по пути `/etc/nginx/auth/dev.divinedance.ru.htpasswd` или создайте его интерактивно для пользователя `admin`. Вводите согласованный пароль при запросе утилиты. Используйте `-cB` только при создании нового файла, для обновления существующего dev-файла — `-B`. Пример прав рассчитан на пользователя Nginx `www-data`.

```bash
if ! sudo test -d /etc/nginx/auth; then
  sudo install -d -m 0750 -o root -g www-data /etc/nginx/auth
fi
if ! sudo test -f /etc/nginx/auth/dev.divinedance.ru.htpasswd; then
  sudo htpasswd -cB /etc/nginx/auth/dev.divinedance.ru.htpasswd admin
fi
sudo chown root:www-data /etc/nginx/auth/dev.divinedance.ru.htpasswd
sudo chmod 0640 /etc/nginx/auth/dev.divinedance.ru.htpasswd
sudo -u www-data test -r /etc/nginx/auth/dev.divinedance.ru.htpasswd
```

Установите полный конфиг dev. Если ссылка ещё не создана, создайте её как на шаге выпуска сертификата. Хостовый Nginx проксирует запросы только на `127.0.0.1:8083`.

```bash
sudo install -m 0644 /opt/divinedance/dev/dev.divinedance.ru.conf \
  /etc/nginx/sites-available/dev.divinedance.ru.conf
sudo nginx -t && sudo systemctl reload nginx
```

## 4. Проверить и сообщить результат

```bash
curl -sS -o /dev/null -w '%{http_code} %{redirect_url}\n' \
  http://dev.divinedance.ru/school/
curl -sS -o /dev/null -w '%{http_code}\n' https://dev.divinedance.ru/
curl -fsS --user admin -o /dev/null -w '%{http_code} %{url_effective}\n' \
  'https://dev.divinedance.ru/{school/,gallery/,rent/}'
curl -fsS -o /dev/null http://127.0.0.1:8082/
```

Ожидается перенаправление `301` на HTTPS, `401` без входа и `200` на трёх страницах после входа. Проверьте в браузере прямую ссылку на одно фото или видео из галереи. Она тоже должна требовать вход. Убедитесь, что dev использует переданные данные, а основной сайт отвечает на `8082`.

Сообщите владельцу адрес стенда, статус контейнера, результат проверки HTTPS и digest. Файлы dev после запуска можно обновлять в `/opt/divinedance/media/dev/`. Для диагностики используйте `dev_compose logs --tail 100 web`. При необходимости снять стенд отключите только его vhost, проверьте Nginx и остановите только dev через `dev_compose stop web`.
