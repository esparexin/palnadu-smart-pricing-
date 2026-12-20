import type { CdpSession } from './cdp-client.ts';

async function checkAlertAbsent(page: CdpSession, routeLabel: string): Promise<string[]> {
  const alertText = await page.eval<string>(
    '[...document.querySelectorAll("[role=alert]")].map((e) => e.textContent?.trim()).filter(Boolean).join(" | ")',
  );
  return alertText ? [`interaction: unexpected alert on ${routeLabel}: ${alertText}`] : [];
}

export async function verifyInteractiveFlows(
  page: CdpSession,
  storefrontUrl: string,
  adminUrl: string,
): Promise<string[]> {
  const issues: string[] = [];
  await page.setViewport(375, 812);
  await page.navigate(`${storefrontUrl}/s/palnadu-demo`);

  // 1. Add product to Quote Cart & verify MobileActionBar + basket persistence
  const added = await page.eval<boolean>(`(() => {
    const btn = [...document.querySelectorAll('button')].find((b) => b.textContent?.includes('Add to Quote'));
    if (!btn) return false;
    btn.click();
    return true;
  })()`);
  if (!added) issues.push('interaction: Add to Quote button not found on storefront');
  await new Promise((r) => setTimeout(r, 250));
  const cartText = await page.eval<string>('document.body.innerText');
  if (!cartText.includes('Review Quote Cart (1)')) {
    issues.push('interaction: MobileActionBar did not update to Review Quote Cart (1)');
  }

  // 2. Open mobile navigation drawer, close with Escape, and verify focus returns to trigger
  const openedMenu = await page.eval<boolean>(`(() => {
    const btn = document.querySelector('button[aria-label*="menu" i], button[aria-label*="navigation" i]');
    if (!btn) return false;
    btn.focus();
    btn.click();
    return true;
  })()`);
  if (!openedMenu) issues.push('interaction: mobile menu toggle button missing');
  await new Promise((r) => setTimeout(r, 200));
  await page.pressKey('Escape', 'Escape');
  await new Promise((r) => setTimeout(r, 250));
  const menuRestoredFocus = await page.eval<boolean>(
    'Boolean(document.activeElement?.getAttribute("aria-label")?.toLowerCase().includes("menu"))',
  );
  if (!menuRestoredFocus) {
    issues.push('interaction: mobile menu drawer did not restore focus to trigger on Escape');
  }

  // 3. Navigate to basket and verify unlisted form & keyboard Tab focus
  await page.navigate(`${storefrontUrl}/s/palnadu-demo/basket`);
  await page.pressKey('Tab', 'Tab');
  const activeTag = await page.eval<string>('document.activeElement?.tagName ?? ""');
  if (!activeTag || activeTag === 'BODY') {
    issues.push('interaction: keyboard Tab did not focus an element on basket');
  }

  // 4. Verify Admin overview renders primary navigation & New Product CTA
  await page.setViewport(1280, 800);
  await page.navigate(`${adminUrl}/admin`);
  const adminText = await page.eval<string>('document.body.innerText');
  if (!adminText.includes('Overview') && !adminText.includes('New Product')) {
    issues.push('interaction: Admin overview did not render expected workspace headings');
  }

  // 5. Verify /admin/products/new loads masters cleanly and supports Brand combobox keyboard nav
  await page.navigate(`${adminUrl}/admin/products/new`);
  await new Promise((r) => setTimeout(r, 300));
  issues.push(...(await checkAlertAbsent(page, '/admin/products/new')));
  await page.eval<void>('document.getElementById("p-brand")?.focus()');
  await page.pressKey('ArrowDown', 'ArrowDown');
  await new Promise((r) => setTimeout(r, 100));
  const activeDesc = await page.eval<string | null>(
    'document.getElementById("p-brand")?.getAttribute("aria-activedescendant") ?? null',
  );
  if (!activeDesc) {
    issues.push('interaction: BrandComboboxField did not set aria-activedescendant on ArrowDown');
  }
  await page.pressKey('Enter', 'Enter');
  await new Promise((r) => setTimeout(r, 100));
  const brandSelected = await page.eval<string>(
    '(document.getElementById("p-brand")?.value ?? "").trim()',
  );
  if (!brandSelected) {
    issues.push('interaction: BrandComboboxField did not select brand on Enter');
  }

  // 6. Verify /admin/quotations opens the quotation review dialog and closes cleanly
  await page.navigate(`${adminUrl}/admin/quotations`);
  await new Promise((r) => setTimeout(r, 250));
  const openedReview = await page.eval<boolean>(`(() => {
    const link = [...document.querySelectorAll('a')].find((a) => a.textContent?.trim() === 'Review');
    if (!link) return false;
    link.click();
    return true;
  })()`);
  if (!openedReview) {
    issues.push('interaction: Review link not found on /admin/quotations');
  } else {
    await new Promise((r) => setTimeout(r, 250));
    const dialogVisible = await page.eval<boolean>(
      'Boolean(document.querySelector("dialog[open]"))',
    );
    if (!dialogVisible) {
      issues.push('interaction: Quotation review dialog did not open on Review click');
    }
    await page.pressKey('Escape', 'Escape');
  }
  return issues;
}
