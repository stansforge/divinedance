import { studioContact } from '../src/config/studio.ts';

const endpoint = 'https://api-metrika.yandex.net/management/v1/counter/115116984/goals';

const goals = [
  ['class_booking_click', 'Клик · Запись на занятие'],
  ['hall_booking_click', 'Клик · Бронирование зала'],
  ['subscription_store_click', 'Клик · Купить абонемент'],
  ['phone_click', 'Клик · Телефон'],
  ['vk_click', 'Переход · ВКонтакте'],
  ['telegram_click', 'Переход · Telegram'],
  ['whatsapp_click', 'Переход · WhatsApp'],
  ['max_click', 'Переход · MAX'],
  ['AE_WIDGET_LOADED', 'AppEvent · Запуск виджета'],
  ['AE_HALL_SELECTED', 'AppEvent · Выбран зал'],
  ['AE_PHONE_APPROVED', 'AppEvent · Подтверждён телефон'],
  ['AE_CONFIRM_OPENED', 'AppEvent · Открыто подтверждение заказа'],
  ['AE_BOOKED', 'AppEvent · Создан заказ'],
  ['AE_PAY_STARTED', 'AppEvent · Переход к оплате'],
  ['AE_PAY_SUCCESS', 'AppEvent · Успешная оплата'],
];

const nativeClickGoals = {
  phone_click: ['phone', studioContact.phoneHref.replace(/^tel:/, ''), 'all_phones'],
  vk_click: ['social', 'vk', 'all_social'],
  telegram_click: ['messenger', 'telegram', 'all_messengers'],
  whatsapp_click: ['messenger', 'whatsapp', 'all_messengers'],
  max_click: ['messenger', 'messenger_max', 'all_messengers'],
};

function matchesAction({ type, url }, event) {
  if (typeof url !== 'string' || !url) return false;
  if (type === 'exact') return url === event;
  if (type === 'contain') return event.includes(url);
  if (type === 'start') return event.startsWith(url);
  if (type === 'regexp') {
    try { return new RegExp(url).test(event); } catch { return false; }
  }
  return false;
}

function mayAlreadyTrack(goal, event, name) {
  const existingName = goal.name?.trim().toLowerCase();
  if (existingName === name.toLowerCase() || existingName === event.toLowerCase()) return true;
  const conditions = goal.conditions?.filter(Boolean) ?? [];
  if (goal.type === 'action') return conditions.some((condition) => matchesAction(condition, event));

  const native = nativeClickGoals[event];
  if (!native || native[0] !== goal.type) return false;
  const [, target, all] = native;
  return conditions.length === 0 || conditions.some(({ type, url }) => url === target || type === all || url === all);
}

async function request(token, method, goal) {
  let response;
  try {
    response = await fetch(endpoint, {
      method,
      headers: { Authorization: `OAuth ${token}`, 'Content-Type': 'application/json' },
      body: goal ? JSON.stringify({ goal }) : undefined,
      redirect: 'error',
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    throw new Error(`${method}: не удалось связаться с API Метрики.`);
  }
  if (!response.ok) throw new Error(`${method}: API Метрики вернул HTTP ${response.status}.`);
  try {
    return await response.json();
  } catch {
    throw new Error(`${method}: API Метрики вернул некорректный JSON.`);
  }
}

async function main() {
  const args = process.argv.slice(2);
  const apply = args.length === 1 && args[0] === '--apply';
  if (args.length && !apply) throw new Error('Допустимый аргумент: --apply. Без аргументов выполняется только проверка.');

  const token = process.env.YANDEX_METRIKA_TOKEN?.trim();
  if (!token) throw new Error('Переменная YANDEX_METRIKA_TOKEN не задана.');

  const { goals: existing } = await request(token, 'GET');
  if (!Array.isArray(existing)) throw new Error('API Метрики не вернул список целей.');
  console.log(`Счётчик 115116984. Найдено целей: ${existing.length}.`);

  for (const [event, name] of goals) {
    const matches = existing.filter((goal) => mayAlreadyTrack(goal, event, name));
    if (matches.length) {
      const activeExact = matches.length === 1 && matches[0].status === 'Active'
        && matches[0].type === 'action' && matches[0].conditions?.length === 1
        && matches[0].conditions[0]?.type === 'exact' && matches[0].conditions[0]?.url === event;
      console.log(`${activeExact ? 'Уже есть' : 'Проверить совпадение'}: ${event} (#${matches.map((goal) => goal.id).join(', #')})`);
      if (!activeExact) process.exitCode = 2;
      continue;
    }
    if (!apply) {
      console.log(`Отсутствует: ${event} — ${name}`);
      continue;
    }

    try {
      const { goal } = await request(token, 'POST', {
        name, type: 'action', conditions: [{ type: 'exact', url: event }],
      });
      if (!Number.isInteger(goal?.id) || goal.id <= 0) throw new Error('API не подтвердил ID созданной цели.');
      console.log(`Создана: ${event} (#${goal.id})`);
    } catch (error) {
      throw new Error(`${event}: ${error.message} Повторный запуск начнётся с чтения списка целей.`);
    }
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
