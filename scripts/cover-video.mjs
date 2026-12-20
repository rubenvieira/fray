// Run with a local Vite URL and a frame directory. Set PROBE=1 for a contact sheet run.
import { mkdir, writeFile } from 'node:fs/promises';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const [, , url, dir] = process.argv;
await mkdir(dir, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome',
  args: [
    '--no-sandbox',
    '--enable-gpu',
    '--ignore-gpu-blocklist',
    '--use-angle=vulkan',
    '--enable-features=Vulkan',
    '--enable-unsafe-webgpu',
    '--disable-gpu-watchdog',
  ],
});
try {
  const page = await browser.newPage({ viewport: { width: 1024, height: 640 }, ignoreHTTPSErrors: true });
  page.setDefaultTimeout(90000);
  page.on('pageerror', (e) => console.error(e.message));
  const probe = !!process.env.PROBE;
  await page.goto(url);
  await page.waitForFunction(() => window.__fabricDev && !document.body.classList.contains('loading'));
  await page.keyboard.press('2');
  await page.waitForTimeout(1800);
  await page.evaluate(() => window.__fabricDev({ op: 'drive' }));
  for (let i = 0; i < 315; i++) {
    if (i === 18) {
      await page.mouse.move(345, 167);
      await page.mouse.down();
    }
    if (i >= 19 && i <= 98) {
      const u = (i - 18) / 80,
        t = u * u * (3 - 2 * u);
      await page.mouse.move(345 + 280 * t, 167 + 420 * t);
    }
    if (i === 99) await page.mouse.up();
    if (i === 116) {
      await page.keyboard.press('1');
      await page.mouse.move(410, 372);
      await page.mouse.down();
    }
    if (i > 116 && i <= 193) {
      const u = (i - 116) / 77,
        t = u * u * (3 - 2 * u);
      await page.mouse.move(410 - 130 * t, 372 - 28 * t);
    }
    if (i === 239) await page.mouse.up();
    const save = !probe || i % 15 === 0;
    const data = await page.evaluate(async (save) => {
      const blob = await window.__fabricDev({ op: 'frame', dt: 1 / 30 });
      if (!save) return;
      const r = new FileReader();
      return new Promise((resolve) => {
        r.onload = () => resolve(r.result.split(',')[1]);
        r.readAsDataURL(blob);
      });
    }, save);
    if (save) await writeFile(dir + '/' + String(i).padStart(4, '0') + '.jpg', Buffer.from(data, 'base64'));
    if (i % 30 === 0) console.log(i);
  }
} finally {
  await browser.close();
}
