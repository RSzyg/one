import type { AnimatedSprite } from "pixi.js";

export type GRoleState = "idle" | "walk";

export interface GRole {
  state: GRoleState;
  sprite: AnimatedSprite;

  readonly collisionWidth: number;
  readonly collisionHeight: number;

  setState(state: GRoleState): void;
  update(dt: number): void;
}
