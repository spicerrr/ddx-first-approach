# ADR-001 — игровой движок

- Статус: принято
- Дата: 16.12.2026
- Решение: PlayCanvas Engine 2.24.4, code-first, lazy-loaded внутри React

## Контекст

Продукту нужны браузерный standalone, embedded-режим, мышь/touch/клавиатура, четыре преимущественно 2D-задачи, интерактивная GLB-скамья, GitHub Pages и потенциальный WebView без знания внутреннего стека DDX. Существующий домен и UI написаны на TypeScript/React/Vite.

Курс НИУ ВШЭ ожидает не только макет: студент должен создать прототип геймификации на игровом движке и встроить его в существующий продукт. Питч имеет вес 70%, CJM — 20%, концепт — 10%.

## Кандидаты

| Критерий | PlayCanvas | Phaser | Godot | Unity |
| --- | --- | --- | --- | --- |
| Browser-first и TypeScript | Нативно | Нативно | WebAssembly export | WebGL export |
| Полноценный 3D/glTF | Да | 2D-first; World3D не является полным 3D-движком | Да | Да |
| Переиспользование React/Vite | Прямое | Прямое | Через отдельный export/bridge | Через отдельный export/bridge |
| Lazy load и unload | ES modules, `AppBase.destroy()` | `Game.destroy()` | Управление Wasm-инстансом | Управление Unity loader |
| Mobile browser/WebView | WebGL2/WebGPU, один JS-runtime | Сильный вариант для 2D | WebGL2; single-thread export совместимее | Возможен, но тяжелее для данного объёма |
| Стоимость миграции | Низкая/средняя | Средняя; 3D потребует второй renderer | Высокая | Высокая |
| Лицензия runtime | MIT | MIT | MIT | Лицензия Unity |
| Автотесты | DOM + Playwright + headless Node возможности | DOM + Playwright | Black-box browser | Black-box browser |

## Технический spike

Проверено в фактическом билде:

- GLB `bench.glb` загружается через `ContainerHandler` и создаёт entity hierarchy;
- четыре анимационных клипа управляются независимыми `AnimComponentLayer`;
- камера, свет, WebGL2-render loop и pointer-orbit принадлежат PlayCanvas;
- React остаётся host/HUD и передаёт доступные controls;
- scene dispose выгружает asset, уничтожает entity и `AppBase`;
- повторная инициализация предусмотрена React lifecycle и кнопкой retry;
- initial chunk не содержит движок: 88.05 kB gzip JS;
- отложенный 3D chunk: 325.37 kB gzip JS; baseline Three.js был 170.21 kB gzip;
- production output создаёт и embedded `index.html`, и standalone `game/index.html`.

Рост отложенного chunk принят: он не влияет на главную и route, а один движок теперь владеет сценой, анимацией, input и lifecycle. Бюджет релиза фиксируется как initial JS ≤ 100 kB gzip и deferred 3D runtime ≤ 350 kB gzip на текущем desktop build. Это проектный бюджет, не норматив DDX.

## Решение

Использовать `AppBase` с минимальным набором component systems и resource handlers. Не подключать PlayCanvas формально: интерактивная GLB-сцена, animation layers, camera, entity graph, input и frame loop исполняются движком. 2D-станции сохраняют DOM-проекцию качественных существующих ассетов для доступности; правила остаются чистым доменом и синхронизируются с runtime событиями.

## Последствия

- Плюс: один TypeScript toolchain, быстрый standalone, простой host bridge, без отдельного бинарного/Wasм-плеера.
- Плюс: существующая графика, GLB, контракты и тесты переиспользуются.
- Минус: PlayCanvas GLB/runtime chunk больше прежнего Three.js chunk; компенсировано lazy loading.
- Минус: реальные iOS/Android WebView показатели требуют устройств DDX или согласованного профиля, desktop измерения не заменяют их.

## Источники

- [Курс НИУ ВШЭ](https://www.hse.ru/ba/media/courses/1163603715.html)
- [PlayCanvas Engine](https://developer.playcanvas.com/user-manual/engine/)
- [PlayCanvas React/Vite installation](https://developer.playcanvas.com/user-manual/react/getting-started/installation/)
- [Phaser — What is Phaser?](https://phaser.io/oss/docs/phaser/getting-started/what-is-phaser)
- [Godot — Exporting for the Web](https://docs.godotengine.org/en/stable/tutorials/export/exporting_for_web.html)
