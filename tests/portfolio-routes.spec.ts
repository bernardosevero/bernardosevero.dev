import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { lowestGradientContrast } from './support/contrast';
import { longestRenderedLine } from './support/line-length';

const longPostPath =
  'posts/i-kept-forgetting-leetcode-problems-so-i-built-a-spaced-repetition-trainer/';

const routes = [
  { path: 'about/', heading: 'Bernardo Severo' },
  { path: 'projects/', heading: 'Projects' },
  {
    path: longPostPath,
    heading: 'I kept forgetting LeetCode problems, so I built a spaced-repetition trainer',
  },
  { path: 'posts/', heading: 'Blog' },
  { path: 'reading/', heading: 'Books' },
  { path: 'reading/fyodor-dostoevsky-white-nights/', heading: 'White Nights' },
];

const footerRoutes = [
  '',
  ...routes.map((route) => route.path),
  'system/',
  'posts/building-my-portfolio-with-a-design-system-and-llms/',
];

for (const route of footerRoutes) {
  // Bug: LinkedIn, the contact a visit should end in, was reachable only from the CV.
  test(`${route || 'home'} has one shared footer with the author credit and contact links`, async ({
    page,
  }) => {
    await page.goto(`./${route}`, { waitUntil: 'domcontentloaded' });
    const footer = page.locator('body > .site-footer');

    await expect(footer).toHaveCount(1);

    await expect(footer.locator('p').last()).toHaveText(
      '© Bernardo Severo 2026 · Made with ❤️ in 🇧🇷 · Design system',
    );
    await expect(footer.locator('svg')).toHaveCount(0);
    // Bug: the design system specimen took a primary navigation slot; it lives here now.
    await expect(footer.getByRole('link', { name: 'Design system' })).toHaveAttribute(
      'href',
      /\/system\/$/,
    );
    const profiles = footer.locator('[data-footer-profile]');
    await expect(profiles).toHaveCount(2);
    await expect(footer.getByRole('link', { name: 'LinkedIn' })).toHaveAttribute(
      'href',
      'https://www.linkedin.com/in/bernardosevero/',
    );
    await expect(footer.getByRole('link', { name: 'GitHub' })).toHaveAttribute(
      'href',
      'https://github.com/bernardosevero',
    );
    // The footer repeats the CV's profiles without joining the structured-data profile set.
    await expect(footer.locator('[data-professional-profile]')).toHaveCount(0);
    for (const box of await profiles.evaluateAll((links) =>
      links.map((link) => link.getBoundingClientRect().height),
    ))
      expect(box).toBeGreaterThanOrEqual(44);
    await expect(
      page.getByText('All we have to decide is what to do with the time that is given us'),
    ).toHaveCount(0);
  });
}

// Reading covers are remote; navigation checks wait for local HTML and assert page behavior separately.
for (const route of routes) {
  test(`${route.path} has a real page, no loading failures, and an accessible heading`, async ({
    page,
  }) => {
    const failures: string[] = [];
    page.on('pageerror', (error) => failures.push(error.message));
    page.on('response', (response) => {
      if (response.status() >= 400) failures.push(response.url());
    });
    await page.goto(`./${route.path}`, { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => document.fonts.ready);
    await expect(page.getByRole('heading', { level: 1, name: route.heading })).toBeVisible();
    const menu = page.getByRole('navigation', { name: 'Main navigation' });
    // Five section buttons plus the Home tile.
    await expect(menu.getByRole('link')).toHaveCount(6);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    expect(failures).toEqual([]);
  });
}

test('authored names keep their casing while page titles remain decorative', async ({ page }) => {
  for (const [route, selector, titleCase] of [
    // The CV's title is a person's name, so it keeps its casing too.
    ['about/', '.cv-job h3', 'none'],
    ['projects/', '.project-card h2', 'uppercase'],
    ['reading/', '.codex-detail:visible h2', 'uppercase'],
  ]) {
    await page.goto(`./${route}`, { waitUntil: 'domcontentloaded' });
    const name = page.locator(selector).first();
    await expect(name).toBeVisible();
    expect(await name.evaluate((element) => getComputedStyle(element).textTransform)).toBe('none');
    expect(
      await page
        .locator('h1')
        .first()
        .evaluate((element) => getComputedStyle(element).textTransform),
    ).toBe(titleCase);
  }
  await page.goto('./about/');
  await expect(page.locator('.cv-job h3').first()).toHaveText('SAP Concur');
});

test('sentence-length copy and post and project names use the text face', async ({ page }) => {
  const family = (selector: string) =>
    page
      .locator(selector)
      .first()
      .evaluate((element) => getComputedStyle(element).fontFamily);

  await page.goto('./about/');
  await page.evaluate(() => document.fonts.ready);
  expect(await family('.cv-summary p')).toMatch(/^Alegreya/);
  expect(await family('.cv-job__description')).toMatch(/^Alegreya/);
  expect(await family('.cv-job__highlights li')).toMatch(/^Alegreya/);
  expect(await family('.cv-job h3')).toMatch(/^"?Tiny5/);

  await page.goto('./projects/');
  await page.evaluate(() => document.fonts.ready);
  expect(await family('.project-card p')).toMatch(/^Alegreya/);
  expect(await family('.project-card h2')).toMatch(/^Alegreya/);

  await page.goto('./posts/');
  await page.evaluate(() => document.fonts.ready);
  expect(await family('.post-title-row h2')).toMatch(/^Alegreya/);

  await page.goto(`./${longPostPath}`);
  await page.evaluate(() => document.fonts.ready);
  expect(await family('h1')).toMatch(/^Alegreya/);
});

test('decorative page titles stay uppercase pixel type', async ({ page }) => {
  for (const route of ['projects/', 'reading/']) {
    await page.goto(`./${route}`, { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => document.fonts.ready);
    const title = await page
      .locator('h1')
      .first()
      .evaluate((element) => {
        const style = getComputedStyle(element);
        return { family: style.fontFamily, transform: style.textTransform };
      });
    expect(title.family).toMatch(/^"?Tiny5/);
    expect(title.transform).toBe('uppercase');
  }
});

test('the CV name does not read as "Seyero": it avoids Tiny5 capitals and fits its column', async ({
  page,
}) => {
  await page.goto('./about/', { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => document.fonts.ready);
  const name = page.locator('.cv-name');
  for (const { width, lines } of [
    { width: 320, lines: 2 },
    { width: 390, lines: 2 },
    { width: 760, lines: 1 },
    { width: 1586, lines: 1 },
  ]) {
    await page.setViewportSize({ width, height: 992 });
    const rendered = await name.evaluate((element) => {
      const style = getComputedStyle(element);
      return {
        family: style.fontFamily,
        transform: style.textTransform,
        lines: Math.round(element.clientHeight / parseFloat(style.lineHeight)),
        overflows: element.scrollWidth > element.clientWidth,
      };
    });
    expect(rendered.family).toMatch(/^"?VT323/);
    expect(rendered.transform).toBe('none');
    expect(rendered.lines, `lines at ${width}px`).toBe(lines);
    expect(rendered.overflows, `overflow at ${width}px`).toBe(false);
  }
});

test('post page tags are centered in the frame at 1586px', async ({ page }) => {
  await page.setViewportSize({ width: 1586, height: 992 });
  await page.goto(`./${longPostPath}`, { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => document.fonts.ready);
  const gaps = await page.locator('.article > .frame-surface > .tag-list').evaluate((list) => {
    const items = Array.from(list.children);
    const frame = list.parentElement;
    if (items.length === 0 || !frame) throw new Error('The post tag row needs tags and a frame.');
    const frameBox = frame.getBoundingClientRect();
    const style = getComputedStyle(frame);
    const contentLeft = frameBox.left + parseFloat(style.paddingLeft);
    const contentRight = frameBox.right - parseFloat(style.paddingRight);
    const first = items[0].getBoundingClientRect();
    const last = items[items.length - 1].getBoundingClientRect();
    return { left: first.left - contentLeft, right: contentRight - last.right };
  });
  expect(gaps.left).toBeGreaterThan(0);
  expect(Math.abs(gaps.left - gaps.right)).toBeLessThanOrEqual(2);
});

test('About is a CV with a logical outline, profile links, and the CV download', async ({
  page,
}) => {
  await page.goto('./about/');
  await expect(page).toHaveTitle('Bernardo Severo — Product Engineer · Resume');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Bernardo Severo');
  await expect(page.locator('h1')).toHaveCount(1);

  const sections = await page.locator('h2').allInnerTexts();
  expect(sections.map((text) => text.trim().toLowerCase())).toEqual([
    'summary',
    'experience',
    'skills',
    'education',
    'side projects',
  ]);

  // Skills is a quiet keyword index after the roles, not a loud sidebar card.
  const skills = page.getByRole('region', { name: 'Skills' });
  await expect(skills.locator('h3')).toHaveText([
    'Languages',
    'Technologies',
    'Databases',
    'Infrastructure',
  ]);
  await expect(skills.getByRole('listitem').filter({ hasText: 'TypeScript' })).toHaveCount(1);
  for (const list of await skills.getByRole('list').all()) {
    await expect(list).toHaveClass(/tag-list--soft/);
  }

  const jobs = page.locator('#experience-heading ~ article');
  await expect(jobs.locator('h3')).toHaveText(['SAP Concur', 'Alura', 'TAG Livros']);
  const firstJob = jobs.first();
  await expect(firstJob.locator('.cv-job__highlights li')).toHaveCount(3);
  await expect(firstJob.locator('strong', { hasText: '~3 hours' })).toHaveCount(1);
  await expect(page.getByRole('list', { name: 'Tech used at SAP Concur' })).toBeVisible();
  await expect(page.getByText('**', { exact: false })).toHaveCount(0);
  await expect(page.getByText('Better tools. Kinder humans.')).toHaveCount(0);

  await expect(page.locator('main').getByRole('link', { name: /LinkedIn/ })).toHaveAttribute(
    'href',
    'https://www.linkedin.com/in/bernardosevero/',
  );
  await expect(page.locator('main').getByRole('link', { name: /GitHub/ })).toHaveAttribute(
    'href',
    'https://github.com/bernardosevero',
  );
  await expect(page.locator('[data-professional-profile] .pixel-icon')).toHaveCount(2);
  // Every profile shows its name beside the icon, not only to assistive technology.
  const linkedIn = page.locator('[data-professional-profile="linkedin"]');
  await expect(linkedIn).toHaveText('LinkedIn');
  await expect(linkedIn).toHaveClass(/social-link--labelled/);
  await expect(linkedIn.locator('.sr-only')).toHaveCount(0);
  // Bug: profile and company links opened new tabs while every other link did not.
  await expect(linkedIn).not.toHaveAttribute('target');
  const github = page.locator('[data-professional-profile="github"]');
  await expect(github).toHaveText('GitHub');
  await expect(github).toHaveClass(/social-link--labelled/);
  await expect(github.locator('.sr-only')).toHaveCount(0);

  for (const [company, url] of [
    ['SAP Concur', 'https://www.concur.com/'],
    ['TAG Livros', 'https://taglivros.com/'],
    ['Alura', 'https://www.alura.com.br/'],
  ] as const) {
    const job = jobs.filter({ has: page.getByRole('heading', { name: company }) });
    const link = job.getByRole('link', { name: `${company}` });
    await expect(link).toHaveAttribute('href', url);
    await expect(link).not.toHaveAttribute('target');
    // The logo opens the same site without adding a second stop for keyboards.
    await expect(job.locator('.cv-job__logo')).toHaveAttribute('href', url);
    await expect(job.locator('.cv-job__logo')).toHaveAttribute('tabindex', '-1');
  }
  // Self-rated stats and a generic tool list are not CV evidence.
  await expect(page.getByRole('heading', { name: /Character stats|Daily tools/i })).toHaveCount(0);
  await expect(page.getByRole('list', { name: 'Working strengths' })).toHaveCount(0);

  // The PDF is this page printed by the browser, so no separate file can drift from it.
  const save = page.getByRole('button', { name: 'Save as PDF', exact: true });
  await expect(save).toHaveClass(/rpg-button/);
  await page.evaluate(() => {
    window.print = () => document.documentElement.setAttribute('data-printed', '');
  });
  await save.click();
  await expect(page.locator('html')).toHaveAttribute('data-printed', '');

  // The Summary names the verified figure, and a project already shown as a role is not repeated.
  await expect(page.locator('.cv-summary strong', { hasText: '~3 hours' })).toHaveCount(1);
  const sideProjects = page.getByRole('region', { name: 'Side projects' });
  await expect(sideProjects.getByRole('listitem')).not.toHaveCount(0);
  await expect(sideProjects.getByText('Full-stack development courses for beginners')).toHaveCount(
    0,
  );
  await page.goto('./projects/');
  await expect(
    page.getByRole('heading', { name: 'Full-stack development courses for beginners' }),
  ).toBeVisible();
  await page.goto('./about/');

  const allProjects = page.getByRole('link', { name: /All projects/ });
  await expect(allProjects).toHaveAttribute('href', /projects\/$/);
});

test('About prints as a plain CV without navigation', async ({ page }) => {
  await page.goto('./about/');
  await page.emulateMedia({ media: 'print' });
  await expect(page.getByRole('navigation', { name: 'Main navigation' })).toBeHidden();
  await expect(page.getByRole('heading', { name: 'Skills' })).toBeVisible();
  await expect(page.locator('.site-footer')).toBeHidden();
  await expect(page.getByRole('heading', { name: 'Experience' })).toBeVisible();
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe(
    'rgb(255, 255, 255)',
  );
  expect(
    await page
      .locator('.cv-job')
      .first()
      .evaluate((element) => getComputedStyle(element).breakInside),
  ).toBe('avoid');
  // Paper has no links, so the printed resume spells out the profiles and drops the actions.
  await expect(page.locator('.cv-print-contact')).toHaveText(
    / · linkedin\.com\/in\/bernardosevero · github\.com\/bernardosevero$/,
  );
  await expect(page.getByRole('button', { name: 'Save as PDF' })).toBeHidden();
  await expect(
    page.locator('.cv-sheet :is(img, svg, .company-tile)').filter({ visible: true }),
  ).toHaveCount(0);
  const pixelType = await page
    .locator('.cv-sheet *')
    .evaluateAll(
      (elements) =>
        elements.filter((element) => !getComputedStyle(element).fontFamily.startsWith('Calibri'))
          .length,
    );
  expect(pixelType).toBe(0);
  const sectionTop = (name: string) =>
    page
      .getByRole('heading', { name, exact: true })
      .evaluate((element) => element.getBoundingClientRect().top);
  expect(await sectionTop('Skills')).toBeLessThan(await sectionTop('Experience'));
  expect(await sectionTop('Side projects')).toBeLessThan(await sectionTop('Education'));
  // Bug: fixed elements repeat on every sheet, so "Skip to content" printed inside the text.
  await expect(page.locator('.skip-link')).toBeHidden();
  // Bug: text extracted from the PDF lost the spaces between italic words.
  const italics = await page
    .locator('.cv-sheet *')
    .evaluateAll((elements) =>
      elements
        .filter((element) => getComputedStyle(element).fontStyle !== 'normal')
        .map((element) => element.className),
    );
  expect(italics).toEqual([]);
});

test('Save as PDF from Home opens the resume and its print dialog', async ({ page }) => {
  await page.addInitScript(() => {
    window.print = () => document.documentElement.setAttribute('data-printed', '');
  });
  await page.goto('./');
  await page.getByRole('link', { name: 'Save as PDF', exact: true }).click();
  await expect(page).toHaveURL(/\/about\/$/);
  await expect(page.locator('html')).toHaveAttribute('data-printed', '');
});

for (const width of [320, 390, 760, 1024, 1586]) {
  test(`About CV fits with a loaded portrait at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 992 });
    await page.goto('./about/');
    await page.evaluate(() => document.fonts.ready);
    const portrait = page.getByRole('img', { name: /Bernardo wearing round glasses/ });
    await expect(portrait).toBeVisible();
    expect(
      await portrait.evaluate(
        (image: HTMLImageElement) => image.complete && image.naturalWidth > 0,
      ),
    ).toBe(true);
    for (const action of await page.locator('#contact a').all()) {
      const box = await action.boundingBox();
      if (!box) throw new Error('Every CV action needs a rendered box.');
      expect(box.width).toBeGreaterThanOrEqual(40);
      expect(box.height).toBeGreaterThanOrEqual(40);
      expect(box.x + box.width).toBeLessThanOrEqual(width);
    }
    // One reading column: every section starts at the same edge and spans the same width,
    // so nothing sits beside an empty column.
    const sections = await page.locator('.cv-sheet section').evaluateAll((elements) =>
      elements.map((element) => {
        const box = element.getBoundingClientRect();
        return { left: Math.round(box.left), width: Math.round(box.width) };
      }),
    );
    expect(sections.length).toBeGreaterThanOrEqual(5);
    for (const section of sections) expect(section).toEqual(sections[0]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  });
}

test('About shows the first role and one-line name in the first desktop screen', async ({
  page,
}) => {
  for (const width of [1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('./about/');
    await page.evaluate(() => document.fonts.ready);
    const firstRole = await page.locator('.cv-job h3').first().boundingBox();
    if (!firstRole) throw new Error('The first role heading must render.');
    expect(firstRole.y + firstRole.height).toBeLessThanOrEqual(900);
    const name = page.getByRole('heading', { level: 1 });
    const lines = await name.evaluate((element) => {
      const lineHeight = parseFloat(getComputedStyle(element).lineHeight);
      return Math.round(element.getBoundingClientRect().height / lineHeight);
    });
    expect(lines, `name lines at ${width}px`).toBe(1);
  }
});

for (const viewport of [
  { width: 375, height: 812 },
  { width: 390, height: 844 },
]) {
  test(`About reaches the Summary and first role quickly on a ${viewport.width}px phone`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.goto('./about/');
    await page.evaluate(() => document.fonts.ready);
    const summary = await page.getByRole('heading', { name: 'Summary' }).boundingBox();
    const firstRole = await page.locator('.cv-job').first().boundingBox();
    if (!summary || !firstRole) throw new Error('Summary and the first role must render.');
    expect(summary.y).toBeLessThan(viewport.height);
    expect(firstRole.y).toBeLessThan(2 * viewport.height);

    // A small portrait shares the name's row instead of stacking above it.
    const portrait = await page
      .getByRole('img', { name: /Bernardo wearing round glasses/ })
      .boundingBox();
    const name = await page.getByRole('heading', { level: 1 }).boundingBox();
    if (!portrait || !name) throw new Error('The portrait and name must render.');
    expect(portrait.width).toBeLessThanOrEqual(72);
    expect(portrait.y).toBeLessThan(name.y + name.height);
    expect(name.y).toBeLessThan(portrait.y + portrait.height);
  });
}

for (const width of [390, 768, 820, 860, 1024, 1440]) {
  test(`About prose keeps a readable measure at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('./about/');
    await page.evaluate(() => document.fonts.ready);
    const prose = [
      page.locator('.cv-summary p'),
      page.locator('.cv-job__highlights li'),
      page.locator('.cv-projects li'),
    ];
    for (const group of prose) {
      for (const block of await group.all()) {
        // Lines fill the sheet, so the cap is about 100 characters rather than 80.
        expect(await longestRenderedLine(block)).toBeLessThanOrEqual(105);
      }
    }
  });
}

// Bugs: the two-column summary split its sentences across the gap, and the one capped
// column that replaced it left the right third of the sheet empty.
test('About prose reads as one column that fills the sheet', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('./about/');
  await page.evaluate(() => document.fonts.ready);
  const sheet = await page.locator('.cv-summary').boundingBox();
  if (!sheet) throw new Error('The Summary section must render.');
  for (const selector of ['.cv-summary p', '.cv-job:first-of-type .cv-job__highlights li']) {
    const rightEdge = await page.locator(selector).evaluateAll((blocks) =>
      Math.max(
        ...blocks.flatMap((block) => {
          const range = document.createRange();
          range.selectNodeContents(block);
          return [...range.getClientRects()].map(({ right }) => right);
        }),
      ),
    );
    expect(rightEdge, selector).toBeGreaterThan(sheet.x + sheet.width * 0.8);
  }
  const summary = page.locator('.cv-summary p');
  expect(await summary.evaluate((element) => getComputedStyle(element).columnCount)).toBe('auto');
});

// Bug: one long title ("The Nakedness of Aphrodite: Lessons from the Ancient World") made its
// whole shelf row of book tiles giant.
test('Reading clamps long book titles to three lines', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('./reading/', { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => document.fonts.ready);
  const title = page.locator('.codex-tile__title', { hasText: 'The Nakedness of Aphrodite' });
  const lines = await title.evaluate((element) => {
    const lineHeight = parseFloat(getComputedStyle(element).lineHeight);
    return Math.round(element.getBoundingClientRect().height / lineHeight);
  });
  expect(lines).toBeLessThanOrEqual(3);
  await expect(title).toHaveAttribute('title', /Lessons from the Ancient World$/);
});

test('Reading selects a book and opens its review', async ({ page }) => {
  await page.goto('./reading/', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('tab', { name: 'finished', exact: true })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await expect(page.getByRole('article', { name: 'Clean Architecture' })).toBeVisible();
  await expect(page.getByText('O livro apresenta um protagonista', { exact: false })).toHaveCount(
    0,
  );
  await page.getByRole('link', { name: /White Nights/ }).click();
  await expect(page.getByRole('heading', { name: 'White Nights' })).toBeVisible();
  await page.getByRole('link', { name: 'Read review →' }).click();
  await expect(page).toHaveURL(/reading\/fyodor-dostoevsky-white-nights\/$/);
  await expect(page.getByRole('heading', { level: 1, name: 'White Nights' })).toBeVisible();
  await expect(page.getByText('Portuguese (Brazil)')).toContainText('🇧🇷');
  await expect(page.locator('.review-content')).toHaveAttribute('lang', 'pt-BR');
  await expect(page.getByText('O livro apresenta um protagonista', { exact: false })).toBeVisible();
  await expect(page.locator('.review-content blockquote em')).toContainText(
    'Um minuto de inteiro de felicidade',
  );
});

test('mobile codex keeps navigation, bookshelf, and details separate', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./reading/', { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => document.fonts.ready);

  const navigation = await page.locator('.base-navigation').boundingBox();
  const menu = page.locator('.base-navigation .site-navigation');
  await expect(menu).toBeVisible();
  await expect(menu.getByRole('link', { name: 'Books', exact: true })).toHaveAttribute(
    'aria-current',
    'page',
  );
  const about = await menu.getByRole('link', { name: 'Resume', exact: true }).boundingBox();
  const projects = await menu.getByRole('link', { name: 'Projects', exact: true }).boundingBox();
  const posts = await menu.getByRole('link', { name: 'Blog', exact: true }).boundingBox();
  expect(about!.y).toBe(projects!.y);
  expect(posts!.y).toBeGreaterThan(about!.y + about!.height);
  const codex = await page.locator('reading-codex').boundingBox();
  expect(codex!.y - (navigation!.y + navigation!.height)).toBeGreaterThanOrEqual(12);
  const shelf = await page.locator('.codex-library').boundingBox();
  const details = await page.locator('.codex-details').boundingBox();
  expect(details!.y).toBeGreaterThan(shelf!.y + shelf!.height);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('shelf tabs support keyboard selection, the URL, and remembered books', async ({ page }) => {
  await page.goto('./reading/', { waitUntil: 'domcontentloaded' });
  await page.getByRole('link', { name: 'White Nights', exact: true }).click();
  await expect(
    page
      .getByRole('article', { name: 'White Nights' })
      .getByText('4.5 out of 5 stars', { exact: true }),
  ).toBeVisible();
  const finished = page.getByRole('tab', { name: 'finished', exact: true });
  await finished.focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('tab', { name: 'reading' })).toBeFocused();
  await expect(page.getByRole('tab', { name: 'reading' })).toHaveAttribute('aria-selected', 'true');
  await expect(
    page.getByRole('article', { name: 'Designing Data-Intensive Applications' }),
  ).toBeVisible();
  await expect(page.locator('[data-announcement]')).toHaveText('reading: 2 books');
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('tab', { name: 'wishlist' })).toBeFocused();
  await expect(page.getByRole('tab', { name: 'wishlist' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  // Bug: the shelf was its own scroll box that hid a sliver of the last row.
  const wishlist = page.getByRole('tabpanel', { name: 'wishlist' });
  expect(await wishlist.evaluate((element) => element.scrollHeight > element.clientHeight)).toBe(
    false,
  );
  // Bug: a reload or a shared link forgot the open shelf.
  await expect(page).toHaveURL(/#reading-codex-wishlist$/);
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowLeft');
  await expect(page.getByRole('heading', { name: 'White Nights' })).toBeVisible();
});

test('codex fragment links open the linked shelf and book', async ({ page }) => {
  await page.goto('./reading/#reading-codex-book-albert-camus-the-stranger', {
    waitUntil: 'domcontentloaded',
  });
  await expect(page.getByRole('tab', { name: 'reading', exact: true })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await expect(page.getByRole('article', { name: 'The Stranger' })).toBeVisible();
  await page.goto('./');
  await page.goto('./reading/#reading-codex-wishlist', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('tab', { name: 'wishlist', exact: true })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await expect(page.getByRole('tabpanel', { name: 'wishlist' })).toBeVisible();
});

// Bug: eight topic filters sat above two posts.
test('post topic filters wait until the list has six posts', async ({ page }) => {
  await page.goto('./posts/');
  await expect(page.locator('.post-list > li')).toHaveCount(2);
  await expect(page.getByRole('group', { name: 'Filter posts by topic' })).toHaveCount(0);
});

// Bug: without JavaScript the topic buttons rendered but did nothing when pressed.
test('post topic filters stay hidden without JavaScript', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await context.newPage();
  await page.goto('./posts/', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('button', { name: 'All', exact: true })).toBeHidden();
  await expect(page.getByRole('heading', { level: 2 }).first()).toBeVisible();
  await context.close();
});

// Bug: screen readers heard every topic tag before the post title it belonged to.
test('each post title comes before its topic tags in reading order', async ({ page }) => {
  await page.goto('./posts/');
  const rows = page.locator('.post-title-row');
  await expect(rows).toHaveCount(2);
  for (const row of await rows.all()) {
    expect(await row.evaluate((element) => element.firstElementChild?.tagName)).toBe('H2');
  }
});

// Bug: the shelf tabs and the home nameplate put small text on mid green at about 3.1:1.
test('shelf tabs and the home nameplate meet 4.5:1 text contrast on phones', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const targets = [
    { path: './reading/', selector: '.codex-tab' },
    { path: './', selector: '.home-dialogue__plate' },
  ];
  for (const { path, selector } of targets) {
    await page.goto(path, { waitUntil: 'domcontentloaded' });
    for (const element of await page.locator(selector).all()) {
      const colors = await element.evaluate((node) => {
        const style = getComputedStyle(node);
        return { text: style.color, image: style.backgroundImage };
      });
      expect(lowestGradientContrast(colors.text, colors.image), selector).toBeGreaterThanOrEqual(
        4.5,
      );
    }
  }
});

test('books and reviews remain available without JavaScript', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await context.newPage();
  await page.goto('./reading/', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.codex-detail')).toHaveCount(34);
  await page.getByRole('link', { name: 'White Nights', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'White Nights' })).toBeVisible();
  await page.getByRole('link', { name: 'Read review →' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'White Nights' })).toBeVisible();
  await context.close();
});

for (const width of [320, 390, 760, 1586]) {
  test(`Reading Codex fits at ${width}px`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 992 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('./reading/', { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => document.fonts.ready);
    for (const title of ['The Death of Ivan Ilyich', 'The Metamorphosis', 'White Nights']) {
      await page.getByRole('link', { name: title, exact: true }).click();
      const detail = page.getByRole('article', { name: title });
      expect(await detail.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(
        true,
      );
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
    }
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: testInfo.outputPath(`codex-${width}.png`), fullPage: true });
  });
}

test('project cards show one decorative image beside the text on desktop and above it on phones', async ({
  page,
}) => {
  const failures: string[] = [];
  page.on('response', (response) => {
    if (response.status() >= 400) failures.push(response.url());
  });
  const cards = page.locator('.project-card');
  const cardFor = (title: string) =>
    cards.filter({ has: page.getByRole('heading', { name: title }) });

  for (const width of [1586, 390, 320]) {
    await page.setViewportSize({ width, height: 992 });
    await page.goto('./projects/');
    for (const card of await cards.all()) {
      const image = card.locator('.project-image img');
      await expect(image).toHaveCount(1);
      await expect(image).toHaveAttribute('alt', '');
      await image.scrollIntoViewIfNeeded();
      await expect
        .poll(() =>
          image.evaluate((element: HTMLImageElement) => element.complete && element.naturalWidth),
        )
        .toBeGreaterThan(0);
      const imageBox = await image.boundingBox();
      const titleBox = await card.locator('h2').boundingBox();
      expect(imageBox).not.toBeNull();
      expect(titleBox).not.toBeNull();
      if (!imageBox || !titleBox) continue;
      // Desktop cards are wide enough for the side-by-side container query; phones stack.
      if (width === 1586) {
        expect(imageBox.x + imageBox.width).toBeLessThanOrEqual(titleBox.x);
      } else {
        expect(imageBox.y + imageBox.height).toBeLessThanOrEqual(titleBox.y);
      }
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  }

  await expect(
    cardFor('dsa-learning: spaced repetition for coding interviews').locator('[data-image-source]'),
  ).toHaveAttribute('data-image-source', 'og');
  await expect(
    cardFor('Full-stack development courses for beginners').locator('[data-image-source]'),
  ).toHaveAttribute('data-image-source', 'default');
  expect(failures).toEqual([]);
});

const imageLinkDestinations = [
  {
    title: 'dsa-learning: spaced repetition for coding interviews',
    href: 'https://dsa-learning.bernardosevero.dev/',
  },
  {
    title: 'Full-stack development courses for beginners',
    href: 'https://www.alura.com.br/formacao-full-stack-react-node-js',
  },
];

test('project card images link to the main destination without adding a focus stop', async ({
  page,
}) => {
  await page.goto('./projects/');
  const cards = page.locator('.project-card');
  for (const destination of imageLinkDestinations) {
    const imageLink = cards
      .filter({ has: page.getByRole('heading', { name: destination.title }) })
      .locator('.project-image a');
    await expect(imageLink).toHaveCount(1);
    await expect(imageLink).toHaveAttribute('href', destination.href);
    await expect(imageLink).toHaveAttribute('tabindex', '-1');
    await expect(imageLink).toHaveAttribute('aria-hidden', 'true');
    expect(await imageLink.getAttribute('target')).toBeNull();
    await expect(imageLink.locator('img')).toHaveAttribute('alt', '');
  }

  // Resolve tokens through a probe so they compare with computed rgb() border colors.
  const tokenColor = (token: string) =>
    page.evaluate((name) => {
      const probe = document.createElement('span');
      probe.style.color = `var(${name})`;
      document.body.append(probe);
      const color = getComputedStyle(probe).color;
      probe.remove();
      return color;
    }, token);
  const frame = cards.first().locator('.project-image');
  const frameBorder = () => frame.evaluate((element) => getComputedStyle(element).borderTopColor);
  expect(await frameBorder()).toBe(await tokenColor('--wood-dark'));
  await frame.locator('a').hover();
  expect(await frameBorder()).toBe(await tokenColor('--gold'));
  expect(await frame.locator('a').evaluate((link) => getComputedStyle(link).cursor)).toBe(
    'pointer',
  );
  await page.mouse.move(0, 0);

  const listedLinks = await page
    .locator('.project-card__links a')
    .evaluateAll((links) => links.map((link) => link.getAttribute('href')));
  expect(listedLinks.length).toBeGreaterThan(0);

  // Tab from the page start until focus leaves the project list, recording each stop inside it.
  const stops: Array<{ href: string | null; listed: boolean }> = [];
  for (let press = 0; press < 100; press += 1) {
    await page.keyboard.press('Tab');
    const stop = await page.evaluate(() => {
      const active = document.activeElement;
      if (!active?.closest('.project-list')) return undefined;
      return {
        href: active.getAttribute('href'),
        listed: active.matches('.project-card__links a'),
      };
    });
    if (stop) stops.push(stop);
    else if (stops.length > 0) break;
  }
  expect(stops.every((stop) => stop.listed)).toBe(true);
  expect(stops.filter((stop) => stop.listed).map((stop) => stop.href)).toEqual(listedLinks);
});

test('project card image links report the image trigger to analytics', async ({ page }) => {
  await page.addInitScript(() => {
    const captured: Array<{ event: string; properties?: Record<string, unknown> }> = [];
    Object.assign(window, {
      capturedEvents: captured,
      // `__SV` marks the SDK as already loaded, so the real snippet (present when the build
      // has PostHog settings, as in CI) keeps this stub instead of replacing `capture`.
      posthog: {
        __SV: 1,
        init: () => undefined,
        capture: (event: string, properties?: Record<string, unknown>) => {
          captured.push({ event, properties });
        },
      },
    });
    // Keep clicks on the local page; the capture runs before this document-level listener.
    document.addEventListener('click', (event) => event.preventDefault());
  });
  await page.goto('./projects/');
  const card = page.locator('.project-card').filter({
    has: page.getByRole('heading', { name: imageLinkDestinations[0].title }),
  });
  await card.locator('.project-image a').click();
  await card.getByRole('link', { name: /Open the app/ }).click();
  const events = await page.evaluate(() =>
    'capturedEvents' in window ? window.capturedEvents : undefined,
  );
  expect(events).toEqual([
    {
      event: 'project_destination_opened',
      properties: { destination_type: 'live_application', trigger: 'image' },
    },
    {
      event: 'project_destination_opened',
      properties: { destination_type: 'live_application', trigger: 'link' },
    },
  ]);
});

test('Projects list exposes verified destinations without case-study actions', async ({ page }) => {
  await page.goto('./projects/');
  await expect(page.getByRole('link', { name: 'View case study' })).toHaveCount(0);
  await expect(page.locator('.project-list a[href*="/projects/"]')).toHaveCount(0);
  await expect(
    page.getByRole('heading', { name: 'Full-stack development courses for beginners' }),
  ).toBeVisible();
  await expect(
    page.getByText('Created and delivered a three-course full-stack learning path', {
      exact: false,
    }),
  ).toBeVisible();
  const courseLinks = page.getByRole('list', {
    name: 'Full-stack development courses for beginners links',
  });
  await expect(courseLinks.getByRole('link', { name: /View courses/ })).toHaveAttribute(
    'href',
    'https://www.alura.com.br/formacao-full-stack-react-node-js',
  );
  await expect(courseLinks.getByRole('link', { name: /Frontend repository/ })).toHaveAttribute(
    'href',
    'https://github.com/bernardosevero/alura-books-aulas',
  );
  await expect(courseLinks.getByRole('link', { name: /API repository/ })).toHaveAttribute(
    'href',
    'https://github.com/bernardosevero/alura-books-server-aulas',
  );
  const dsaLinks = page.getByRole('list', {
    name: 'dsa-learning: spaced repetition for coding interviews links',
  });
  await expect(dsaLinks.getByRole('link', { name: /Open the app/ })).toHaveAttribute(
    'href',
    'https://dsa-learning.bernardosevero.dev/',
  );
});

test('the build ships no project detail pages', () => {
  const projectsOutput = join(process.cwd(), 'dist', 'projects');
  expect(readdirSync(projectsOutput)).toEqual(['index.html']);
});

test('Project card specimens expose linked and read-only states', async ({ page }) => {
  await page.goto('./system/');
  await expect(page.getByRole('link', { name: /Source repository/ })).toHaveAttribute(
    'href',
    'https://github.com/bernardosevero/bernardosevero.dev',
  );
  await expect(page.getByRole('link', { name: /Live application/ })).toHaveAttribute(
    'href',
    'https://dsa-learning.bernardosevero.dev/',
  );
  await expect(page.getByRole('heading', { name: 'Repository unavailable' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Repository unavailable/ })).toHaveCount(0);
  const specimens = page.locator('.project-card');
  const linkedImage = specimens
    .filter({ has: page.getByRole('heading', { name: 'Portfolio source' }) })
    .locator('.project-image a');
  await expect(linkedImage).toHaveAttribute('href', 'https://dsa-learning.bernardosevero.dev/');
  await expect(linkedImage).toHaveAttribute('tabindex', '-1');
  await expect(linkedImage).toHaveAttribute('aria-hidden', 'true');
  const readOnlyImage = specimens
    .filter({ has: page.getByRole('heading', { name: 'Repository unavailable' }) })
    .locator('.project-image img');
  await expect(readOnlyImage).toHaveCount(1);
  expect(await readOnlyImage.evaluate((image) => image.closest('a') === null)).toBe(true);
});

for (const width of [390, 1586]) {
  test(`hidden project image links stay out of the focus order for axe at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 992 });
    for (const path of ['projects/', 'system/']) {
      await page.goto(`./${path}`, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('.project-image a[aria-hidden="true"]').first()).toBeVisible();
      const accessibility = await new AxeBuilder({ page })
        .include('.project-card')
        .withRules(['aria-hidden-focus'])
        .analyze();
      expect(accessibility.violations).toEqual([]);
      expect(accessibility.passes.map((rule) => rule.id)).toContain('aria-hidden-focus');
    }
  });
}

const proseRoutes = [
  {
    path: longPostPath,
    container: '.article-content',
    titleFace: /^Alegreya/,
  },
  {
    path: 'reading/fyodor-dostoevsky-white-nights/',
    container: '.review-content',
    titleFace: /^"?Tiny5/,
  },
];

for (const route of proseRoutes) {
  test(`${route.path} sets long-form prose in the text face and chrome in pixel type`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1586, height: 992 });
    await page.goto(`./${route.path}`, { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => document.fonts.ready);
    const prose = page.locator(`${route.container}.prose`);
    await expect(prose).toHaveCount(1);
    const family = (selector: string) =>
      page
        .locator(selector)
        .first()
        .evaluate((element) => getComputedStyle(element).fontFamily);
    expect(await family(`${route.container} p`)).toMatch(/^Alegreya/);
    expect(await family('h1')).toMatch(route.titleFace);
    expect(await family('.status-badge, .tag-list li')).toMatch(/^"?VT323/);
    const measure = await prose.evaluate((element) => {
      const probe = document.createElement('span');
      probe.style.cssText = 'position:absolute;visibility:hidden;width:68ch';
      element.append(probe);
      const limit = probe.getBoundingClientRect().width;
      probe.remove();
      return { width: element.getBoundingClientRect().width, limit };
    });
    expect(measure.width).toBeLessThanOrEqual(measure.limit + 1);
    const blockquote = page.locator(`${route.container} blockquote`);
    if ((await blockquote.count()) > 0) {
      const style = await blockquote.first().evaluate((element) => {
        const computed = getComputedStyle(element);
        return {
          borderLeftWidth: computed.borderLeftWidth,
          textAlign: computed.textAlign,
          fontStyle: computed.fontStyle,
        };
      });
      expect(style).toEqual({ borderLeftWidth: '0px', textAlign: 'center', fontStyle: 'italic' });
    }
  });
}

test('post subheads keep the pixel face and the page does not overflow at 390px', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 992 });
  await page.goto(`./${proseRoutes[0].path}`, { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => document.fonts.ready);
  const heading = page.locator('.article-content h2').first();
  expect(await heading.evaluate((element) => getComputedStyle(element).fontFamily)).toMatch(
    /^"?Tiny5/,
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

for (const width of [390, 1586]) {
  test(`portfolio pages fit and pass automated accessibility checks at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 992 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const path of [
      'about/',
      'projects/',
      'posts/',
      'posts/i-kept-forgetting-leetcode-problems-so-i-built-a-spaced-repetition-trainer/',
      'reading/',
      'reading/fyodor-dostoevsky-white-nights/',
    ]) {
      await page.goto(`./${path}`, { waitUntil: 'domcontentloaded' });
      await page.evaluate(() => document.fonts.ready);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
      const accessibility = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
        .analyze();
      expect(accessibility.violations).toEqual([]);
    }
  });
}

// Bug: first visits drew post, project, and CV titles in Times, because bold Alegreya was not
// preloaded and `font-display: optional` keeps whatever face is ready at first paint.
test('every page preloads the bold text face that its titles use', async ({ page }) => {
  await page.goto('./projects/', { waitUntil: 'domcontentloaded' });
  const hrefs = await page
    .locator('link[rel="preload"][as="font"]')
    .evaluateAll((links) => links.map((link) => link.getAttribute('href') ?? ''));
  const sizes = await Promise.all(
    hrefs.map(async (href) => (await (await page.request.get(href)).body()).length),
  );
  const boldFile = join(
    process.cwd(),
    'node_modules/@fontsource/alegreya/files/alegreya-latin-700-normal.woff2',
  );
  expect(sizes).toContain(statSync(boldFile).size);
});
