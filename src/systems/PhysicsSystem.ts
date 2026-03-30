import type { Tilemap } from "../Tilemap";
import type { EntityLike, Rect } from "../type";

export class PhysicsSystem {
  update(mainEntity: EntityLike, triggers: EntityLike[], tilemap: Tilemap | null, dt: number) {
    let nextX = mainEntity.position.x + mainEntity.velocity.x * dt;
    let nextY = mainEntity.position.y + mainEntity.velocity.y * dt;

    if (tilemap) {
      // Check next x
      let mainEntityHitbox = mainEntity.getHitboxByPosition({
        x: nextX,
        y: mainEntity.position.y,
      });
      if (tilemap.isSolid(mainEntityHitbox)) {
        if (mainEntity.velocity.x > 0) {
          const newRight = Math.floor(mainEntityHitbox.right / tilemap.tileSize) * tilemap.tileSize;
          // TODO
          nextX = newRight - mainEntity.hitboxRange.x / 2;
        }
        if (mainEntity.velocity.x < 0) {
          const newLeft =
            (Math.floor(mainEntityHitbox.left / tilemap.tileSize) + 1) * tilemap.tileSize;
          // TODO
          nextX = newLeft + mainEntity.hitboxRange.x / 2;
        }
        mainEntity.velocity.x = 0;
      }

      // Check next y
      mainEntityHitbox = mainEntity.getHitboxByPosition({
        x: nextX,
        y: nextY,
      });
      if (tilemap.isSolid(mainEntityHitbox)) {
        if (mainEntity.velocity.y > 0) {
          nextY = Math.floor(mainEntityHitbox.bottom / tilemap.tileSize) * tilemap.tileSize;
        }
        if (mainEntity.velocity.y < 0) {
          nextY = (Math.floor(mainEntityHitbox.top / tilemap.tileSize) + 1) * tilemap.tileSize;
        }
        mainEntity.velocity.y = 0;
      }
    }

    for (const trigger of triggers) {
      if (this.checkAABB(mainEntity.getHitboxByPosition({ x: nextX, y: nextY }), trigger.hitbox)) {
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
