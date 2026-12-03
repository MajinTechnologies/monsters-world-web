import { describe, it, expect, beforeEach, vi } from 'vitest';
import { MENU_HTML } from './menuHtml';
import { TabBar, type TabId } from './TabBar';
import { MenuUI } from './MenuUI';

const LOCKED_TABS: Array<{ id: string; tab: TabId }> = [
  { id: 'tab-coleccion', tab: 'collection' },
  { id: 'tab-gacha', tab: 'gacha' },
  { id: 'tab-tienda', tab: 'shop' },
];

const UNLOCKED_TABS: Array<{ id: string; tab: TabId }> = [
  { id: 'tab-jugar', tab: 'home' },
  { id: 'tab-config', tab: 'settings' },
];

function el(id: string): HTMLElement {
  return document.getElementById(id) as HTMLElement;
}

function injectMenu(): void {
  document.body.innerHTML = MENU_HTML;
}

interface TabBarHarness {
  onTabChange: ReturnType<typeof vi.fn>;
  onTabLocked: ReturnType<typeof vi.fn>;
}

function setupTabBar(): TabBarHarness {
  injectMenu();
  const onTabChange = vi.fn();
  const onTabLocked = vi.fn();
  new TabBar({ onTabChange, onTabLocked });
  return { onTabChange, onTabLocked };
}

describe('TabBar locked tabs gate', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    vi.restoreAllMocks();
  });

  it.each(LOCKED_TABS)(
    'test_TabBar_clickLockedTab_$id_callsOnTabLockedOnly',
    ({ id, tab }) => {
      // Arrange
      const { onTabChange, onTabLocked } = setupTabBar();
      const homeBtn = el('tab-jugar');
      const lockedBtn = el(id);
      expect(lockedBtn.getAttribute('aria-disabled')).toBe('true');
      expect(lockedBtn.classList.contains('tab-locked')).toBe(true);
      expect(homeBtn.classList.contains('text-game-orange')).toBe(true);
      expect(lockedBtn.classList.contains('text-game-gray')).toBe(true);

      // Act
      lockedBtn.click();

      // Assert: callback gate
      expect(onTabLocked).toHaveBeenCalledTimes(1);
      expect(onTabLocked).toHaveBeenCalledWith(tab);
      expect(onTabChange).not.toHaveBeenCalled();

      // Assert: highlight stays on Home, locked tab keeps its gray style
      expect(homeBtn.classList.contains('text-game-orange')).toBe(true);
      expect(homeBtn.classList.contains('text-game-gray')).toBe(false);
      expect(lockedBtn.classList.contains('text-game-gray')).toBe(true);
      expect(lockedBtn.classList.contains('text-game-orange')).toBe(false);
    },
  );

  it.each(UNLOCKED_TABS)(
    'test_TabBar_clickUnlockedTab_$id_callsOnTabChange',
    ({ id, tab }) => {
      // Arrange
      const { onTabChange, onTabLocked } = setupTabBar();
      const unlockedBtn = el(id);
      expect(unlockedBtn.getAttribute('aria-disabled')).toBeNull();
      expect(unlockedBtn.classList.contains('tab-locked')).toBe(false);

      // Act
      unlockedBtn.click();

      // Assert
      expect(onTabChange).toHaveBeenCalledTimes(1);
      expect(onTabChange).toHaveBeenCalledWith(tab);
      expect(onTabLocked).not.toHaveBeenCalled();
      expect(unlockedBtn.classList.contains('text-game-orange')).toBe(true);
      expect(unlockedBtn.classList.contains('text-game-gray')).toBe(false);
    },
  );
});

describe('MENU_HTML locked tab markup', () => {
  beforeEach(() => {
    injectMenu();
  });

  it.each(LOCKED_TABS)(
    'test_menuHtml_$id_isLockedForAssistiveTechAndStyled',
    ({ id }) => {
      const btn = el(id);
      expect(btn.classList.contains('tab-btn')).toBe(true);
      expect(btn.classList.contains('tab-locked')).toBe(true);
      expect(btn.getAttribute('aria-disabled')).toBe('true');
    },
  );

  it.each(UNLOCKED_TABS)(
    'test_menuHtml_$id_isNotLocked',
    ({ id }) => {
      const btn = el(id);
      expect(btn.classList.contains('tab-btn')).toBe(true);
      expect(btn.classList.contains('tab-locked')).toBe(false);
      expect(btn.getAttribute('aria-disabled')).toBeNull();
    },
  );

  it('test_menuHtml_constructionModal_showsExpectedConstructionCopy', () => {
    expect(el('construction-modal').textContent).toContain('Pasto recién cortado');
  });
});

describe('MenuUI locked tab integration', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="ui-inner"></div>';
    localStorage.clear();
  });

  it('test_MenuUI_clickLockedTab_opensConstructionModalWithoutLeavingHome', () => {
    // Arrange: full menu without Phaser (MenuUI and screens are DOM-only)
    const ui = new MenuUI('ui-inner');
    ui.init();
    ui.showScreen('home');
    expect(el('screen-home').classList.contains('hidden')).toBe(false);
    expect(el('construction-modal').classList.contains('hidden')).toBe(true);

    // Act
    el('tab-coleccion').click();

    // Assert: modal shown, home still the active screen/highlight
    expect(el('construction-modal').classList.contains('hidden')).toBe(false);
    expect(el('screen-home').classList.contains('hidden')).toBe(false);
    expect(el('tab-jugar').classList.contains('text-game-orange')).toBe(true);
    expect(el('tab-coleccion').classList.contains('text-game-gray')).toBe(true);
  });
});
