import type { ObstacleLike, PlayerLike, Rect, TriggerLike } from "../type";

export class PhysicsSystem {
  static gravity = 0.8;

  static update(
    playerList: PlayerLike[],
    obstacleList: ObstacleLike[],
    triggerList: TriggerLike[],
    dt: number,
  ) {
    for (const player of playerList) {
      this.checkPlayerCollideObstacle(player, obstacleList, dt);
      this.checkPlayerCollideTrigger(player, triggerList);
    }
  }

  private static checkPlayerCollideObstacle(
    player: PlayerLike,
    obstacleList: ObstacleLike[],
    dt: number,
  ) {
    let nextX = player.position.x + player.velocity.x * dt;
    for (const obstacle of obstacleList) {
      const playerBounds = player.getBoundsByPosition({ x: nextX, y: player.position.y });
      playerBounds.top += 0.01;
      playerBounds.bottom -= 0.01;
      const obstacleBounds = obstacle.getBounds();

      if (this.checkAABB(playerBounds, obstacleBounds)) {
        nextX =
          player.velocity.x > 0
            ? player.getXByEdge(obstacleBounds.left, "right")
            : player.getXByEdge(obstacleBounds.right, "left");
        player.velocity.x = 0;
        break;
      }
    }

    let nextY = player.position.y + player.velocity.y * dt;
    let isGrounded = false;
    for (const obstacle of obstacleList) {
      const playerBounds = player.getBoundsByPosition({ x: nextX, y: nextY + 0.01 });
      const obstacleBounds = obstacle.getBounds();

      if (this.checkAABB(playerBounds, obstacleBounds)) {
        nextY =
          player.velocity.y >= 0
            ? player.getYByEdge(obstacleBounds.top, "bottom")
            : player.getYByEdge(obstacleBounds.bottom, "top");
        player.velocity.y = 0;
        isGrounded = true;
        player.isGrounded = isGrounded;
        break;
      }
    }

    player.position.x = nextX;
    player.position.y = nextY;
    player.isGrounded = isGrounded;
  }

  private static checkPlayerCollideTrigger(player: PlayerLike, triggerList: TriggerLike[]) {
    for (const trigger of triggerList) {
      const playerBounds = player.getBounds();
      const triggerBounds = trigger.getBounds();
      if (this.checkAABB(playerBounds, triggerBounds)) {
        player.onCollide?.(trigger);
        trigger.onCollide?.(player);
      }
    }
  }

  private static checkAABB(rectA: Rect, rectB: Rect) {
    return (
      rectA.left < rectB.right &&
      rectA.right > rectB.left &&
      rectA.top < rectB.bottom &&
      rectA.bottom > rectB.top
    );
  }
}
