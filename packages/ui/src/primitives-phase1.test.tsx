import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { fieldInputClass } from './form-field';
import { MOBILE_ACTION_BAR_SURFACE_CLASS } from './mobile-action-bar';
import { smartQuoteTailwindPreset } from './tailwind-preset';
import { DIALOG_SIZE_CLASS, MOBILE_SHEET_DIALOG_CLASS } from './workflow-dialog-controls';
import { computeHorizontalSnapIndex } from './use-horizontal-scroll-index';

describe('Phase 1 shared UI tokens and primitives', () => {
  it('self-hosts Plus Jakarta Sans with OFL license and centralized motion tokens', () => {
    const tokensCss = readFileSync(resolve(import.meta.dirname, 'tokens.css'), 'utf8');
    const motionCss = readFileSync(resolve(import.meta.dirname, 'storefront-motion.css'), 'utf8');

    expect(
      existsSync(resolve(import.meta.dirname, 'fonts/plus-jakarta-sans-latin-wght.woff2')),
    ).toBe(true);
    expect(existsSync(resolve(import.meta.dirname, 'fonts/OFL.txt'))).toBe(true);
    expect(tokensCss).toContain("@font-face {\n  font-family: 'Plus Jakarta Sans';");
    expect(tokensCss).toContain("url('./fonts/plus-jakarta-sans-latin-wght.woff2')");
    expect(tokensCss).toContain('font-display: swap;');
    expect(tokensCss).toContain('--sq-motion-press:');
    expect(tokensCss).toContain('--sq-scale-press:');
    expect(tokensCss).toContain('--sq-motion-drawer-enter:');
    expect(tokensCss).toContain('--sq-motion-drawer-exit:');
    expect(tokensCss).toContain('--sq-accent: #047857');
    expect(tokensCss).toContain('--sq-accent: #2563eb');
    expect(tokensCss).toContain('--sq-line-strong: #cbd5e1');
    expect(tokensCss).toContain('.touch-target');
    expect(tokensCss).toContain('.pb-safe');
    expect(motionCss).toContain('.sq-snap-x');
    expect(motionCss).toContain('.sq-press');
    expect(motionCss).toContain('.sq-header-scroll');
    expect(motionCss).toContain('.sq-scroll-settle');
    expect(motionCss).toContain('@view-transition');
    expect(motionCss).toContain('sq-drawer-panel-out-right');
    expect(motionCss).toContain('prefers-reduced-motion: reduce');
    expect(smartQuoteTailwindPreset.theme.extend.fontFamily.sans).toEqual(['var(--font-sans)']);
    expect(smartQuoteTailwindPreset.theme.extend.colors.line.strong).toBe('var(--sq-line-strong)');
  });

  it('uses solid opaque hairline surface on MobileActionBar and flat dialog borders', () => {
    expect(MOBILE_ACTION_BAR_SURFACE_CLASS).toContain('bg-surface-card');
    expect(MOBILE_ACTION_BAR_SURFACE_CLASS).toContain('border-line');
    expect(MOBILE_ACTION_BAR_SURFACE_CLASS).not.toContain('shadow-lg');
    expect(DIALOG_SIZE_CLASS.md).toContain('border-line');
    expect(DIALOG_SIZE_CLASS.md).not.toContain('shadow-xl');
    expect(MOBILE_SHEET_DIALOG_CLASS).toContain('max-sm:mt-auto');
  });

  it('applies accessible 44px height and hairline token classes in fieldInputClass', () => {
    const normal = fieldInputClass(false);
    const errored = fieldInputClass(true);

    expect(normal).toContain('min-h-[44px]');
    expect(normal).toContain('border-line-strong');
    expect(errored).toContain('border-red-500');
  });

  it('computes active horizontal snap index accurately from real scroll geometry', () => {
    const offsets = [0, 290, 580, 870];

    expect(computeHorizontalSnapIndex(0, 340, 1200, offsets)).toBe(0);
    expect(computeHorizontalSnapIndex(280, 340, 1200, offsets)).toBe(1);
    expect(computeHorizontalSnapIndex(600, 340, 1200, offsets)).toBe(2);
    expect(computeHorizontalSnapIndex(860, 340, 1200, offsets)).toBe(3);
    expect(computeHorizontalSnapIndex(0, 1200, 1200, offsets)).toBe(0);
  });
});
