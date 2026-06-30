import { Container } from "pixi.js";
import type { GRole } from "./actors/GRole";
import { InputSystem } from "./systems/InputSystem";

const moveSpeed = 240;

// Horizontal acceleration / friction
const groundAccel = 2800;
const groundFriction = 1600;

export class Player {
  facing: -1 | 1 = 1;
  position = { x: 0, y: 0 };
  velocity = { x: 0 };

  view: Container = new Container();

  private role: GRole;

  constructor(role: GRole) {
    this.role = role;
    this.role.sprite.anchor.set(0.5, 1);

    this.view.label = "Player";
    this.view.addChild(this.role.sprite);
  }

  update(dt: number) {
    this.handleInput(dt);
    this.position.x += this.velocity.x * dt;
    this.role.update(dt);
  }

  syncView() {
    this.view.x = Math.floor(this.position.x);
    this.view.y = this.position.y;
  }

  private handleInput(dt: number) {
    const left = InputSystem.isPressed("ArrowLeft");
    const right = InputSystem.isPressed("ArrowRight");

    if (left && !right) {
      this.facing = -1;
      this.velocity.x -= groundAccel * dt;
      this.velocity.x = Math.max(this.velocity.x, -moveSpeed);
    } else if (right && !left) {
      this.facing = 1;
      this.velocity.x += groundAccel * dt;
      this.velocity.x = Math.min(this.velocity.x, moveSpeed);
    } else {
      if (this.velocity.x > 0) {
        this.velocity.x = Math.max(0, this.velocity.x - groundFriction * dt);
      } else if (this.velocity.x < 0) {
        this.velocity.x = Math.min(0, this.velocity.x + groundFriction * dt);
      }
    }

    if ("updateAnimation" in this.role) {
      (this.role as any).updateAnimation(this.velocity.x);
    }

    if (this.facing === -1) {
      this.role.sprite.scale.x = -Math.abs(this.role.sprite.scale.x);
    } else {
      this.role.sprite.scale.x = Math.abs(this.role.sprite.scale.x);
    }
  }
}
