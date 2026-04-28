export class InputSystem {
  static currentKeys = new Set<string>();
  static previousKeys = new Set<string>();

  static init() {
    window.addEventListener("keydown", this.handleKeydown);
    window.addEventListener("keyup", this.handleKeyup);
  }

  static destroy() {
    window.removeEventListener("keydown", this.handleKeydown);
    window.removeEventListener("keyup", this.handleKeyup);
  }

  static update() {
    this.previousKeys = new Set(this.currentKeys);
  }

  static isPressed(code: string) {
    return this.currentKeys.has(code);
  }

  static isJustPressed(code: string) {
    return this.currentKeys.has(code) && !this.previousKeys.has(code);
  }

  static isJustReleased(code: string) {
    return !this.currentKeys.has(code) && this.previousKeys.has(code);
  }

  private static handleKeydown = (e: KeyboardEvent) => {
    this.currentKeys.add(e.code);
  };

  private static handleKeyup = (e: KeyboardEvent) => {
    this.currentKeys.delete(e.code);
  };
}
