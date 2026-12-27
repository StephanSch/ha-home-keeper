/**
 * Screenshot capture for the fix that returns to the dashboard after the card opens
 * an appliance, and for the Settings docs link. Not part of the e2e suite (the
 * filename is not *.spec.ts). Run with:
 *   SHOT_DIR=../../docs/images npx playwright test --config=screenshots-card-back.config.ts
 *
 * The pair shows the panel that a card device chip opens, then the dashboard that the
 * panel's Back button returns to. The Settings shots show the docs link at the end of
 * the Settings rail and of the phone index.
 */
import { expect, test } from '@playwright/test';
import { ASSET, TASK } from './fixture-ids';
import { openCardDashboard } from './tests/helpers';
import { docShot } from './shots';
import { PHONE } from './viewports';

const DASHBOARD = '/home-keeper-e2e/card';

test('capture Back to the dashboard after the card opens an appliance', async ({ page }) => {
  const shot = async (mobile: boolean) => {
    const card = await openCardDashboard(page);
    const chip = card.locator(`.hk-row[data-task-id="${TASK.anode}"] .hk-device-chip`);
    await expect(chip).toBeVisible();
    await chip.click();
    const panel = page.locator('home-keeper-panel').first();
    await expect(panel.locator('#back-btn')).toBeVisible({ timeout: 45_000 });
    await expect(page).toHaveURL(new RegExp(`/home-keeper/appliances/${ASSET.waterHeater}$`));
    await page.waitForTimeout(400);
    await docShot(page, mobile ? 'card-back-appliance-mobile' : 'card-back-appliance');
    await panel.locator('#back-btn').click();
    await expect(page).toHaveURL(new RegExp(`${DASHBOARD}$`));
    await expect(card.locator('.hk-row').first()).toBeVisible();
    await page.waitForTimeout(400);
    await docShot(page, mobile ? 'card-back-dashboard-mobile' : 'card-back-dashboard');
  };
  await shot(false);
  await page.setViewportSize(PHONE);
  await shot(true);
});

test('capture the Settings docs link', async ({ page }) => {
  const shot = async (mobile: boolean) => {
    await page.goto('/home-keeper/settings', { waitUntil: 'domcontentloaded' });
    const panel = page.locator('home-keeper-panel').first();
    const foot = panel.locator('.hk-rail-foot:visible').first();
    await expect(foot).toBeVisible({ timeout: 45_000 });
    await expect(foot.locator('a')).toHaveAttribute(
      'href',
      'https://prestomation.github.io/ha-home-keeper/docs/intro',
    );
    await foot.scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    await docShot(page, mobile ? 'settings-docs-link-mobile' : 'settings-docs-link');
  };
  await shot(false);
  await page.setViewportSize(PHONE);
  await shot(true);
});
