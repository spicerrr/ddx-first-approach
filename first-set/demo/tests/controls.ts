import { expect, type Page } from "@playwright/test";

export const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
export const prop = (page: Page, id: string) => page.locator('[data-scene-item="' + id + '"]');
export const dropTarget = (page: Page, id: string) => page.locator('[data-scene-target="' + id + '"]');

export const placements = {
  dumbbells: [
    ["DB_8_A", "RACK_8"], ["DB_8_B", "RACK_8"],
    ["DB_12_A", "RACK_12"], ["DB_12_B", "RACK_12"],
    ["DB_16_A", "RACK_16"], ["DB_16_B", "RACK_16"],
  ],
  barbell: [
    ["DISK_20_A", "LEFT"], ["DISK_20_B", "RIGHT"],
    ["DISK_10_A", "LEFT"], ["DISK_10_B", "RIGHT"],
    ["LOCK_A", "LEFT"], ["LOCK_B", "RIGHT"],
  ],
  inventory: [
    ["MAT_1", "MATS"], ["BAND_1", "BANDS"], ["BLOCK_1", "BLOCKS"], ["ROLLER_1", "ROLLERS"],
    ["MAT_2", "MATS"], ["BAND_2", "BANDS"], ["BLOCK_2", "BLOCKS"], ["ROLLER_2", "ROLLERS"],
    ["PLATE_5", "PLATES_5"], ["PLATE_10", "PLATES_10"], ["PLATE_15", "PLATES_15"],
    ["PLATE_20", "PLATES_20"], ["PLATE_25", "PLATES_25"],
  ],
} as const;

export async function activate(page: Page, name: string, touch = false) {
  const control = button(page, name);
  if (touch) await control.tap();
  else await control.click();
}

export async function openRoute(page: Page, touch = false) {
  await activate(page, "Точка старта", touch);
  await activate(page, "Открыть маршрут", touch);
}

export async function begin(page: Page, touch = false) {
  await openRoute(page, touch);
  await activate(page, "Зона: Гантели", touch);
  await activate(page, "Начать станцию", touch);
}

export async function enterInventory(page: Page, touch = false, rng?: number) {
  if (rng !== undefined) {
    await page.evaluate((value) => {
      const original = Math.random;
      Math.random = () => value;
      window.addEventListener("first-approach-analytics", () => { Math.random = original; }, { once: true });
    }, rng);
  }
  await activate(page, "К станции", touch);
}

export async function looseInventory(page: Page) {
  const ids = await page.locator('.storage-floor [data-location="FLOOR"]').evaluateAll(
    (items) => items.map((item) => item.getAttribute("data-scene-item")),
  );
  return placements.inventory.filter(([id]) => ids.includes(id));
}

export async function keyboardPlace(page: Page, [item, target]: readonly [string, string]) {
  await prop(page, item).press("Space");
  await dropTarget(page, target).press("Space");
}

async function enginePoint(locator: ReturnType<typeof prop>) {
  await locator.scrollIntoViewIfNeeded();
  return locator.evaluate((node) => {
    const box = node.getBoundingClientRect();
    for (const py of [.5, .42, .56, .66, .34, .22, .78]) {
      for (const px of [.5, .64, .35, .79, .23, .89, .11, .95, .05]) {
        const x = box.left + box.width * px, y = box.top + box.height * py;
        if (document.elementFromPoint(x, y)?.matches("canvas.playcanvas-spatial-canvas")) return { x, y };
      }
    }
    return null;
  });
}

async function tapPoint(page: Page, point: { x: number; y: number }, touch: boolean) {
  if (touch) {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [point] });
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await cdp.detach();
    return;
  }
  await page.mouse.click(point.x, point.y);
}

export async function tapEngineProp(page: Page, item: string, touch = false) {
  const source = prop(page, item);
  const field = source.locator("xpath=ancestor::*[contains(@class,'playcanvas-spatial')]");
  await expect(field).toHaveAttribute("data-engine-status", "ready", { timeout: 15_000 });
  const point = await enginePoint(source);
  expect(point, item + " можно выбрать на сцене").not.toBeNull();
  await tapPoint(page, point!, touch);
}

export async function tapEngineTarget(page: Page, target: string, touch = false) {
  const receiver = dropTarget(page, target);
  const field = receiver.locator("xpath=ancestor::*[contains(@class,'playcanvas-spatial')]");
  await expect(field).toHaveAttribute("data-engine-status", "ready", { timeout: 15_000 });
  const beforeDropSequence = await field.getAttribute("data-engine-drop-seq");
  const beforeMotionSequence = await field.getAttribute("data-engine-motion-seq");
  const rect = (await receiver.boundingBox())!;
  await tapPoint(page, { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 }, touch);
  await expect(field).not.toHaveAttribute("data-engine-drop-seq", beforeDropSequence ?? "0");
  await expect(field).not.toHaveAttribute("data-engine-motion-seq", beforeMotionSequence ?? "0");
  const engineDrop = await field.getAttribute("data-engine-last-drop");
  if (!engineDrop) throw new Error(target + " не создал engine drop event");
  const engineDropResult = JSON.parse(engineDrop) as { target: string | null };
  expect(engineDropResult.target).toBe(target);
}

export async function dragProp(page: Page, [item, target]: readonly [string, string], touch = false) {
  const source = prop(page, item);
  const receiver = dropTarget(page, target);
  const field = source.locator("xpath=ancestor::*[contains(@class,'playcanvas-spatial')]");
  await expect(field).toHaveAttribute("data-engine-status", "ready", { timeout: 15_000 });
  await expect(field).toHaveAttribute("data-engine-motion", "0", { timeout: 15_000 });
  const beforeDropSequence = await field.getAttribute("data-engine-drop-seq");
  const expectedEngineItem = await source.getAttribute("data-engine-drag-id") ?? item;
  await receiver.scrollIntoViewIfNeeded();
  const from = await enginePoint(source);
  expect(from, item + " можно взять со сцены").not.toBeNull();
  const rect = (await receiver.boundingBox())!;
  const to = { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
  if (touch) {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [from!] });
    for (let step = 1; step <= 6; step++) {
      const x = from!.x + (to.x - from!.x) * step / 6;
      const y = from!.y + (to.y - from!.y) * step / 6;
      await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y }] });
    }
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await cdp.detach();
  } else {
    await page.mouse.move(from!.x, from!.y);
    await page.mouse.down();
    await page.mouse.move(to.x, to.y, { steps: 6 });
    await page.mouse.up();
  }
  await expect(field).not.toHaveAttribute("data-engine-drop-seq", beforeDropSequence ?? "0");
  const engineDrop = await field.getAttribute("data-engine-last-drop");
  if (!engineDrop) throw new Error(item + " не создал engine drop event");
  const engineDropResult = JSON.parse(engineDrop) as { item: string; target: string | null; percent: [number, number] };
  expect(engineDropResult.item, `PlayCanvas picked ${engineDropResult.item} instead of ${expectedEngineItem}`).toBe(expectedEngineItem);
  expect(engineDropResult.target, `PlayCanvas drop ${item} at ${engineDropResult.percent.join(",")}`).toBe(target);
}

export async function noOverflow(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
}

export async function openBench(page: Page) {
  // Cold-loading the PlayCanvas chunk can exceed the default 5 s assertion window
  // when the suite runs several GPU-backed browsers in parallel.
  await expect(page.locator(".bench-view")).toHaveAttribute("data-model", "ready", { timeout: 15_000 });
}

export async function keyboardBench(page: Page, notches = 1) {
  const view = page.locator(".bench-view");
  await expect(view).toBeFocused();
  await page.keyboard.down("Space");
  await expect(view).toHaveAttribute("data-unlocked", "true");
  for (let index = 0; index < notches; index++) await page.keyboard.press("ArrowUp");
  await page.keyboard.up("Space");
  await expect(view).not.toHaveAttribute("data-unlocked", "true");
}

export async function adjustBenchWithMouse(page: Page, notches: number) {
  const view = page.locator(".bench-view");
  const latch = view.locator('[data-bench-control="latch"]');
  const cushion = view.locator('[data-bench-control="cushion"]');
  await latch.scrollIntoViewIfNeeded();
  const box = (await latch.boundingBox())!;
  const angle = (control: typeof latch) => control.evaluate((element) => parseFloat(element.style.getPropertyValue("--gesture-angle")));
  const direction = await angle(latch);
  const x = box.x + box.width / 2, y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  const held = { x: x + Math.cos(direction) * 24, y: y + Math.sin(direction) * 24 };
  await page.mouse.move(held.x, held.y, { steps: 8 });
  await expect(view).toHaveAttribute("data-unlocked", "true");
  const travel = notches * 29;
  const tilt = await angle(cushion);
  await page.mouse.move(held.x + Math.cos(tilt) * travel, held.y + Math.sin(tilt) * travel, { steps: 8 });
  await page.mouse.up();
  await expect(view).not.toHaveAttribute("data-unlocked", "true");
}

type Finger = { x: number; y: number; id: number };

export async function adjustBench(page: Page, touch: boolean, held: boolean, distance = 61) {
  const view = page.locator(".bench-view");
  await expect(view).toHaveAttribute("data-model", "ready");
  async function mark(control: "latch" | "cushion", id: number, span: number) {
    const target = view.locator('[data-bench-control="' + control + '"]');
    await target.scrollIntoViewIfNeeded();
    await expect(target).toBeVisible();
    const box = (await target.boundingBox())!;
    const angle = await target.evaluate((node) => parseFloat(node.style.getPropertyValue("--gesture-angle")));
    expect(Number.isFinite(angle)).toBe(true);
    return {
      start: { x: box.x + box.width / 2, y: box.y + box.height / 2, id },
      offset: { x: Math.cos(angle) * span, y: Math.sin(angle) * span },
    };
  }

  if (touch) {
    const cdp = await page.context().newCDPSession(page);
    const fingers: Finger[] = [];
    async function drag(control: "latch" | "cushion", id: number, span: number) {
      const { start, offset } = await mark(control, id, span);
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [...fingers, start] });
      let end = start;
      for (let index = 1; index <= 6; index++) {
        end = { id, x: start.x + offset.x * index / 6, y: start.y + offset.y * index / 6 };
        await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [...fingers, end] });
      }
      fingers.push(end);
    }
    try {
      if (held) {
        await drag("latch", 1, 31);
        await expect(view).toHaveAttribute("data-unlocked", "true");
      }
      await drag("cushion", 2, distance);
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    } finally {
      await cdp.detach();
    }
  } else {
    const { start, offset } = await mark("cushion", 2, distance);
    if (held) {
      await view.focus();
      await page.keyboard.down("Space");
      await expect(view).toHaveAttribute("data-unlocked", "true");
    }
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(start.x + offset.x, start.y + offset.y, { steps: 8 });
    await page.mouse.up();
    if (held) await page.keyboard.up("Space");
  }
}
