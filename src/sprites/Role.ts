import type { AnimatedSprite } from "pixi.js";

export type State =
  | "standing_east"
  | "standing_west"
  | "idle_east"
  | "idle_west"
  | "run_east"
  | "run_west"
  | "jump_east"
  | "jump_west";

export interface Role {
  state: State;
  sprite: AnimatedSprite;

  update(): void;
}
