// ── Shape shader (solid-color quads) ──

export const SHAPE_VERTEX_WGSL = /* wgsl */ `
struct VertexInput {
  @location(0) position: vec2<f32>,
}

struct VertexOutput {
  @builtin(position) position: vec4<f32>,
}

struct ShapeUniforms {
  // [x, y, width, height] in logical pixels
  rect: vec4<f32>,
  // [r, g, b, a] in 0..1
  color: vec4<f32>,
}

struct ViewportUniforms {
  size: vec2<f32>,
}

@group(0) @binding(0) var<uniform> shape: ShapeUniforms;
@group(0) @binding(1) var<uniform> viewport: ViewportUniforms;

@vertex
fn vs_main(in: VertexInput) -> VertexOutput {
  var out: VertexOutput;

  // Map unit quad [0,0]-[1,1] to the shape's rect in logical space
  let worldPos = vec2<f32>(
    shape.rect.x + in.position.x * shape.rect.z,
    shape.rect.y + in.position.y * shape.rect.w,
  );

  // Logical (top-left origin) → NDC (center origin, Y-up)
  let ndcX = (worldPos.x / viewport.size.x) * 2.0 - 1.0;
  let ndcY = 1.0 - (worldPos.y / viewport.size.y) * 2.0;

  out.position = vec4<f32>(ndcX, ndcY, 0.0, 1.0);
  return out;
}

@fragment
fn fs_main() -> @location(0) vec4<f32> {
  return shape.color;
}
`;

// ── Sprite shader (textured quads) ──

export const SPRITE_VERTEX_WGSL = /* wgsl */ `
struct VertexInput {
  @location(0) position: vec2<f32>,
  @location(1) uv: vec2<f32>,
}

struct VertexOutput {
  @builtin(position) position: vec4<f32>,
  @location(0) uv: vec2<f32>,
}

struct TransformUniforms {
  // [scaleX, scaleY, translateX, translateY]
  transform: vec4<f32>,
}

struct ViewportUniforms {
  size: vec2<f32>,
}

@group(0) @binding(0) var<uniform> transform: TransformUniforms;
@group(0) @binding(1) var<uniform> viewport: ViewportUniforms;
@group(1) @binding(0) var spriteTexture: texture_2d<f32>;
@group(1) @binding(1) var spriteSampler: sampler;

@vertex
fn vs_main(in: VertexInput) -> VertexOutput {
  var out: VertexOutput;

  // Apply world transform (scale + translate)
  let worldPos = in.position * transform.transform.xy + transform.transform.zw;

  // Logical → NDC
  let ndcX = (worldPos.x / viewport.size.x) * 2.0 - 1.0;
  let ndcY = 1.0 - (worldPos.y / viewport.size.y) * 2.0;

  out.position = vec4<f32>(ndcX, ndcY, 0.0, 1.0);
  out.uv = in.uv;
  return out;
}

@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4<f32> {
  return textureSample(spriteTexture, spriteSampler, in.uv);
}
`;

// ── Mirror shader (textured quad + gradient alpha) ──

export const MIRROR_VERTEX_WGSL = /* wgsl */ `
struct VertexInput {
  @location(0) position: vec2<f32>,
  @location(1) uv: vec2<f32>,
  @location(2) localY: f32,
}

struct VertexOutput {
  @builtin(position) position: vec4<f32>,
  @location(0) uv: vec2<f32>,
  @location(1) localY: f32,
}

struct TransformUniforms {
  transform: vec4<f32>,
}

struct ViewportUniforms {
  size: vec2<f32>,
}

@group(0) @binding(0) var<uniform> transform: TransformUniforms;
@group(0) @binding(1) var<uniform> viewport: ViewportUniforms;
@group(1) @binding(0) var mirrorTexture: texture_2d<f32>;
@group(1) @binding(1) var mirrorSampler: sampler;

@vertex
fn vs_main(in: VertexInput) -> VertexOutput {
  var out: VertexOutput;
  let worldPos = in.position * transform.transform.xy + transform.transform.zw;
  let ndcX = (worldPos.x / viewport.size.x) * 2.0 - 1.0;
  let ndcY = 1.0 - (worldPos.y / viewport.size.y) * 2.0;
  out.position = vec4<f32>(ndcX, ndcY, 0.0, 1.0);
  out.uv = in.uv;
  out.localY = in.localY;
  return out;
}

struct MirrorParams {
  maxAlpha: f32,
  fadeRatio: f32,
}

@group(2) @binding(0) var<uniform> mirror: MirrorParams;

@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4<f32> {
  let color = textureSample(mirrorTexture, mirrorSampler, in.uv);
  var alpha = mirror.maxAlpha * (1.0 - in.localY / mirror.fadeRatio);
  alpha = clamp(alpha, 0.0, 1.0) * color.a; // gradient × texture alpha
  return vec4<f32>(color.rgb, alpha);
}
`;
