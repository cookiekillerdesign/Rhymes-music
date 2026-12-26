/*
 * Рисует диски на холсте. Основной путь — WebGL2: все диски за один вызов видеокарты.
 * Обычный 2D-холст с сотнями drawImage на iPhone давал меньше 20 кадров в секунду,
 * он остался запасным для браузеров без WebGL2.
 *
 * Данные — плоский Float32Array по STRIDE чисел на диск:
 * x, y (центр, px), матрица 2×2 (радиус, поворот и наклон), непрозрачность, вид (0 — платина, 1 — золото).
 */
export const STRIDE = 8;

const SPRITE = 128;
const PAD = 4; // прозрачный край, чтобы соседние картинки в текстуре не смешивались
const TAU = Math.PI * 2;

const METALS = [
  { stops: ["#f7f8fb", "#8f949e", "#e9ebf0", "#6f747d", "#ffffff", "#989da7", "#f7f8fb"], label: "#17171a", dot: "#f4f4f2" },
  { stops: ["#fff6a0", "#b58a00", "#f5e52a", "#8a6500", "#fffbd0", "#c79c08", "#fff6a0"], label: "#000", dot: "#f5e52a" }
];

/** Обе картинки диска рядом: слева платина, справа золото */
function discAtlas() {
  const c = document.createElement("canvas");
  c.width = SPRITE * METALS.length;
  c.height = SPRITE;
  const g = c.getContext("2d");
  METALS.forEach(({ stops, label, dot }, k) => {
    const x = SPRITE * (k + 0.5);
    const y = SPRITE / 2;
    const r = SPRITE / 2 - PAD;
    const metal = g.createConicGradient ? g.createConicGradient(0, x, y) : g.createLinearGradient(x - r, 0, x + r, SPRITE);
    stops.forEach((color, i) => metal.addColorStop(i / (stops.length - 1), color));
    const disc = (radius, fill) => { g.fillStyle = fill; g.beginPath(); g.arc(x, y, radius, 0, TAU); g.fill(); };
    disc(r, metal);
    g.strokeStyle = "rgba(0, 0, 0, 0.16)";
    g.lineWidth = 1.3;
    for (let q = r * 0.46; q < r * 0.94; q += 6.5) { g.beginPath(); g.arc(x, y, q, 0, TAU); g.stroke(); }
    disc(r * 0.36, label);
    disc(r * 0.07, dot);
  });
  return c;
}

const VERTEX = `#version 300 es
in vec2 corner; in vec2 center; in vec4 basis; in vec2 look;
uniform vec2 size;
out vec2 uv; out float alpha;
void main() {
  vec2 p = center + mat2(basis.xy, basis.zw) * corner;
  gl_Position = vec4(p.x / size.x * 2.0 - 1.0, 1.0 - p.y / size.y * 2.0, 0.0, 1.0);
  uv = vec2((corner.x * 0.5 + 0.5 + look.y) * 0.5, corner.y * 0.5 + 0.5);
  alpha = look.x;
}`;
const FRAGMENT = `#version 300 es
precision mediump float;
in vec2 uv; in float alpha; uniform sampler2D atlas; out vec4 color;
void main() { color = texture(atlas, uv) * alpha; }`;

function buildProgram(gl) {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(program));
  return program;
}

function webglPainter(canvas, gl) {
  let size, instances, capacity;

  const setup = () => {
    const program = buildProgram(gl);
    gl.useProgram(program);
    size = gl.getUniformLocation(program, "size");
    capacity = 0;

    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, discAtlas());
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    const corner = gl.getAttribLocation(program, "corner");
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(corner);
    gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);

    instances = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, instances);
    for (const [name, length, offset] of [["center", 2, 0], ["basis", 4, 2], ["look", 2, 6]]) {
      const at = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, length, gl.FLOAT, false, STRIDE * 4, offset * 4);
      gl.vertexAttribDivisor(at, 1);
    }
  };
  setup();

  // iOS отбирает видеопамять у фоновых вкладок: собираем всё заново, когда вернёт
  const onLost = (e) => e.preventDefault();
  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", setup);

  return {
    draw(data, count, W, H) {
      if (gl.isContextLost()) return;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(size, W, H);
      if (capacity === data.length) gl.bufferSubData(gl.ARRAY_BUFFER, 0, data);
      else { gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); capacity = data.length; }
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
    },
    dispose() {
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", setup);
    }
  };
}

function canvasPainter(canvas) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const atlas = discAtlas();
  const half = SPRITE / 2;
  return {
    draw(data, count, W) {
      const dpr = canvas.width / W;
      const k = dpr / half;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (let i = 0, o = 0; i < count; i++, o += STRIDE) {
        ctx.globalAlpha = data[o + 6];
        ctx.setTransform(data[o + 2] * k, data[o + 3] * k, data[o + 4] * k, data[o + 5] * k, data[o] * dpr, data[o + 1] * dpr);
        ctx.drawImage(atlas, data[o + 7] * SPRITE, 0, SPRITE, SPRITE, -half, -half, SPRITE, SPRITE);
      }
    },
    dispose() {}
  };
}

/** Художник для холста или null, если рисовать нечем */
export function createDiscPainter(canvas) {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: false, depth: false, premultipliedAlpha: true });
  return gl ? webglPainter(canvas, gl) : canvasPainter(canvas);
}
