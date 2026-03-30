import { AnimatedSprite, Container, Texture } from "pixi.js";
import {
  pixelGirlIdleTexture,
  pixelGirlRun1Texture,
  pixelGirlRun2Texture,
  pixelGirlRun3Texture,
  pixelGirlRun4Texture,
} from "./textures/pixel-girl";
import type { EntityLike, EntityType, Input, Rect, Vector2 } from "./type";

type State = "idle" | "run" | "jump";

const stateTextures: Record<State, Texture[]> = {
  idle: [pixelGirlIdleTexture],
  run: [pixelGirlRun1Texture, pixelGirlRun2Texture, pixelGirlRun3Texture, pixelGirlRun4Texture],
  // TODO
  jump: [pixelGirlIdleTexture],
};

const animationSpeed = 0.1;
const moveSpeed = 1.2;
const hitboxBuffer = 0.01;

export class PixelGirl {
  // Logic
  facing: -1 | 1 = 1;
  state: State = "idle";
  type: EntityType = "Player";
  position = { x: 0, y: 0 };
  velocity = { x: 0, y: 0 };
  // TODO
  hitboxRange = { x: 6, y: 8 };

  // Renderer
  view: Container = new Container();
  private sprite: AnimatedSprite = new AnimatedSprite(stateTextures["idle"]);

  constructor() {
    this.sprite.anchor.set(0.5, 1);
    this.sprite.animationSpeed = animationSpeed;

    this.view.label = "PixelGirl";
    this.view.addChild(this.sprite);
  }

  get hitbox(): Rect {
    return this.getHitboxByPosition(this.position);
  }

  getHitboxByPosition(pos: Vector2): Rect {
    return {
      left: pos.x - this.hitboxRange.x * this.sprite.anchor.x,
      right: pos.x + this.hitboxRange.x * (1 - this.sprite.anchor.x),
      top: pos.y - this.hitboxRange.y * this.sprite.anchor.y + hitboxBuffer,
      bottom: pos.y + this.hitboxRange.y * (1 - this.sprite.anchor.y) - hitboxBuffer,
    };
  }

  input(input: Input) {
    this.velocity.x = 0;
    if (input.left) {
      this.facing = -1;
      this.velocity.x -= moveSpeed;
    } else if (input.right) {
      this.facing = 1;
      this.velocity.x += moveSpeed;
    } else {
    }
  }

  onCollide(entity: EntityLike) {
    console.log("collide entity", entity);
  }

  render() {
    this.updateState();
    this.updateTexture();
    this.updateAnimation();
    this.updateViewPosition();
  }

  private updateState() {
    if (this.velocity.x !== 0) {
      this.state = "run";
    } else {
      this.state = "idle";
    }
  }

  private updateTexture() {
    if (this.sprite.textures === stateTextures[this.state]) return;

    this.sprite.textures = stateTextures[this.state];
    this.sprite.play();

    if (stateTextures[this.state].length === 1) {
      this.sprite.stop();
    }
  }

  private updateAnimation() {
    this.sprite.scale.x = this.facing;
  }

  private updateViewPosition() {
    // 1. Rendering sync
    this.view.x = Math.floor(this.position.x);
    this.view.y = Math.floor(this.position.y);

    // 2. Juice it!
  }
}
