import { expect, test } from "@playwright/test";
import { activate, begin, dragProp, openRoute, placements, prop } from "./controls";

test("standalone-вход открывает тот же игровой маршрут", async ({ page, isMobile }) => {
  await page.goto("game/");
  await expect(page.getByRole("heading", { name: /Освой зал/ })).toBeVisible();
  await expect(page.locator(".app")).toHaveAttribute("data-view", "intro");
  await activate(page, "Открыть маршрут", isMobile);
  await expect(page.getByRole("heading", { name: "Маршрут" })).toBeVisible();
  await activate(page, "Зона: Гантели", isMobile);
  await activate(page, "Начать станцию", isMobile);
  await expect(page.locator(".app")).toHaveAttribute("data-station", "DUMBBELLS");
});

test("незавершённое действие восстанавливается после перезагрузки", async ({ page, isMobile }) => {
  await page.goto("");
  await begin(page, isMobile);
  await dragProp(page, placements.dumbbells[0], isMobile);
  await expect(prop(page, "DB_8_A")).toHaveAttribute("data-location", "RACK_8");
  await page.reload();
  await openRoute(page, isMobile);
  await activate(page, "К станции", isMobile);
  await expect(prop(page, "DB_8_A")).toHaveAttribute("data-location", "RACK_8");
});

test("host bridge ставит embedded-игру на паузу и возобновляет её", async ({ page }) => {
  await page.goto("");
  const command = (type: "pause" | "resume", id: string) => page.evaluate(({ type, id }) => {
    window.postMessage({
      channel: "ddx.first-approach", version: "1.0", direction: "host-to-game", type, id,
    }, "*");
  }, { type, id });
  await command("pause", "test-pause");
  await expect(page.locator(".app")).toHaveAttribute("data-host-paused", "true");
  await expect(page.getByText("Игра на паузе")).toBeVisible();
  await command("resume", "test-resume");
  await expect(page.locator(".app")).not.toHaveAttribute("data-host-paused", "true");
});
