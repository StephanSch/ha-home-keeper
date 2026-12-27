/**
 * Screenshot capture for the card option Open task on tap. Not part of the e2e suite
 * (the filename is not *.spec.ts). Run with:
 *   SHOT_DIR=../../docs/images npx playwright test --config=screenshots-card-row-tap.config.ts
 *
 * The editor shots show the new switch. The task shots show the task page that a tap
 * on a card row opens, at desktop and phone width.
 */
import { expect, test, type Page } from '@playwright/test';
import { TASK } from './fixture-ids';
import { openCardDashboard } from './tests/helpers';
import { docShot } from './shots';
import { PHONE } from './viewports';

const DASHBOARD = '/home-keeper-e2e/card';

/** Mount the real card editor over the dashboard, scrolled to the new switch. */
async function showEditor(page: Page): Promise<void> {
  await page.goto(DASHBOARD, { waitUntil: 'domcontentloaded' });
  await expect(page.locator('home-keeper-card').first()).toBeVisible({ timeout: 45_000 });
  await page.evaluate(() => {
    const hass = (document.querySelector('home-assistant') as unknown as { hass: unknown }).hass;
    const ed = document.createElement('home-keeper-card-editor') as HTMLElement & {
      setConfig: (c: unknown) => void;
      hass: unknown;
    };
    ed.id = 'hk-shot-editor';
    ed.style.cssText =
      'position:fixed;left:0;top:0;width:100%;max-width:520px;height:100vh;overflow:auto;z-index:99999;background:var(--card-background-color,#fff)';
    document.body.appendChild(ed);
    ed.setConfig({ type: 'custom:home-keeper-card', open_task_on_tap: true });
    ed.hass = hass;
  });
  const label = page.locator('#hk-shot-editor').getByText('Open task on tap');
  await expect(label).toBeVisible();
  await label.scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
}

test('capture Open task on tap', async ({ page }) => {
  test.setTimeout(240_000);
  await showEditor(page);
  await docShot(page, 'card-row-tap-editor');

  const shot = async (mobile: boolean) => {
    const card = await openCardDashboard(page);
    await card.evaluate((el: any) => el.setConfig({ ...el._config, open_task_on_tap: true }));
    const row = card.locator(`.hk-row[data-task-id="${TASK.fridgeFilter}"]`);
    await row.locator('a.hk-name-link').click();
    await expect(page).toHaveURL(new RegExp(`/home-keeper/tasks/${TASK.fridgeFilter}$`));
    const panel = page.locator('home-keeper-panel').first();
    await expect(panel.locator('#back-btn')).toBeVisible({ timeout: 45_000 });
    await page.waitForTimeout(500);
    await docShot(page, mobile ? 'card-row-tap-task-mobile' : 'card-row-tap-task');
  };
  await shot(false);
  await page.setViewportSize(PHONE);
  await shot(true);
  await showEditor(page);
  await docShot(page, 'card-row-tap-editor-mobile');
});
