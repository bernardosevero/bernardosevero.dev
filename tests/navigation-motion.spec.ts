import { expect, test, type Page } from '@playwright/test';

const mainMenu = (page: Page) => page.getByRole('navigation', { name: 'Main navigation' });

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
  const home = menu.getByRole('link', { name: 'Home', exact: true });
  await home.hover();
  await expect(home.locator('img')).toHaveCSS('animation-name', 'site-navigation-nod');

  for (const [name, animation] of [
    ['Resume', 'site-navigation-bounce'],
    ['Projects', 'site-navigation-turn'],
    ['Blog', 'site-navigation-scribble'],
    ['Books', 'site-navigation-open'],
    ['MCP', 'site-navigation-pulse'],
  ]) {
    // The exact name also proves the prop adds nothing for assistive technology.
    const link = menu.getByRole('link', { name, exact: true });
    const prop = link.locator('.pixel-icon');
    await link.hover();
    await expect(prop).toHaveCSS('animation-name', animation);
    // The minifier once dropped the timing, which left the props raised but still.
    await expect(prop).toHaveCSS('animation-duration', '0.62s');
    await expect(prop).toHaveCSS('transform', 'none');
  }

  await page.mouse.move(0, 900);
  await menu.getByRole('link', { name: 'Resume', exact: true }).focus();
  await page.keyboard.press('Tab');
  await expect(
    menu.getByRole('link', { name: 'Projects', exact: true }).locator('.pixel-icon'),
  ).toHaveCSS('animation-name', 'site-navigation-turn');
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

test('the gem hops when the stylesheet arrives late (bug: Chromium dropped the transition)', async ({
  page,
}) => {
  // Styles are inline today (astro.config.mjs), so this delay bites only if a sheet is linked again.
  await page.route('**/*.css', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 150));
    await route.continue();
  });
  // Without the fix the drop is a race, so every section gets several chances to lose it.
  for (const section of ['Books', 'Blog', 'MCP', 'Projects', 'Books', 'Blog', 'MCP', 'Books']) {
    expect(await arrivalAnimations(page, section), section).toContain('site-navigation-hop');
  }
});

test('the menu stays still under reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await arrivalAnimations(page, 'Books')).toEqual([]);
  const home = mainMenu(page).getByRole('link', { name: 'Home', exact: true });
  await home.hover();
  await expect(home.locator('img')).toHaveCSS('animation-name', 'none');
  await expect(page.locator('.site-navigation__prop').first()).toBeHidden();
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test('the menu stays still', async ({ page }) => {
    expect(await arrivalAnimations(page, 'Books')).toEqual([]);
    const home = mainMenu(page).getByRole('link', { name: 'Home', exact: true });
    await home.focus();
    await expect(home.locator('img')).toHaveCSS('animation-name', 'none');
    await expect(page.locator('.site-navigation__prop').first()).toBeHidden();
  });
});
