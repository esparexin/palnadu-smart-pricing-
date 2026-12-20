export const MANDATORY_VIEWPORTS = [
  { name: '320x568', width: 320, height: 568 },
  { name: '360x640', width: 360, height: 640 },
  { name: '375x812-iphone-13-mini', width: 375, height: 812 },
  { name: '390x844', width: 390, height: 844 },
  { name: '430x932', width: 430, height: 932 },
  { name: '667x375-landscape', width: 667, height: 375 },
  { name: '768x1024', width: 768, height: 1024 },
  { name: '1024x768', width: 1024, height: 768 },
  { name: '1280x800', width: 1280, height: 800 },
  { name: '1366x768', width: 1366, height: 768 },
  { name: '1440x900', width: 1440, height: 900 },
  { name: '1920x1080', width: 1920, height: 1080 },
] as const;

export const APP_ROUTE_MATRIX = [
  {
    app: 'web',
    dir: 'apps/web',
    routes: [
      '/',
      '/storefronts',
      '/s/palnadu-demo',
      '/s/palnadu-demo/basket',
      '/admin',
      '/admin/products',
      '/admin/quotations',
    ],
  },
  {
    app: 'storefront',
    dir: 'apps/storefront',
    routes: [
      '/s/palnadu-demo',
      '/s/palnadu-demo/categories',
      '/s/palnadu-demo/products/demo-dome-camera',
      '/s/palnadu-demo/basket',
      '/s/palnadu-demo/quotations',
    ],
  },
  {
    app: 'admin',
    dir: 'apps/admin',
    routes: [
      '/',
      '/about',
      '/admin',
      '/admin/products',
      '/admin/products/new',
      '/admin/quotations',
    ],
  },
] as const;

export interface DomAuditResult {
  overflowPx: number;
  hasMain: boolean;
  h1Count: number;
  hasSkipLink: boolean;
  unlabeledButtons: string[];
  unlabeledInputs: string[];
  brokenImages: number;
  clippedControls: string[];
  overlaps: string[];
  smallTouchTargets: string[];
}

export const DOM_AUDIT_EXPRESSION = `(() => {
  const vw = window.innerWidth;
  const sw = document.documentElement.scrollWidth;
  const isVisible = (el) => {
    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const hasMain = Boolean(document.querySelector('main'));
  const h1Count = [...document.querySelectorAll('h1')].filter((el) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }).length;
  const hasSkipLink = Boolean(document.querySelector('a.skip-link, a[href="#main-content"]'));

  const unlabeledButtons = [];
  const unlabeledInputs = [];
  const clippedControls = [];
  const smallTouchTargets = [];
  const interactiveBoxes = [];

  const hasAccessibleName = (el) => {
    if (el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || el.getAttribute('title')) return true;
    if (el.closest('label')) return true;
    return Boolean(el.id && document.querySelector('label[for="' + CSS.escape(el.id) + '"]'));
  };

  for (const el of document.querySelectorAll('button, a, input, select, textarea')) {
    if (!isVisible(el)) continue;
    const r = el.getBoundingClientRect();
    const tag = el.tagName.toLowerCase();
    const label = (el.getAttribute('aria-label') || el.getAttribute('title') || el.textContent || '').trim();
    if (tag === 'button' && !label) unlabeledButtons.push(el.outerHTML.slice(0, 80));
    if ((tag === 'input' || tag === 'select' || tag === 'textarea') && el.getAttribute('type') !== 'hidden' && !hasAccessibleName(el)) {
      unlabeledInputs.push(el.outerHTML.slice(0, 80));
    }

    if (r.right > vw + 2 || r.left < -2) {
      clippedControls.push(tag + ':' + label.slice(0, 30) + ' (x=' + Math.round(r.left) + '..' + Math.round(r.right) + ', vw=' + vw + ')');
    }

    const isPrimaryControl = tag === 'button' || (tag === 'a' && (el.className.includes('rounded-') || el.className.includes('touch-target')));
    if (vw <= 430 && isPrimaryControl && r.height < 42) {
      smallTouchTargets.push(tag + ':' + label.slice(0, 25) + ' (' + Math.round(r.width) + 'x' + Math.round(r.height) + ')');
    }

    if (r.width >= 20 && r.height >= 20 && !el.closest('.sr-only')) {
      const isFixed = window.getComputedStyle(el).position === 'fixed' || Boolean(el.closest('.fixed'));
      if (!isFixed) interactiveBoxes.push({ el, r, label: tag + ':' + label.slice(0, 20) });
    }
  }

  const overlaps = [];
  for (let i = 0; i < interactiveBoxes.length; i++) {
    for (let j = i + 1; j < interactiveBoxes.length; j++) {
      const a = interactiveBoxes[i];
      const b = interactiveBoxes[j];
      if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
      const isInputTogglePair =
        a.el.parentElement === b.el.parentElement &&
        ((a.el.tagName === 'INPUT' && /^button:(Show|Hide|Clear)/i.test(b.label)) ||
          (b.el.tagName === 'INPUT' && /^button:(Show|Hide|Clear)/i.test(a.label)));
      if (isInputTogglePair) continue;
      const dx = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
      const dy = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
      if (dx > 4 && dy > 4) {
        overlaps.push(a.label + ' <-> ' + b.label);
      }
    }
  }

  const brokenImages = [...document.querySelectorAll('img')].filter(
    (img) => isVisible(img) && img.complete && img.naturalWidth === 0,
  ).length;

  return {
    overflowPx: Math.max(0, sw - vw),
    hasMain,
    h1Count,
    hasSkipLink,
    unlabeledButtons,
    unlabeledInputs,
    brokenImages,
    clippedControls,
    overlaps,
    smallTouchTargets,
  };
})()`;

export function assertDomAuditClean(
  context: string,
  res: DomAuditResult,
  strictH1 = true,
): string[] {
  const issues: string[] = [];
  if (res.overflowPx > 0) issues.push(`${context}: horizontal overflow ${res.overflowPx}px`);
  if (!res.hasMain) issues.push(`${context}: missing <main> landmark`);
  if (!res.hasSkipLink) issues.push(`${context}: missing skip-navigation link`);
  if (strictH1 && res.h1Count < 1) issues.push(`${context}: missing visible <h1>`);
  if (res.unlabeledButtons.length > 0)
    issues.push(`${context}: unlabeled buttons ${res.unlabeledButtons.join('; ')}`);
  if (res.unlabeledInputs.length > 0)
    issues.push(`${context}: unlabeled form controls ${res.unlabeledInputs.join('; ')}`);
  if (res.brokenImages > 0) issues.push(`${context}: ${res.brokenImages} broken visible images`);
  if (res.clippedControls.length > 0)
    issues.push(`${context}: clipped controls ${res.clippedControls.slice(0, 3).join('; ')}`);
  if (res.overlaps.length > 0)
    issues.push(`${context}: overlapping controls ${res.overlaps.slice(0, 3).join('; ')}`);
  if (res.smallTouchTargets.length > 0) {
    issues.push(
      `${context}: small mobile touch targets ${res.smallTouchTargets.slice(0, 3).join('; ')}`,
    );
  }
  return issues;
}
