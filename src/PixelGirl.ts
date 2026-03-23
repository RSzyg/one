import { AnimatedSprite, Container, Texture } from "pixi.js";
import {
  pixelGirlIdleTexture,
  pixelGirlRun1Texture,
  pixelGirlRun2Texture,
  pixelGirlRun3Texture,
  pixelGirlRun4Texture,
} from "./texture";
import type { UserInput } from "./type";

type State = "idle" | "run" | "jump";

const stateTextures: Record<State, Texture[]> = {
  idle: [pixelGirlIdleTexture],
  run: [pixelGirlRun1Texture, pixelGirlRun2Texture, pixelGirlRun3Texture, pixelGirlRun4Texture],
  // TODO
  jump: [pixelGirlIdleTexture],
};

const scale = 6;
const animationSpeed = 0.1;
const moveSpeed = 6;

export class PixelGirl {
  public facing: -1 | 1 = 1;
  public state: State = "idle";
  public logicPos = { x: 0, y: 0 };
  public velocity = { x: 0, y: 0 };

  public view: Container = new Container();
  private sprite: AnimatedSprite = new AnimatedSprite(stateTextures["idle"]);

  constructor() {
    this.sprite.anchor.set(0.5, 0.5);
    this.sprite.scale.set(scale);
    this.sprite.animationSpeed = animationSpeed;

    this.view.label = "PixelGirl";
    this.view.addChild(this.sprite);
  }

  public update(input: UserInput, dt: number) {
    this.handleInput(input);
    this.applyPhysics(dt);
    this.updateState();
    this.updateTexture();
    this.updateAnimation();
  }

  private handleInput(input: UserInput) {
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

  private applyPhysics(dt: number) {
    // 1. Calculation
    this.logicPos.x += this.velocity.x * dt;
    this.logicPos.y += this.velocity.y * dt;

    // 2. Resolve collistion
    // this.resolveCollision();

    // 3. Rendering sync
    this.view.x = Math.round(this.logicPos.x);
    this.view.y = Math.round(this.logicPos.y);

    // 4. Juice it!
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
    this.sprite.scale.x = scale * this.facing;
  }
}
