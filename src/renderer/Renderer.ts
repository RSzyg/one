import { LOGICAL_HEIGHT, LOGICAL_WIDTH } from "../const";
import { Node } from "./Node";
import { SpriteNode } from "./SpriteNode";
import { MirrorNode } from "./MirrorNode";
import { ShapeRenderer } from "./ShapeRenderer";
import { MIRROR_VERTEX_WGSL, SPRITE_VERTEX_WGSL } from "./shaders";

export class Renderer {
  canvas!: HTMLCanvasElement;
  adapter!: GPUAdapter;
  device!: GPUDevice;
  context!: GPUCanvasContext;

  /** Logical resolution */
  readonly logicalWidth = LOGICAL_WIDTH;
  readonly logicalHeight = LOGICAL_HEIGHT;

  /** Current integer scale factor */
  scale = 1;

  /** Solid-color shape renderer */
  shapeRenderer!: ShapeRenderer;

  /** Scene graph root */
  readonly stage = new Node();

  /** Viewport offset (centered game area within the canvas) */
  viewportX = 0;
  viewportY = 0;
  viewportW = 0;
  viewportH = 0;

  // ── Sprite rendering ──
  private spritePipeline!: GPURenderPipeline;
  private mirrorPipeline!: GPURenderPipeline;
  private indexBuffer!: GPUBuffer;
  private viewportBuffer!: GPUBuffer;

  private animFrameId = 0;
  private updateCallbacks: ((dt: number) => void)[] = [];
  private onResizeBound: (() => void) | null = null;

  async init(container: HTMLElement): Promise<void> {
    // 1. Create canvas and append to container
    this.canvas = document.createElement("canvas");
    container.appendChild(this.canvas);

    // 2. Check WebGPU support
    if (!navigator.gpu) {
      throw new Error("WebGPU is not supported in this browser.");
    }

    // 3. Request adapter
    this.adapter = (await navigator.gpu.requestAdapter({
      powerPreference: "high-performance",
    }))!;
    if (!this.adapter) {
      throw new Error("Failed to get GPU adapter.");
    }

    // 4. Request device
    this.device = await this.adapter.requestDevice();
    this.device.lost.then((info) => {
      console.error("GPU device lost:", info.message);
    });

    // 5. Get WebGPU context
    this.context = this.canvas.getContext("webgpu")!;
    if (!this.context) {
      throw new Error("Failed to get WebGPU context.");
    }

    // 6. Configure context
    const canvasFormat = navigator.gpu.getPreferredCanvasFormat();
    this.context.configure({
      device: this.device,
      format: canvasFormat,
      alphaMode: "opaque",
    });

    // 7. Create shared index buffer (2 triangles per quad)
    const indices = new Uint16Array([0, 1, 2, 0, 2, 3]);
    this.indexBuffer = this.device.createBuffer({
      size: indices.byteLength,
      usage: GPUBufferUsage.INDEX | GPUBufferUsage.COPY_DST,
    });
    this.device.queue.writeBuffer(this.indexBuffer, 0, indices);

    // 8. Create shared viewport uniform buffer
    this.viewportBuffer = this.device.createBuffer({
      size: 16, // vec2 + 8 bytes padding
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    });

    // 9. Create sub-renderers
    this.shapeRenderer = new ShapeRenderer(this.device, canvasFormat);

    // 10. Create pipelines
    this.spritePipeline = this.createSpritePipeline(canvasFormat);
    this.mirrorPipeline = this.createMirrorPipeline(canvasFormat);

    // 11. Initial resize
    this.resize();
  }

  onUpdate(callback: (dt: number) => void): void {
    this.updateCallbacks.push(callback);
  }

  start(): void {
    // Listen for window resize
    this.onResizeBound = () => this.resize();
    window.addEventListener("resize", this.onResizeBound);

    let lastTime = performance.now();

    const loop = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      for (const cb of this.updateCallbacks) {
        cb(dt);
      }

      this.render();

      this.animFrameId = requestAnimationFrame(loop);
    };

    this.animFrameId = requestAnimationFrame(loop);
  }

  stop(): void {
    if (this.animFrameId) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = 0;
    }
    if (this.onResizeBound) {
      window.removeEventListener("resize", this.onResizeBound);
      this.onResizeBound = null;
    }
  }

  // ── Render pass ──

  private render(): void {
    // Update world transforms
    this.stage.updateWorldTransform();

    const encoder = this.device.createCommandEncoder();
    const textureView = this.context.getCurrentTexture().createView();

    const pass = encoder.beginRenderPass({
      colorAttachments: [
        {
          view: textureView,
          clearValue: { r: 1, g: 1, b: 1, a: 1 },
          loadOp: "clear",
          storeOp: "store",
        },
      ],
    });

    // Center the game area within the canvas, maintaining aspect ratio
    pass.setViewport(
      this.viewportX,
      this.viewportY,
      this.viewportW,
      this.viewportH,
      0,
      1,
    );
    pass.setScissorRect(
      this.viewportX,
      this.viewportY,
      this.viewportW,
      this.viewportH,
    );

    // Draw shapes (background, reference lines, etc.)
    this.shapeRenderer.flush(pass);

    // Draw sprites
    this.renderSprites(pass);

    pass.end();
    this.device.queue.submit([encoder.finish()]);
  }

  /** Traverse scene graph and draw all SpriteNodes */
  private renderSprites(pass: GPURenderPassEncoder): void {
    pass.setIndexBuffer(this.indexBuffer, "uint16");
    this.traverseAndDraw(this.stage, pass);
  }

  private traverseAndDraw(node: Node, pass: GPURenderPassEncoder): void {
    if (node instanceof SpriteNode && node.textureHandle) {
      this.drawSprite(node, pass);
    }
    if (node instanceof MirrorNode && node.textureHandle) {
      this.drawMirror(node, pass);
    }
    for (const child of node.children) {
      this.traverseAndDraw(child, pass);
    }
  }

  /** Draw a single SpriteNode */
  private drawSprite(sprite: SpriteNode, pass: GPURenderPassEncoder): void {
    pass.setPipeline(this.spritePipeline);

    const handle = sprite.textureHandle!;

    // Ensure vertex buffer is up to date
    const vb = sprite.ensureVertexBuffer(this.device);

    // Create per-sprite transform uniform buffer
    const transformData = new Float32Array(sprite.worldTransform);
    const transformBuffer = this.device.createBuffer({
      size: 16, // vec4 = 16 bytes
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    });
    this.device.queue.writeBuffer(transformBuffer, 0, transformData);

    // Bind group 0: transform + viewport
    const bindGroup0 = this.device.createBindGroup({
      layout: this.spritePipeline.getBindGroupLayout(0),
      entries: [
        { binding: 0, resource: { buffer: transformBuffer } },
        { binding: 1, resource: { buffer: this.viewportBuffer } },
      ],
    });

    // Bind group 1: texture + sampler
    const bindGroup1 = this.device.createBindGroup({
      layout: this.spritePipeline.getBindGroupLayout(1),
      entries: [
        { binding: 0, resource: handle.gpuTexture.createView() },
        { binding: 1, resource: handle.gpuSampler },
      ],
    });

    pass.setBindGroup(0, bindGroup0);
    pass.setBindGroup(1, bindGroup1);
    pass.setVertexBuffer(0, vb);
    pass.drawIndexed(6);
  }

  /** Draw a single MirrorNode */
  private drawMirror(mirror: MirrorNode, pass: GPURenderPassEncoder): void {
    pass.setPipeline(this.mirrorPipeline);

    const handle = mirror.textureHandle!;

    // Ensure vertex buffer is up to date
    const vb = mirror.ensureVertexBuffer(this.device);

    // Per-mirror transform uniform buffer
    const transformData = new Float32Array(mirror.worldTransform);
    const transformBuffer = this.device.createBuffer({
      size: 16,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    });
    this.device.queue.writeBuffer(transformBuffer, 0, transformData);

    // Mirror params uniform buffer (padded to 16 bytes for alignment)
    const mirrorData = new Float32Array([mirror.maxAlpha, mirror.fadeRatio, 0, 0]);
    const mirrorUniformBuffer = this.device.createBuffer({
      size: 16,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    });
    this.device.queue.writeBuffer(
      mirrorUniformBuffer,
      0,
      mirrorData.buffer as ArrayBuffer,
      mirrorData.byteOffset,
      mirrorData.byteLength,
    );

    // Bind group 0: transform + viewport
    const bindGroup0 = this.device.createBindGroup({
      layout: this.mirrorPipeline.getBindGroupLayout(0),
      entries: [
        { binding: 0, resource: { buffer: transformBuffer } },
        { binding: 1, resource: { buffer: this.viewportBuffer } },
      ],
    });

    // Bind group 1: texture + sampler
    const bindGroup1 = this.device.createBindGroup({
      layout: this.mirrorPipeline.getBindGroupLayout(1),
      entries: [
        { binding: 0, resource: handle.gpuTexture.createView() },
        { binding: 1, resource: handle.gpuSampler },
      ],
    });

    // Bind group 2: mirror params (maxAlpha, fadeRatio)
    const bindGroup2 = this.device.createBindGroup({
      layout: this.mirrorPipeline.getBindGroupLayout(2),
      entries: [
        { binding: 0, resource: { buffer: mirrorUniformBuffer } },
      ],
    });

    pass.setBindGroup(0, bindGroup0);
    pass.setBindGroup(1, bindGroup1);
    pass.setBindGroup(2, bindGroup2);
    pass.setVertexBuffer(0, vb);
    pass.drawIndexed(6);
  }

  // ── Sprite pipeline ──

  private createSpritePipeline(format: GPUTextureFormat): GPURenderPipeline {
    const shaderModule = this.device.createShaderModule({
      code: SPRITE_VERTEX_WGSL,
    });

    return this.device.createRenderPipeline({
      layout: "auto",
      vertex: {
        module: shaderModule,
        entryPoint: "vs_main",
        buffers: [
          {
            // [px, py, u, v] = 4 floats
            arrayStride: 4 * 4,
            attributes: [
              { shaderLocation: 0, offset: 0, format: "float32x2" as GPUVertexFormat },
              { shaderLocation: 1, offset: 8, format: "float32x2" as GPUVertexFormat },
            ],
          },
        ],
      },
      fragment: {
        module: shaderModule,
        entryPoint: "fs_main",
        targets: [
          {
            format,
            blend: {
              color: {
                srcFactor: "src-alpha" as GPUBlendFactor,
                dstFactor: "one-minus-src-alpha" as GPUBlendFactor,
                operation: "add" as GPUBlendOperation,
              },
              alpha: {
                srcFactor: "one" as GPUBlendFactor,
                dstFactor: "one-minus-src-alpha" as GPUBlendFactor,
                operation: "add" as GPUBlendOperation,
              },
            },
          },
        ],
      },
      primitive: {
        topology: "triangle-list" as GPUPrimitiveTopology,
        cullMode: "none" as GPUCullMode,
      },
    });
  }

  // ── Mirror pipeline ──

  private createMirrorPipeline(format: GPUTextureFormat): GPURenderPipeline {
    const shaderModule = this.device.createShaderModule({
      code: MIRROR_VERTEX_WGSL,
    });

    return this.device.createRenderPipeline({
      layout: "auto",
      vertex: {
        module: shaderModule,
        entryPoint: "vs_main",
        buffers: [
          {
            // [px, py, u, v, localY] = 5 floats
            arrayStride: 5 * 4,
            attributes: [
              { shaderLocation: 0, offset: 0, format: "float32x2" as GPUVertexFormat },
              { shaderLocation: 1, offset: 8, format: "float32x2" as GPUVertexFormat },
              { shaderLocation: 2, offset: 16, format: "float32" as GPUVertexFormat },
            ],
          },
        ],
      },
      fragment: {
        module: shaderModule,
        entryPoint: "fs_main",
        targets: [
          {
            format,
            blend: {
              color: {
                srcFactor: "src-alpha" as GPUBlendFactor,
                dstFactor: "one-minus-src-alpha" as GPUBlendFactor,
                operation: "add" as GPUBlendOperation,
              },
              alpha: {
                srcFactor: "one" as GPUBlendFactor,
                dstFactor: "one-minus-src-alpha" as GPUBlendFactor,
                operation: "add" as GPUBlendOperation,
              },
            },
          },
        ],
      },
      primitive: {
        topology: "triangle-list" as GPUPrimitiveTopology,
        cullMode: "none" as GPUCullMode,
      },
    });
  }

  // ── Resize ──

  resize(): void {
    const screenW = window.innerWidth;
    const screenH = window.innerHeight;

    // Canvas fills the window
    this.canvas.width = screenW;
    this.canvas.height = screenH;
    this.canvas.style.width = `${screenW}px`;
    this.canvas.style.height = `${screenH}px`;

    // Integer scale that fits the window
    this.scale = Math.floor(
      Math.min(screenW / this.logicalWidth, screenH / this.logicalHeight),
    );
    this.scale = Math.max(1, this.scale);

    const gameW = this.logicalWidth * this.scale;
    const gameH = this.logicalHeight * this.scale;

    // Center the game area (letterbox / pillarbox)
    this.viewportX = Math.floor((screenW - gameW) / 2);
    this.viewportY = Math.floor((screenH - gameH) / 2);
    this.viewportW = gameW;
    this.viewportH = gameH;

    // Update shared viewport uniforms (logical size unchanged)
    const viewportData = new Float32Array([this.logicalWidth, this.logicalHeight, 0, 0]);
    this.device.queue.writeBuffer(this.viewportBuffer, 0, viewportData);

    this.shapeRenderer.updateViewport(this.logicalWidth, this.logicalHeight);
  }
}
