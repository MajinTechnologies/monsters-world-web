import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { MENU_HTML } from '../menuHtml';
import { LoadingUI } from './LoadingUI';

/**
 * Regression tests for the loading screen.
 *
 * Bug: `#screen-loading` used to lack the `hidden` class. When returning from a
 * battle (`MainMenuScene` -> `returnToLevelSelect`), `MenuUI.init()` re-injects
 * `MENU_HTML` and never calls `LoadingUI.hide()`, so the loading screen stayed
 * visible over `#screen-home` (which is transparent), leaking its
 * `<h1>MONSTERS WORLD</h1>` over the home buttons.
 *
 * Fix: `MENU_HTML` renders `#screen-loading` with `class="screen hidden"` so the
 * default state is hidden; `LoadingUI.show()` removes `hidden` for the normal
 * initial load.
 */

function loadingScreen(): HTMLElement {
  return document.getElementById('screen-loading') as HTMLElement;
}

describe('LoadingUI regression: #screen-loading hidden by default', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('test_MENU_HTML_screenLoadingIsHiddenByDefault', () => {
    // Arrange + Act: inject the real menu template as MenuUI does.
    document.body.innerHTML = MENU_HTML;

    // Assert: the node exists and starts hidden.
    expect(loadingScreen()).not.toBeNull();
    expect(loadingScreen().classList.contains('hidden')).toBe(true);
  });

  it('test_MENU_HTML_reinjectionAfterShow_leavesScreenHidden', () => {
    // Arrange: initial load shows the loading screen.
    document.body.innerHTML = MENU_HTML;
    new LoadingUI(vi.fn()).show();
    expect(loadingScreen().classList.contains('hidden')).toBe(false);

    // Act: simulate returning from battle -> MenuUI re-injects MENU_HTML
    // WITHOUT calling LoadingUI.hide().
    document.body.innerHTML = MENU_HTML;

    // Assert: the freshly injected loading screen is hidden (regression guard).
    expect(loadingScreen().classList.contains('hidden')).toBe(true);
  });

  it('test_LoadingUI_show_removesHiddenClass', () => {
    // Arrange
    document.body.innerHTML = MENU_HTML;
    const ui = new LoadingUI(vi.fn());
    expect(loadingScreen().classList.contains('hidden')).toBe(true);

    // Act
    ui.show();

    // Assert
    expect(loadingScreen().classList.contains('hidden')).toBe(false);
  });

  it('test_LoadingUI_hide_addsHiddenClassBack', () => {
    // Arrange
    document.body.innerHTML = MENU_HTML;
    const ui = new LoadingUI(vi.fn());
    ui.show();
    expect(loadingScreen().classList.contains('hidden')).toBe(false);

    // Act
    ui.hide();

    // Assert
    expect(loadingScreen().classList.contains('hidden')).toBe(true);
  });

  it('test_LoadingUI_start_showsThenHidesAndCallsOnComplete', () => {
    // Arrange
    document.body.innerHTML = MENU_HTML;
    vi.useFakeTimers();
    const onComplete = vi.fn();
    const ui = new LoadingUI(onComplete);

    // Act: startLoading() -> loadingUI.start()
    ui.start();

    // Assert: visible immediately, callback not fired yet.
    expect(loadingScreen().classList.contains('hidden')).toBe(false);
    expect(onComplete).not.toHaveBeenCalled();

    // Act: advance the 3000ms loading timeout.
    vi.advanceTimersByTime(3000);

    // Assert: hidden again and the callback fired exactly once.
    expect(loadingScreen().classList.contains('hidden')).toBe(true);
    expect(onComplete).toHaveBeenCalledTimes(1);
  });
});
