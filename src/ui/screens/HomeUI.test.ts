import { describe, it, expect, beforeEach } from 'vitest';
import { MENU_HTML } from '../menuHtml';
import { HomeUI } from './HomeUI';

function el(id: string): HTMLElement {
  return document.getElementById(id) as HTMLElement;
}

/** Injects the real menu template; optionally simulates a previously activated background. */
function setup(backgroundReady = false): HomeUI {
  document.body.innerHTML = MENU_HTML;
  if (backgroundReady) {
    el('home-bg').classList.remove('hidden');
    el('home-bg').classList.add('ready');
  }
  return new HomeUI();
}

describe('HomeUI background lifecycle', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('test_HomeUI_show_revealsScreenAndMarksBackgroundReady', () => {
    // Arrange
    const ui = setup();
    expect(el('screen-home').classList.contains('hidden')).toBe(true);
    expect(el('home-bg').classList.contains('hidden')).toBe(true);
    expect(el('home-bg').classList.contains('ready')).toBe(false);

    // Act
    ui.show();

    // Assert
    expect(el('screen-home').classList.contains('hidden')).toBe(false);
    expect(el('home-bg').classList.contains('hidden')).toBe(false);
    expect(el('home-bg').classList.contains('ready')).toBe(true);
  });

  it('test_HomeUI_hide_hidesScreenAndClearsBackgroundReady', () => {
    // Arrange: background activated by a previous show()
    const ui = setup(true);
    expect(el('screen-home').classList.contains('hidden')).toBe(true);
    expect(el('home-bg').classList.contains('hidden')).toBe(false);
    expect(el('home-bg').classList.contains('ready')).toBe(true);

    // Act
    ui.hide();

    // Assert
    expect(el('screen-home').classList.contains('hidden')).toBe(true);
    expect(el('home-bg').classList.contains('hidden')).toBe(true);
    expect(el('home-bg').classList.contains('ready')).toBe(false);
  });

  it('test_HomeUI_constructor_isNullSafeWhenBackgroundAbsent', () => {
    // Arrange: only the screen exists — #home-bg is missing from the DOM
    document.body.innerHTML = '<div id="screen-home" class="screen hidden"></div>';

    // Act + Assert
    let ui: HomeUI | null = null;
    expect(() => {
      ui = new HomeUI();
    }).not.toThrow();
    expect(ui).toBeInstanceOf(HomeUI);
    expect(() => ui?.show()).not.toThrow();
    expect(() => ui?.hide()).not.toThrow();
    expect(el('screen-home').classList.contains('hidden')).toBe(true);
  });
});
