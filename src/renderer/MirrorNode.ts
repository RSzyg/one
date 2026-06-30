import { Node } from "./Node";
import type { SpriteNode } from "./SpriteNode";
import type { FrameUV, TextureHandle } from "./types";

/**
 * A scene-graph node that mirrors a SpriteNode vertically
 * with a gradient alpha fade (feet → head).
 *
 * Place at the same world position as the character's feet.
 * Set scaleY = -1 to flip downward.
 *
 * Alpha gradient:
 *   localY = 0 (feet) → maxAlpha
 *   localY = fadeRatio    → 0
 *   localY > fadeRatio    → 0
 */
export class MirrorNode extends Node {
  /** Max opacity at feet (default 0.35 = 35%) */
  maxAlpha = 0.35;
  /** How far up the body to fade to 0 (default 0.6 = 60% of quad height) */
  fadeRatio = 0.6;

  /** Texture handle copied from target SpriteNode */
  textureHandle: TextureHandle | null = null;
  /** Current frame UV copied from target SpriteNode */
  currentUV: FrameUV = { u0: 0, v0: 0, u1: 1, v1: 1 };

  private vertexBuffer: GPUBuffer | null = null;
  private vertexDirty = true;

  // ── Cached GPU resources ──
  private _transformBuffer: GPUBuffer | null = null;
  private _paramsBuffer: GPUBuffer | null = null;
  private _textureBindGroup: GPUBindGroup | null = null;

  // Cached from target
  private _displayWidth = 0;
  private _displayHeight = 0;
  private _anchorX = 0.5;
  private _anchorY = 1;

  /** Copy size, anchor, texture and current frame from a SpriteNode */
  syncFrom(target: SpriteNode): void {
    if (!target.textureHandle) return;

    this.textureHandle = target.textureHandle;

    // Check if UV changed (animation frame switch)
    const uv = target.currentUV;
    const uvChanged =
      this.currentUV.u0 !== uv.u0 ||
      this.currentUV.v0 !== uv.v0 ||
      this.currentUV.u1 !== uv.u1 ||
      this.currentUV.v1 !== uv.v1;
    if (uvChanged) {
      this.currentUV = { ...uv };
      this.vertexDirty = true;
    }

    // Check if size/anchor changed
    if (
      this._displayWidth !== target.displayWidth ||
      this._displayHeight !== target.displayHeight ||
      this._anchorX !== target.anchorX ||
      this._anchorY !== target.anchorY
    ) {
      this._displayWidth = target.displayWidth;
      this._displayHeight = target.displayHeight;
      this._anchorX = target.anchorX;
      this._anchorY = target.anchorY;
      this.vertexDirty = true;
    }
  }

  // ── Vertex buffer ──

  /**
   * 4 vertices × [px, py, u, v, localY] = 20 floats = 80 bytes
   */
  private buildVertices(): Float32Array {
    const { _displayWidth: dw, _displayHeight: dh, _anchorX: ax, _anchorY: ay, currentUV: uv } = this;

    const left = -ax * dw;
    const top = -ay * dh;
    const right = left + dw;
    const bottom = top + dh;

    // Vertex order: top-left, top-right, bottom-right, bottom-left
    // localY: 0 = feet (bottom), 1 = head (top)
    return new Float32Array([
      left, top, uv.u0, uv.v0, 1, // 0: top-left    → localY=1 (head)
      right, top, uv.u1, uv.v0, 1, // 1: top-right   → localY=1 (head)
      right, bottom, uv.u1, uv.v1, 0, // 2: bottom-right → localY=0 (feet)
      left, bottom, uv.u0, uv.v1, 0, // 3: bottom-left  → localY=0 (feet)
    ]);
  }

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

  /** Get or create the transform uniform buffer */
  getTransformBuffer(device: GPUDevice): GPUBuffer {
    if (!this._transformBuffer) {
      this._transformBuffer = device.createBuffer({
        size: 16,
        usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
      });
    }
    return this._transformBuffer;
  }

  /** Get or create the mirror params uniform buffer */
  getParamsBuffer(device: GPUDevice): GPUBuffer {
    if (!this._paramsBuffer) {
      this._paramsBuffer = device.createBuffer({
        size: 16,
        usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
      });
    }
    return this._paramsBuffer;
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

  /** Get or create the texture bind group (cached) */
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
