// Uses the project's existing QA Playwright installation; no application test bypass.
// Start Next with the fake .invalid configuration described in README.md first.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { fixtures } = require('./fixtures.cjs');
const playwright = require(
  process.env.RESPONSIVE_PLAYWRIGHT_MODULE ||
    '../../../backend/platform-qa/node_modules/playwright'
);

const browserArgument = process.argv.indexOf('--browser');
const browserName =
  browserArgument < 0 ? 'chromium' : process.argv[browserArgument + 1];
assert(
  ['chromium', 'firefox', 'webkit'].includes(browserName),
  'Select --browser chromium, firefox or webkit'
);
const base = process.env.RESPONSIVE_BASE_URL || 'http://127.0.0.1:3032';
assert(
  ['localhost', '127.0.0.1'].includes(new URL(base).hostname),
  'Only an isolated local browser server may be tested'
);
const quick = process.argv.includes('--quick');
const viewports = quick
  ? [
      [390, 844],
      [1440, 900],
    ]
  : [
      [320, 568],
      [390, 844],
      [640, 960],
      [768, 1024],
      [844, 390],
      [1024, 768],
      [1280, 800],
      [1440, 900],
      [1920, 1080],
      [2560, 1440],
    ];
const out = path.resolve(
  __dirname,
  '../../.responsive-results',
  `${new Date().toISOString().replace(/[:.]/g, '-')}-${browserName}`
);
fs.mkdirSync(out, { recursive: true });
const results = [];

async function responsive(page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      document
        .getAnimations()
        .filter(
          (animation) =>
            animation.effect?.getComputedTiming().iterations !== Infinity
        )
        .map((animation) => animation.finished.catch(() => {}))
    );
  });
  const failures = await page.evaluate(() => {
    const width = document.documentElement.clientWidth;
    const failures = [];
    if (document.documentElement.scrollWidth > width + 1)
      failures.push(
        `Document overflow: ${document.documentElement.scrollWidth}/${width}`
      );
    for (const element of document.querySelectorAll(
      'button,input,textarea,select,a,h1,h2,h3,[role="button"],[role="dialog"]'
    )) {
      if (
        !element.getClientRects().length ||
        getComputedStyle(element).visibility === 'hidden'
      )
        continue;
      if (
        element.closest(
          'pre,.markdown-table-scroll,[aria-label="Scrollable multi-judge evaluation matrix"]'
        )
      )
        continue;
      const rect = element.getBoundingClientRect();
      if (
        element.getAttribute('role') === 'dialog' &&
        (rect.top < -1 || rect.bottom > innerHeight + 1)
      )
        failures.push('Dialog clipped vertically');
      if (rect.width > 0 && (rect.left < -1 || rect.right > width + 1))
        failures.push(
          `${element.tagName}: ${(element.getAttribute('aria-label') || element.textContent || '').trim().slice(0, 60)} (${Math.round(rect.left)}..${Math.round(rect.right)}/${width})`
        );
    }
    return failures.slice(0, 12);
  });
  assert.deepEqual(
    failures,
    [],
    'Visible content/controls must fit without being clipped by overflow:hidden'
  );
}
async function panel(page, name) {
  const nav = page.getByRole('navigation', { name: 'Playground panels' });
  if (await nav.isVisible()) await nav.getByRole('button', { name }).click();
}
async function history(page) {
  await panel(page, /^Models/);
  await page
    .getByRole('button', { name: 'Select saved conversation', exact: true })
    .click();
  const search = page.getByRole('searchbox', {
    name: 'Search conversation history',
  });
  if (await search.isVisible()) await search.fill('New chat');
  await page.getByRole('option').first().click();
}

async function main() {
  const browser = await playwright[browserName].launch();
  async function check(
    name,
    viewport,
    role,
    authenticated,
    action,
    empty = false
  ) {
    const start = Date.now();
    const context = await browser.newContext({
      viewport: { width: viewport[0], height: viewport[1] },
      reducedMotion: 'reduce',
      ...(browserName !== 'firefox' && viewport[0] <= 844
        ? { isMobile: true, hasTouch: true }
        : {}),
    });
    const fixture = await fixtures(context, role, authenticated, empty);
    const page = await context.newPage();
    page.setDefaultTimeout(20000);
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    const result = {
      name,
      viewport,
      browser: browserName,
      transport: 'isolated browser fixtures; no live backend/provider',
      status: 'passed',
    };
    fixture.capture = async (stage) => {
      const file = `${String(results.length + 1).padStart(3, '0')}-${name}-${viewport.join('x')}-${stage}.png`;
      await page.screenshot({ path: path.join(out, file), fullPage: true });
      result.states = [...(result.states || []), { stage, screenshot: file }];
    };
    try {
      await action(page, fixture);
      await responsive(page);
      result.layout = 'passed';
      result.interactions = 'passed';
      result.pageErrors = errors;
      assert.deepEqual(
        fixture.unexpected,
        [],
        'All network requests must use explicit fixtures'
      );
      assert.deepEqual(
        errors,
        [],
        'No browser pageerror events (including vendor SDK errors)'
      );
    } catch (error) {
      result.status = 'failed';
      result.error = error.message;
    }
    const file = `${String(results.length + 1).padStart(3, '0')}-${name.replace(/[^a-z0-9]+/gi, '-')}-${viewport.join('x')}.png`;
    await page
      .screenshot({ path: path.join(out, file), fullPage: true })
      .catch(() => {});
    result.screenshot = file;
    result.seconds = (Date.now() - start) / 1000;
    result.requests = fixture.requests;
    results.push(result);
    console.log(
      `${result.status.toUpperCase()} ${name} ${viewport.join('x')}${result.error ? ': ' + result.error.slice(0, 450) : ''}`
    );
    await context.close();
    fs.writeFileSync(
      path.join(out, 'results.json'),
      JSON.stringify(results, null, 2)
    );
  }
  try {
    // Refuse a normal dev/prod build: these checks require explicit fake server configuration.
    const response = await fetch(base + '/api/version');
    const version = await response.json();
    assert.equal(
      version.environment,
      'test',
      'Start the isolated server with NEXT_PUBLIC_APP_ENV=test'
    );
    for (const viewport of viewports) {
      await check(
        'landing-menu-and-tutorial',
        viewport,
        'student',
        false,
        async (page) => {
          await page.goto(base);
          await page
            .getByRole('heading', { name: 'Welcome to Cogitatis AI!' })
            .waitFor();
          const menu = page.getByRole('button', { name: 'Toggle menu' });
          if (await menu.isVisible()) {
            await menu.click();
            await page
              .getByRole('link', { name: 'Demos', exact: true })
              .filter({ visible: true })
              .click();
            assert.equal(await menu.getAttribute('aria-expanded'), 'false');
          }
          await responsive(page);
          await page
            .getByRole('button', { name: 'Sign Up Tutorial', exact: true })
            .click();
          await page.getByRole('dialog').waitFor();
          await responsive(page);
          await page.getByRole('button', { name: 'Close tutorial' }).click();
          assert(
            await page
              .getByRole('button', { name: "I'm an Educator" })
              .isVisible()
          );
          assert(
            await page
              .getByRole('button', { name: "I'm a Student" })
              .isVisible()
          );
        }
      );
      for (const role of ['educator', 'student']) {
        await check(
          `${role}-signin-and-signup`,
          viewport,
          role,
          false,
          async (page) => {
            await page.goto(`${base}/${role}/login`);
            await page.waitForLoadState('networkidle');
            await page.getByPlaceholder('Enter your email').waitFor();
            await page
              .getByPlaceholder('Enter your email')
              .fill('responsive-layout@qa.example.invalid');
            await page
              .getByPlaceholder('Enter your password')
              .fill('wrong-password');
            await page.locator('button[type=submit]').click();
            await page
              .getByText('Invalid login credentials', { exact: true })
              .waitFor();
            await responsive(page);
            if (role === 'educator')
              await page.getByRole('tab', { name: 'Sign up' }).click();
            else
              await page
                .getByRole('link', { name: 'Sign up', exact: true })
                .click();
            await page
              .getByRole('button', { name: 'Sign up with Google', exact: true })
              .waitFor();
          }
        );
        await check(
          `${role}-access-code`,
          viewport,
          role,
          true,
          async (page) => {
            await page.goto(`${base}/${role}/access-code`);
            await page.getByPlaceholder('Enter code').waitFor();
            await page.getByPlaceholder('Enter code').fill('LAYOUT-FIXTURE');
            await page
              .getByRole('button', { name: 'Verify and Continue', exact: true })
              .click();
            await page
              .getByRole('heading', { name: /Hi.*Alexandria/ })
              .waitFor();
          }
        );
        await check(
          `${role}-populated-dashboard-navigation`,
          viewport,
          role,
          true,
          async (page) => {
            await page.goto(`${base}/${role}/dashboard`);
            await page
              .getByRole('heading', { name: /Hi.*Alexandria/ })
              .waitFor();
            const open = page.getByRole('button', {
              name: 'Open navigation',
              exact: true,
            });
            if (await open.isVisible()) {
              await open.click();
              const sheet = page.getByRole('dialog');
              await sheet.waitFor();
              await responsive(page);
              await sheet
                .getByRole('button', {
                  name: 'Multi-Model Playground',
                  exact: true,
                })
                .click();
              await page
                .getByRole('heading', { name: 'LLM Playground', exact: true })
                .waitFor();
              assert.equal(await open.getAttribute('aria-expanded'), 'false');
            }
            await page
              .getByRole('button', { name: /Open account menu/ })
              .click();
            await page.getByRole('menuitem', { name: 'Sign Out' }).waitFor();
            await responsive(page);
            await page.keyboard.press('Escape');
          }
        );
        await check(
          `${role}-playground-panels-and-composer`,
          viewport,
          role,
          true,
          async (page) => {
            await page.goto(`${base}/${role}/llm-playground`);
            await page
              .getByRole('heading', { name: 'LLM Playground', exact: true })
              .waitFor();
            const pin = page.getByRole('button', {
              name: 'Pin sidebar',
              exact: true,
            });
            if (await pin.isVisible()) {
              await pin.click();
              await responsive(page);
            }
            await panel(page, /^Models/);
            await page
              .getByRole('heading', { name: 'Response Models', exact: true })
              .waitFor();
            await responsive(page);
            for (const model of ['GPT-6 Luna', 'Gemini 3.8 Flash'])
              await page
                .getByRole('complementary', {
                  name: 'Response models and history',
                })
                .getByRole('button', { name: model, exact: true })
                .click();
            await panel(page, 'Tools');
            await page
              .getByRole('heading', { name: 'Evaluate Responses', exact: true })
              .waitFor();
            await page.getByText('Advanced Settings', { exact: true }).click();
            await responsive(page);
            await panel(page, 'Chat');
            await page
              .getByRole('textbox', { name: 'Message to response models' })
              .fill('Compare these explanations.');
            assert(
              await page
                .getByRole('button', { name: 'Send message', exact: true })
                .isEnabled()
            );
          }
        );
      }
    }
    for (const viewport of [
      [390, 844],
      [1440, 900],
    ]) {
      for (const role of ['educator', 'student']) {
        await check(
          `${role}-password-signin-success`,
          viewport,
          role,
          false,
          async (page) => {
            await page.goto(`${base}/${role}/login`);
            await page.waitForLoadState('networkidle');
            await page
              .getByPlaceholder('Enter your email')
              .fill('responsive-layout@qa.example.invalid');
            await page
              .getByPlaceholder('Enter your password')
              .fill('synthetic-fixture-password');
            await page.locator('button[type=submit]').click();
            await page
              .getByRole('heading', { name: /Hi.*Alexandria/ })
              .waitFor();
            assert(new URL(page.url()).pathname.endsWith(`/${role}/dashboard`));
          }
        );
        await check(
          `${role}-google-signup-handoff`,
          viewport,
          role,
          false,
          async (page) => {
            await page.goto(
              `${base}/${role}/${role === 'educator' ? 'login' : 'signup'}`
            );
            await page.waitForLoadState('networkidle');
            if (role === 'educator')
              await page
                .getByRole('tab', { name: 'Sign up', exact: true })
                .click();
            await page
              .getByRole('button', { name: 'Sign up with Google', exact: true })
              .click();
            await page.waitForURL(
              (url) =>
                url.hostname === 'responsive.invalid' &&
                url.pathname.endsWith('/authorize')
            );
            const destination = new URL(page.url());
            assert.equal(destination.searchParams.get('provider'), 'google');
            assert.equal(
              destination.searchParams.get('redirect_to'),
              `${base}/auth/callback?role=${role}`
            );
            await page
              .getByRole('heading', {
                name: 'OAuth handoff fixture',
                exact: true,
              })
              .waitFor();
          }
        );
        await check(
          `${role}-empty-dashboard`,
          viewport,
          role,
          true,
          async (page) => {
            await page.goto(`${base}/${role}/dashboard`);
            await page
              .getByRole('heading', { name: /Hi.*Alexandria/ })
              .waitFor();
            if (role === 'educator')
              await page
                .getByRole('heading', { name: 'No courses yet', exact: true })
                .waitFor();
          },
          true
        );
        await check(
          `${role}-complete-llm-ui-workflow`,
          viewport,
          role,
          true,
          async (page, fixture) => {
            await page.goto(`${base}/${role}/llm-playground`);
            await page
              .getByRole('heading', { name: 'LLM Playground', exact: true })
              .waitFor();
            const pin = page.getByRole('button', {
              name: 'Pin sidebar',
              exact: true,
            });
            if (await pin.isVisible()) {
              await pin.click();
              await responsive(page);
              await fixture.capture('pinned-sidebar');
            }
            await panel(page, /^Models/);
            for (const model of ['GPT-6 Luna', 'Gemini 3.8 Flash'])
              await page
                .getByRole('complementary', {
                  name: 'Response models and history',
                })
                .getByRole('button', { name: model, exact: true })
                .click();
            await panel(page, 'Chat');
            await page
              .getByRole('textbox', { name: 'Message to response models' })
              .fill(
                'Compare evidence and sources. ' + 'unbrokensource'.repeat(25)
              );
            await page
              .getByRole('button', { name: 'Send message', exact: true })
              .click();
            await page
              .getByRole('button', {
                name: 'Expand GPT-6 Sol response',
                exact: true,
              })
              .waitFor();
            await responsive(page);
            await page.locator('.llm-chat-timeline').evaluate(element => { element.scrollTop = 0; });
            await fixture.capture('comparison');
            await page
              .getByRole('button', {
                name: 'Expand GPT-6 Sol response',
                exact: true,
              })
              .click();
            const dialog = page.getByRole('dialog');
            await dialog.waitFor();
            await responsive(page);
            await fixture.capture('expanded-answer');
            for (let i = 0; i < 5; i++) {
              await page.keyboard.press('Tab');
              assert(
                await dialog.evaluate((element) =>
                  element.contains(document.activeElement)
                ),
                'Expanded answer must retain keyboard focus'
              );
            }
            await page.keyboard.press('Escape');
            await dialog.waitFor({ state: 'hidden' });
            await panel(page, 'Tools');
            await page
              .getByRole('button', { name: 'Run Evaluation', exact: true })
              .click();
            await panel(page, 'Chat');
            await page
              .getByRole('heading', { name: 'Multi-judge evaluation matrix' })
              .waitFor();
            const matrix = page.getByRole('region', {
              name: 'Scrollable multi-judge evaluation matrix',
            });
            await matrix.getByRole('button').first().click();
            await page
              .getByRole('dialog', { name: 'Evaluation details' })
              .waitFor();
            await responsive(page);
            await fixture.capture('judge-details');
            await page
              .getByRole('button', { name: 'Close evaluation details' })
              .click();
            await panel(page, 'Tools');
            await page
              .getByRole('button', { name: 'Single Judge', exact: true })
              .click();
            await page
              .getByRole('button', { name: 'Run Evaluation', exact: true })
              .click();
            await panel(page, 'Tools');
            await page
              .getByRole('textbox', { name: 'Synthesis custom prompt' })
              .fill('Combine the verified evidence.');
            await page
              .getByRole('button', {
                name: 'Synthesize Selected Turn',
                exact: true,
              })
              .click();
            await panel(page, 'Chat');
            await page
              .getByText('Synthesis: compare evidence and verify sources.', {
                exact: true,
              })
              .waitFor();
            await responsive(page);
            await history(page);
            await page
              .getByRole('button', {
                name: 'Expand GPT-6 Sol response',
                exact: true,
              })
              .waitFor();
            await panel(page, /^Models/);
            await page
              .getByRole('button', { name: 'New Chat', exact: true })
              .first()
              .click();
            await page
              .getByRole('heading', { name: 'Start a Conversation' })
              .waitFor();
            await history(page);
            await panel(page, /^Models/);
            page.once('dialog', (d) => d.accept());
            await page
              .getByRole('button', { name: 'Delete conversation', exact: true })
              .click();
            await panel(page, 'Chat');
            await page
              .getByRole('heading', { name: 'Start a Conversation' })
              .waitFor();
            assert(
              fixture.requests.some((request) =>
                request.path.endsWith('/respond/stream')
              )
            );
            assert(
              fixture.requests.filter((request) =>
                request.path.endsWith('/evaluate/stream')
              ).length === 2
            );
            assert(
              fixture.requests.some((request) =>
                request.path.endsWith('/synthesize/stream')
              )
            );
          }
        );
      }
    }
  } finally {
    await browser.close();
    const failed = results.filter((result) => result.status !== 'passed');
    fs.writeFileSync(
      path.join(out, 'REPORT.md'),
      [
        '# Responsive browser verification',
        '',
        `Transport: mocked browser data/auth/streaming; **no live database, OAuth or provider qualification**.`,
        '',
        `Browser: ${browserName}. Passed: ${results.length - failed.length}. Failed: ${failed.length}.`,
        '',
        '| Scenario | Viewport | Result | Screenshot |',
        '|---|---|---|---|',
        ...results.map(
          (result) =>
            `| ${result.name} | ${result.viewport.join('×')} | ${result.status} | [View](${result.screenshot}) |`
        ),
        '',
        ...failed.map(
          (result) => `## ${result.name}\n\n\`\`\`text\n${result.error}\n\`\`\``
        ),
      ].join('\n')
    );
    console.log(`Report: ${out}/REPORT.md`);
    if (failed.length) process.exitCode = 1;
  }
}
main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
