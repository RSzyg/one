import { Sprite, Texture } from "pixi.js";
import type { GRole, GRoleState } from "./GRole";
import type { Vector2 } from "../type";

type JumpAnimState = "idle" | "squash" | "stretch" | "return";

const JUMP_SQUASH_DUR = 0.05;
const JUMP_STRETCH_DUR = 0.05;
const JUMP_RETURN_DUR = 0.15;

// 缩放系数（可以激进一点）
const SQUASH_SCALE_X = 1.4; // 宽
const SQUASH_SCALE_Y = 0.5; // 矮
const STRETCH_SCALE_X = 0.7; // 窄
const STRETCH_SCALE_Y = 1.6; // 高

const whiteTexture = Texture.WHITE;

export class Reckie implements GRole {
  public state: GRoleState = "standing";
  public sprite: Sprite;

  public readonly collisionWidth: number;
  public readonly collisionHeight: number;

  private baseScale: Vector2;

  private jumpAnimState: JumpAnimState = "idle";
  private jumpAnimTimer: number = 0;
  private animStartScale: Vector2 = { x: 1, y: 1 };

  constructor(tint: string, width: number, height: number) {
    this.sprite = new Sprite(whiteTexture);
    this.sprite.tint = tint;
    this.sprite.width = width;
    this.sprite.height = height;
    this.baseScale = { x: this.sprite.scale.x, y: this.sprite.scale.y };

    this.collisionWidth = width;
    this.collisionHeight = height;

    this.sprite.anchor.set(0.5, 1); // Anchor at bottom center
  }

  public jump() {
    this.animStartScale.x = this.sprite.scale.x;
    this.animStartScale.y = this.sprite.scale.y;
    this.jumpAnimState = "squash";
    this.jumpAnimTimer = 0;
  }

  public headBump() {
    this.jumpAnimState = "idle";
    this.sprite.scale.set(this.baseScale.x, this.baseScale.y);
  }

  public update(dt: number): void {
    // Juice it! (Animation)
    this.updateJumpAnimation(dt);
  }

  private updateJumpAnimation(dt: number) {
    if (this.jumpAnimState === "idle") {
      // 确保恢复基准缩放
      if (this.sprite.scale.x !== this.baseScale.x || this.sprite.scale.y !== this.baseScale.y) {
        this.sprite.scale.x = this.baseScale.x;
        this.sprite.scale.y = this.baseScale.y;
      }
      return;
    }

    this.jumpAnimTimer += dt;

    let targetX = this.baseScale.x;
    let targetY = this.baseScale.y;
    let duration = 0.1;

    switch (this.jumpAnimState) {
      case "squash":
        targetX = SQUASH_SCALE_X * this.baseScale.x;
        targetY = SQUASH_SCALE_Y * this.baseScale.y;
        duration = JUMP_SQUASH_DUR;
        break;
      case "stretch":
        targetX = STRETCH_SCALE_X * this.baseScale.x;
        targetY = STRETCH_SCALE_Y * this.baseScale.y;
        duration = JUMP_STRETCH_DUR;
        break;
      case "return":
        targetX = this.baseScale.x;
        targetY = this.baseScale.y;
        duration = JUMP_RETURN_DUR;
        break;
    }

    // 计算进度 (0~1)
    let t = this.jumpAnimTimer / duration;
    if (t > 1.0) t = 1.0;

    // 对恢复阶段加一点缓出效果，让回弹更自然
    if (this.jumpAnimState === "return") {
      t = 1 - (1 - t) * (1 - t); // easeOutQuad
    }

    // 直接插值起始 -> 目标
    this.sprite.scale.x = this.animStartScale.x + (targetX - this.animStartScale.x) * t;
    this.sprite.scale.y = this.animStartScale.y + (targetY - this.animStartScale.y) * t;

    // 阶段结束，进入下一阶段
    if (this.jumpAnimTimer >= duration) {
      this.jumpAnimTimer = 0;
      this.animStartScale.x = this.sprite.scale.x;
      this.animStartScale.y = this.sprite.scale.y;

      if (this.jumpAnimState === "squash") {
        this.jumpAnimState = "stretch";
      } else if (this.jumpAnimState === "stretch") {
        this.jumpAnimState = "return";
      } else if (this.jumpAnimState === "return") {
        this.jumpAnimState = "idle";
      }
    }
  }
}
