import type { FrameUV, TextureHandle } from "./types";
import { Node } from "./Node";

/**
 * A scene-graph node that draws a textured quad with frame animation.
 *
 * The quad's local-space vertices are built from:
 *   - displayWidth / displayHeight (frame size × sprite scale in logical pixels)
 *   - anchorX / anchorY (0-1 normalized origin)
 *
 * World transform (scale + translate) is applied in the vertex shader,
 * so flipping via scaleX = -abs(scaleX) works naturally.
 */
export class SpriteNode extends Node {
  // ── Texture ──
  textureHandle: TextureHandle | null = null;

  // ── Display size (logical pixels) ──
  displayWidth = 0;
  displayHeight = 0;

  // ── Anchor (0-1 normalized) ──
  anchorX = 0.5;
  anchorY = 1;

  // ── Current frame UV ──
  currentUV: FrameUV = { u0: 0, v0: 0, u1: 1, v1: 1 };

  // ── Animation state ──
  private animFrames: Map<string, FrameUV[]> = new Map();
  private currentAnimFrames: FrameUV[] = [];
  private currentFrameIndex = 0;
  private animTimer = 0;
  animationSpeed = 0.03;
  private _playing = false;

  // ── GPU vertex buffer (per-sprite) ──
  private vertexBuffer: GPUBuffer | null = null;
  private vertexDirty = true;

  // ── Cached GPU resources (created once, written each frame) ──
  private _transformBuffer: GPUBuffer | null = null;
  private _textureBindGroup: GPUBindGroup | null = null;

  // ── Animation API ──

  /** Set available animations (state name → frame UV arrays) */
  setAnimations(frames: Map<string, FrameUV[]>): void {
    this.animFrames = frames;
  }

  /** Switch to a named animation state (e.g. "idle", "walk") */
  setAnimation(state: string): void {
    const frames = this.animFrames.get(state);
    if (!frames || frames === this.currentAnimFrames) return;
    this.currentAnimFrames = frames;
    this.currentFrameIndex = 0;
    this.animTimer = 0;
    if (frames.length > 0) {
      this.currentUV = frames[0];
      this.vertexDirty = true;
    }
  }

  play(): void {
    this._playing = true;
    this.animTimer = 0;
  }

  stop(): void {
    this._playing = false;
  }

  // ── Size ──

  /** Set display size and optionally anchor, marks vertex buffer dirty */
  setSize(width: number, height: number, anchorX?: number, anchorY?: number): void {
    this.displayWidth = width;
    this.displayHeight = height;
    if (anchorX !== undefined) this.anchorX = anchorX;
    if (anchorY !== undefined) this.anchorY = anchorY;
    this.vertexDirty = true;
  }

  // ── Update ──

  /**
   * Advance animation timer. Call once per frame.
   * @param dt - Delta time in seconds (unused currently; animation is frame-index based)
   */
  update(_dt: number): void {
    if (!this._playing || this.currentAnimFrames.length <= 1) return;

    this.animTimer += this.animationSpeed;

    if (this.animTimer >= 1) {
      this.animTimer -= 1;
      this.currentFrameIndex =
        (this.currentFrameIndex + 1) % this.currentAnimFrames.length;
      this.currentUV = this.currentAnimFrames[this.currentFrameIndex];
      this.vertexDirty = true;
    }
  }

  // ── Vertex Buffer ──

  /**
   * Build (or rebuild) the per-sprite vertex buffer.
   * 4 vertices × [px, py, u, v] = 16 floats = 64 bytes.
   */
  private buildVertices(): Float32Array {
    const { displayWidth: dw, displayHeight: dh, anchorX: ax, anchorY: ay, currentUV: uv } = this;

    // Local-space quad corners (top-left origin)
    const left = -ax * dw;
    const top = -ay * dh;
    const right = left + dw;
    const bottom = top + dh;

    // 4 vertices: top-left, top-right, bottom-right, bottom-left
    return new Float32Array([
      left, top, uv.u0, uv.v0, // 0: top-left
      right, top, uv.u1, uv.v0, // 1: top-right
      right, bottom, uv.u1, uv.v1, // 2: bottom-right
      left, bottom, uv.u0, uv.v1, // 3: bottom-left
    ]);
  }

  /** Ensure the GPU vertex buffer is up to date */
  ensureVertexBuffer(device: GPUDevice): GPUBuffer {
    if (this.vertexDirty || !this.vertexBuffer) {
      const data = this.buildVertices();
      if (!this.vertexBuffer) {
        this.vertexBuffer = device.createBuffer({
          size: data.byteLength,
          usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
        });
      }
      device.queue.writeBuffer(
        this.vertexBuffer,
        0,
        data.buffer as ArrayBuffer,
        data.byteOffset,
        data.byteLength,
      );
      this.vertexDirty = false;
    }
    return this.vertexBuffer;
  }

  /** Get or create the transform uniform buffer (reused across frames) */
  getTransformBuffer(device: GPUDevice): GPUBuffer {
    if (!this._transformBuffer) {
      this._transformBuffer = device.createBuffer({
        size: 16, // vec4 transform
        usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
      });
    }
    return this._transformBuffer;
  }

  /** Get or create bind group 0 (transform + viewport, cached) */
  getBindGroup0(device: GPUDevice, pipeline: GPURenderPipeline, viewportBuffer: GPUBuffer): GPUBindGroup {
    if (!this._bindGroup0) {
      this._bindGroup0 = device.createBindGroup({
        layout: pipeline.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: { buffer: this.getTransformBuffer(device) } },
          { binding: 1, resource: { buffer: viewportBuffer } },
        ],
      });
    }
    return this._bindGroup0;
  }
  private _bindGroup0: GPUBindGroup | null = null;

  /** Get or create the texture bind group (cached — texture+sampler never change) */
  getTextureBindGroup(device: GPUDevice, pipeline: GPURenderPipeline): GPUBindGroup {
    if (!this._textureBindGroup) {
      this._textureBindGroup = device.createBindGroup({
        layout: pipeline.getBindGroupLayout(1),
        entries: [
          { binding: 0, resource: this.textureHandle!.textureView },
          { binding: 1, resource: this.textureHandle!.gpuSampler },
        ],
      });
    }
    return this._textureBindGroup;
  }
}
