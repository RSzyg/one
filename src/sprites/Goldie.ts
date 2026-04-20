import { AnimatedSprite, Assets, Rectangle, Texture } from "pixi.js";
import type { Role, State } from "./Role";
import { extractSpriteAnimations } from "./helper";

const baseTexture = await Assets.load<Texture>("/assets/goldie.png");
baseTexture.source.style.scaleMode = "nearest";

const sheetAnimations: Record<State, Texture[]> = {
  standing_east: extractSpriteAnimations(baseTexture, [
    new Rectangle(0, 48, 32, 24),
    new Rectangle(32, 48, 32, 24),
  ]),
  standing_west: extractSpriteAnimations(baseTexture, [
    new Rectangle(64, 48, 32, 24),
    new Rectangle(96, 48, 32, 24),
  ]),
  idle_east: extractSpriteAnimations(baseTexture, [
    new Rectangle(0, 128, 32, 24),
    new Rectangle(32, 128, 32, 24),
  ]),
  idle_west: extractSpriteAnimations(baseTexture, [
    new Rectangle(64, 128, 32, 24),
    new Rectangle(96, 128, 32, 24),
  ]),
  run_east: extractSpriteAnimations(baseTexture, [
    new Rectangle(0, 248, 32, 24),
    new Rectangle(32, 248, 32, 24),
    new Rectangle(64, 248, 32, 24),
    new Rectangle(96, 248, 32, 24),
  ]),
  run_west: extractSpriteAnimations(baseTexture, [
    new Rectangle(0, 288, 32, 24),
    new Rectangle(32, 288, 32, 24),
    new Rectangle(64, 288, 32, 24),
    new Rectangle(96, 288, 32, 24),
  ]),
  jump_east: [],
  jump_west: [],
};

export class Goldie implements Role {
  state: State;
  sprite: AnimatedSprite;

  constructor(state: State) {
    this.state = state;
    this.sprite = new AnimatedSprite(sheetAnimations[state]);

    this.sprite.label = "Goldie";
  }

  update() {
    if (this.sprite.textures === sheetAnimations[this.state]) return;

    this.sprite.textures = sheetAnimations[this.state];
    this.sprite.play();
  }
}
