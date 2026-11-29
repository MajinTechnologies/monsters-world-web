/**
 * HomeUI — pantalla principal (Jugar).
 * Avatar placeholder + 3 botones: Campaña, Online, Mundial.
 */

export class HomeUI {
  private screen: HTMLElement;
  private homeBg: HTMLElement | null;

  constructor() {
    this.screen = document.getElementById('screen-home')!;
    this.homeBg = document.getElementById('home-bg');
  }

  show(): void {
    this.screen.classList.remove('hidden');
    if (this.homeBg) {
      this.homeBg.classList.remove('hidden');
      this.homeBg.classList.add('ready');
    }
  }

  hide(): void {
    this.screen.classList.add('hidden');
    if (this.homeBg) {
      this.homeBg.classList.add('hidden');
      this.homeBg.classList.remove('ready');
    }
  }
}
