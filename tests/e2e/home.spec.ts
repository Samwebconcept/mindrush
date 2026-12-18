import { expect, test } from "@playwright/test";

test("plays a complete Logic Rush practice run", async ({ page }) => {
  await page.goto("/");

  await expect(page).toHaveTitle(/MINDRUSH/);
  await expect(
    page.getByRole("heading", { name: "Choose a challenge" }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Play Logic Rush" }).click();
  await page.getByRole("button", { name: /Start challenge/ }).click();

  for (let round = 1; round <= 5; round += 1) {
    await expect(
      page.getByRole("progressbar", { name: `Round ${round} of 5` }),
    ).toBeVisible();
    await page
      .getByRole("group", { name: "Answer options" })
      .getByRole("button")
      .first()
      .click();
    await page.getByRole("button", { name: /Next round|See results/ }).click();
  }

  await expect(
    page.getByRole("heading", {
      name: /Brilliant run|Nice thinking|Keep sharpening/,
    }),
  ).toBeVisible();
  await expect(page.getByText("YOUR PRACTICE SCORE")).toBeVisible();
  await expect(page.getByText(/\+\d+ XP/)).toBeVisible();
  const savedProgress = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("mindrush:progress:v1") ?? "null"),
  );
  expect(savedProgress.gamesPlayed).toBe(1);
});

test("plays a complete Memory Flash practice run", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Play Memory Flash" }).click();
  await page.getByRole("button", { name: /Start challenge/ }).click();

  await expect(page.getByText("MEMORIZE", { exact: true })).toBeVisible();
  await expect(page.getByRole("group", { name: "Answer options" })).toHaveCount(
    0,
  );
  await expect(page.getByRole("group", { name: "Answer options" })).toBeVisible(
    { timeout: 5_000 },
  );

  for (let round = 1; round <= 5; round += 1) {
    await page
      .getByRole("group", { name: "Answer options" })
      .getByRole("button")
      .first()
      .click();
    await page.getByRole("button", { name: /Next round|See results/ }).click();
    if (round < 5) {
      await expect(page.getByText("MEMORIZE", { exact: true })).toBeVisible({
        timeout: 5_000,
      });
      await expect(
        page.getByRole("group", { name: "Answer options" }),
      ).toBeVisible({ timeout: 5_000 });
    }
  }
  await expect(page.getByText("YOUR PRACTICE SCORE")).toBeVisible();
  await expect(page.getByText(/\+\d+ XP/)).toBeVisible();
});

test("plays a complete Math Attack practice run", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Play Math Attack" }).click();
  await page.getByRole("button", { name: /Start challenge/ }).click();

  await expect(
    page.getByRole("heading", { name: "Math Attack" }),
  ).toBeVisible();
  await expect(
    page.getByRole("group", { name: "Answer options" }).getByRole("button"),
  ).toHaveCount(4);
  for (let round = 1; round <= 5; round += 1) {
    await page
      .getByRole("group", { name: "Answer options" })
      .getByRole("button")
      .first()
      .click();
    await page.getByRole("button", { name: /Next round|See results/ }).click();
  }
  await expect(page.getByText("YOUR PRACTICE SCORE")).toBeVisible();
  await expect(page.getByText(/\+\d+ XP/)).toBeVisible();
});

test("offers the UTC Daily Five challenge", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Play today’s set/ }).click();

  await expect(page.getByRole("heading", { name: "Daily Five" })).toBeVisible();
  await expect(
    page.getByText(/same for everyone and changes at 00:00 UTC/),
  ).toBeVisible();
});

test("supports pause, resume, and confirmed exit", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Play Math Attack" }).click();
  await page.getByRole("button", { name: /Start challenge/ }).click();
  await page.getByRole("button", { name: "Pause" }).click();

  await expect(page.getByRole("dialog", { name: "Game paused" })).toBeVisible();
  await page
    .getByRole("dialog", { name: "Game paused" })
    .getByRole("button", { name: "Exit run" })
    .click();
  await expect(
    page.getByRole("alertdialog", { name: "Your score will be lost" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Keep playing" }).click();
  await page.getByRole("button", { name: "Resume game" }).click();
  await expect(
    page.getByRole("heading", { name: "Math Attack" }),
  ).toBeVisible();
});

test("keeps the game layout within a narrow mobile viewport", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/");

  const pageWidth = await page.evaluate(
    () => document.documentElement.scrollWidth,
  );
  expect(pageWidth).toBeLessThanOrEqual(360);
  await expect(
    page.getByRole("button", { name: "Play Logic Rush" }),
  ).toBeVisible();
});
