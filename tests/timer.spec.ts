import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import {
  defaultTimer,
  describeDuration,
  formatTime,
  nextDeadline,
  parseTimerSettings,
} from "../src/timer";

// Record when each tone is scheduled, and whether audio was able to play it.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const tones: string[] = [];
    Object.assign(window, { tones });
    const start = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (when) {
      tones.push(this.context.state);
      return start.call(this, when);
    };
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Timer", exact: true }).click();
});

const tones = (page: Page) =>
  page.evaluate(() => (window as unknown as { tones: string[] }).tones);
async function setLength(page: Page, minutes: string, seconds: string) {
  await page.getByLabel("Minutes").fill(minutes);
  await page.getByLabel("Seconds").fill(seconds);
  await page.getByLabel("Seconds").blur();
}

test("a timer sounds once at the configured time, then can start again", async ({
  page,
}) => {
  await setLength(page, "0", "2");
  const started = Date.now();
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.getByText("Sounding once after 2 sec")).toBeVisible();
  await expect(page.getByLabel("Minutes")).toBeDisabled();
  expect(await tones(page)).toEqual([]);
  await expect(page.getByText("Time’s up", { exact: true })).toBeVisible();
  expect(Date.now() - started).toBeGreaterThanOrEqual(1900);
  // Three chimes of two notes each.
  await expect.poll(() => tones(page)).toEqual(Array(6).fill("running"));
  await expect(page.getByRole("button", { name: "Start again" })).toBeVisible();
  await page.getByRole("button", { name: "Reset" }).click();
  await expect(page.getByRole("timer")).toHaveText("00:02");
});

test("repeat keeps sounding while another page is open, until reset", async ({
  page,
}) => {
  await setLength(page, "0", "1");
  await page.getByLabel("Repeat").check();
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await page.getByRole("button", { name: /^My matrix/ }).click();
  await expect
    .poll(async () => (await tones(page)).length)
    .toBeGreaterThanOrEqual(4);
  await page.getByRole("button", { name: /^Timer \(.* left\)/ }).click();
  await expect(page.getByText(/\d+ alerts so far/)).toBeVisible();
  await page.getByRole("button", { name: "Reset" }).click();
  const count = (await tones(page)).length;
  await page.waitForTimeout(1500);
  expect((await tones(page)).length).toBe(count);
});

test("finishing on another page shows a notification", async ({ page }) => {
  await setLength(page, "0", "1");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await page.getByRole("button", { name: /^Calendar/ }).click();
  await expect(
    page.getByText("Time’s up. Your 1 sec timer is done."),
  ).toBeVisible();
});

test("pause holds the remaining time and resume finishes it", async ({
  page,
}) => {
  await setLength(page, "0", "3");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.getByRole("timer")).toHaveText("00:02");
  await page.getByRole("button", { name: "Pause" }).click();
  await page.waitForTimeout(2500);
  await expect(page.getByRole("timer")).toHaveText("00:02");
  expect(await tones(page)).toEqual([]);
  await page.getByRole("button", { name: "Resume" }).click();
  await expect(page.getByText("Time’s up", { exact: true })).toBeVisible();
});

test("length is validated and tidied, and settings survive a reload", async ({
  page,
}) => {
  const start = page.getByRole("button", { name: "Start", exact: true });
  await setLength(page, "0", "0");
  await expect(start).toBeDisabled();
  await setLength(page, "1441", "0");
  await expect(start).toBeDisabled();
  await setLength(page, "0", "90");
  await expect(page.getByLabel("Minutes")).toHaveValue("1");
  await expect(page.getByLabel("Seconds")).toHaveValue("30");
  await page.getByLabel("Sound", { exact: true }).selectOption("bell");
  await page.getByLabel("Volume").fill("40");
  await page.getByRole("button", { name: "Test sound" }).click();
  await expect.poll(() => tones(page)).toEqual(Array(3).fill("running"));
  await page.reload();
  await page.getByRole("button", { name: "Timer", exact: true }).click();
  await expect(page.getByRole("timer")).toHaveText("01:30");
  await expect(page.getByLabel("Sound", { exact: true })).toHaveValue("bell");
  await expect(page.getByLabel("Volume")).toHaveValue("40");
});

test("timer is accessible and fits a narrow phone", async ({ page }) => {
  for (const viewport of [
    { width: 1440, height: 1000 },
    { width: 320, height: 740 },
  ]) {
    await page.setViewportSize(viewport);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    expect(results.violations).toEqual([]);
  }
});

test("timer helpers format, recover bad settings, and skip missed intervals", () => {
  expect(formatTime(65)).toBe("01:05");
  expect(formatTime(86400)).toBe("24:00:00");
  expect(describeDuration(90)).toBe("1 min 30 sec");
  expect(nextDeadline(1000, 1000, 1000)).toBe(2000);
  expect(nextDeadline(1000, 1000, 5400)).toBe(6000);
  expect(parseTimerSettings("{broken")).toEqual(defaultTimer);
  expect(parseTimerSettings('{"duration":-5,"volume":"loud"}')).toEqual(
    defaultTimer,
  );
});
