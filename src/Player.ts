import type { EntityLike, EntityType, PlayerLike, Rect, Vector2 } from "./type";
import type { GRole } from "./actors/GRole";
import { Container } from "pixi.js";
import { InputSystem } from "./systems/InputSystem";
import { PhysicsSystem } from "./systems/PhysicsSystem";

const moveSpeed = 240;
const jumpSpeed = 500;

// Horizontal acceleration
const groundAccel = 2800;
const groundFriction = 1600;
const airAccel = 2000;
const airFriction = 300;

// Jump feel
const coyoteTime = 0.1;
const jumpBufferTime = 0.08;
const jumpHoldGravity = 1100;
const jumpReleaseGravity = 1800;
const minJumpTime = 0.1;

export class Player implements PlayerLike {
  facing: -1 | 1 = 1;
  type: Extract<EntityType, "Player"> = "Player";
  position = { x: 0, y: 0 };
  velocity = { x: 0, y: 0 };
  isGrounded = false;

  view: Container = new Container();

  private role: GRole;

  private wasGrounded = false;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;

  private isJumping = false;
  private jumpHeld = false;
  private jumpTimer = 0;

  constructor(role: GRole) {
    this.role = role;
    this.role.sprite.anchor.set(0.5, 1); // Anchor at bottom center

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
    this.view.y = Math.floor(this.position.y);
  }

  private handleInput(dt: number) {
    // ── Horizontal: acceleration-based movement ──
    const accel = this.isGrounded ? groundAccel : airAccel;
    const friction = this.isGrounded ? groundFriction : airFriction;

    const left = InputSystem.isPressed("ArrowLeft");
    const right = InputSystem.isPressed("ArrowRight");

    if (left && !right) {
      this.facing = -1;
      this.velocity.x -= accel * dt;
      this.velocity.x = Math.max(this.velocity.x, -moveSpeed);
    } else if (right && !left) {
      this.facing = 1;
      this.velocity.x += accel * dt;
      this.velocity.x = Math.min(this.velocity.x, moveSpeed);
    } else {
      if (this.velocity.x > 0) {
        this.velocity.x = Math.max(0, this.velocity.x - friction * dt);
      } else if (this.velocity.x < 0) {
        this.velocity.x = Math.min(0, this.velocity.x + friction * dt);
      }
    }

    // ── Coyote time: grace period after leaving ground ──
    if (this.wasGrounded && !this.isGrounded && this.velocity.y >= 0) {
      this.coyoteTimer = coyoteTime;
    }
    if (this.coyoteTimer > 0) {
      this.coyoteTimer -= dt;
    }

    // ── Jump buffer: store early jump press ──
    if (InputSystem.isJustPressed("ArrowUp")) {
      this.jumpBufferTimer = jumpBufferTime;
    }
    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer -= dt;
    }

    // ── Jump execution ──
    const canJump = this.isGrounded || this.coyoteTimer > 0;
    if (this.jumpBufferTimer > 0 && canJump) {
      this.velocity.y = -jumpSpeed;
      this.isGrounded = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.isJumping = true;
      this.jumpHeld = true;
      this.jumpTimer = 0;
      this.role.jump();
    }

    // ── Variable jump height: hold vs tap ──
    if (InputSystem.isJustReleased("ArrowUp")) {
      this.jumpHeld = false;
    }

    if (!this.isGrounded) {
      let g = PhysicsSystem.gravity;
      if (this.isJumping) {
        if (this.jumpTimer < minJumpTime) {
          g = jumpHoldGravity;
        } else if (!this.jumpHeld) {
          g = jumpReleaseGravity;
        } else {
          g = jumpHoldGravity;
        }
        this.jumpTimer += dt;
      }
      this.velocity.y += g * dt;
    } else {
      this.isJumping = false;
    }

    this.wasGrounded = this.isGrounded;
  }

  getBounds(): Rect {
    return this.getBoundsByPosition(this.view.position);
  }

  getBoundsByPosition(pos: Vector2): Rect {
    const w = this.role.collisionWidth;
    const h = this.role.collisionHeight;
    const ax = this.role.sprite.anchor.x; // 0.5
    const ay = this.role.sprite.anchor.y; // 1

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

  getYByEdge(edgeY: number, pos: "top" | "bottom") {
    const h = this.role.collisionHeight;
    const ay = this.role.sprite.anchor.y;
    if (pos === "top") return edgeY + h * ay;
    return edgeY - h * (1 - ay);
  }

  onHeadBump() {
    this.role.headBump();
  }
}
