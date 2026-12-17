# Релиз «Первый подход»

## Цель

Довести интерактивный образовательный модуль DDX Fitness до самостоятельного браузерного игрового релиза и встроенного продуктового сценария, пригодного для защиты по курсу НИУ ВШЭ и обсуждения с DDX TECH.

## Архитектура

- React + Vite: оболочка приложения, навигация, доступный HUD и embedded-маршрут.
- PlayCanvas 2.24.4: общий 2D runtime предметных сцен и интерактивная 3D-сцена скамьи; Entity/Element/Screen/Camera, Asset Registry, hit testing, transforms, animation loop и lifecycle принадлежат движку.
- Интерактивная карта зала: пространственный выбор зон, подсказки и progression без второго WebGL-контекста.
- Чистый TypeScript-домен: правила станций, подсказки и прогресс.
- Scenario 2.0: конфигурация оборудования и условий завершения.
- Versioned local persistence, analytics adapter и host bridge: интеграционные границы без фиктивного backend.

## Состояние на 17 декабря 2026

- [x] Создана ветка `release/game-engine`.
- [x] Three.js заменён на PlayCanvas 2.24.4; GLB, camera, input, animation layers и lifecycle работают в движке.
- [x] Гантели, штанга и инвентарь перенесены из видимого DOM в общий PlayCanvas runtime; DOM сохранён только как HUD и accessibility/keyboard proxy.
- [x] Добавлены standalone `/game/`, host contract, сохранение попытки и экспорт playtest-событий.
- [x] Концепт, CJM, research, ADR, BA/SA, asset licenses и QA синхронизированы с билдом.
- [x] Создан редактируемый [Figma Design/Prototype](https://www.figma.com/design/bAr48HsaTbmuNRJ9mk9HiB) на трёх страницах Starter-плана.
- [x] Создана и визуально проверена редактируемая презентация защиты на 11 слайдов.
- [x] Unit 14/14, E2E 29 passed + 2 expected skipped, build PASS, docs PASS, `npm audit` 0.
- [x] Fallback при отказе 3D и lazy game chunk проверен E2E.
- [x] Маршрут превращён из списка карточек в игровую карту: первая станция открывается после ориентации в зале, ошибки дают пространственные подсказки.
- [x] Добавлены четыре тематических production-art окружения и отдельный `station-bench-backdrop.webp`; сцены получили engine-owned decor, contact shadow и раздельный feedback.
- [x] 3D-скамья визуально привязана к полу; reduced-motion, mouse, touch и keyboard сохраняют рабочую механику.
- [x] Финал содержит mastery recap, счётчик ошибок по навыку, повтор любой станции и анонимную subjective feedback для playtest-export.
- [x] Build id связывает DOM, JSON export и Pages artifact с commit SHA.
- [ ] Push, pull request, GitHub Release и обновление публичной Pages-публикации.
- [ ] Реальное пользовательское тестирование. Результаты не синтезируются.

## Существенные решения

1. PlayCanvas выбран для browser-first TypeScript/Vite стека, glTF и touch без тяжёлого WebAssembly-плеера.
2. React остаётся продуктовой оболочкой, HUD и accessibility layer. PlayCanvas владеет рендером, объектами, ресурсами, picking, transforms и animation loop трёх 2D-станций и 3D-сцены скамьи; карта остаётся доступной DOM-механикой.
3. PlayCanvas загружается лениво при входе в предметную станцию. Текущий initial shell — 89.47 kB gzip; общий engine chunk — 274.65 kB gzip.
4. CTA ведёт к публичным страницам Smart Start и ознакомительной тренировки. Клик не трактуется как запись или посещение.
5. Доступный 2D-fallback сохраняет сценарий при отказе WebGL или GLB.
6. Существующие WebP, PNG и GLB переиспользуются; отдельный фон скамьи создан для этого релиза и имплементирован как versioned local asset.
7. Декоративный WebGL-слой карты исключён после проверки параллельного lifecycle: он не добавлял механику и создавал второй GPU-контекст перед 3D-станцией.

## Внешние блокеры

- `gh` видит аккаунт `spicerrr`, но токен просрочен. Push/deploy будет повторён через доступный git credential; если он также недоступен, владелец должен выполнить `gh auth login -h github.com`.
- Реальные playtest-результаты требуют 5–10 участников.
- Публичный релиз можно подтвердить только после push/merge и успешного Pages workflow.

## Артефакты

- Product/BA: `first-set/ba/README.md`
- System/SA: `first-set/sa/README.md`
- Demo/game: `first-set/demo/`
- Game quality before/after: `first-set/demo/qa/game-quality/README.md`
- QA: `QA.md`
- Research/CJM/design: `docs/`
- Figma: <https://www.figma.com/design/bAr48HsaTbmuNRJ9mk9HiB>
- Presentation: `docs/presentation/output/DDX-First-Approach-Defense-v4.pptx`
- Presentation source: `docs/presentation/build.mjs`

## Следующий шаг

1. Опубликовать проверенный release commit в `main` и дождаться Pages workflow.
2. Пройти embedded и `/game/` по публичным URL и сверить `data-build` с SHA.
3. Провести пилот и заполнить отчёт только реальными данными.
