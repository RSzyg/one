import { AnimatedSprite, Assets, Rectangle, Texture } from "pixi.js";
import type { GRole, GRoleState } from "./GRole";

// ── Frame cropping from sprite sheet ──

export interface FrameDef {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface CharacterAnimConfig {
  idle: FrameDef[];
  walk: FrameDef[];
}

export interface CharacterConfig {
  textureUrl: string;
  animations: CharacterAnimConfig;
  speed: number;
  collisionWidth: number;
  collisionHeight: number;
  anchor?: { x: number; y: number };
  spriteScale?: number;
}

// ── Character class ──

export class AnimatedRole implements GRole {
  state: GRoleState = "idle";
  sprite: AnimatedSprite;

  readonly collisionWidth: number;
  readonly collisionHeight: number;

  private animTextures: Map<GRoleState, Texture[]>;
  private maxSpeed: number;

  private constructor(
    config: CharacterConfig,
    animTextures: Map<GRoleState, Texture[]>,
  ) {
    this.maxSpeed = config.speed;
    this.collisionWidth = config.collisionWidth;
    this.collisionHeight = config.collisionHeight;
    this.animTextures = animTextures;

    const scale = config.spriteScale ?? 3;

    const idleTextures = animTextures.get("idle")!;
    this.sprite = new AnimatedSprite(idleTextures);
    this.sprite.anchor.set(config.anchor?.x ?? 0.5, config.anchor?.y ?? 1);
    this.sprite.scale.set(scale);
    this.sprite.animationSpeed = 0.03;
    this.sprite.play();
  }

  /** Factory: load sprite sheet and build frame textures */
  static async create(config: CharacterConfig): Promise<AnimatedRole> {
    const animTextures = await AnimatedRole.buildTextures(config);
    return new AnimatedRole(config, animTextures);
  }

  /** Build texture arrays from frame definitions */
  static async buildTextures(
    config: CharacterConfig,
  ): Promise<Map<GRoleState, Texture[]>> {
    const baseTexture = await Assets.load(config.textureUrl);
    baseTexture.source.style.scaleMode = "nearest";

    const map = new Map<GRoleState, Texture[]>();

    for (const state of ["idle", "walk"] as GRoleState[]) {
      const frames = config.animations[state];
      const textures = frames.map(
        (def) =>
          new Texture({
            source: baseTexture.source,
            frame: new Rectangle(def.x, def.y, def.width, def.height),
          }),
      );
      map.set(state, textures);
    }

    return map;
  }

  // ── Public API ──

  setState(state: GRoleState): void {
    if (this.state === state) return;
    this.state = state;

    const textures = this.animTextures.get(state)!;
    this.sprite.textures = textures;
    this.sprite.play();
  }

  updateAnimation(velocityX: number): void {
    const absVel = Math.abs(velocityX);
    const threshold = 5;

    if (absVel < threshold) {
      this.setState("idle");
      this.sprite.animationSpeed = 0.03;
    } else {
      this.setState("walk");
      const speedRatio = absVel / this.maxSpeed;
      this.sprite.animationSpeed = 0.06 + speedRatio * 0.04;
    }
  }

  update(_dt: number): void {
    // Animation is driven by updateAnimation() called from Player
  }
}
