import { afterEach, describe, expect, it, vi } from 'vitest';
import { createSelectAutoAdvanceProps, focusNextFormField } from './form-auto-advance.js';

describe('form-auto-advance helpers', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('auto-advances to the next visible empty field after committed select change', () => {
    class FakeControl {
      value = '';
      visible = true;
      focus = vi.fn();
      constructor(value: string, visible = true) {
        this.value = value;
        this.visible = visible;
      }
      getClientRects() {
        return this.visible ? [{}] : [];
      }
    }
    vi.stubGlobal('HTMLInputElement', FakeControl);
    vi.stubGlobal('HTMLTextAreaElement', class {});
    vi.stubGlobal('HTMLSelectElement', class {});

    const first = new FakeControl('dome');
    const filled = new FakeControl('already-filled');
    const hidden = new FakeControl('', false);
    const nextEmpty = new FakeControl('');

    const fakeContainer = {
      querySelectorAll: () => [first, filled, hidden, nextEmpty],
    } as unknown as HTMLElement;

    vi.stubGlobal('document', { body: fakeContainer });
    vi.stubGlobal('window', {
      requestAnimationFrame: (cb: () => void) => {
        cb();
        return 1;
      },
    });

    focusNextFormField(first as unknown as HTMLElement, fakeContainer);
    expect(filled.focus).not.toHaveBeenCalled();
    expect(hidden.focus).not.toHaveBeenCalled();
    expect(nextEmpty.focus).toHaveBeenCalledTimes(1);
  });

  it('skips auto-advance while browsing options with arrow keys, but advances on pointer or Enter', () => {
    const onValue = vi.fn();
    const arrowNavRef = { current: false };
    const handlers = createSelectAutoAdvanceProps(onValue, arrowNavRef);

    const fakeTarget = {
      value: '4mp',
      closest: () => null,
    } as unknown as HTMLSelectElement;

    const rafSpy = vi.fn();
    vi.stubGlobal('document', { body: { querySelectorAll: () => [] } });
    vi.stubGlobal('window', { requestAnimationFrame: rafSpy });

    handlers.onKeyDown({ key: 'ArrowDown' } as never);
    handlers.onChange({ target: fakeTarget, currentTarget: fakeTarget } as never);
    expect(onValue).toHaveBeenCalledWith('4mp');
    expect(rafSpy).not.toHaveBeenCalled();

    handlers.onPointerDown();
    handlers.onChange({ target: fakeTarget, currentTarget: fakeTarget } as never);
    expect(rafSpy).toHaveBeenCalledTimes(1);

    handlers.onKeyDown({ key: 'ArrowDown' } as never);
    handlers.onKeyDown({ key: 'Enter' } as never);
    handlers.onChange({ target: fakeTarget, currentTarget: fakeTarget } as never);
    expect(rafSpy).toHaveBeenCalledTimes(2);
  });
});
