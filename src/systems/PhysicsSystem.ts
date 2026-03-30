import type { Tilemap } from "../Tilemap";
import type { EntityLike, Rect } from "../type";

export class PhysicsSystem {
  update(mainEntity: EntityLike, triggers: EntityLike[], tilemap: Tilemap | null, dt: number) {
    let nextX = mainEntity.position.x + mainEntity.velocity.x * dt;
    let nextY = mainEntity.position.y + mainEntity.velocity.y * dt;

    if (tilemap) {
      // Check next x
      let mainEntityHitbox = mainEntity.hitbox.getBoundsByPosition({
        x: nextX,
        y: mainEntity.position.y,
      });
      if (tilemap.isSolid(mainEntityHitbox)) {
        if (mainEntity.velocity.x > 0) {
          const newRight = Math.floor(mainEntityHitbox.right / tilemap.tileSize) * tilemap.tileSize;
          nextX = mainEntity.hitbox.getXByEdge(newRight, "right");
        }
        if (mainEntity.velocity.x < 0) {
          const newLeft =
            (Math.floor(mainEntityHitbox.left / tilemap.tileSize) + 1) * tilemap.tileSize;
          nextX = mainEntity.hitbox.getXByEdge(newLeft, "left");
        }
        mainEntity.velocity.x = 0;
      }

      // Check next y
      mainEntityHitbox = mainEntity.hitbox.getBoundsByPosition({
        x: nextX,
        y: nextY,
      });
      if (tilemap.isSolid(mainEntityHitbox)) {
        if (mainEntity.velocity.y > 0) {
          const newBottom =
            Math.floor(mainEntityHitbox.bottom / tilemap.tileSize) * tilemap.tileSize;
          nextY = mainEntity.hitbox.getYByEdge(newBottom, "bottom");
        }
        if (mainEntity.velocity.y < 0) {
          const newTop =
            (Math.floor(mainEntityHitbox.left / tilemap.tileSize) + 1) * tilemap.tileSize;
          nextY = mainEntity.hitbox.getYByEdge(newTop, "top");
        }
        mainEntity.velocity.y = 0;
      }
    }

    for (const trigger of triggers) {
      if (
        this.checkAABB(
          mainEntity.hitbox.getBoundsByPosition({ x: nextX, y: nextY }),
          trigger.hitbox.getBounds(),
        )
      ) {
        mainEntity.onCollide?.(trigger);
        trigger.onCollide?.(mainEntity);
      }
    }

    mainEntity.position.x = nextX;
    mainEntity.position.y = nextY;
  }

  private checkAABB(rectA: Rect, rectB: Rect) {
    return (
      rectA.left < rectB.right &&
      rectA.right > rectB.left &&
      rectA.top < rectB.bottom &&
      rectA.bottom > rectB.top
    );
  }
}
