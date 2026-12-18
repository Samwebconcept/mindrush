import { expect, test } from "@playwright/test";

test("plays a complete Logic Rush practice run", async ({ page }) => {
  await page.goto("/");

  await expect(page).toHaveTitle(/MINDRUSH/);
  await expect(
    page.getByRole("heading", { name: "Choose a challenge" }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Play Logic Rush" }).click();

  for (let round = 1; round <= 5; round += 1) {
    await expect(
      page.getByRole("progressbar", { name: `Round ${round} of 5` }),
    ).toBeVisible();
    await page
      .getByRole("group", { name: "Answer options" })
      .getByRole("button")
      .first()
      .click();
  }

  await expect(
    page.getByRole("heading", {
      name: /Brilliant run|Nice thinking|Keep sharpening/,
    }),
  ).toBeVisible();
  await expect(page.getByText("YOUR PRACTICE SCORE")).toBeVisible();
});

test("reveals Memory Flash answer options after the sequence", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Play Memory Flash" }).click();

  await expect(page.getByText("MEMORIZE", { exact: true })).toBeVisible();
  await expect(page.getByRole("group", { name: "Answer options" })).toHaveCount(
    0,
  );
  await expect(page.getByRole("group", { name: "Answer options" })).toBeVisible(
    { timeout: 5_000 },
  );
});

test("starts a Math Attack round", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Play Math Attack" }).click();

  await expect(
    page.getByRole("heading", { name: "Math Attack" }),
  ).toBeVisible();
  await expect(
    page.getByRole("group", { name: "Answer options" }).getByRole("button"),
  ).toHaveCount(4);
});
