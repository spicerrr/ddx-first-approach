import fs from "node:fs/promises";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { Presentation, PresentationFile } from "@oai/artifact-tool";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "../..");
const BUILD_DIR = path.join(HERE, ".build");
const OUTPUT_DIR = path.join(HERE, "output");
const FINAL_PPTX = path.join(OUTPUT_DIR, "DDX-First-Approach-Defense-v4.pptx");
const SKILL_DIR = "/Users/elizavetahilik/.codex/plugins/cache/openai-primary-runtime/presentations/26.1215.10148/skills/presentations";
const RUNTIME_PYTHON = "/Users/elizavetahilik/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/bin/python3";
process.env.RUNTIME_NODE_MODULES ??= "/Users/elizavetahilik/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules";

const FONT = "Arial";
const C = {
  ink: "#0B2E33",
  ink2: "#153F44",
  coral: "#FF6A4D",
  cyan: "#00C6D7",
  paper: "#F5F7F7",
  mist: "#E9EEEF",
  white: "#FFFFFF",
  muted: "#5E7377",
  green: "#20B486",
  yellow: "#F2C94C",
  red: "#D64A4A",
};
const NONE = { style: "solid", fill: "none", width: 0 };

await fs.mkdir(BUILD_DIR, { recursive: true });
await fs.mkdir(OUTPUT_DIR, { recursive: true });

const testResults = path.join(ROOT, "first-set/demo/test-results");
const runDirs = await fs.readdir(testResults);
const desktopDir = runDirs.find((name) => name.startsWith("journey-") && name.endsWith("-desktop"));
const touchDir = runDirs.find((name) => name.startsWith("journey-") && name.endsWith("-touch"));
if (!desktopDir || !touchDir) throw new Error("Final E2E screenshots are missing");
const desktop = (file) => path.join(testResults, desktopDir, file);
const touch = (file) => path.join(testResults, touchDir, file);

const deck = Presentation.create({ slideSize: { width: 1280, height: 720 } });

function shape(slide, geometry, position, fill, options = {}) {
  return slide.shapes.add({
    geometry,
    position,
    fill,
    line: options.line ?? NONE,
    borderRadius: options.borderRadius,
    shadow: options.shadow,
    name: options.name,
  });
}

function text(slide, value, position, options = {}) {
  const box = slide.shapes.add({
    geometry: "textbox",
    name: options.name,
    position,
    fill: options.fill ?? "none",
    line: options.line ?? NONE,
    borderRadius: options.borderRadius,
  });
  box.text = value;
  box.text.style = {
    typeface: FONT,
    fontSize: `${options.size ?? 18}pt`,
    color: options.color ?? C.ink,
    bold: options.bold ?? false,
    italic: options.italic ?? false,
    alignment: options.align ?? "left",
    verticalAlignment: options.valign ?? "top",
    autoFit: "shrinkText",
    wrap: "square",
    insets: options.insets ?? 0,
  };
  return box;
}

function image(slide, file, position, alt, fit = "cover", radius = 18) {
  const bytes = readFileSync(file);
  return slide.images.add({
    blob: bytes,
    contentType: "image/png",
    alt,
    fit,
    position,
    geometry: "roundRect",
    borderRadius: radius,
  });
}

function page(slide, index, titleValue, kicker) {
  slide.background.fill = C.paper;
  shape(slide, "rect", { left: 0, top: 0, width: 18, height: 720 }, C.coral);
  text(slide, kicker.toUpperCase(), { left: 66, top: 38, width: 450, height: 22 }, {
    size: 10, bold: true, color: C.coral, name: "Kicker",
  });
  text(slide, titleValue, { left: 66, top: 66, width: 1100, height: 68 }, {
    size: 30, bold: true, color: C.ink, name: "Title",
  });
  shape(slide, "line", { left: 66, top: 132, width: 1140, height: 0 }, "none", {
    line: { style: "solid", fill: C.mist, width: 2 },
  });
  text(slide, "DDX Fitness  |  Первый подход", { left: 66, top: 685, width: 350, height: 16 }, {
    size: 9, color: C.muted, name: "Footer",
  });
  text(slide, String(index), { left: 1164, top: 683, width: 42, height: 18 }, {
    size: 9, bold: true, align: "right", color: C.muted, name: "Slide number",
  });
}

function pill(slide, label, left, top, width, fill = C.mist, color = C.ink) {
  shape(slide, "roundRect", { left, top, width, height: 34 }, fill, { borderRadius: 17 });
  text(slide, label, { left: left + 10, top: top + 7, width: width - 20, height: 20 }, {
    size: 10, bold: true, align: "center", color, valign: "middle",
  });
}

function metric(slide, value, label, left, top, width, accent = C.cyan) {
  shape(slide, "roundRect", { left, top, width, height: 126 }, C.white, {
    borderRadius: 18, shadow: "shadow-sm", line: { style: "solid", fill: C.mist, width: 1 },
  });
  shape(slide, "rect", { left, top, width: 8, height: 126 }, accent);
  text(slide, value, { left: left + 24, top: top + 20, width: width - 42, height: 45 }, {
    size: 27, bold: true, color: C.ink,
  });
  text(slide, label, { left: left + 24, top: top + 72, width: width - 42, height: 38 }, {
    size: 12, color: C.muted,
  });
}

function notes(slide, cues, sources = []) {
  const lines = ["Notes", ...cues.map((item) => `• ${item}`)];
  if (sources.length) lines.push("", "Sources", ...sources.map((item) => `• ${item}`));
  slide.speakerNotes.text = lines.join("\n");
  slide.speakerNotes.setVisible(false);
}

// 1. Cover
{
  const s = deck.slides.add();
  s.background.fill = C.ink;
  shape(s, "rect", { left: 0, top: 0, width: 18, height: 720 }, C.coral);
  pill(s, "PRODUCT  |  GAME  |  RELEASE", 70, 58, 252, C.ink2, C.cyan);
  text(s, "Первый\nподход", { left: 70, top: 138, width: 550, height: 190 }, {
    size: 48, bold: true, color: C.white, name: "Title",
  });
  text(s, "Игровое знакомство со свободными весами\nдо первой самостоятельной тренировки", { left: 74, top: 348, width: 530, height: 92 }, {
    size: 20, color: C.mist, name: "Subtitle",
  });
  text(s, "DDX Fitness  |  защита продукта  |  17 декабря 2026", { left: 74, top: 622, width: 600, height: 26 }, {
    size: 11, color: C.cyan,
  });
  // Editable vector bench and weights.
  shape(s, "line", { left: 695, top: 576, width: 455, height: 0 }, "none", { line: { style: "solid", fill: C.cyan, width: 3 } });
  shape(s, "roundRect", { left: 770, top: 340, width: 258, height: 62, rotation: -5 }, C.coral, { borderRadius: 18, shadow: "shadow-lg" });
  shape(s, "roundRect", { left: 956, top: 205, width: 82, height: 176, rotation: -23 }, C.coral, { borderRadius: 18, shadow: "shadow-lg" });
  shape(s, "line", { left: 830, top: 397, width: 26, height: 176, rotation: 8 }, "none", { line: { style: "solid", fill: C.white, width: 7 } });
  shape(s, "line", { left: 974, top: 392, width: 84, height: 172, rotation: -8 }, "none", { line: { style: "solid", fill: C.white, width: 7 } });
  shape(s, "line", { left: 750, top: 561, width: 160, height: 0 }, "none", { line: { style: "solid", fill: C.white, width: 7 } });
  shape(s, "line", { left: 969, top: 561, width: 150, height: 0 }, "none", { line: { style: "solid", fill: C.white, width: 7 } });
  for (const [x, size, fill] of [[716, 86, C.cyan], [1082, 114, C.coral], [1120, 58, C.yellow]]) {
    shape(s, "ellipse", { left: x, top: 492 + (114 - size), width: size, height: size }, fill, { line: { style: "solid", fill: C.white, width: 3 } });
  }
  text(s, "01", { left: 1084, top: 74, width: 96, height: 64 }, { size: 36, bold: true, color: C.cyan, align: "right" });
  notes(s, [
    "Начать с результата: работающий браузерный продукт, а не только концепт.",
    "Показать, что задача охватывает продукт, дизайн, игру, интеграцию и релиз.",
  ], [
    "Курс НИУ ВШЭ: https://www.hse.ru/ba/media/courses/1163603715.html",
    "Figma: https://www.figma.com/design/bAr48HsaTbmuNRJ9mk9HiB",
  ]);
}

// 2. Problem and hypothesis
{
  const s = deck.slides.add();
  page(s, 2, "Первый визит не заканчивается у турникета", "Проблема и гипотеза");
  text(s, "Гипотеза", { left: 70, top: 168, width: 180, height: 30 }, { size: 13, bold: true, color: C.coral });
  text(s, "Новичку нужен безопасный способ отрепетировать базовые действия со свободными весами до самостоятельной тренировки", { left: 70, top: 204, width: 520, height: 130 }, { size: 24, bold: true, color: C.ink });
  text(s, "Это не подтверждённый факт. Его нужно проверить на участниках DDX и связать с реальным поведением после игры.", { left: 70, top: 356, width: 510, height: 90 }, { size: 15, color: C.muted });

  const items = [
    ["01", "Куда вернуть вес", "Распознать пару и место на стойке"],
    ["02", "Как настроить скамью", "Разблокировать и зафиксировать узел"],
    ["03", "Как оставить зону", "Вернуть инвентарь без помех другим"],
  ];
  items.forEach(([n, titleValue, body], index) => {
    const top = 166 + index * 142;
    shape(s, "roundRect", { left: 650, top, width: 520, height: 116 }, C.white, { borderRadius: 18, line: { style: "solid", fill: C.mist, width: 1 }, shadow: "shadow-sm" });
    text(s, n, { left: 674, top: top + 20, width: 58, height: 44 }, { size: 20, bold: true, color: index === 1 ? C.cyan : C.coral });
    text(s, titleValue, { left: 746, top: top + 18, width: 390, height: 30 }, { size: 17, bold: true });
    text(s, body, { left: 746, top: top + 58, width: 390, height: 32 }, { size: 12, color: C.muted });
  });
  notes(s, [
    "Отделить публичные факты о текущем onboarding DDX от нашей продуктовой гипотезы.",
    "Smart Start уже объясняет оборудование, технику и нагрузку. Игра исследует самостоятельную репетицию до или между занятиями.",
  ], [
    "DDX Smart Start: https://www.ddxfitness.ru/smart-start/",
    "Ознакомительная тренировка DDX: https://www.ddxfitness.ru/group-training/3076/",
    "Product concept: docs/PRODUCT-CONCEPT.md",
  ]);
}

// 3. Product loop
{
  const s = deck.slides.add();
  page(s, 3, "Четыре безопасных микрорепетиции", "Продуктовый цикл");
  image(s, desktop("02a-route.png"), { left: 70, top: 164, width: 552, height: 438 }, "Маршрут четырёх игровых станций");
  const stations = [
    ["1", "Гантели", "пара, вес, место"],
    ["2", "Штанга", "симметрия, масса, замки"],
    ["3", "Скамья", "разблокировка, движение, фиксация"],
    ["4", "Инвентарь", "порядок и свободный проход"],
  ];
  stations.forEach(([n, name, action], index) => {
    const top = 166 + index * 107;
    shape(s, "ellipse", { left: 674, top: top + 6, width: 56, height: 56 }, index === 3 ? C.coral : C.cyan);
    text(s, n, { left: 674, top: top + 19, width: 56, height: 28 }, { size: 15, bold: true, color: C.ink, align: "center" });
    text(s, name, { left: 754, top, width: 380, height: 30 }, { size: 18, bold: true });
    text(s, action, { left: 754, top: top + 40, width: 410, height: 28 }, { size: 12, color: C.muted });
    if (index < stations.length - 1) shape(s, "line", { left: 701, top: top + 62, width: 0, height: 45 }, "none", { line: { style: "solid", fill: C.mist, width: 3 } });
  });
  pill(s, "ошибка объясняет правило", 674, 604, 234, C.ink, C.white);
  pill(s, "успех открывает следующий шаг", 924, 604, 246, C.coral, C.white);
  notes(s, [
    "Каждая станция учит одному причинно понятному правилу.",
    "Подсказка усиливается только после паузы или повторной ошибки.",
    "Финиш ведёт к выбору реального формата знакомства с залом.",
  ], [
    "Scenario contract: first-set/sa/contracts/scenario-v2.sample.json",
    "BA: first-set/ba/README.md",
  ]);
}

// 4. CJM
{
  const s = deck.slides.add();
  page(s, 4, "Игра встраивается в момент выбора", "CJM");
  const steps = [
    ["Точка старта", "интерес", C.cyan],
    ["Маршрут", "ясность", C.cyan],
    ["4 станции", "напряжение → уверенность", C.coral],
    ["Финиш", "готовность", C.green],
    ["Расписание", "следующее действие", C.green],
  ];
  steps.forEach(([label, emotion, fill], index) => {
    const left = 70 + index * 225;
    shape(s, "roundRect", { left, top: 210, width: 188, height: 154 }, C.white, { borderRadius: 18, line: { style: "solid", fill: C.mist, width: 1 }, shadow: "shadow-sm" });
    shape(s, "ellipse", { left: left + 18, top: 228, width: 42, height: 42 }, fill);
    text(s, String(index + 1), { left: left + 18, top: 238, width: 42, height: 22 }, { size: 12, bold: true, align: "center" });
    text(s, label, { left: left + 18, top: 286, width: 152, height: 34 }, { size: 16, bold: true });
    text(s, emotion, { left: left + 18, top: 326, width: 152, height: 24 }, { size: 10, color: C.muted });
    if (index < steps.length - 1) shape(s, "rightArrow", { left: left + 190, top: 268, width: 31, height: 24 }, C.mist);
  });
  shape(s, "roundRect", { left: 70, top: 426, width: 1090, height: 148 }, C.ink, { borderRadius: 20 });
  text(s, "Момент ценности", { left: 100, top: 452, width: 250, height: 34 }, { size: 14, bold: true, color: C.cyan });
  text(s, "Не сертификат сам по себе, а переход от «не знаю, как подойти» к следующему безопасному действию в клубе.", { left: 100, top: 494, width: 990, height: 54 }, { size: 21, bold: true, color: C.white });
  notes(s, [
    "CJM связывает игровой результат с продуктовым следующим шагом.",
    "Слабое место гипотезы находится между финишем игры и фактическим посещением. Там нужен пилот и аналитика.",
  ], ["CJM: docs/CJM.md"]);
}

// 5. Embedded and standalone
{
  const s = deck.slides.add();
  page(s, 5, "Две точки входа, один игровой маршрут", "Режимы запуска");
  image(s, desktop("01-home.png"), { left: 70, top: 174, width: 515, height: 318 }, "Embedded вход с главной DDX");
  image(s, touch("01a-start-point.png"), { left: 745, top: 160, width: 214, height: 382 }, "Standalone вход на мобильном экране");
  text(s, "Embedded", { left: 70, top: 514, width: 210, height: 32 }, { size: 18, bold: true, color: C.coral });
  text(s, "Баннер внутри продуктовой оболочки. Host может поставить игру на паузу и принять события.", { left: 70, top: 554, width: 515, height: 58 }, { size: 13, color: C.muted });
  text(s, "Standalone", { left: 1000, top: 224, width: 176, height: 32 }, { size: 18, bold: true, color: C.cyan });
  text(s, "Прямой /game/ для демо, пилота и внешней ссылки. Состояние и правила те же.", { left: 1000, top: 266, width: 190, height: 104 }, { size: 13, color: C.muted });
  shape(s, "rightArrow", { left: 616, top: 294, width: 92, height: 44 }, C.mist);
  text(s, "один core", { left: 610, top: 350, width: 104, height: 26 }, { size: 10, bold: true, align: "center", color: C.muted });
  notes(s, [
    "Показать оба URL на живом демо.",
    "Standalone не является отдельной кодовой базой. Это тот же сценарий с другим входным экраном.",
  ], ["Demo README: first-set/demo/README.md"]);
}

// 6. Architecture
{
  const s = deck.slides.add();
  page(s, 6, "Движок отвечает за действие, React за продукт", "Архитектура");
  const blocks = [
    ["React + Vite", "маршрут, HUD, доступность", 78, C.white],
    ["Чистый TypeScript", "правила станций и прогресс", 338, C.white],
    ["PlayCanvas 2.24.4", "3D, camera, input, animation layers", 598, C.ink],
    ["Host + storage", "pause, events, versioned resume", 858, C.white],
  ];
  blocks.forEach(([titleValue, body, left, fill], index) => {
    shape(s, "roundRect", { left, top: 250, width: 220, height: 160 }, fill, { borderRadius: 20, line: { style: "solid", fill: index === 2 ? C.ink : C.mist, width: 1 }, shadow: "shadow-sm" });
    text(s, titleValue, { left: left + 22, top: 278, width: 176, height: 45 }, { size: 17, bold: true, color: index === 2 ? C.cyan : C.ink });
    text(s, body, { left: left + 22, top: 336, width: 176, height: 50 }, { size: 11, color: index === 2 ? C.mist : C.muted });
    if (index < blocks.length - 1) shape(s, "rightArrow", { left: left + 222, top: 313, width: 36, height: 28 }, index === 1 ? C.coral : C.mist);
  });
  text(s, "Lazy load", { left: 598, top: 442, width: 220, height: 28 }, { size: 12, bold: true, align: "center", color: C.coral });
  text(s, "PlayCanvas загружается только на станции скамьи. При отказе остаётся рабочая доступная схема.", { left: 478, top: 486, width: 460, height: 60 }, { size: 15, align: "center", color: C.muted });
  pill(s, "React shell 88.05 kB gzip", 174, 584, 270, C.mist, C.ink);
  pill(s, "engine chunk 325.37 kB gzip", 476, 584, 294, C.ink, C.white);
  pill(s, "GLB + animation clips", 802, 584, 236, C.coral, C.white);
  notes(s, [
    "Объяснить границу ответственности. Движок не подменяет продуктовую оболочку.",
    "Выбор PlayCanvas зафиксирован в ADR и привязан к browser-first стеку.",
  ], [
    "PlayCanvas Engine: https://developer.playcanvas.com/user-manual/engine/",
    "Phaser overview: https://phaser.io/oss/docs/phaser/getting-started/what-is-phaser",
    "Godot web export: https://docs.godotengine.org/en/stable/tutorials/export/exporting_for_web.html",
    "ADR: docs/ADR-001-game-engine.md",
  ]);
}

// 7. Game feel
{
  const s = deck.slides.add();
  page(s, 7, "Действие читается до текста", "Game feel");
  const cards = [
    [desktop("03-dumbbells.png"), "Притянуть", "снаряд следует за вводом"],
    [desktop("06-barbell-locked.png"), "Защёлкнуть", "симметрия и замки видимы"],
    [desktop("07b-bench-practice.png"), "Зафиксировать", "3D показывает положение узла"],
  ];
  cards.forEach(([file, label, body], index) => {
    const left = 70 + index * 380;
    image(s, file, { left, top: 174, width: 342, height: 270 }, `${label}: игровая сцена`);
    text(s, label, { left, top: 474, width: 342, height: 34 }, { size: 20, bold: true, color: index === 1 ? C.cyan : C.coral });
    text(s, body, { left, top: 518, width: 342, height: 42 }, { size: 12, color: C.muted });
  });
  shape(s, "roundRect", { left: 70, top: 596, width: 1098, height: 56 }, C.ink, { borderRadius: 18 });
  text(s, "Ошибку объясняют движение, фиксация и состояние сцены. Текст подтверждает правило, а не заменяет его.", { left: 102, top: 613, width: 1034, height: 26 }, { size: 14, bold: true, color: C.white, align: "center" });
  notes(s, [
    "Показать живой drag на гантелях и одно полное движение скамьи.",
    "Reduced motion сохраняет смысл и переводит перемещение в короткие состояния без декоративной инерции.",
  ], ["E2E screenshots: first-set/demo/test-results/"]);
}

// 8. Integration contract
{
  const s = deck.slides.add();
  page(s, 8, "Интеграция не зависит от внутреннего стека DDX", "Host contract");
  const rows = [
    ["type: ready", "игра готова"],
    ["type: progress", "версия и чекпоинт"],
    ["type: completed", "финиш маршрута"],
    ["type: request-training", "выбран следующий формат"],
  ];
  shape(s, "roundRect", { left: 70, top: 176, width: 560, height: 404 }, C.ink, { borderRadius: 22 });
  text(s, "channel: ddx.first-approach", { left: 104, top: 206, width: 490, height: 38 }, { size: 18, bold: true, color: C.cyan });
  rows.forEach(([eventName, meaning], index) => {
    const top = 274 + index * 68;
    text(s, eventName, { left: 104, top, width: 320, height: 26 }, { size: 12, bold: true, color: C.white });
    text(s, meaning, { left: 438, top, width: 156, height: 26 }, { size: 11, color: C.mist, align: "right" });
    shape(s, "line", { left: 104, top: top + 36, width: 490, height: 0 }, "none", { line: { style: "solid", fill: C.ink2, width: 1 } });
  });
  const right = [
    ["Версия состояния", "v2 хранит текущую станцию, действие и результат"],
    ["Возобновление", "reload возвращает к незавершённому шагу"],
    ["Пауза хоста", "embedded режим останавливается и продолжает безопасно"],
    ["Экспорт", "playtest-события скачиваются без backend"],
  ];
  right.forEach(([titleValue, body], index) => {
    const top = 180 + index * 106;
    shape(s, "roundRect", { left: 686, top, width: 480, height: 84 }, C.white, { borderRadius: 16, line: { style: "solid", fill: C.mist, width: 1 } });
    text(s, titleValue, { left: 710, top: top + 15, width: 190, height: 24 }, { size: 14, bold: true, color: index === 2 ? C.coral : C.ink });
    text(s, body, { left: 908, top: top + 14, width: 232, height: 48 }, { size: 10, color: C.muted });
  });
  notes(s, [
    "Контракт намеренно мал и версионирован.",
    "Для пилота достаточно local storage и экспорта. Серверная аналитика является следующим интеграционным шагом, а не вымышленной готовностью.",
  ], [
    "Host bridge: first-set/demo/src/engine/host-bridge.ts",
    "Progress storage: first-set/demo/src/engine/progress-storage.ts",
    "Analytics adapter: first-set/demo/src/engine/analytics.ts",
  ]);
}

// 9. QA
{
  const s = deck.slides.add();
  page(s, 9, "Релиз подтверждён автоматическими проверками", "QA");
  metric(s, "29", "E2E passed", 70, 174, 245, C.green);
  metric(s, "14", "unit passed", 335, 174, 245, C.cyan);
  metric(s, "6", "контрольных ширин", 600, 174, 245, C.coral);
  metric(s, "0", "npm audit", 865, 174, 245, C.green);
  image(s, desktop("09-finish.png"), { left: 70, top: 336, width: 600, height: 290 }, "Финальный экран desktop");
  image(s, touch("09-finish.png"), { left: 714, top: 328, width: 174, height: 310 }, "Финальный экран touch");
  text(s, "Проверено", { left: 930, top: 348, width: 210, height: 30 }, { size: 16, bold: true, color: C.coral });
  text(s, "desktop + touch\n320, 375, 402, 430, 768, 1440 px\nkeyboard, mouse, touch\nreload, persistence, fallback\nstandalone + embedded", { left: 930, top: 398, width: 226, height: 160 }, { size: 13, color: C.ink });
  pill(s, "2 expected skipped", 930, 580, 210, C.mist, C.muted);
  notes(s, [
    "Два skipped относятся к намеренно неприменимым сценариям: мышь и клавиатурный fallback в touch-проекте.",
    "Не утверждать, что desktop эмуляция заменяет реальные iOS и Android устройства.",
  ], [
    "QA: QA.md",
    "Playwright run: 29 passed, 2 skipped on 17.12.2026",
    "Vitest run: 14 passed on 17.12.2026",
    "npm audit: 0 vulnerabilities on 17.12.2026",
  ]);
}

// 10. Playtest
{
  const s = deck.slides.add();
  page(s, 10, "Следующий риск находится не в коде", "Playtest");
  shape(s, "roundRect", { left: 70, top: 168, width: 1098, height: 82 }, C.coral, { borderRadius: 18 });
  text(s, "Результатов пока нет", { left: 98, top: 190, width: 320, height: 36 }, { size: 20, bold: true, color: C.white });
  text(s, "Протокол готов. Выдумывать ответы участников нельзя", { left: 492, top: 193, width: 632, height: 30 }, { size: 14, color: C.white, align: "right" });
  const plan = [
    ["5–10", "новичков или недавно начавших"],
    ["15–20 мин", "игра, наблюдение, интервью"],
    ["3 сигнала", "понимание, уверенность, следующий шаг"],
  ];
  plan.forEach(([value, label], index) => metric(s, value, label, 70 + index * 365, 292, 330, index === 1 ? C.cyan : C.coral));
  text(s, "Go", { left: 70, top: 478, width: 90, height: 28 }, { size: 15, bold: true, color: C.green });
  text(s, "участник без подсказки завершает маршрут и может объяснить правила", { left: 156, top: 478, width: 440, height: 46 }, { size: 13, color: C.ink });
  text(s, "Learn", { left: 630, top: 478, width: 90, height: 28 }, { size: 15, bold: true, color: C.yellow });
  text(s, "правило понято, но действие или переход к расписанию требуют переработки", { left: 720, top: 478, width: 440, height: 46 }, { size: 13, color: C.ink });
  text(s, "No go", { left: 70, top: 558, width: 90, height: 28 }, { size: 15, bold: true, color: C.red });
  text(s, "игра повышает тревогу, закрепляет ошибку или не влияет на готовность к следующему действию", { left: 156, top: 558, width: 1000, height: 46 }, { size: 13, color: C.ink });
  notes(s, [
    "Главный незакрытый риск продуктовый, а не технический.",
    "Записывать наблюдения отдельно от интерпретаций и хранить анонимизированный экспорт событий.",
  ], ["Playtest protocol: docs/PLAYTEST.md"]);
}

// 11. Demo and ask
{
  const s = deck.slides.add();
  s.background.fill = C.ink;
  shape(s, "rect", { left: 0, top: 0, width: 18, height: 720 }, C.coral);
  text(s, "Готово к демо\nБез выдуманных выводов", { left: 70, top: 70, width: 820, height: 130 }, { size: 36, bold: true, color: C.white, name: "Title" });
  text(s, "Следующий шаг", { left: 70, top: 238, width: 220, height: 30 }, { size: 13, bold: true, color: C.cyan });
  text(s, "Провести пилот на 5–10 участниках DDX, проверить реальное устройство и связать complete + cta с продуктовой аналитикой", { left: 70, top: 284, width: 780, height: 100 }, { size: 23, bold: true, color: C.white });
  const links = [
    ["LIVE", "spicerrr.github.io/ddx-first-approach/", C.coral],
    ["FIGMA", "figma.com/design/bAr48HsaTbmuNRJ9mk9HiB", C.cyan],
    ["REPO", "github.com/spicerrr/ddx-first-approach", C.green],
  ];
  links.forEach(([label, value, fill], index) => {
    const top = 448 + index * 62;
    pill(s, label, 70, top, 92, fill, C.ink);
    const box = text(s, value, { left: 184, top: top + 7, width: 670, height: 26 }, { size: 12, color: C.mist });
    box.text.get(value).link = { uri: `https://${value}`, isExternal: true };
  });
  shape(s, "roundRect", { left: 930, top: 130, width: 244, height: 244 }, C.white, { borderRadius: 28 });
  text(s, "DEMO", { left: 950, top: 176, width: 204, height: 46 }, { size: 28, bold: true, align: "center", color: C.ink });
  text(s, "embedded\nstandalone\ndesktop\ntouch", { left: 950, top: 246, width: 204, height: 110 }, { size: 15, bold: true, align: "center", color: C.coral });
  text(s, "Спасибо", { left: 930, top: 520, width: 244, height: 52 }, { size: 30, bold: true, align: "center", color: C.cyan });
  text(s, "11", { left: 1110, top: 657, width: 64, height: 24 }, { size: 10, bold: true, align: "right", color: C.muted });
  notes(s, [
    "Завершить коротким живым сценарием: вход, одна игровая механика, reload, standalone.",
    "Запросить согласование пилота и критериев продуктовой аналитики.",
  ], [
    "Live: https://spicerrr.github.io/ddx-first-approach/",
    "Figma: https://www.figma.com/design/bAr48HsaTbmuNRJ9mk9HiB",
    "Repository: https://github.com/spicerrr/ddx-first-approach",
  ]);
}

for (const [index, slide] of deck.slides.items.entries()) {
  const png = await deck.export({ slide, format: "png", scale: 1 });
  await fs.writeFile(path.join(BUILD_DIR, `slide-${String(index + 1).padStart(2, "0")}.png`), new Uint8Array(await png.arrayBuffer()));
}
const montage = await deck.export({ format: "webp", montage: true, scale: 0.5 });
await fs.writeFile(path.join(BUILD_DIR, "montage.webp"), new Uint8Array(await montage.arrayBuffer()));

const candidatePath = path.join(BUILD_DIR, "candidate.pptx");
await (await PresentationFile.exportPptx(deck)).save(candidatePath);

const { finalizePresentation } = await import(pathToFileURL(path.join(SKILL_DIR, "container_tools/artifact_tool_utils.mjs")).href);
const result = await finalizePresentation({
  workspaceDir: ROOT,
  candidatePath,
  finalPath: FINAL_PPTX,
  pythonExecutable: RUNTIME_PYTHON,
  integrityValidatorPath: path.join(SKILL_DIR, "container_tools/inspect_presentation_package_integrity.py"),
  layoutValidatorPath: path.join(SKILL_DIR, "container_tools/inspect_presentation_layout_geometry.py"),
  layoutArgs: [
    "--expected-slide-size-emu", "12192000,6858000",
    "--validate-bullet-geometry",
    "--require-uniform-font-family",
    "--validate-heading-punctuation",
    "--cover-role", "cover",
    "--folio-mode", "actual_unpadded",
  ],
  requestedContentSlideCount: 10,
  requiredNativeTableOwnerSlides: [],
  requiredNativeChartOwnerSlides: [],
  fontPolicy: { basis: "design", families: [FONT] },
  verifyArtifactToolImport: true,
  receiptPath: path.join(BUILD_DIR, "validation-v4.json"),
});

console.log(JSON.stringify({ finalPath: FINAL_PPTX, slideCount: deck.slides.items.length, validation: result }, null, 2));
