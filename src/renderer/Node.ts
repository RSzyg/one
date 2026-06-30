/**
 * Scene graph node with 2D affine transform (no rotation).
 *
 * World transform is packed as 4 floats:
 *   [scaleX, scaleY, translateX, translateY]
 *
 * For a point (px, py) in local space:
 *   worldPos = (px - pivot) * scale + position
 */
export class Node {
  label = "";

  parent: Node | null = null;
  children: Node[] = [];

  // Local transform
  private _x = 0;
  private _y = 0;
  private _scaleX = 1;
  private _scaleY = 1;
  private _pivotX = 0;
  private _pivotY = 0;

  // World transform (computed each frame)
  readonly worldTransform = new Float32Array(4); // [sx, sy, tx, ty]

  transformDirty = true;

  // ── Accessors ──

  get x(): number {
    return this._x;
  }
  set x(v: number) {
    this._x = v;
    this.markDirty();
  }

  get y(): number {
    return this._y;
  }
  set y(v: number) {
    this._y = v;
    this.markDirty();
  }

  get scaleX(): number {
    return this._scaleX;
  }
  set scaleX(v: number) {
    this._scaleX = v;
    this.markDirty();
  }

  get scaleY(): number {
    return this._scaleY;
  }
  set scaleY(v: number) {
    this._scaleY = v;
    this.markDirty();
  }

  get pivotX(): number {
    return this._pivotX;
  }
  set pivotX(v: number) {
    this._pivotX = v;
    this.markDirty();
  }

  get pivotY(): number {
    return this._pivotY;
  }
  set pivotY(v: number) {
    this._pivotY = v;
    this.markDirty();
  }

  // ── Hierarchy ──

  addChild(child: Node): void {
    if (child.parent) {
      child.parent.removeChild(child);
    }
    child.parent = this;
    this.children.push(child);
    child.markDirty();
  }

  removeChild(child: Node): void {
    const idx = this.children.indexOf(child);
    if (idx !== -1) {
      this.children.splice(idx, 1);
      child.parent = null;
    }
  }

  // ── Transform ──

  /** Mark this node and all descendants as dirty */
  markDirty(): void {
    this.transformDirty = true;
    for (const child of this.children) {
      child.markDirty();
    }
  }

  /**
   * Recompute world transforms in pre-order.
   * Called by Renderer before the draw pass.
   * Pass parent's world transform (4 floats) or null for root.
   */
  updateWorldTransform(parentWT?: Float32Array): void {
    if (!this.transformDirty && parentWT) {
      // Check if parent world transform changed
      const pw = parentWT;
      const cw = this.worldTransform;
      if (
        cw[0] === this._scaleX * pw[0] &&
        cw[1] === this._scaleY * pw[1] &&
        cw[2] === (this._x - this._pivotX * this._scaleX) * pw[0] + pw[2] &&
        cw[3] === (this._y - this._pivotY * this._scaleY) * pw[1] + pw[3]
      ) {
        // No change — skip children too (they would be clean)
        return;
      }
    }

    if (!parentWT) {
      // Root node
      this.worldTransform[0] = this._scaleX;
      this.worldTransform[1] = this._scaleY;
      this.worldTransform[2] = this._x - this._pivotX * this._scaleX;
      this.worldTransform[3] = this._y - this._pivotY * this._scaleY;
    } else {
      // Child of another node
      const pw = parentWT;
      this.worldTransform[0] = this._scaleX * pw[0];
      this.worldTransform[1] = this._scaleY * pw[1];
      this.worldTransform[2] =
        (this._x - this._pivotX * this._scaleX) * pw[0] + pw[2];
      this.worldTransform[3] =
        (this._y - this._pivotY * this._scaleY) * pw[1] + pw[3];
    }

    this.transformDirty = false;

    // Recurse into children
    for (const child of this.children) {
      child.updateWorldTransform(this.worldTransform);
    }
  }
}
