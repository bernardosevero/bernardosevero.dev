import { expect, test, type Page } from '@playwright/test';

const mainMenu = (page: Page) => page.getByRole('navigation', { name: 'Main navigation' });

/** Names of the menu's hover and focus animations running right now. */
function runningMenuAnimations(page: Page): Promise<string[]> {
  return page.evaluate(() =>
    document
      .getAnimations()
      .filter((animation) => animation instanceof CSSAnimation)
      .map((animation) => animation.animationName)
      .filter((name) => name.startsWith('site-navigation-')),
  );
}

/** Follows a menu link and lists the hop's animations on arrival; empty for a plain navigation. */
async function arrivalAnimations(page: Page, linkName: string): Promise<string[]> {
  await page.addInitScript(() => {
    window.addEventListener('pagereveal', async (event) => {
      await event.viewTransition?.ready;
      const names = document
        .getAnimations()
        .filter((animation) => animation instanceof CSSAnimation)
        .map((animation) => animation.animationName)
        .filter((name) => name.includes('site-navigation-'));
      document.documentElement.dataset.arrival = names.join(' ');
    });
  });
  await page.goto('./about/');
  const link = mainMenu(page).getByRole('link', { name: linkName, exact: true });
  await link.click();
  await expect(link).toHaveAttribute('aria-current', 'page');
  const html = page.locator('html');
  await expect(html).toHaveAttribute('data-arrival');
  return ((await html.getAttribute('data-arrival')) ?? '').split(' ').filter(Boolean);
}

test('the portrait nods and each section raises its own prop on hover and focus', async ({
  page,
}) => {
  await page.goto('./projects/');
  const menu = mainMenu(page);
  await menu.getByRole('link', { name: 'Home', exact: true }).hover();
  expect(await runningMenuAnimations(page)).toContain('site-navigation-nod');

  for (const [name, animation] of [
    ['Resume', 'site-navigation-bounce'],
    ['Projects', 'site-navigation-turn'],
    ['Blog', 'site-navigation-scribble'],
    ['Books', 'site-navigation-open'],
    ['MCP', 'site-navigation-pulse'],
  ]) {
    // The exact name also proves the prop adds nothing for assistive technology.
    const link = menu.getByRole('link', { name, exact: true });
    await link.hover();
    expect(await runningMenuAnimations(page)).toContain(animation);
    await expect(link.locator('.pixel-icon')).toHaveCSS('transform', 'none');
  }

  await page.mouse.move(0, 900);
  await menu.getByRole('link', { name: 'Resume', exact: true }).focus();
  await page.keyboard.press('Tab');
  expect(await runningMenuAnimations(page)).toContain('site-navigation-turn');
});

test('the gem hops between pages without capturing the rest of the page', async ({ page }) => {
  expect(await arrivalAnimations(page, 'Books')).toEqual(
    expect.arrayContaining([
      '-ua-view-transition-group-anim-site-navigation-gem',
      'site-navigation-hop',
      'site-navigation-land',
    ]),
  );
  await expect(page.locator('html')).toHaveCSS('view-transition-name', 'none');
});

test('the menu stays still under reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await arrivalAnimations(page, 'Books')).toEqual([]);
  await mainMenu(page).getByRole('link', { name: 'Blog', exact: true }).hover();
  expect(await runningMenuAnimations(page)).toEqual([]);
  await expect(page.locator('.site-navigation__prop').first()).toBeHidden();
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test('the menu stays still', async ({ page }) => {
    expect(await arrivalAnimations(page, 'Books')).toEqual([]);
    await mainMenu(page).getByRole('link', { name: 'Blog', exact: true }).focus();
    expect(await runningMenuAnimations(page)).toEqual([]);
    await expect(page.locator('.site-navigation__prop').first()).toBeHidden();
  });
});
