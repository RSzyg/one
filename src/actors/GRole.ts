import type { SpriteNode } from "../renderer";

export type GRoleState = "idle" | "walk";

export interface GRole {
  state: GRoleState;
  sprite: SpriteNode;

  readonly collisionWidth: number;
  readonly collisionHeight: number;

  setState(state: GRoleState): void;
  update(dt: number): void;
}
