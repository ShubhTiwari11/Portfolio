import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
const stage = document.querySelector("#machine"),
  host = stage.querySelector(".engine");
const links = [...stage.querySelectorAll(".node")];
const scene = new T.Scene(),
  cam = new T.OrthographicCamera(-6, 6, 4.65, -4.65, 0.1, 80);
const renderer = new T.WebGLRenderer({
  alpha: true,
  antialias: true,
  powerPreference: "low-power",
});
renderer.setClearColor(0, 0);
const frame = renderer.domElement;
frame.setAttribute("aria-hidden", "true");
const v = (x, y, z) => new T.Vector3(x, y, z);
const group = (parent, x = 0, y = 0, z = 0) => {
  let g = new T.Group();
  parent.add(g);
  g.position.set(x, y, z);
  return g;
};
const world = group(scene);
function texture(w, h, draw) {
  let c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"));
  let t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  return t;
}
// High-contrast studio light panels for the bevels and graphite surfaces.
const env = texture(512, 256, (c) => {
  c.fillStyle = "#0d1728";
  c.fillRect(0, 0, 512, 256);
  for (const [x, y, w, h, color] of [
    [0, 10, 512, 40, "#506785"],
    [80, 54, 98, 50, "#edf6ff"],
    [212, 85, 15, 95, "#8de8ff"],
    [335, 20, 118, 70, "#aabdd0"],
    [460, 98, 33, 77, "#f7fbff"],
    [15, 113, 65, 31, "#407582"],
    [308, 124, 75, 8, "#3ee9ff"],
  ]) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }
});
env.mapping = T.EquirectangularReflectionMapping;
scene.environment = env;
const light = (x, y, z, color, p) => {
  const l = new T.DirectionalLight(color, p);
  scene.add(l);
  l.position.set(x, y, z);
};
light(-5, 8, 3, 0xddebff, 2.4);
light(5, 4, -6, 0xadceff, 3.6);
light(2, -2, 2, 0x36ccff, 1.4);
const metal = (color, roughness = 0.29, metalness = 0.8) =>
  new T.MeshStandardMaterial({ color, roughness, metalness });
const flat = (color, options = {}) =>
  new T.MeshBasicMaterial({ color, ...options });
const ink = metal(0x0c141c, 0.43),
  steel = metal(0x62758c, 0.28),
  titanium = metal(0x384759, 0.29),
  lid = metal(0x192636, 0.26, 0.62),
  black = flat(0x04070e),
  ice = flat(0xbeffff),
  cyan = flat(0x23dcff),
  blue = flat(0x087993),
  silver = flat(0xb4c8d7);
const cache = new Map();
function mesh(parent, geo, m, x, y, z) {
  const obj = new T.Mesh(geo, m);
  parent.add(obj);
  obj.position.set(x, y, z);
  return obj;
}
function box(g, m, x, y, z, a, b, d, r = 0) {
  const k = [a, b, d, r].join();
  if (!cache.has(k))
    cache.set(
      k,
      r
        ? new RoundedBoxGeometry(a, b, d, 2, r)
        : new T.BoxGeometry(a, b, d).toNonIndexed(),
    );
  return mesh(g, cache.get(k), m, x, y, z);
}
// Batch stationary pieces of each assembly by finish.
function batch(g) {
  const sets = new Map();
  for (const child of [...g.children])
    if (child.isMesh) {
      const key = child.material;
      child.updateMatrix();
      if (!sets.has(key)) sets.set(key, []);
      sets.get(key).push(child.geometry.clone().applyMatrix4(child.matrix));
      g.remove(child);
    }
  for (const [m, pieces] of sets) mesh(g, mergeGeometries(pieces), m, 0, 0, 0);
}
const haze = texture(128, 128, (c) => {
  let grad = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  ["#fff", "#ffffff88", "#ffffff25", "#ffffff00"].forEach((s, i) =>
    grad.addColorStop([0, 0.18, 0.52, 1][i], s),
  );
  c.fillStyle = grad;
  c.fillRect(0, 0, 128, 128);
});
function glow(g, x, y, z, w, h, opacity, color = 0x00ccff) {
  const s = new T.Sprite(
    new T.SpriteMaterial({
      map: haze,
      transparent: true,
      opacity,
      color,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  s.position.set(x, y, z);
  s.scale.set(w, h, 1);
  g.add(s);
  return s;
}
const dims = [
  [-2.36, -4.08],
  [2.36, -4.08],
  [4.68, 0],
  [2.36, 4.08],
  [-2.36, 4.08],
  [-4.68, 0],
];
const units = [];
function unit(x, z, core) {
  const pivot = group(world, x, 0, z),
    g = group(pivot);
  g.rotation.y = Math.PI / 4;
  const size = core ? 2.68 : 1.18;
  // Floating base, insulators, luminous bus, optical enclosure and inset lid.
  const slab = (m, y, h, d, r = 0.05) => box(g, m, 0, y, 0, d, h, d, r);
  if (core) {
    slab(ink, -1.05, 0.19, 2.55, 0.085);
    slab(steel, -0.944, 0.065, 2.54);
    slab(black, -0.84, 0.14, 2.34);
    slab(blue, -0.764, 0.06, 2.44);
    slab(ice, -0.724, 0.045, 2.43);
    slab(titanium, -0.58, 0.24, 2.68, 0.09);
    slab(steel, -0.45, 0.048, 2.59);
    slab(ink, -0.355, 0.16, 2.5);
    slab(cyan, -0.26, 0.07, 2.36);
    slab(ice, -0.207, 0.05, 2.32);
    slab(flat(0x0293b2), 0.025, 0.43, 2.16, 0.07);
    for (let i = 0; i < 6; i++)
      slab(i % 2 ? cyan : ice, -0.145 + i * 0.071, 0.021, 2.195, 0.01);
    const glass = metal(0x46dcff, 0.08, 0.25);
    glass.transparent = true;
    glass.opacity = 0.28;
    glass.depthWrite = false;
    slab(glass, 0.022, 0.49, 2.42, 0.08);
    slab(ice, 0.257, 0.06, 2.36);
    slab(ink, 0.36, 0.16, 2.53);
    slab(steel, 0.467, 0.056, size);
    slab(titanium, 0.596, 0.208, size, 0.08);
    slab(black, 0.718, 0.074, 2.51);
    slab(steel, 0.781, 0.08, 2.45);
    slab(lid, 0.845, 0.105, 2.414, 0.047);
    slab(blue, 0.902, 0.016, 1.79);
    slab(ink, 0.919, 0.032, 1.755);
    slab(lid, 0.947, 0.042, 1.68);
  } else {
    slab(ink, -0.38, 0.155, 1.07);
    slab(steel, -0.29, 0.044, 1.09);
    slab(cyan, -0.218, 0.095, 1.01);
    slab(ice, -0.15, 0.043, 1.04);
    slab(ink, -0.036, 0.19, size);
    slab(steel, 0.074, 0.05, size);
    slab(lid, 0.14, 0.101, 1.14);
    slab(black, 0.194, 0.025, 0.97);
    slab(titanium, 0.219, 0.048, 0.946);
    slab(lid, 0.245, 0.04, 0.905);
  }
  for (let s = 0; s < 4; s++) {
    const edge = (m, u, y, r, w, h, d) => {
      const a = (s * Math.PI) / 2;
      const o = box(
        g,
        m,
        u * Math.cos(a) + r * Math.sin(a),
        y,
        r * Math.cos(a) - u * Math.sin(a),
        w,
        h,
        d,
      );
      o.rotation.y = a;
    };
    if (core) {
      for (let j = 0; j < 22; j++) {
        edge(
          j % 6 === 0 ? steel : ink,
          -0.98 + j * 0.092,
          0.599,
          1.341,
          0.047,
          0.125,
          0.018,
        );
        edge(
          j % 4 === 0 ? steel : titanium,
          -1.027 + j * 0.098,
          0.901,
          1.027,
          0.019,
          0.009,
          0.203,
        );
      }
      for (let j = 0; j < 5; j++)
        edge(
          j < 3 ? cyan : black,
          -0.98 + j * 0.099,
          -0.57,
          1.346,
          0.055,
          0.051,
          0.008,
        );
      for (let j = 0; j < 10; j++)
        edge(black, 0.17 + j * 0.095, -0.58, 1.344, 0.057, 0.12, 0.009);
      edge(steel, -1.1, 0.911, 1.1, 0.094, 0.017, 0.094);
      edge(ink, -1.1, 0.926, 1.1, 0.051, 0.018, 0.051);
      edge(ice, 0.07, 0.906, 0.903, 0.48, 0.01, 0.018);
      edge(black, 0, -0.355, 1.247, 2.18, 0.074, 0.016);
      for (let j = 0; j < 4; j++)
        edge(
          j === 1 ? ice : blue,
          -0.9 + j * 0.55,
          -0.355,
          1.259,
          0.38,
          0.026,
          0.014,
        );
    } else {
      for (let j = 0; j < 6; j++)
        edge(black, -0.4 + j * 0.083, -0.034, 0.592, 0.046, 0.083, 0.013);
      edge(cyan, 0.34, -0.03, 0.594, 0.144, 0.031, 0.014);
      edge(steel, -0.49, 0.199, 0.486, 0.045, 0.015, 0.045);
    }
  }
  batch(g);
  const halo = glow(
    pivot,
    0,
    core ? 0.06 : -0.2,
    core ? 1.82 : 0.76,
    core ? 4.8 : 2,
    core ? 1.65 : 0.65,
    core ? 0.37 : 0.22,
  );
  glow(pivot, 0, core ? -1.22 : -0.54, 0, core ? 5 : 2, core ? 2 : 0.95, 0.17);
  const mark = mesh(
    pivot,
    new T.PlaneGeometry(core ? 1.47 : 0.62, core ? 0.96 : 0.62),
    flat(0xffffff, { transparent: true, depthWrite: false }),
    0,
    core ? 0.98 : 0.285,
    0,
  );
  mark.rotation.x = -Math.PI / 2;
  const i = units.length;
  let url;
  if (!core) {
    const symbol = document.querySelector(
      document.querySelectorAll("#tiles use")[i].getAttribute("href"),
    );
    url =
      "data:image/svg+xml," +
      encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="192" height="192" stroke="#bdfaff" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9">' +
          symbol.innerHTML +
          "</svg>",
      );
  } else {
    url =
      "data:image/svg+xml," +
      encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 68 44" width="384" height="250"><path fill="#ecffff" d="M40 3H16L4 15v10h23l-8 8H5l-4 8h23l13-13V17H15l6-6h15z"/><path fill="#45e6ff" d="M44 3h24l-4 8h-8L41 41h-10l15-30h-6z"/></svg>',
      );
  }
  mark.material.map = new T.TextureLoader().load(url, () => {
    dirty = true;
  });
  mark.material.map.colorSpace = T.SRGBColorSpace;
  units.push({ pivot, halo, hot: 0 });
}
dims.forEach(([x, z]) => unit(x, z, false));
unit(0, 0, true);
const paths = [];
const wiring = group(world);
function line(points, mat, r) {
  const curve = new T.CurvePath();
  points
    .slice(1)
    .forEach((pt, j) => curve.add(new T.LineCurve3(points[j], pt)));
  mesh(
    wiring,
    new T.TubeGeometry(curve, points.length * 6, r, 4, false),
    mat,
    0,
    0,
    0,
  );
  return curve;
}
const etch = flat(0x163544),
  rail = flat(0x107892);
dims.forEach(([x, z], i) => {
  const m = flat(0x40ddff),
    sx = Math.sign(x),
    sz = Math.sign(z);
  for (let k = -1; k <= 1; k++) {
    const d = 0.158 * k;
    const points = z
      ? [
          [sx * 0.48, d * sz],
          [sx * 0.8, d * sz],
          [x + sx * d, sz * (1.56 + 2 * d)],
          [x + sx * d, z],
        ]
      : [
          [sx * 0.4, d],
          [sx * 2.06, d],
          [sx * 2.78, 0.58 + d],
          [x - sx * 0.72, 0.58 + d],
          [x, d],
        ];
    const curve = line(
      points.map(([u, w]) => v(u, -0.7, w)),
      k ? rail : m,
      k ? 0.009 : 0.016,
    );
    if (!k) {
      const pulse = mesh(
        world,
        new T.SphereGeometry(0.052, 10, 8),
        ice,
        0,
        0,
        0,
      );
      glow(pulse, 0, 0, 0, 0.59, 0.59, 0.88);
      paths.push({ curve, pulse, m });
    }
  }
  // Terminated traces out to the edge of the board.
  for (let k = -1; k <= 1; k++) {
    let end = v(
      x + sx * (z ? 1.7 : 1.46),
      -0.46,
      z + (sz || -1) * (1.6 + (sz || -1) * k * 0.26),
    );
    line(
      [v(x, -0.46, z + k * 0.26), v(x + sx * 0.68, -0.46, z + k * 0.26), end],
      etch,
      0.009,
    );
    mesh(
      wiring,
      new T.SphereGeometry(0.037, 6, 4).toNonIndexed(),
      rail,
      ...end.toArray(),
    );
  }
});
for (const child of wiring.children)
  if (child.geometry.index) child.geometry = child.geometry.toNonIndexed();
batch(wiring);
const dust = new Float32Array(3 * 120);
for (let i = 0; i < 120; i++) {
  const [x, z] = dims[i % 6];
  dust.set(
    [
      x + Math.sin(i * 657) * 1.28,
      0.22 + Math.cos(i * 368) * 1.1,
      z + Math.cos(i * 34) * 1.45,
    ],
    i * 3,
  );
}
const geo = new T.BufferGeometry();
geo.setAttribute("position", new T.BufferAttribute(dust, 3));
const sparks = new T.Points(
  geo,
  new T.PointsMaterial({
    color: 0x84daff,
    size: 1.7,
    transparent: true,
    opacity: 0.48,
  }),
);
world.add(sparks);
let mx = 0,
  my = 0,
  hover = -1,
  visible = true,
  dirty = true,
  raf = 0,
  run = -10,
  t = 0,
  prev = 0;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
function request() {
  if (!raf && visible && !document.hidden) raf = requestAnimationFrame(render);
}
function resize() {
  renderer.setPixelRatio(
    Math.min(
      devicePixelRatio,
      1.65,
      (stage.classList.contains("software") ? 680 : 1460) / host.clientWidth,
    ),
  );
  renderer.setSize(host.clientWidth, host.clientHeight, false);
  dirty = true;
  request();
}
function render(now) {
  raf = 0;
  if (!visible || document.hidden) return;
  const paused =
    stage.classList.contains("paused") ||
    stage.classList.contains("light") ||
    reduced.matches;
  if (paused && !dirty) return;
  if (
    !paused &&
    now - prev < (stage.classList.contains("software") ? 80 : 30)
  ) {
    request();
    return;
  }
  t += paused ? 0 : Math.min((now - prev) / 1000, 0.2);
  prev = now;
  dirty = false;
  world.rotation.y += ((paused ? 0 : mx * 0.115) - world.rotation.y) * 0.085;
  cam.position.set(0, 11.3 + (paused ? 0 : my * 0.95), 16);
  cam.lookAt(0, 0, 0);
  cam.updateMatrixWorld();
  const phase = t - run;
  units.forEach(({ pivot, halo }, i) => {
    const u = units[i],
      main = i === 6;
    u.hot += ((i === hover ? 1 : 0) - u.hot) * (paused ? 1 : 0.2);
    pivot.position.y = paused ? 0 : 0.072 * Math.sin(t * 1.4 + i) + u.hot * 0.2;
    halo.material.opacity =
      (main ? 0.4 : 0.22) + 0.32 * u.hot + (phase < 2 ? 0.19 : 0);
    if (main) return;
    const { curve, pulse, m } = paths[i];
    const forward = phase < 1;
    const progress =
      phase < 2 ? (forward ? phase : 2 - phase) : (t * 0.235 + i * 0.33) % 1;
    pulse.position.copy(curve.getPoint(progress));
    pulse.scale.setScalar(phase < 2 ? 1.75 : 1);
    m.color.set(phase < 2 || u.hot > 0.3 ? 0xd5ffff : 0x36d6ff);
    for (let j = i; j < 120; j += 6)
      dust[j * 3 + 1] =
        0.22 +
        Math.cos(j * 368) * (1.1 + u.hot * 0.6) +
        0.105 * Math.sin(t + j);
  });
  geo.attributes.position.needsUpdate = true;
  renderer.render(scene, cam);
  if (!host.contains(frame)) {
    if (stage.classList.contains("running")) run = t;
    host.append(frame);
    stage.classList.add("live");
  }
  links.forEach((a, i) => {
    const point = units[i].pivot.getWorldPosition(new T.Vector3()).project(cam);
    a.style.left = (1 + point.x) * 50 + "%";
    a.style.top = (1 - point.y) * 50 + "%";
  });
  if (!paused) request();
}
links.forEach((a, i) => {
  for (const event of ["pointerenter", "focus", "blur", "pointerleave"])
    a.addEventListener(event, () => {
      hover = /enter|focus/.test(event) ? i : -1;
      dirty = true;
      request();
    });
});
stage.addEventListener("pointermove", (e) => {
  const r = stage.getBoundingClientRect();
  mx = (e.clientX - r.left) / r.width - 0.5;
  my = (e.clientY - r.top) / r.height - 0.5;
});
stage.addEventListener("pointerleave", () => {
  mx = my = 0;
});
stage.addEventListener("workflow", () => {
  run = t;
  request();
});
stage.addEventListener("motion", () => {
  dirty = true;
  request();
});
frame.addEventListener("webglcontextlost", () => {
  visible = false;
  stage.classList.remove("live");
  frame.remove();
});
document.addEventListener("visibilitychange", request);
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  request();
}).observe(stage);
new ResizeObserver(resize).observe(host);
resize();
