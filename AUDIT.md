# Independent Academic & Game Release Audit

Дата повторной проверки: **17 декабря 2026**. Объект: release candidate ветки `release/game-engine` поверх baseline `154e08ba20288945055a6d51a07852d4f74b6af4`. Исходный аудит ниже сохранён как baseline; этот executive verdict и remediation matrix описывают текущее состояние после доработки.

## Executive verdict

**Фактическая оценка текущего локального игрового билда по шкале преподавателя: 9/10.** Production build проходит полный реальный маршрут desktop и touch, а все предметные станции теперь рендерят игровые объекты, зоны, анимации и hit testing средствами PlayCanvas. React оставлен оболочкой, HUD и accessibility-proxy. Dedicated-окружение скамьи создано и подключено; 30 ключевых desktop/touch screenshot-состояний повторно просмотрены. Известных блокирующих дефектов локального RC после полного regression нет.

**Проект остаётся компактной onboarding-игрой, а не глубокой системной игрой.** После remediation это уже не только линейная инструкция: финал показывает mastery-recap и позволяет повторить любую станцию, инвентарь варьирует стартовую раскладку, а ошибки фиксируются по навыку. Ограничение глубины сохраняется: нет долгосрочной мета-прогрессии и пользовательского доказательства переноса навыка в реальный зал.

Главные оставшиеся блокеры до 10:

1. Публичная версия ещё не обновлена: GitHub CLI не авторизован, поэтому root и `/game/` нельзя считать эквивалентными RC до push/deploy/public smoke.
2. Реальный playtest и доказанное использование отсутствуют. Встроенный анонимный export и протокол готовы, но результаты не синтезируются.
3. Не проведены real-device iOS Safari/Android Chrome/WebView, проверка оборудования тренером и сверка с официальным закрытым brandbook.
4. Figma и презентация сознательно не менялись на этом этапе; итоговая оценка дисциплины не пересчитывается.

### Академическая оценка

Официальная программа НИУ ВШЭ подтверждает результаты обучения — синопсис на игровой механике, CJM, прототип геймификации и встраивание в существующий продукт — и формулу **0,1 Concept + 0,2 CJM + 0,7 Pitch**. Предоставленная преподавателем шкала качества билда 4–10 на официальной странице не опубликована и ниже используется отдельно от официальных требований.

| Компонент | Вес | Оценка | Вывод |
| --- | ---: | ---: | --- |
| Концепт-документ | 10% | **8,5/10** | Целостный synopsis, аудитория, core loop, границы и метрики; проблема остаётся гипотезой без исследования и экспертной проверки. |
| CJM | 20% | **8,0/10** | Есть AS-IS/TO-BE, альтернативные пути, skip/resume/CTA и различение фактов/гипотез; исходные барьеры и эмоциональная кривая не подтверждены пользователями. |
| Питч | 70% | **7,5/10** | Сильная структура и визуальная подача, честный слайд об отсутствии playtest; ослабляют оценку устаревшая публичная ссылка, завышенное утверждение о релизе и неточная граница React/движка. |
| **Предварительная взвешенная** | 100% | **7,7/10** | `8,5×0,1 + 8,0×0,2 + 7,5×0,7 = 7,7`. Это экспертная предварительная оценка, не официальная отметка преподавателя. |

**Максимум, обоснованный текущим состоянием игрового билда: 9/10.** Условие 10 требует одновременно актуальной публичной версии, отсутствия известных дефектов и доказательства реального использования. Последнее не выполнено и не может быть заменено автотестами.

## Release remediation matrix

| Исходная проблема | Исправление | Изменённые файлы | Доказательство | Визуальная проверка | Статус |
| --- | --- | --- | --- | --- | --- |
| 3 из 4 станций были DOM/CSS-механиками | Общий PlayCanvas 2D runtime: Entity/Element, Camera/Screen, Asset Registry, native transforms, engine geometry hit testing, pointer/touch drag и tap-to-place, lifecycle | `first-set/demo/src/engine/playcanvas-spatial.ts`, `src/ui/gym.tsx`, `src/style.css` | E2E проверяет `data-engine-last-drop`, motion sequence, engine item/decor resources; полный desktop+touch journey PASS | `03-dumbbells`, `05-barbell`, `08-*` просмотрены в обеих матрицах | PASS |
| Видимые предметы иногда не имели hit-point | Picking выполняется по `Element.canvasCorners`; тест получает точку canvas, проверяет фактический engine item/target и drop sequence | `playcanvas-spatial.ts`, `tests/controls.ts`, `tests/journey.spec.ts` | Повторные desktop/touch full journeys PASS; reload/persistence PASS | Ошибочные и валидные переносы не дают скачка/пропажи предмета | PASS |
| Для скамьи не было отдельного окружения, модель «парила» | Создан `station-bench-backdrop.webp`, добавлены согласованный floor/contact shadow и вертикальная коррекция камеры | `public/art/station-bench-backdrop.webp`, `bench-view.tsx`, `playcanvas-bench.ts`, `style.css` | Asset проверяется E2E; 3D model/layers/gestures проходят | `07b-bench-practice.png` desktop/touch просмотрены после art pass | PASS |
| Слабая replay value и UI-подобная награда | Mastery recap, ошибки по навыкам, повтор любой станции без потери завершённого результата | `main.tsx`, `screens.tsx`, `style.css`, `graphics.tsx` | Full journey входит в replay «Гантели» и возвращается в finish | `09-finish.png` desktop/touch: CTA остаются первыми, recap читаем | PASS |
| Playtest export не содержал субъективной обратной связи | Анонимные confidence 1–5 и тип затруднения добавлены в JSON вместе с duration/hints/demos/build id | `analytics.ts`, `screens.tsx`, `docs/PLAYTEST.md` | Full journey выбирает feedback; build id присутствует в export contract | Поле помещается на финальном экране без horizontal overflow | PASS |
| Build нельзя однозначно связать с commit | `VITE_BUILD_SHA` внедряется Pages workflow; build id доступен в DOM/help/export | `src/engine/build.ts`, `main.tsx`, `analytics.ts`, `deploy-pages.yml` | Production build PASS; public SHA проверяется после deploy | Не влияет на основной визуальный маршрут | PARTIAL — ждёт deploy |
| Публичный `/game/` отсутствовал | Build уже содержит `dist/index.html` и `dist/game/index.html`; workflow собирает оба entry point | `vite.config.ts`, `deploy-pages.yml` | Локальный preview PASS | Public проверка невозможна до авторизации/push | PARTIAL |

## Матрица соответствия — baseline до remediation

## Матрица соответствия

| Критерий | Источник требования | Статус | Доказательство | Дефицит до 10 |
| --- | --- | --- | --- | --- |
| Синопсис на игровой механике | Официальная программа НИУ ВШЭ | PASS | [Концепт](docs/PRODUCT-CONCEPT.md): puzzle-simulation, core loop, 4 станции | Подтвердить проблему исследованием и оборудование экспертом |
| CJM создана и презентуема | Официальная программа НИУ ВШЭ | PASS | [CJM](docs/CJM.md): AS-IS, TO-BE, альтернативы, трассировка | Добавить реальные наблюдения и фактическую карту DDX touchpoints |
| Геймификация встроена в существующий продукт | Официальная программа НИУ ВШЭ | PARTIAL | Embedded-оболочка, host contract, CTA; [границы](first-set/sa/README.md) честно описаны | Нет реального DDX host/native bridge, production analytics и согласования точки показа |
| Прототипирование на игровом движке | Содержание курса НИУ ВШЭ | PARTIAL | PlayCanvas владеет GLB, камерой, светом, animation layers и loop в [playcanvas-bench.ts:61](first-set/demo/src/engine/playcanvas-bench.ts#L61) | Основной игровой маршрут и 3 из 4 станций движком не исполняются |
| Формула оценки 10/20/70 | Официальная программа НИУ ВШЭ | PASS | Официальная страница: `0.7 Pitch + 0.2 CJM + 0.1 Concept` | Нет опубликованных детальных рубрик качества каждого артефакта |
| Шкала билда 4–10 | Шкала, предоставленная преподавателем | PARTIAL | Локальный билд соответствует описанию уровня 8 | Не выполнены условия 9–10: bug-free, вся финальная графика, актуальная публикация, использование |
| Production build | Профессиональный аудит | PASS | `npm run build`: оба entry point; initial JS 88,59 kB gzip; engine chunk 325,43 kB gzip | Chunk 1,23 MB minified вызывает warning; нет real-device/WebView budget |
| Unit и E2E | Профессиональный аудит | PASS | 14/14 unit; 29 E2E passed, 2 expected skipped; desktop/touch, 6 ширин, reload, host, fallback | Managed browser отсутствует из коробки; локально потребовался явный системный Chromium |
| Консоль/сеть полного локального маршрута | Профессиональный аудит | PASS | Journey слушает `pageerror`, console error, HTTP ≥400 и `requestfailed`; проблем не зафиксировано | Нет Safari/iOS, Android WebView и низкоскоростной сети |
| Сохранение/выход/восстановление/повтор | Требования CJM/SA | PASS | Full E2E и [main.tsx:54–170](first-set/demo/src/main.tsx#L54-L170) | Повтор отдельной станции из финала не реализован; повтор всего маршрута линейный |
| Мышь и touch | Требования продукта | PASS | Локальный full journey прошёл desktop и Pixel 7 touch; keyboard также проверен | Нет реальных устройств и browser matrix |
| Публичная версия равна локальной | Release audit | FAIL | Local `154e08b…`; public asset `index-Da-U8wiE.js` совпадает со сборкой `origin/main` `256da75…` | Слить/опубликовать текущий HEAD и доказать соответствие manifest/commit |
| Публичный standalone | Концепт, README, питч | FAIL | `https://spicerrr.github.io/ddx-first-approach/game/` → `404` | Деплой обоих entry point, HTTP 200 и smoke test |
| Публичный полный маршрут | Release audit | FAIL | Повторно: 4 вспомогательных public-сценария прошли, оба full journey упали; повтор с 1 worker также дал 2/2 failures | Устранить hit-testing/stacking и получить стабильные прогоны Pages |
| Финальность графики | Шкала преподавателя 9–10 | FAIL | Графика есть, но значимая часть классифицирована NEEDS POLISH/DRAFT/MISSING | Единая перспектива, материалы, свет, shadows, dedicated bench environment, финальный demo art |
| Соответствие актуальной айдентике DDX | Профессиональный аудит | UNVERIFIED | Бирюзово-оранжевая палитра согласуется с публичными материалами; официального brandbook/approval нет | Проверить по действующей дизайн-системе DDX 2025–2026 и получить разрешение на бренд-ассеты |
| Figma-артефакт | Учебный комплект | UNVERIFIED | Ссылка есть в питче, но Figma MCP не выдал структуру из-за лимита Starter | Read-only review страниц, прототипа, компонентов и соответствия фактическому билду |
| Реальное пользовательское тестирование | Product/game audit | FAIL | [PLAYTEST.md](docs/PLAYTEST.md) прямо сообщает: результатов нет | Провести 5–10 сессий, сохранить анонимные наблюдения и изменения по результатам |
| Проект в релизе и им пользуются | Шкала преподавателя 10 | FAIL | Публичен старый билд; доказательств использования нет | Актуальный релиз, non-team usage/analytics, подтверждённые сессии без critical defects |

## Матрица качества игры

Это дополнительная экспертная шкала, а не официальная шкала НИУ ВШЭ.

| Направление | Оценка 0–10 | Обоснование | Необходимые улучшения |
| --- | ---: | --- | --- |
| Целостность концепции | 8,0 | Все станции связаны с первым самостоятельным визитом и безопасным действием | Подтвердить проблему и реалистичность оборудования |
| Обоснованность геймификации | 7,0 | Действие лучше памятки для процедурных правил; часть контента остаётся иллюстрированной инструкцией | A/B с эквивалентной статической памяткой |
| Айдентика DDX | 6,0 | Палитра и продуктовый shell узнаваемы, но нет официального brandbook/approval; бренд обновлялся | Сверка с текущей дизайн-системой, шрифтами, логотипом и tone of voice |
| Игровой цикл | 6,5 | Понятная последовательность «действие → feedback → проверка → станция» | Добавить системные решения и последствия между станциями |
| Разнообразие механик | 6,5 | Pairing, сборка/баланс, 3D latch, sorting | Уменьшить повтор drag/drop; дать отличающийся ритм инвентарю |
| Глубина взаимодействия | 5,5 | Штанга и скамья требуют причинного понимания; остальные задачи быстро исчерпываются | Альтернативные сборки, диагностика ошибок, свободная практика |
| Мотивация и прогрессия | 5,0 | Карта и 4 навыка дают горизонт прогресса | Награда за мастерство, replay станции, вариативные задания без ложных fitness-claims |
| Баланс сложности | 7,0 | Рост от гантелей к штанге/скамье логичен | Playtest времени/ошибок; сократить длинный инвентарь |
| Обучение через действие | 8,0 | Ошибки объясняют правило, coach эскалирует подсказки | Проверить перенос знания после игры, а не только completion |
| Обратная связь и game feel | 7,5 | Snap/return/lock, звук, vibration, reduced motion | Убрать визуальное «парение», усилить контакт, массу и материал |
| Награда и завершение | 6,0 | Финал и CTA ясны, без ложной сертификации | Показать содержательный результат прохождения и дать replay по навыку |
| Повторное прохождение | 3,5 | Маршрут фиксирован; вариативность инвентаря и сборки ограничена | Station select/replay, альтернативные задачи и прогресс мастерства |
| Образовательная ценность | 8,0 | Конкретные правила хранения, симметрии, замков и фиксатора | Экспертная валидация DDX/тренером и post-test |
| Связь с целевым действием | 8,0 | CTA честно разделяет Smart Start и intro; click не выдается за booking | Deep link в штатный экран, booking/attendance attribution |
| Использование движка | 5,5 | Настоящий PlayCanvas vertical slice, но не engine-owned game | Расширить engine ownership или честно позиционировать как hybrid prototype |
| Доступность/надёжность локально | 8,5 | Keyboard, touch, reduced motion, fallback, persistence, host pause, clean E2E | Реальные iOS/Android, screen reader и WebView проверки |
| Релизная зрелость | 4,5 | Локальный билд воспроизводим, public stale и full journey нестабилен | Единый commit, release manifest, публичный regression suite, usage evidence |

## Аудит игровых сцен

### Вход и «Точка старта»

- **Механика/UX:** вход встроен в правдоподобную продуктовую оболочку; начать и пропустить можно без регистрации. Мотивация спокойная, но экран слишком пустой и обещание 10–12 минут для первого касания выглядит тяжёлым.
- **Технически:** React управляет view/state и режимом standalone в [main.tsx:25–52](first-set/demo/src/main.tsx#L25-L52).
- **Графика:** UI, типографика и CTA — **FINAL**; coach art — **NEEDS POLISH/UNVERIFIED BRAND**; композиция с большим пустым пространством — **NEEDS POLISH**.
- **Скриншоты:** [home](first-set/demo/test-results/journey-четыре-станции-перетаскивание-снарядов-и-замки-touch/01-home.png), [точка старта](first-set/demo/test-results/journey-четыре-станции-перетаскивание-снарядов-и-замки-touch/01a-start-point.png).

### Карта маршрута

- **Механика:** выбор зоны перед первой станцией — содержательное ориентирование; ошибочная зона даёт подсказку. После этого карта становится линейным progress selector.
- **Технически:** полностью React/DOM: фон `<img>` и четыре `SceneButton` hotspot в [route-map.tsx:24–60](first-set/demo/src/ui/route-map.tsx#L24-L60).
- **Графика:** `public/art/gym-route-map-v2.webp` — **NEEDS POLISH**: выразительная карта, но перегруженная деталями, с мелкими подписями и несогласованным масштабом UI pins.
- **Дефект:** после выбора зоны в [02b-route-found](first-set/demo/test-results/journey-четыре-станции-перетаскивание-снарядов-и-замки-touch/02b-route-found.png) верх заголовка визуально обрезан/проскроллен. Исходное состояние: [02a-route](first-set/demo/test-results/journey-четыре-станции-перетаскивание-снарядов-и-замки-touch/02a-route.png).
- **Улучшение:** фиксировать верх сцены после orientation, упростить фон за labels, увеличить зоны touch и контраст locked/current.

### Станция «Гантели»

- **Игровая ценность:** самостоятельная и понятная: распознавание веса, парности и места; хорошо обучает через действие.
- **Технически:** DOM items, CSS transforms и ручной pointer hit-test в [gym.tsx:53–166](first-set/demo/src/ui/gym.tsx#L53-L166); это не PlayCanvas.
- **Графика:** `station-dumbbells-backdrop.webp` и equipment sprites — **NEEDS POLISH**. Фон внедрён, но плоская стойка/гантели и слабые contact shadows не совпадают с перспективой окружения.
- **Дефект:** после завершения визуально остаётся инструкция «Перетащи гантель…», хотя свободных предметов нет; result card ощущается как следующий UI-блок, не как награда сцены.
- **Скриншоты:** [игра](first-set/demo/test-results/journey-четыре-станции-перетаскивание-снарядов-и-замки-touch/03-dumbbells.png), [результат](first-set/demo/test-results/journey-четыре-станции-перетаскивание-снарядов-и-замки-touch/04-station-result.png).

### Станция «Штанга»

- **Игровая ценность:** сильнейшая станция: цель 80 кг, симметрия, альтернативные комбинации, порядок дисков и замков, проверка и исправление.
- **Технически:** domain rules отделены, но рендер/input — React/DOM/CSS; pointer logic тот же `InteractionField`. Анимация не является engine physics.
- **Графика:** `station-barbell-backdrop.webp`, shaft, plates, collars — **NEEDS POLISH**. Гриф и диски выглядят парящими токенами на перспективном полу; материалы и свет не связаны с окружением.
- **Дефекты:** touch-состояние [06-barbell-locked](first-set/demo/test-results/journey-четыре-станции-перетаскивание-снарядов-и-замки-touch/06-barbell-locked.png) обрезано сверху/снизу после focus/scroll. Старый публичный билд повторно дал unreachable hit-targets дисков после сложной последовательности и возврата.
- **Скриншоты:** [начало](first-set/demo/test-results/journey-четыре-станции-перетаскивание-снарядов-и-замки-touch/05-barbell.png), [coach/reset](first-set/demo/test-results/journey-четыре-станции-перетаскивание-снарядов-и-замки-touch/05a-coach-hint.png), [замки](first-set/demo/test-results/journey-четыре-станции-перетаскивание-снарядов-и-замки-touch/06-barbell-locked.png).

### Станция «Скамья»

- **Игровая ценность:** самостоятельная: причинная зависимость «фиксатор → движение → фиксация» и свободный осмотр 3D.
- **Движок:** единственная содержательная engine-native сцена. PlayCanvas создаёт WebGL device/AppBase, entity graph, camera, три lights и render loop в [playcanvas-bench.ts:77–123](first-set/demo/src/engine/playcanvas-bench.ts#L77-L123), orbit input в [239–273](first-set/demo/src/engine/playcanvas-bench.ts#L239-L273), GLB/animation layers в [278–323](first-set/demo/src/engine/playcanvas-bench.ts#L278-L323).
- **Ограничение:** core latch/cushion gesture выполняют React overlay controls, которые движок лишь позиционирует через `worldToScreen`; движок владеет сценой и анимацией, но не всем gameplay input.
- **Графика:** `bench.glb` — **NEEDS POLISH**; demo GIF/stills — **DRAFT**; dedicated bench environment — **MISSING**. Сейчас повторно используется barbell backdrop. Модель визуально парит: нет contact shadow, согласованной плоскости, материала и света.
- **Скриншоты:** [демо](first-set/demo/test-results/journey-четыре-станции-перетаскивание-снарядов-и-замки-touch/07a-bench-demo.png), [3D практика](first-set/demo/test-results/journey-четыре-станции-перетаскивание-снарядов-и-замки-touch/07b-bench-practice.png).

### Станция «Инвентарь»

- **Игровая ценность:** полезное правило порядка и прохода, но после ясных labels превращается в длинную серию однотипных переносов; 8 объектов — объём, не глубина.
- **Технически:** React/DOM/CSS, та же drag/tap/keyboard-модель; initial layout вариативен и сохраняется.
- **Графика:** `station-inventory-backdrop.webp`, racks/items — **NEEDS POLISH**. Экран перегружен labels и разнородными спрайтами; front-on диски и стойки не совпадают с перспективой комнаты.
- **Плюс:** два счётчика и постепенное заполнение хорошо сообщают прогресс.
- **Скриншоты:** [начало](first-set/demo/test-results/journey-четыре-станции-перетаскивание-снарядов-и-замки-touch/08-inventory.png), [частичный прогресс](first-set/demo/test-results/journey-четыре-станции-перетаскивание-снарядов-и-замки-touch/08a-inventory-mounted.png), [финальная стойка](first-set/demo/test-results/journey-четыре-станции-перетаскивание-снарядов-и-замки-touch/08b-stocked-rack.png).

### Финал

- **UX/продукт:** ясный recap, два осмысленных CTA и честное различение click/booking; это сильнее типичной учебной заглушки.
- **Игровой дизайн:** награда тонкая — medal + список. Нет performance/mastery recap, выбора повторной станции или новой вариации.
- **Графика:** UI и medal — **FINAL**; игровой reward layer — **NEEDS POLISH**.
- **Скриншот:** [09-finish](first-set/demo/test-results/journey-четыре-станции-перетаскивание-снарядов-и-замки-touch/09-finish.png).

### Реально добавленные визуальные ассеты после public baseline

Относительно `origin/main` `256da75…` в коммите `d0d204e` созданы и подключены:

| Файл | Где используется | Класс |
| --- | --- | --- |
| `public/art/gym-route-map-v2.webp` | [route-map.tsx:36](first-set/demo/src/ui/route-map.tsx#L36) | NEEDS POLISH |
| `public/art/station-dumbbells-backdrop.webp` | [gym.tsx:384–385](first-set/demo/src/ui/gym.tsx#L384) | NEEDS POLISH |
| `public/art/station-barbell-backdrop.webp` | [gym.tsx:555–556](first-set/demo/src/ui/gym.tsx#L555), также скамья | NEEDS POLISH; reuse для bench недостаточен |
| `public/art/station-inventory-backdrop.webp` | [gym.tsx:726–728](first-set/demo/src/ui/gym.tsx#L726) | NEEDS POLISH |

Скриншоты `qa/game-quality/*` фиксируют comparison, но не являются игровыми ассетами. Наличие файла в репозитории не делает его `FINAL`.

## Использование игрового движка

| Область | Фактический владелец | Вывод |
| --- | --- | --- |
| Game flow, route, scene switching | React state + pure TypeScript domain | Не engine-owned |
| Гантели, штанга, инвентарь | React DOM, CSS animation, pointer/keyboard handlers | Не engine-owned |
| Скамья: render, GLB, camera, lights, animation, lifecycle | PlayCanvas | Настоящее содержательное использование движка |
| Скамья: доступные latch/cushion controls | React overlay, координаты из PlayCanvas | Hybrid |
| Аудио/haptic | Web Audio API + `navigator.vibrate` в [feedback.ts:14–74](first-set/demo/src/ui/feedback.ts#L14) | Не PlayCanvas audio |
| Resources | Vite/static assets; PlayCanvas loader только GLB | Hybrid |

Интеграция PlayCanvas **не является фиктивной**: engine действительно исполняет 3D vertical slice. Но фраза питча «Движок отвечает за действие, React за продукт» шире факта. Точнее: **«PlayCanvas отвечает за 3D-представление и animation runtime скамьи; React отвечает за продуктовый flow и большинство игровых действий»**.

Выбор PlayCanvas для потенциального DDX WebView разумен: browser-first, TypeScript, lazy load, touch и единый URL. Однако это пока архитектурная гипотеза: не подтверждены поддерживаемый DDX WebView/native bridge, memory/performance на реальных устройствах, офлайн/слабая сеть и штатная аналитика.

## CJM и продуктовая ценность

- **Подтверждённые факты:** DDX публично предлагает Smart Start и ознакомительную тренировку; локальная игра даёт два CTA; skip/resume/fallback/host events реализованы; click не называется записью.
- **Продуктовые гипотезы:** новичок испытывает указанные барьеры; 10–12 минут снизят тревогу; четыре механики улучшат confidence и приведут к следующему действию.
- **Неподтверждённые предположения:** реальная точка показа в приложении, сегментация аудитории, deep link в booking, влияние на booking/attendance, brand approval и перенос навыка в зал.

Фактическая реализация в основном согласована с Concept/CJM/BA/SA: есть optional entry, маршрут, hints, checkpoint, fallback, finish CTA и local/host events. Расхождения: отдельный replay станции обозначен как будущий шаг; embedded DDX — симуляция; публичный standalone отсутствует; analytics не соединена с booking/visit; реального CJM research нет.

## Сравнение с архивом «Зимовки»

Архив `../Zimovka_stage5_2026-12-01.zip` содержит Unity 6000.6.0f1/URP 2D-проект, engine-native scene/runtime, семь классов мини-игр, календарь, прогресс, звёзды, stamps, postcards, audio и WebGL bridge. Pixel-art backgrounds/postcards визуально значительно цельнее по стилю. Но `Builds/WebGL` в архиве отсутствует, поэтому заявленную готовую браузерную сборку нельзя независимо запустить и её release quality остаётся **UNVERIFIED**.

| Критерий | «Первый подход» | «Зимовка» по доступным артефактам |
| --- | --- | --- |
| Целостность | Сильная узкая тема первого визита | Сильная сезонная travel-метафора и единый pixel-art язык |
| Разнообразие | 4 действия, два из них близки drag/sort | Несколько типов interaction templates; количество само по себе не гарантирует качество |
| Прогрессия | Линейные 4 станции, medal | Календарь, страны, stars, stamps, postcards, finale — системно глубже |
| Движок | PlayCanvas только 3D bench | Unity-native runtime во всём проекте |
| Визуальная выразительность | Полированная UI-оболочка, но mixed media | Более единый pixel-art, отдельные сцены всё ещё разной насыщенности |
| Интеграция в продукт | Сильная связь с Smart Start/intro и host contract | Aviasales links/promos/dataLayer, но promo demo и фактический release не проверен |
| Релиз | Local build доказан; public stale/дефектен | Source полный, runnable build отсутствует в архиве |

Итог сравнения: «Зимовка» убедительнее как **игра и engine-native система**, «Первый подход» — как **фокусированный продуктовый onboarding с доступностью и измеримой интеграционной гипотезой**.

## Gap analysis

### P0 — блокирует максимальную оценку

| ID | Проблема | Действие | Критерий приёмки | Влияние | Трудоёмкость |
| --- | --- | --- | --- | --- | --- |
| P0-01 | Public не равен local | Merge/release `154e08b…` или более новый проверенный commit; деплой `/` и `/game/` | Оба URL `200`; asset manifest содержит commit; 3 последовательных public full journeys desktop/touch без console/network errors | 8→9/10 prerequisite | M |
| P0-02 | Public hit-targets нестабильны | Устранить stacking/hit-testing предметов после move/route/resume; добавить regression | Каждый видимый movable item имеет доступную pointer-зону; повторные public runs не дают `elementFromPoint=null` | Release blocker | M |
| P0-03 | Графика не финальна | Единый art pass: перспектива, scale, material, contact shadow, scene lighting; отдельный bench environment; заменить demo draft | Ни одна ключевая сцена не имеет DRAFT/MISSING; visual review desktop/touch подписан ответственным | 8→9 | L |
| P0-04 | Известные UI-дефекты | Исправить route/barbell focus-scroll и stale instruction гантелей | 15 screenshot states без crop/неактуального текста на 320/402/1440 px | 8→9 | S–M |
| P0-05 | Нет пользовательского/экспертного доказательства | Провести 5–10 реальных sessions и проверку оборудования тренером/DDX | Анонимная таблица, recordings/notes, completion/hints/CTA comprehension; список изменений; sign-off оборудования | Academic/pitch/10 | M |
| P0-06 | Нет brand proof | Сверить с актуальным DDX brandbook и лицензиями | Документированы цвета, type, logo clearspace, image rights; получено approval либо убраны официальные claims | Final graphics/10 | M |
| P0-07 | Нет доказанного использования | Выпустить актуальную версию и собрать разрешённую аналитику реальных non-team sessions | Датированный anonymized report показывает реальные starts/completions/CTA и отсутствие critical blockers | Условие 10 | M–L |
| P0-08 | Питч расходится с фактом | Обновить slide 6/9/11: точная граница движка, текущий commit/URL, public QA | Ни одного claims без evidence; live demo открывает тот же commit; `/game/` работает | Pitch 7,5→9+ | S |
| P0-09 | Figma не проверена | Провести read-only review после снятия MCP limit и синхронизировать с билдом | Все заявленные screens/states/prototype flow существуют; нет расхождений с release | Комплект защиты | S–M |

### P1 — существенно влияет на игровое и визуальное качество

| ID | Проблема | Действие | Критерий приёмки | Влияние | Трудоёмкость |
| --- | --- | --- | --- | --- | --- |
| P1-01 | Engine ownership узкое | Перенести хотя бы один основной 2D interaction runtime в PlayCanvas либо сделать единый engine scene layer | Движок владеет scene objects, input, render/update/lifecycle более чем одного vertical slice; React остаётся HUD | Академическая убедительность | L |
| P1-02 | Инвентарь повторяется | Сократить число очевидных переносов, добавить осмысленное пространственное правило/приоритет | Playtest показывает понимание решения, а не только выполнение labels; median time без монотонного хвоста | Game quality | M |
| P1-03 | Слабая replay value | Добавить replay по навыку и вариативные валидные задания | Из финала можно повторить станцию; минимум две содержательные вариации не сводятся к перестановке sprites | 9→10 quality | M |
| P1-04 | Награда слишком UI-подобна | Сделать mastery recap без ложной сертификации | Финал показывает освоенные правила/ошибки/hints и предлагает повтор проблемного навыка | Motivation | M |
| P1-05 | 3D chunk warning | Профилировать модель/runtime, texture/mesh compression и загрузку | Нет Vite warning >500 kB либо задокументирован budget с real-device LCP/memory | Mobile readiness | M |
| P1-06 | Нет real-device matrix | iOS Safari + Android Chrome/WebView, touch/haptic/audio/resume | Подписанный чек-лист двух реальных устройств без critical/major defects | Release confidence | M |

### P2 — дополнительные улучшения

| ID | Проблема | Действие | Критерий приёмки | Влияние | Трудоёмкость |
| --- | --- | --- | --- | --- | --- |
| P2-01 | Build identity скрыта | Показать version/commit в help/debug и analytics | Screenshot/event однозначно связывается с commit | Auditability | S |
| P2-02 | Экспорт отчёта слаб для игрока | Спрятать в playtest/debug либо объяснить пользу | В пользовательском финале остаются только релевантные действия | UX polish | S |
| P2-03 | Audio не материален в engine sense | Записать/свести уникальные материал-специфичные cues, проверить mute | Blind comparison различает plate/collar/bench; mute сохраняется | Game feel | M |

## Evidence

### Версии и публикация

- Local branch/commit: `release/game-engine`, `154e08ba20288945055a6d51a07852d4f74b6af4`.
- Public/main commit: `256da75d04d74c0e420ff6fcff22c2f9eba8b927`.
- Между ними пять коммитов: baseline, PlayCanvas, product/pitch, quality sprint, screenshot proof.
- Public root: <https://spicerrr.github.io/ddx-first-approach/> — HTTP 200, старый route-list UI.
- Target standalone: <https://spicerrr.github.io/ddx-first-approach/game/> — HTTP 404.
- Workflow публикует только push в `main`: [.github/workflows/deploy-pages.yml:3–55](.github/workflows/deploy-pages.yml#L3).

### Проверки локального HEAD

- `npm run build` — PASS; создан `dist/index.html` и `dist/game/index.html`.
- `npm test` — **14 passed**.
- Playwright full suite — **29 passed, 2 expected skipped** за 1,5 минуты.
- `verify_docs.py` — PASS: scenario 2.0, 10 analytics events, links/traceability.
- `npm audit --json` — **0 vulnerabilities** (99 dependencies total).
- Journey console/network audit — PASS: 0 `pageerror`, console error, HTTP ≥400, request failure.
- Полный local route пройден реальными pointer/touch/keyboard actions; внутреннее состояние не подменялось для основного journey.

### Проверки публичной версии

- Root smoke/keyboard/exit-resume: 4 tests PASS.
- Full journey desktop/touch: 2 FAIL; повтор full-only с `--workers=1`: 2 FAIL. Состояния оставались видимыми, но требуемый draggable object не имел доступной hit-point (`elementFromPoint` не возвращал item).
- Вывод: публичная версия не может считаться bug-free или эквивалентной локальному release candidate.

### Скриншоты

- [Desktop — 15 состояний](first-set/demo/test-results/journey-четыре-станции-перетаскивание-снарядов-и-замки-desktop/01-home.png).
- [Touch — 15 состояний](first-set/demo/test-results/journey-четыре-станции-перетаскивание-снарядов-и-замки-touch/01-home.png).
- Визуально изучены home, start, route before/after orientation, dumbbells, station result, barbell/reset/locked, bench demo/practice, inventory start/partial/final и finish.

### Учебные артефакты

- [Концепт](docs/PRODUCT-CONCEPT.md), [CJM](docs/CJM.md), [BA](first-set/ba/README.md), [SA](first-set/sa/README.md), [playtest kit](docs/PLAYTEST.md), [defense script](docs/DEFENSE.md).
- [PPTX](docs/presentation/output/DDX-First-Approach-Defense-v4.pptx): 11 слайдов, визуально просмотрен [montage](docs/presentation/output/montage.png); package/layout validation PASS. Содержательные release/engine claims требуют правки.
- Figma: **UNVERIFIED** — официальный MCP вернул Starter-plan call limit до чтения страниц.

### Неподтверждённые условия

- Нет результатов реального пользовательского тестирования.
- Нет подтверждения реального использования публичной версии.
- Нет экспертной валидации механик оборудования тренером/DDX.
- Нет официального brandbook/brand approval и проверки прав на все брендовые изображения.
- Нет реального DDX WebView/native bridge, deep link booking и booking/attendance attribution.
- Нет Safari/iOS/Android WebView acceptance.
- Runtime «Зимовки» не проверен: archive source есть, `Builds/WebGL` отсутствует.

## Итог baseline

На момент исходного аудита: билд 8/10, предварительная академическая взвешенная оценка 7,7/10, обоснованный потолок 8/10.

## Текущий gap analysis после remediation

| ID | Приоритет | Текущее состояние | Проверяемый следующий результат | Влияние | Трудоёмкость |
| --- | --- | --- | --- | --- | --- |
| R-01 | P0 | Локальный RC готов; public остаётся старым до push/deploy | Оба URL отвечают 200, `data-build` совпадает с release SHA, public smoke/full journey не имеют console/network errors | Условие публикации для 10 | S после auth |
| R-02 | P0 | Реальных участников нет | 5–10 обезличенных реальных sessions по `PLAYTEST.md`; приложены exports и наблюдения без синтетических данных | Обязательное доказательство использования для 10 | M, внешнее |
| R-03 | P0 | Нет тренерской/brand validation | Зафиксирован sign-off правил оборудования и проверка закрытой дизайн-системы/лицензий | Релизная уверенность | M, внешнее |
| R-04 | P1 | Browser emulation покрыта, real devices нет | iOS Safari и Android Chrome/WebView проходят touch/audio/resume/reduced-motion checklist | Mobile readiness | M, внешнее |
| R-05 | P1 | Engine chunk 1,052.78 kB minified / 274.65 kB gzip остаётся выше Vite warning | Real-device performance budget и замеры LCP/memory либо дальнейшее сокращение runtime | Performance confidence | M |
| R-06 | P2 | Карта остаётся DOM-механикой | Оставить как обоснованный доступный product UI или перенести только при появлении содержательной engine-механики | Не блокирует 9 | L |

## Current evidence

- `npm test`: **14/14 PASS**.
- `npm run build`: **PASS**, созданы `/` и `/game/`; initial JS 89.47 kB gzip, shared PlayCanvas chunk 274.65 kB gzip.
- Full desktop и touch journey с mouse/touch/keyboard, ошибочными действиями, save/reload, replay и CTA: **PASS**.
- Playwright regression: **29 PASS, 2 expected SKIP** за 3,3 минуты с двумя workers; desktop и touch full journey прошли в том же запуске.
- `verify_docs.py`: **PASS**, scenario 2.0, 10 analytics events, links/traceability.
- `npm audit --json`: **0 vulnerabilities**, 99 dependencies.
- Скриншоты: по 15 desktop и touch состояний, включая новый engine render всех станций, dedicated bench environment, stocked inventory и mastery finish.
- Не подтверждено: реальные пользователи, public deploy этого RC, iOS/Android real devices, brandbook и тренерский sign-off.

## Текущий итог

**Игровой билд: 9/10.** Доступные для локального исправления P0/P1 закрыты и проверены. **10/10 пока необоснованна**: нет фактического использования настоящими участниками и до deploy нельзя подтвердить публичную эквивалентность. Концепт/CJM/питч на этом этапе не переоцениваются и не компенсируются качеством кода.
