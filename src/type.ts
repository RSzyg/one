export type Vector2 = {
  x: number;
  y: number;
};

export type Rect = {
  left: number;
  right: number;
  top: number;
  bottom: number;
};

export type EntityType = "Player" | "Obstacle" | "Trigger";

export type EntityLike = {
  type: EntityType;
  position: Vector2;
  velocity: Vector2;
  getBounds: () => Rect;
  onCollide?: (entity: EntityLike) => void;
};

export interface PlayerLike extends EntityLike {
  type: "Player";
  isGrounded: boolean;
  getBoundsByPosition: (pos: Vector2) => Rect;
  getXByEdge: (edgeX: number, pos: "left" | "right") => number;
  getYByEdge: (edgeY: number, pos: "top" | "bottom") => number;
}

export interface ObstacleLike extends EntityLike {
  type: "Obstacle";
}

export interface TriggerLike extends EntityLike {
  type: "Trigger";
}
