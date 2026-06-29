import { Container } from "pixi.js";
import type { EntityLike, EntityType, PlayerLike, Rect, Vector2 } from "./type";
import type { GRole } from "./actors/GRole";
import { InputSystem } from "./systems/InputSystem";

const moveSpeed = 240;

// Horizontal acceleration / friction
const groundAccel = 2800;
const groundFriction = 1600;

export class Player implements PlayerLike {
  facing: -1 | 1 = 1;
  type: Extract<EntityType, "Player"> = "Player";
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

  onCollide(entity: EntityLike) {
    console.log("collide entity", entity);
  }

  update(dt: number) {
    this.handleInput(dt);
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

  getBounds(): Rect {
    return this.getBoundsByPosition(this.view.position);
  }

  getBoundsByPosition(pos: Vector2): Rect {
    const w = this.role.collisionWidth;
    const h = this.role.collisionHeight;
    const ax = this.role.sprite.anchor.x;
    const ay = this.role.sprite.anchor.y;

    return {
      left: pos.x - w * ax,
      right: pos.x + w * (1 - ax),
      top: pos.y - h * ay,
      bottom: pos.y + h * (1 - ay),
    };
  }

  getXByEdge(edgeX: number, pos: "left" | "right") {
    const w = this.role.collisionWidth;
    const ax = this.role.sprite.anchor.x;
    if (pos === "left") return edgeX + w * ax;
    return edgeX - w * (1 - ax);
  }
}
