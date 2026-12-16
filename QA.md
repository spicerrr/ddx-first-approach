# QA — «Первый подход»

## Окружение

- macOS arm64; Node 26.5.1; npm 12.0.2; Python 3.12.6.
- Браузерные desktop-результаты не экстраполируются на реальные iOS/Android без проверки устройств.

## Baseline, 16.12.2026

| Проверка | Результат | Доказательство |
| --- | --- | --- |
| `npm test` | PASS, 14/14 | Vitest: logic 9, inventory 4, hints 1 |
| `npm run build` | PASS | Vite; initial JS 275.03 kB, Three/bench chunk 672.78 kB; gzip 86.36/170.21 kB |
| `verify_docs.py` | PASS | Scenario 2.0, 10 events, links and traceability |
| `npm run test:e2e` | BLOCKED | Chromium headless shell отсутствовал; установка запущена |

## Реестр дефектов

| ID | Приоритет | Шаги | Ожидается | Фактически | Статус |
| --- | --- | --- | --- | --- | --- |
| QA-001 | P1 | Запустить E2E в чистом окружении | Браузер устанавливается документированной командой, 25 тестов выполняются | Browser executable отсутствует до `npx playwright install --only-shell chromium` | Исправляется окружением |
| QA-002 | P1 | `gh auth status` | Доступны push/PR/Release | Просроченный токен пользователя `spicerrr` | Внешний блокер |
| QA-003 | P2 | Собрать baseline | Нет chunk > 500 kB | Three.js bench chunk 672.78 kB | Открыт; миграция на lazy PlayCanvas и повторное измерение |

## Финальная матрица

После реализации проверить: основной путь; ошибки размещения; отмену drag; повторные клики; blur; загрузочную ошибку; persistence/reload/reset; mouse/touch/keyboard; 320/375/402/430/768/1440 px; reduced motion; mute; standalone/embedded; прямой `/game/`; повторную инициализацию PlayCanvas; console/network errors; GitHub Pages paths.

