import { expect, test } from "@playwright/test";

test("shows the MINDRUSH introduction", async ({ page }) => {
  await page.goto("/");

  await expect(page).toHaveTitle(/MINDRUSH/);
  await expect(
    page.getByRole("heading", {
      name: /Think fast\. Solve smart\. Beat everyone\./,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Explore the vision" }),
  ).toHaveAttribute("href", "#modes");
});
