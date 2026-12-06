import { expect, test, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";

async function login(page: Page, email: string, password: string) {
  await page.goto("/admin/login");
  await expect(page.getByRole("link", { name: "bookloop home" }).locator(".wordmark-icon")).toHaveText("b.");
  await expect(page.getByRole("button", { name: "Sign in" })).toHaveClass(/\bprimary-link\b/);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
}

test("a seeded profile is publicly readable", async ({ page }) => {
  const response = await page.goto("/bookstores/singapore/sg-paper-garden");
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Paper Garden");
  await expect(page.getByRole("link", { name: "bookloop home" }).locator(".wordmark-icon")).toHaveText("b.");
  await expect(page.getByRole("contentinfo")).toContainText("Made for people who say “just one more book.”");
});

test("the legacy About and Events URLs still resolve", async ({ request }) => {
  for (const path of ["/about.html", "/events.html"]) {
    expect((await request.get(path)).status()).toBe(200);
  }
});

test("the directory filters by city and search even when map tiles fail", async ({ page }) => {
  await page.route(/https:\/\/[^/]*tile\.openstreetmap\.org\//, route => route.abort());
  await page.goto("/bookstores?city=chicago");
  await expect(page.getByRole("button", { name: /Softcover Social/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /The Paper Garden/ })).toHaveCount(0);
  await page.getByRole("searchbox", { name: "Search bookstores" }).fill("North Star");
  await expect(page.getByRole("button", { name: /North Star Books/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /Softcover Social/ })).toHaveCount(0);
});

test("city cards and bookstore buttons keep the original map interaction", async ({ page }) => {
  await page.route(/https:\/\/[^/]*tile\.openstreetmap\.org\//, route => route.abort());
  await page.goto("/bookstores");
  await expect(page.locator(".hero-book-illustration")).toBeVisible();
  const cities = page.getByRole("group", { name: "Pilot cities" });
  await expect(cities.getByRole("button")).toHaveCount(3);
  await cities.getByRole("button", { name: /Chicago/ }).click();
  await page.getByRole("button", { name: /Softcover Social/ }).click();
  await expect(page.locator(".leaflet-popup")).toContainText("Softcover Social");
  await expect(page.locator(".bookshop-pin-selected")).toHaveAttribute("title", "Softcover Social (sample)");
  await expect(page.getByRole("link", { name: "View bookstore profile" })).toHaveAttribute("href", "/bookstores/chicago/chi-softcover");
  await expect(page.getByRole("link", { name: "View bookstore profile" })).toHaveClass(/\bprimary-link\b/);
  await page.getByRole("button", { name: /Local authors/ }).click();
  await expect(page.getByRole("button", { name: "Remove Local authors filter" })).toBeVisible();
});

test("an authenticated non-admin cannot access editing", async ({ page }) => {
  await login(page, "reader@bookloop.test", "Bookloop-local-reader-123!");
  await expect(page.getByText("This account does not have admin access.")).toBeVisible();
  await page.goto("/admin/bookstores/new");
  await expect(page).toHaveURL(/\/admin\/login(?:\?|$)/);
});

test("an admin can preview, publish, and archive a bookstore", async ({ page, browser, baseURL }) => {
  const slug = "e2e-" + randomUUID();
  const name = "Bookloop Test " + slug.slice(-8);
  const path = "/bookstores/singapore/" + slug;
  const anonymous = await browser.newContext({ baseURL });
  const visitor = await anonymous.newPage();

  try {
    await login(page, "admin@bookloop.test", "Bookloop-local-admin-123!");
    await page.getByRole("link", { name: "New bookstore" }).click();
    await page.getByLabel("Name", { exact: true }).fill(name);
    await page.getByLabel("City", { exact: true }).selectOption({ label: "Singapore" });
    await page.getByLabel("Slug").fill(slug);
    await page.getByLabel("Address", { exact: true }).fill("1 Test Lane");
    await page.getByLabel("Latitude").fill("1.29");
    await page.getByLabel("Longitude").fill("103.85");
    await page.getByRole("button", { name: "Create draft" }).click();
    await expect(page).toHaveURL(/\/admin\/bookstores\/(?!new$)[\w-]+/);
    const editPath = page.url();
    expect((await visitor.goto(path))?.status()).toBe(404);

    const previewPath = await page.getByRole("link", { name: "Preview profile" }).getAttribute("href");
    expect(previewPath).toBeTruthy();
    await page.goto(previewPath!);
    await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();

    await page.goto(editPath);
    await page.getByRole("button", { name: "Publish", exact: true }).click();
    await expect(async () => {
      expect((await visitor.goto(path))?.status()).toBe(200);
      await expect(visitor.getByRole("heading", { name, exact: true })).toBeVisible();
    }).toPass({ timeout: 10_000 });
    await visitor.goto(`/bookstores?city=singapore&q=${encodeURIComponent(name)}`);
    await visitor.getByRole("button", { name: new RegExp(name) }).click();
    await expect(visitor.getByRole("link", { name: "View bookstore profile" })).toHaveAttribute("href", path);

    await page.getByRole("button", { name: "Archive", exact: true }).click();
    await expect(async () => {
      expect((await visitor.goto(path))?.status()).toBe(404);
    }).toPass({ timeout: 10_000 });
  } finally {
    await anonymous.close();
  }
});
