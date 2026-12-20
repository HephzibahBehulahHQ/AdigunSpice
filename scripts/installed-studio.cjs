// Run with Playwright and a Linux desktop Chromium supporting the PWA DevTools domain.
const {chromium} = require('playwright');
const assert = require('node:assert/strict');

(async () => {
  const base = new URL('/', process.env.ADIGUN_TEST_URL || 'http://127.0.0.1:3001').href;
  const context = await chromium.launchPersistentContext('', {
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    viewport: null,
    headless: false,
    args: ['--ozone-platform=headless', '--window-size=1440,960']
  });
  try {
    const page = await context.newPage();
    await page.goto(base, {waitUntil:'domcontentloaded'});
    const tab = await context.newCDPSession(page);
    const manifest = await tab.send('Page.getAppManifest');
    assert.deepEqual(manifest.errors, []);
    assert.equal(manifest.manifest.startUrl, base + '#studio');
    await page.waitForFunction(() => navigator.serviceWorker.controller);
    assert.deepEqual((await tab.send('Page.getInstallabilityErrors')).installabilityErrors, []);
    const browser = await context.browser().newBrowserCDPSession();
    await browser.send('PWA.install', {manifestId: base, installUrlOrBundleUrl: base});
    await browser.send('PWA.changeAppUserSettings', {manifestId: base, displayMode:'standalone'});
    for (const offline of [false, true]) {
      await context.setOffline(offline);
      const next = context.waitForEvent('page');
      await browser.send('PWA.launch', {manifestId: base});
      const app = await next;
      await app.waitForURL(base + '#studio', {waitUntil:'domcontentloaded'});
      if (offline) {
        const retry = app.getByRole('button', {name:'Try again'});
        await retry.waitFor();
        assert.equal(await app.locator('iframe').count(), 0);
        await context.setOffline(false);
        await retry.click();
      }
      await app.frameLocator('#native-studio').locator('.menu').first().waitFor({state:'attached', timeout:60000});
      assert.equal(app.url(), base + '#studio');
      assert(await app.evaluate(() => matchMedia('(display-mode: standalone)').matches));
      assert.deepEqual(await app.evaluate(() => caches.keys()), []);
      console.log('PASS standalone launch', offline ? 'after offline Retry' : 'online');
      await app.close();
    }
  } finally { await context.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
