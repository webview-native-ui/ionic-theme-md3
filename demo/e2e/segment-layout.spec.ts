import { expect, test, type Page } from '@playwright/test';

// Mount the initial selection before Ionic connects the component.
async function mountStatusGroup(page: Page, scrollable: boolean) {
  const content = page.locator('app-segment ion-content');
  const section = content.locator('section.section-example');
  await section.evaluate((parent, useIonicScrolling) => {
    const group = document.createElement('ion-segment');
    group.className = 'segment-group';
    group.setAttribute('aria-label', 'Booking status');
    group.scrollable = useIonicScrolling;
    group.value = useIonicScrolling ? 'Cancelled' : 'All';
    for (const status of ['All', 'Awaiting confirmation', 'Awaiting payment', 'Confirmed', 'Cancelled']) {
      const button = document.createElement('ion-segment-button');
      button.value = status;
      const label = document.createElement('ion-label');
      label.textContent = status;
      button.append(label);
      group.append(button);
    }
    parent.prepend(group);
  }, scrollable);

  const group = page.getByRole('tablist', { name: 'Booking status' });
  await group.evaluate((element) => element.scrollIntoView({ block: 'center' }));
  expect(await group.evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(true);
  return group;
}

test.describe('connected segment layout options', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 844 });
    await page.goto('/main/index/segment', { waitUntil: 'networkidle' });
  });

  test('segment-expand restores the full content width', async ({ page }) => {
    const group = page.getByRole('tablist', { name: 'Booking options' });
    await expect(group).toHaveCSS('width', '178px');
    const contentWidth = await group.evaluate((element) => {
      const parent = element.parentElement!;
      const style = getComputedStyle(parent);
      return parent.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    });
    await group.evaluate((element) => element.classList.add('segment-expand'));
    await expect(group).toHaveCSS('width', contentWidth + 'px');
  });

  test('overflowing choices can be scrolled and selected', async ({ page }) => {
    const group = await mountStatusGroup(page, false);
    const last = group.getByRole('tab', { name: 'Cancelled' });
    await expect(last).not.toBeInViewport();
    await group.hover();
    await page.mouse.wheel(800, 0);
    // Check before the click, which would otherwise scroll its target into view.
    await expect(last).toBeInViewport({ ratio: 0.99 });
    await group.locator('ion-segment-button').filter({ hasText: 'Cancelled' }).click();
    await expect(last).toHaveAttribute('aria-selected', 'true');

    const content = page.locator('app-segment ion-content');
    expect(
      await content.evaluate(async (element) => {
        const scroller = await (element as HTMLIonContentElement).getScrollElement();
        return scroller.scrollWidth <= scroller.clientWidth;
      }),
    ).toBe(true);
  });

  test('scrollable brings the initial selection into view', async ({ page }) => {
    const group = await mountStatusGroup(page, true);
    const selected = group.getByRole('tab', { name: 'Cancelled', selected: true });
    await expect(selected).toBeInViewport({ ratio: 0.99 });
  });
});
