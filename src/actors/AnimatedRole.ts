import { SpriteNode, TextureManager } from "../renderer";
import type { FrameDef, FrameUV, TextureHandle } from "../renderer";
import type { GRole, GRoleState } from "./GRole";

export type { FrameDef } from "../renderer";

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
  sprite: SpriteNode;

  readonly collisionWidth: number;
  readonly collisionHeight: number;

  private maxSpeed: number;

  private constructor(
    config: CharacterConfig,
    textureHandle: TextureHandle,
    animUVs: Map<string, FrameUV[]>,
  ) {
    this.maxSpeed = config.speed;
    this.collisionWidth = config.collisionWidth;
    this.collisionHeight = config.collisionHeight;

    const scale = config.spriteScale ?? 3;

    // Create sprite node
    this.sprite = new SpriteNode();
    this.sprite.textureHandle = textureHandle;
    this.sprite.animationSpeed = 0.03;
    this.sprite.setAnimations(animUVs);

    // Determine frame size from first idle frame
    const firstFrame = config.animations.idle[0];
    const displayW = firstFrame.width * scale;
    const displayH = firstFrame.height * scale;
    this.sprite.setSize(
      displayW,
      displayH,
      config.anchor?.x ?? 0.5,
      config.anchor?.y ?? 1,
    );

    // Set initial animation
    this.sprite.setAnimation("idle");
    this.sprite.play();
  }

  /** Factory: load sprite sheet and build frame UVs */
  static async create(
    config: CharacterConfig,
    textureManager: TextureManager,
  ): Promise<AnimatedRole> {
    const handle = await textureManager.load(config.textureUrl);
    const animUVs = TextureManager.buildFrameUVs(
      config.animations,
      handle.width,
      handle.height,
    );
    return new AnimatedRole(config, handle, animUVs);
  }

  // ── Public API ──

  setState(state: GRoleState): void {
    if (this.state === state) return;
    this.state = state;
    this.sprite.setAnimation(state);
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
    // Animation update is driven by SpriteNode.update() called from game loop
  }
}
