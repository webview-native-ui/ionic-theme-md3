import { test, expect, type Locator } from '@playwright/test';
import { actionSheetTypes, alertTypes, loadingTypes, modalTypes, selectTypes, toastTypes } from '../src/app/overlay-types';
import type { Page } from 'playwright-core';
import deviceScheme from './fixtures/android17-device-colors.json';
import {
  expectDeviceColorPairs,
  expectDeviceColors,
  expectDeviceToggleColors,
  expectDeviceAlertFocusColors,
  mockDeviceColors,
  gotoDevicePage,
  sendCompatibilityDeviceColors,
} from './device-colors';

/**
 * Screenshot tests for all routes defined in index.routes.ts
 *
 * This test suite captures full-page screenshots for each route
 * to ensure visual consistency across the application.
 */

interface IPath {
  path: string;
  name: string;
}

const typesPath = (path: IPath, types: string[]): IPath[] => {
  return types.map((type) => ({ path: `${path.path}?type=${type}`, name: `${path.name}:${type}` }));
};

const routes = [
  { path: '/main/index/color-palette', name: 'color-palette' },
  ...typesPath({ path: '/main/index/action-sheet', name: 'action-sheet' }, actionSheetTypes),
  ...typesPath({ path: '/main/index/alert', name: 'alert' }, alertTypes),
  { path: '/main/index/button', name: 'button' },
  { path: '/main/index/toolbar-badge', name: 'toolbar-badge' },
  { path: '/main/index/checkbox', name: 'checkbox' },
  { path: '/main/index/range', name: 'range' },
  ...typesPath({ path: '/main/index/toast', name: 'toast' }, toastTypes),
  { path: '/main/index/toggle', name: 'toggle' },
  { path: '/main/index/segment', name: 'segment' },
  ...typesPath({ path: '/main/index/modal', name: 'modal' }, modalTypes),
  { path: '/main/index/card', name: 'card' },
  { path: '/main/index/chip', name: 'chip' },
  { path: '/main/index/breadcrumbs', name: 'breadcrumbs' },
  { path: '/main/index/searchbar', name: 'searchbar' },
  { path: '/main/index/popover', name: 'popover' },
  ...typesPath({ path: '/main/index/progress-indicators', name: 'progress-indicators' }, loadingTypes),
  { path: '/main/index/floating-action-button', name: 'floating-action-button' },
  ...typesPath({ path: '/main/index/select', name: 'select' }, selectTypes),
  { path: '/main/index/radio', name: 'radio' },
  { path: '/main/index/date-and-time-pickers', name: 'date-and-time-pickers' },
  { path: '/main/index/accordion', name: 'accordion' },
  { path: '/main/index/inputs', name: 'inputs' },
  { path: '/main/index/item-list', name: 'item-list' },
  { path: '/main/index/reorder', name: 'reorder' },
  { path: '/main/index/tabs', name: 'tabs' },
  { path: '/main/index/toolbar', name: 'toolbar' },
].sort(() => Math.random() - 0.5);

const prepareScreenShot = async (page: Page, routeName: string) => {
  await expect(page.locator('ion-content[role="main"]:visible')).toHaveClass(/hydrated/);
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
  });
  if (routeName === 'alert:no-cancel' || routeName === 'alert:preferred') {
    // Initial autofocus can precede Ionic's focus-visible listener. Exercise a real keyboard state.
    const alert = page.locator('ion-alert:not(.overlay-hidden)');
    const focused = alert.locator(routeName === 'alert:no-cancel' ? '.alert-button-role-destructive' : '.alert-button-role-preferred');
    await expect(focused).toBeVisible();
    await alert.locator('.alert-wrapper').focus();
    await page.keyboard.press('Tab');
    if (routeName === 'alert:preferred') await page.keyboard.press('Tab');
    await expect(focused).toBeFocused();
    await expect(focused).toHaveClass(/ion-focused/);
  }
  if (routeName === 'toolbar-badge') {
    // Keep both directions and the unaffected-control examples in one image.
    await page.setViewportSize({ width: 1200, height: 1000 });
    return;
  }
  if (!routeName.includes(':')) {
    const scrollHeight = await page.locator('ion-content[role="main"]:visible').evaluate(async (el: any) => {
      const scrollEl = await el.getScrollElement();
      return scrollEl.scrollHeight;
    });
    await page.setViewportSize({ width: 1200, height: scrollHeight });
  }
};

test.describe('Screenshot Tests - All Routes', () => {
  for (const route of routes) {
    test(`should match screenshot for ${route.name}`, async ({ page }) => {
      // Set E2E testing flag to disable animations
      await page.addInitScript(() => ((window as any).IONIC_E2E_TESTING = true));
      await page.goto(route.name === 'select:popover' ? route.path.split('?')[0] : route.path, { waitUntil: 'networkidle' });
      if (route.name === 'select:popover') {
        await page.locator('app-select .select-popover').click();
        await expect(page.locator('ion-popover:not(.overlay-hidden)')).toBeVisible();
        await expect(page.locator('ion-alert')).toHaveCount(0);
      }
      await prepareScreenShot(page, route.name);
      await expect(page).toHaveScreenshot(`${route.name}.png`, {
        fullPage: true,
        threshold: route.name === 'searchbar' ? 0.05 : 0.2,
        animations: 'disabled',
        mask: [page.locator('ion-spinner')],
      });
    });
  }
});

async function openSegmentPage(page: Page, width: number) {
  await page.setViewportSize({ width, height: 844 });
  await page.goto('/main/index/segment', { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
}

const horizontalBounds = (locator: Locator) =>
  locator.evaluate((element) => {
    const { left, right, width } = element.getBoundingClientRect();
    return { left, right, width };
  });

for (const { size, paint, target, corner } of [
  { size: 'default', paint: '40px', target: '48px', corner: '20px' },
  { size: 'large', paint: '56px', target: '56px', corner: '28px' },
]) {
  for (const width of [320, 600]) {
    test(`connected segment toolbars at ${width}px (${size})`, async ({ page }) => {
      await page.addInitScript(() => ((window as any).IONIC_E2E_TESTING = true));
      await openSegmentPage(page, width);

      for (const [name, label] of [
        ['no-actions', 'Filter messages'],
        ['with-actions', 'Reservation view'],
      ]) {
        const group = page.getByRole('tablist', { name: label, exact: true });
        const toolbar = page.locator('ion-toolbar').filter({ has: group });
        await group.evaluate((element, large) => element.classList.toggle('segment-group-large', large), size === 'large');
        // Keep the control at its own height even when the toolbar is taller.
        await toolbar.evaluate((element) => element.style.setProperty('--min-height', '64px'));
        const last = group.locator('ion-segment-button').last();
        const native = last.locator('[part~="native"]');
        await expect(last).toHaveCSS('height', target);
        await expect(native).toHaveCSS('height', paint);
        // On a default button this point lies inside the transparent touch target.
        await last.click({ position: { x: 20, y: 2 } });
        await expect(native).toHaveAttribute('aria-selected', 'true');
        await expect(native).toHaveCSS('border-top-left-radius', corner);

        const segment = await horizontalBounds(group);
        const bar = await horizontalBounds(toolbar);
        expect(segment.width).toBeLessThan(bar.width);
        if (name === 'with-actions') {
          expect(segment.left).toBeGreaterThanOrEqual((await horizontalBounds(toolbar.locator('[slot="start"]'))).right);
          expect(segment.right).toBeLessThanOrEqual((await horizontalBounds(toolbar.locator('[slot="end"]'))).left);
        }
        // The last option has the longest label in both examples.
        const text = last.locator('ion-label');
        await expect(text).toBeVisible();
        expect(await text.evaluate((label) => label.clientWidth >= label.scrollWidth)).toBe(true);
        const button = await horizontalBounds(last);
        const labelBounds = await horizontalBounds(text);
        const inset = labelBounds.left - button.left;
        expect(inset).toBeCloseTo(button.right - labelBounds.right, 0);
        if (width === 600) expect(inset).toBeCloseTo(24, 0);
        else if (name === 'with-actions') expect(inset).toBeLessThan(24);
        await page.mouse.move(0, 0);
        await expect(toolbar).toHaveScreenshot(`segment-toolbar-${name}-${width}${size === 'large' ? '-large' : ''}.png`, {
          animations: 'disabled',
        });
      }
    });
  }
}

test('connected segment sizes in page content', async ({ page }) => {
  await openSegmentPage(page, 390);
  for (const [label, size, paint, target] of [
    ['Booking options', 'default', '40px', '48px'],
    ['Large calendar view', 'large', '56px', '56px'],
  ]) {
    const group = page.getByRole('tablist', { name: label, exact: true });
    const button = group.locator('ion-segment-button').first();
    await expect(button).toHaveCSS('height', target);
    await expect(button.locator('[part~="native"]')).toHaveCSS('height', paint);
    await group.evaluate((element) => element.scrollIntoView({ block: 'center' }));
    await button.click({ trial: true });
    await page.mouse.move(0, 0);
    await expect(group).toHaveScreenshot(`segment-content-${size}.png`, { animations: 'disabled' });
  }
});

for (const width of [320, 411]) {
  test(`connected segment content width at ${width}px`, async ({ page }) => {
    await openSegmentPage(page, width);
    const group = page.getByRole('tablist', { name: 'Booking options' });
    const book = group.getByRole('tab', { name: 'Book' });
    const notes = group.getByRole('tab', { name: 'Notes' });

    // The Android wrap_content example measures 88 + 2 + 88 dp.
    await expect(book).toHaveCSS('width', '88px');
    await expect(notes).toHaveCSS('width', '88px');
    await expect(group).toHaveCSS('width', '178px');
    const section = await horizontalBounds(page.locator('section.section-example').filter({ has: group }));
    const bounds = await horizontalBounds(group);
    expect(bounds.left - section.left).toBeCloseTo(section.right - bounds.right, 0);

    const notesButton = group.locator('ion-segment-button[value="notes"]');
    const label = notesButton.locator('ion-label');
    await label.evaluate((element) => (element.textContent = 'Reservation details'));
    await expect(notesButton.getByRole('tab')).toHaveAccessibleName('Reservation details');
    await expect(book).toHaveCSS('width', '88px');
    const longer = await horizontalBounds(notesButton);
    const text = await horizontalBounds(label);
    expect(longer.width).toBeGreaterThan(88);
    expect(text.left - longer.left).toBeCloseTo(longer.right - text.right, 0);
    expect(await label.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);
    expect(await group.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);

    await group.evaluate((element) => element.scrollIntoView({ block: 'center' }));
    await notesButton.click({ trial: true });
    await page.mouse.move(0, 0);
    await expect(group).toHaveScreenshot(`segment-content-width-${width}.png`, { animations: 'disabled' });
  });
}

test.describe('Screenshot Tests - Dark Mode', () => {
  for (const route of routes) {
    test(`should match dark mode screenshot for ${route.name}`, async ({ page }) => {
      // Set E2E testing flag to disable animations
      await page.addInitScript(() => ((window as any).IONIC_E2E_TESTING = true));
      await page.goto(route.name === 'select:popover' ? route.path.split('?')[0] : route.path, { waitUntil: 'networkidle' });
      if (route.name === 'select:popover') {
        await page.locator('app-select .select-popover').click();
        await expect(page.locator('ion-popover:not(.overlay-hidden)')).toBeVisible();
        await expect(page.locator('ion-alert')).toHaveCount(0);
      }
      await page.evaluate(async () => {
        document.documentElement.classList.add('ion-palette-dark');
      });
      await prepareScreenShot(page, route.name);
      await expect(page).toHaveScreenshot(`${route.name}-dark.png`, {
        fullPage: true,
        threshold: route.name === 'searchbar' ? 0.05 : 0.2,
        animations: 'disabled',
        mask: [page.locator('ion-spinner')],
      });
    });
  }
});

// Native bridge responses are fixed; conversion, role application and mode selection are real.
for (const mode of ['light', 'dark'] as const) {
  test.describe(`Screenshot Tests - Device colors ${mode}`, () => {
    for (const route of routes) {
      test(`should match device ${mode} screenshot for ${route.name}`, async ({ page }) => {
        await mockDeviceColors(page, mode);
        const manualOverlay = route.name === 'popover' || route.name.startsWith('select:') || route.name.startsWith('modal:');
        await gotoDevicePage(page, manualOverlay ? route.path.split('?')[0] : route.path, mode);
        await expectDeviceColors(page, mode);
        if (route.name === 'color-palette') await expectDeviceColorPairs(page, mode);
        if (route.name === 'toggle') await expectDeviceToggleColors(page, mode);
        if (route.name === 'popover') {
          await page.locator('#click-trigger-item').click();
          await expect(page.locator('ion-popover:not(.overlay-hidden) [part~=content]')).toBeVisible();
        } else if (route.name.startsWith('select:')) {
          const type = route.name.split(':')[1];
          const select = page.locator(`app-select ion-select.select-${type}`);
          await expect(select).toHaveJSProperty('interface', type);
          const presentEvents: Record<string, string> = {
            alert: 'ionAlertDidPresent',
            'action-sheet': 'ionActionSheetDidPresent',
            popover: 'ionPopoverDidPresent',
            modal: 'ionModalDidPresent',
          };
          await Promise.all([
            page.evaluate(
              (eventName) =>
                new Promise<void>((resolve) => {
                  document.addEventListener(eventName, () => resolve(), { once: true });
                }),
              presentEvents[type],
            ),
            select.click(),
          ]);
          await expect(page.locator(`ion-${type}:not(.overlay-hidden)`)).toBeVisible();
          if (type === 'alert') {
            // Capture an actual pointer-selected state, rather than version-specific initial dialog focus.
            const apple = page.locator('ion-alert').getByRole('radio', { name: 'Apple', exact: true });
            await apple.click();
            await expect(apple).toHaveAttribute('aria-checked', 'true');
          }
        } else if (route.name.startsWith('modal:')) {
          const type = route.name.split(':')[1];
          await page
            .locator('app-modal ion-item')
            .filter({ hasText: new RegExp(`^present:${type}$`) })
            .click();
          await expect(page.locator('ion-modal.show-modal [part~=content][role=dialog]')).toBeVisible();
        }
        await prepareScreenShot(page, route.name);
        if (route.name === 'alert:no-cancel' || route.name === 'alert:preferred')
          await expectDeviceAlertFocusColors(page, mode, route.name === 'alert:preferred');
        await expect(page).toHaveScreenshot(`device-${route.name}-${mode}.png`, {
          fullPage: true,
          animations: 'disabled',
          mask: [page.locator('ion-spinner')],
        });
      });
    }
  });
}

for (const mode of ['light', 'dark'] as const) {
  test(`should match device ${mode} screenshot after a six-role native update`, async ({ page }) => {
    await mockDeviceColors(page, mode);
    await gotoDevicePage(page, '/main/index/color-palette', mode);
    await expectDeviceColors(page, mode);
    await expectDeviceColorPairs(page, mode);
    await sendCompatibilityDeviceColors(page, mode);
    await prepareScreenShot(page, 'color-palette');
    await expect(page).toHaveScreenshot(`device-compatibility-${mode}.png`, { fullPage: true, animations: 'disabled' });
  });
}

for (const mode of ['light', 'dark'] as const) {
  test(`should match device ${mode} screenshot for an active range pin`, async ({ page }) => {
    await mockDeviceColors(page, mode);
    await gotoDevicePage(page, '/main/index/range', mode);
    await expectDeviceColors(page, mode);
    const range = page.locator('app-range .section-example ion-range').first();
    await expect(range).toHaveClass(/hydrated/);
    await range.evaluate((element) => {
      const control = element as HTMLElement & { pin: boolean; value: number };
      control.pin = true;
      control.value = 50;
    });
    await range.scrollIntoViewIfNeeded();
    const knob = range.locator('[part~=knob]');
    const bounds = await knob.boundingBox();
    if (!bounds) throw new Error('Range knob is not rendered');
    await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
    await page.mouse.down();
    await page.mouse.move(bounds.x + bounds.width / 2 + 20, bounds.y + bounds.height / 2, { steps: 5 });
    try {
      await expect(range).toHaveClass(/range-pressed/);
      const pin = range.locator('[part~=pin]');
      await expect(pin).toBeVisible();
      const rgb = (hex: string) => `rgb(${[1, 3, 5].map((offset) => parseInt(hex.slice(offset, offset + 2), 16)).join(', ')})`;
      await expect(pin).toHaveCSS('background-color', rgb(deviceScheme[mode].inverseSurface));
      await expect(pin).toHaveCSS('color', rgb(deviceScheme[mode].inverseOnSurface));
      await expect(range).toHaveScreenshot(`device-range-pin-${mode}.png`, { animations: 'disabled' });
    } finally {
      await page.mouse.up();
    }
  });
}
