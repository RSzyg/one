import { SHAPE_VERTEX_WGSL } from "./shaders";

/** Internal: a queued rectangle draw */
interface ShapeDraw {
  x: number;
  y: number;
  width: number;
  height: number;
  color: [number, number, number, number];
}

/**
 * Renders solid-color rectangles using a dedicated WebGPU pipeline.
 * Shapes are queued each frame and flushed in a single render pass.
 */
export class ShapeRenderer {
  private device: GPUDevice;
  private pipeline!: GPURenderPipeline;

  /** Unit quad vertices — 4 corners of [0,0]–[1,1] */
  private vertexBuffer!: GPUBuffer;
  /** Index buffer for two triangles */
  private indexBuffer!: GPUBuffer;

  /** Shared viewport uniform buffer (recreated on resize) */
  private viewportBuffer!: GPUBuffer;

  private shapes: ShapeDraw[] = [];

  constructor(device: GPUDevice, canvasFormat: GPUTextureFormat) {
    this.device = device;
    this.canvasFormat = canvasFormat;
    this.initBuffers();
    this.initPipeline();
  }

  private canvasFormat: GPUTextureFormat;

  // ── Public API ──

  /** Queue a filled rectangle for this frame */
  rect(x: number, y: number, width: number, height: number, color: string): void {
    this.shapes.push({
      x: Math.floor(x),
      y: Math.floor(y),
      width: Math.floor(width),
      height: Math.floor(height),
      color: hexToRGBA(color),
    });
  }

  /** Update the shared viewport uniform buffer after resize */
  updateViewport(logicalW: number, logicalH: number): void {
    this.device.queue.writeBuffer(
      this.viewportBuffer,
      0,
      new Float32Array([logicalW, logicalH, 0, 0]),
    );
  }

  /** Encode all queued shape draws into the render pass, then clear the queue */
  flush(pass: GPURenderPassEncoder): void {
    if (this.shapes.length === 0) return;

    pass.setPipeline(this.pipeline);
    pass.setVertexBuffer(0, this.vertexBuffer);
    pass.setIndexBuffer(this.indexBuffer, "uint16");

    for (const shape of this.shapes) {
      // Create per-shape uniform buffer
      const uniformData = new Float32Array([
        shape.x,
        shape.y,
        shape.width,
        shape.height,
        ...shape.color,
      ]);

      const uniformBuffer = this.device.createBuffer({
        size: uniformData.byteLength,
        usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
      });
      this.device.queue.writeBuffer(uniformBuffer, 0, uniformData);

      const bindGroup = this.device.createBindGroup({
        layout: this.pipeline.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: { buffer: uniformBuffer } },
          { binding: 1, resource: { buffer: this.viewportBuffer } },
        ],
      });

      pass.setBindGroup(0, bindGroup);
      pass.drawIndexed(6); // 2 triangles
    }

    // Auto-clear after flush — ready for next frame
    this.shapes.length = 0;
  }

  // ── Init ──

  private initBuffers(): void {
    // Unit quad: 4 corners, each 2 floats (x, y)
    const vertices = new Float32Array([
      0, 0, // top-left
      1, 0, // top-right
      1, 1, // bottom-right
      0, 1, // bottom-left
    ]);
    this.vertexBuffer = this.device.createBuffer({
      size: vertices.byteLength,
      usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
    });
    this.device.queue.writeBuffer(this.vertexBuffer, 0, vertices);

    // Index buffer: two triangles
    const indices = new Uint16Array([0, 1, 2, 0, 2, 3]);
    this.indexBuffer = this.device.createBuffer({
      size: indices.byteLength,
      usage: GPUBufferUsage.INDEX | GPUBufferUsage.COPY_DST,
    });
    this.device.queue.writeBuffer(this.indexBuffer, 0, indices);

    // Viewport uniform buffer (will be updated on resize)
    this.viewportBuffer = this.device.createBuffer({
      size: 16, // vec2 + padding
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    });
  }

  private initPipeline(): void {
    const shaderModule = this.device.createShaderModule({
      code: SHAPE_VERTEX_WGSL,
    });

    this.pipeline = this.device.createRenderPipeline({
      layout: "auto",
      vertex: {
        module: shaderModule,
        entryPoint: "vs_main",
        buffers: [
          {
            arrayStride: 2 * 4, // 2 floats × 4 bytes
            attributes: [
              { shaderLocation: 0, offset: 0, format: "float32x2" as GPUVertexFormat },
            ],
          },
        ],
      },
      fragment: {
        module: shaderModule,
        entryPoint: "fs_main",
        targets: [{ format: this.canvasFormat }],
      },
      primitive: {
        topology: "triangle-list" as GPUPrimitiveTopology,
        cullMode: "none" as GPUCullMode,
      },
    });
  }
}

// ── Helpers ──

function hexToRGBA(hex: string): [number, number, number, number] {
  // Support "#rgb", "#rrggbb"
  let r: number, g: number, b: number;
  const clean = hex.replace("#", "");

  if (clean.length === 3) {
    r = parseInt(clean[0] + clean[0], 16) / 255;
    g = parseInt(clean[1] + clean[1], 16) / 255;
    b = parseInt(clean[2] + clean[2], 16) / 255;
  } else {
    r = parseInt(clean.substring(0, 2), 16) / 255;
    g = parseInt(clean.substring(2, 4), 16) / 255;
    b = parseInt(clean.substring(4, 6), 16) / 255;
  }

  return [r, g, b, 1];
}
