# QA — «Первый подход»

## Окружение

- macOS arm64; Node 26.5.1; npm 12.0.2; Python 3.12.6.
- Production preview проверен Chromium for Testing через Playwright.
- Desktop/touch эмуляция не заменяет приёмку на реальных iOS и Android. Это остаётся условием пилота.

## Релизный результат, 17.12.2026

| Проверка | Результат | Доказательство |
| --- | --- | --- |
| `npm test` | PASS, 14/14 | Vitest 5.1.2: 3 test files |
| `npm run build` | PASS | Initial JS 285.62 kB, 89.47 kB gzip; lazy route map 1.28 kB, 0.74 kB gzip; shared PlayCanvas chunk 1,052.78 kB, 274.65 kB gzip |
| `python3 first-set/sa/scripts/verify_docs.py` | PASS | Scenario 2.0, события и traceability |
| `CI=1 npm run test:e2e` | PASS, 29; SKIP, 2 expected | Desktop + touch, 31 сценарий, два неприменимых touch-сценария |
| `npm audit` | PASS, 0 vulnerabilities | Vitest обновлён с 3.2.7 до 5.1.2 |
| PPTX validation | PASS | 11 слайдов, 16:9, Arial, speaker notes, повторный импорт и render всех страниц |

## Покрытие E2E

- Пространственная ориентация на карте и основной маршрут через четыре станции, ошибки и подсказки.
- Mouse, touch и keyboard; reduced motion; engine picking/drop evidence и engine layer ordering.
- Persistence при возврате и reload; миграция legacy completed count.
- Standalone `/game/` и embedded-вход; host pause/resume.
- Отказ lazy game chunk и отказ GLB с рабочим 2D-fallback.
- Ширины 320, 375, 402, 430, 768 и 1440 px.
- Финальный выбор тренировки и экспорт текущей попытки.
- Mastery recap, station replay без потери завершённого результата и subjective playtest feedback.

## Реестр дефектов

| ID | Приоритет | Наблюдение | Решение | Статус |
| --- | --- | --- | --- | --- |
| QA-001 | P1 | Локальный кэш exact headless shell Playwright был неполным | Прогон выполнен совместимым Chrome for Testing; CI ставит Chromium документированной командой | Закрыт для релиза, среда CI проверяется после push |
| QA-002 | P1 | `gh` видит просроченный токен пользователя `spicerrr` | Требуется `gh auth login -h github.com` от владельца | Внешний блокер |
| QA-003 | P2 | Engine chunk больше 500 kB | PlayCanvas вынесен в lazy chunk и не грузится на главной | Принят с контролем initial bundle |
| QA-004 | P1 | gltfpack оставил authored clip name в `asset.resource.name` | Animation lookup переведён на `resource.name` | Закрыт |
| QA-005 | P1 | Пять автоматических retry задерживали fallback при отказе GLB | Retry отключён для versioned local GLB, добавлен timeout и диагностика | Закрыт |
| QA-006 | P1 | Пустой v2 checkpoint мог скрыть legacy progress | Сохранение начинается только в route/play/finish | Закрыт |
| QA-007 | P2 | Cold load PlayCanvas при четырёх GPU browser workers иногда превышал 5 s | E2E использует CI-параллелизм 2 и контракт ожидания 15 s | Закрыт |
| QA-008 | P1 | Второй WebGL-контекст декоративных маяков карты мог завершить renderer при параллельном lifecycle | Карта оставлена интерактивной DOM-сценой; предметная станция создаёт ровно один PlayCanvas context и уничтожает его при смене сцены | Закрыт |
| QA-009 | P0 | Видимый draggable мог не иметь DOM hit-point после сложного маршрута | Все видимые предметы перенесены в PlayCanvas; picking использует `Element.canvasCorners`, E2E проверяет фактический engine object/target | Закрыт |
| QA-010 | P1 | Unit/E2E прежней версии проверяли DOM-анимацию и z-index скрытого proxy | Проверки переведены на engine motion sequence, item resources и layers; accessibility proxy проверяется только как keyboard contract | Закрыт |
| QA-011 | P1 | Скамья повторно использовала фон штанги и выглядела оторванной от пола | Dedicated backdrop, contact shadow и camera framing | Закрыт после desktop/touch screenshot review |
| QA-012 | P1 | Mastery блок вытеснил CTA на коротком экране | CTA оставлены непосредственно после hero; 320×568, 375×667, 390×664 regression PASS | Закрыт |

## Оставшаяся ручная приёмка

1. Проверить iPhone Safari и Android Chrome на реальных устройствах.
2. Провести playtest на 5–10 участниках по `docs/PLAYTEST.md`.
3. После push проверить GitHub Pages paths, CI artifacts и публичный `/game/`.
4. Не трактовать клик CTA как запись или посещение без продуктовой аналитики DDX.
