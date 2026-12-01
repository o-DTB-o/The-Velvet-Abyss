import * as Three from "three";
import { symbols, cardName, wedges, bins, reds } from "./rules.mjs";
// One low-resolution framebuffer gives every room the same sharp, indexed-pixel look.
// The shared stage displays an already-resolved receipt. It cannot post a wager.
export function createStage() {
  const T = Three,
    canvas = document.createElement("canvas");
  canvas.className = "scene";
  canvas.setAttribute("aria-hidden", "true");
  let renderer;
  try {
    renderer = new T.WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      powerPreference: "low-power",
    });
  } catch {
    return {
      attach() {},
      animate() {},
      highlight(line) {
        document
          .querySelectorAll(".fallback-grid span")
          .forEach(
            (face, i) =>
              (face.style.opacity =
                line && line[i % 5] !== Math.floor(i / 5) ? ".35" : "1"),
          );
      },
    };
  }
  let scene,
    camera,
    group,
    frame,
    movingBall,
    ballPath = [],
    activeGrid = [],
    rollObjects = [],
    destination = [];
  const colors = {
    wine: 0x642746,
    gold: 0xe4ac78,
    teal: 0x29736f,
    pink: 0xf18f99,
    pale: 0xf2d2ad,
  };
  function mesh(geometry, color, x, y, z, emissive = false) {
    const material = emissive
      ? new T.MeshBasicMaterial({ color })
      : new T.MeshStandardMaterial({
          color,
          flatShading: true,
          metalness: 0.22,
          roughness: 0.67,
        });
    const m = new T.Mesh(geometry, material);
    m.position.set(x, y, z);
    group.add(m);
    return m;
  }
  const box = (x, y, z, w, h, d, c) =>
    mesh(new T.BoxGeometry(w, h, d), c, x, y, z);
  const orb = (x, y, z, r, c) =>
    mesh(new T.IcosahedronGeometry(r, 0), c, x, y, z);
  function cylinder(x, y, z, r1, r2, h, c, n = 16) {
    return mesh(new T.CylinderGeometry(r1, r2, h, n), c, x, y, z);
  }
  function tile(label, x, y, z, w, h, bg, fg, art = false) {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 96;
    const p = c.getContext("2d");
    p.fillStyle = bg;
    p.fillRect(0, 0, 128, 96);
    p.strokeStyle = fg;
    p.strokeRect(3, 3, 122, 90);
    p.fillStyle = fg;
    if (art) {
      const rect = (a, b, d, e) => p.fillRect(a, b, d, e);
      p.lineWidth = 5;
      if (label === "Key") {
        p.strokeRect(32, 22, 24, 22);
        rect(52, 38, 37, 7);
        rect(78, 43, 7, 10);
      }
      if (label === "Tape") {
        p.strokeRect(27, 16, 74, 40);
        rect(33, 22, 60, 11);
        rect(40, 44, 9, 5);
        rect(76, 44, 9, 5);
      }
      if (label === "Eye") {
        p.beginPath();
        p.moveTo(24, 36);
        p.lineTo(64, 15);
        p.lineTo(104, 36);
        p.lineTo(64, 55);
        p.closePath();
        p.stroke();
        rect(57, 27, 14, 17);
      }
      if (label === "Phone") {
        rect(32, 18, 62, 9);
        rect(27, 24, 15, 14);
        rect(85, 24, 15, 14);
        rect(45, 34, 38, 19);
        rect(38, 50, 52, 7);
      }
      if (label === "Pearl") {
        p.beginPath();
        p.arc(64, 34, 20, 0, 7);
        p.fill();
        p.fillStyle = bg;
        rect(51, 25, 6, 6);
        p.fillStyle = fg;
      }
      if (label === "Bust") {
        rect(55, 12, 24, 25);
        rect(51, 21, 8, 6);
        rect(59, 37, 12, 9);
        rect(44, 44, 41, 8);
        rect(39, 52, 51, 5);
      }
      if (label === "Wild") {
        p.font = "bold 44px Georgia";
        p.fillText("W", 43, 51);
      }
      if (label === "Film") {
        p.strokeRect(38, 10, 51, 48);
        for (let i = 0; i < 4; i++) {
          rect(42, 15 + i * 10, 5, 5);
          rect(80, 15 + i * 10, 5, 5);
        }
        rect(50, 30, 27, 5);
      }
    }
    p.textAlign = "center";
    p.font = art ? "bold 17px monospace" : "bold 26px monospace";
    p.fillText(label, 64, art ? 80 : 56, 115);
    const tex = new T.CanvasTexture(c);
    tex.magFilter = T.NearestFilter;
    tex.colorSpace = T.SRGBColorSpace;
    const m = mesh(new T.PlaneGeometry(w, h), 0xffffff, x, y, z, true);
    m.material.map = tex;
    return m;
  }
  function palm(x, z, h) {
    const trunk = cylinder(x, h / 2, z, 0.12, 0.24, h, 0x92716e, 7);
    trunk.rotation.z = 0.06;
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4,
        dx = Math.cos(a),
        dz = Math.sin(a);
      for (let j = 0; j < 5; j++) {
        const t = j / 4;
        const leaf = box(
          x + dx * (0.2 + t * 1.8),
          h + 0.44 * Math.sin(t * 3.2) - 0.46 * t,
          z + dz * t * 1.6,
          0.48 - 0.29 * t,
          0.12,
          0.38,
          i % 2 ? 0x438a83 : 0x8c6889,
        );
        leaf.rotation.y = -a;
      }
    }
  }
  function atrium() {
    for (let x = -8; x <= 8; x++)
      for (let z = -3; z <= 4; z++)
        box(x, -1.08, z, 1, 0.09, 1, (x + z) % 2 ? 0x273743 : 0x987791);
    for (const x of [-6, -3.8, 3.8, 6]) {
      cylinder(x, 1.4, -2, 0.24, 0.37, 5, 0xb18692, 8);
      cylinder(x, 3.9, -2, 0.52, 0.32, 0.36, colors.gold, 8);
    }
    for (let i = 0; i < 7; i++)
      box(
        0,
        -0.85 + i * 0.13,
        -1 - i * 0.31,
        5 - i * 0.37,
        0.18,
        0.5,
        0xaa898c,
      );
    cylinder(0, 0.08, -2, 1, 0.9, 1.2, colors.teal);
    const bust = orb(0, 1.62, -2, 1.0, 0xd8bcc7);
    bust.scale.set(0.78, 1.17, 0.8);
    bust.rotation.y = -0.55;
    orb(-0.34, 1.55, -1.34, 0.22, 0xe5b3b9);
    box(0, 1.8, -1.36, 1.28, 0.15, 0.2, 0x713b60);
    box(0, 0.64, -2, 1.7, 0.38, 0.85, colors.pale);
    palm(-2.9, -1.3, 2.8);
    palm(2.9, -1.8, 3.2);
    const moon = mesh(
      new T.CircleGeometry(1.45, 44),
      0xf6b0aa,
      2.1,
      4,
      -5,
      true,
    );
    for (let i = 0; i < 7; i++)
      box(2.1, 3.1 + i * 0.22, -4.95, 3, 0.055, 0.03, 0x32243f);
    for (const x of [-6.9, 6.9])
      for (let i = 0; i < 5; i++)
        box(
          x + (i - 2) * 0.4,
          2,
          -1.9,
          0.54,
          7,
          0.3 + (i % 2) * 0.5,
          i % 2 ? 0x69283e : 0x451e3c,
        );
    camera.position.set(2.6, 2.4, 9.6);
    camera.lookAt(0, 1.15, -1.3);
  }
  function cabinet(q) {
    box(0, 0, -0.48, 7.7, 5.6, 0.7, 0x382e42);
    box(0, 0.02, -0.07, 7.36, 5.35, 0.16, colors.gold);
    for (let c = 0; c < 5; c++)
      for (let r = 0; r < 5; r++) {
        const symbol = q?.grid?.[c * 5 + r] ?? (c + r * 3) % 8;
        activeGrid.push(
          tile(
            symbols[symbol],
            (c - 2) * 1.42,
            (2 - r) * 1.01,
            0.12,
            1.37,
            0.98,
            ["#20343a", "#422c42", "#283749"][c % 3],
            [
              "#ffe3a3",
              "#f5bd9d",
              "#a6ebdf",
              "#e1b4dc",
              "#f5d6be",
              "#d1c4f0",
              "#ffc966",
              "#ff9f9a",
            ][symbol],
            true,
          ),
        );
      }
    camera.position.set(0, 0, 7.05);
    camera.lookAt(0, 0, 0);
  }
  function dice(x, number) {
    const cube = box(x, 0.23, 0, 1.15, 1.15, 1.15, colors.pink);
    const mats = [];
    const faces = [2, 5, 3, 4, 1, 6],
      pattern = [
        [],
        [4],
        [0, 8],
        [0, 4, 8],
        [0, 2, 6, 8],
        [0, 2, 4, 6, 8],
        [0, 2, 3, 5, 6, 8],
      ];
    cube.material.dispose();
    for (const face of faces) {
      const c = document.createElement("canvas");
      c.width = c.height = 48;
      const p = c.getContext("2d");
      p.fillStyle = "#e8a599";
      p.fillRect(0, 0, 48, 48);
      p.fillStyle = "#472139";
      for (const dot of pattern[face])
        p.fillRect(7 + (dot % 3) * 14, 7 + Math.floor(dot / 3) * 14, 7, 7);
      const tex = new T.CanvasTexture(c);
      tex.magFilter = T.NearestFilter;
      tex.colorSpace = T.SRGBColorSpace;
      mats.push(new T.MeshStandardMaterial({ map: tex }));
    }
    cube.material = mats;
    const transforms = [
      [0, 0],
      [0, -Math.PI / 2],
      [Math.PI / 2, 0],
      [-Math.PI / 2, 0],
      [0, Math.PI / 2],
      [0, Math.PI],
    ];
    [cube.rotation.x, cube.rotation.y] = transforms[number - 1];
    rollObjects.push(cube);
    destination.push(cube.rotation.clone());
  }
  function table(g, q) {
    cylinder(0, -0.7, 0, 4.9, 4.9, 0.35, colors.gold, 48);
    cylinder(
      0,
      -0.46,
      0,
      4.78,
      4.78,
      0.2,
      g === "baccarat" ? 0x57344e : 0x184941,
      48,
    );
    if (g === "sicbo") {
      (q?.dice || [2, 4, 6]).forEach((n, i) => dice((i - 1) * 1.5, n));
    } else if (g === "wheel" || g === "roulette") {
      const order =
        g === "wheel"
          ? wedges
          : [
              0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23,
              10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3,
              26,
            ];
      const n = order.length;
      for (let i = 0; i < n; i++) {
        const a = (i * 2 * Math.PI) / n;
        let m = mesh(
          new T.RingGeometry(1.0, 2.65, 5, 1, a, (2 * Math.PI) / n - 0.014),
          g === "roulette" && i === 0
            ? 0x35a68a
            : (g === "wheel" ? i % 2 : reds.includes(order[i]))
              ? 0xa45068
              : 0x273b48,
          0,
          -0.21,
          0,
        );
        m.rotation.x = -Math.PI / 2;
        const mid = a + Math.PI / n;
        const label = tile(
          String(order[i]) + (g === "wheel" ? "×" : ""),
          1.95 * Math.cos(mid),
          -0.18,
          -1.95 * Math.sin(mid),
          g === "wheel" ? 0.7 : 0.27,
          g === "wheel" ? 0.45 : 0.24,
          "#233235",
          "#f2d6b1",
        );
        label.rotation.x = -Math.PI / 2;
      }
      cylinder(0, 0, 0, 0.36, 0.7, 0.65, colors.gold);
      const idx = g === "wheel" ? q?.index : order.indexOf(q?.number ?? 0);
      const a = (((idx ?? 0) + 0.5) * 2 * Math.PI) / n;
      movingBall = orb(
        2.34 * Math.cos(a),
        0.01,
        -2.34 * Math.sin(a),
        0.18,
        colors.pale,
      );
      movingBall.userData.angle = a;
    } else if (g === "plinko") {
      for (let r = 0; r < 8; r++)
        for (let c = 0; c <= r; c++)
          orb((c - r / 2) * 0.62, 2.1 - r * 0.52, 0, 0.082, colors.gold);
      const path = q?.path || [];
      ballPath = [[0, 2.45]];
      let x = 0;
      for (let i = 0; i < path.length; i++) {
        x += (path[i] - 0.5) * 0.62;
        ballPath.push([x, 1.85 - i * 0.52]);
      }
      movingBall = orb(x, path.length ? -2.05 : 2.45, 0.1, 0.16, colors.pink);
      ballPath.push([x, movingBall.position.y]);
      camera.position.set(0, 0, 7);
      camera.lookAt(0, 0, 0);
      return;
    } else if (["bj", "baccarat", "hilo"].includes(g)) {
      const cards =
        g === "hilo"
          ? [q?.card, q?.next].filter((v) => v != null)
          : [
              ...(q?.p || []),
              ...(g === "bj" && q?.base === undefined
                ? (q?.b || []).slice(0, 1)
                : q?.b || []),
            ];
      if (!cards.length) cards.push(null, null);
      cards.forEach((v, i) => {
        const m = tile(
          v == null ? "VA" : cardName(v),
          (i - (cards.length - 1) / 2) * Math.min(1.05, 5.7 / cards.length),
          0.35,
          0.12,
          0.92,
          1.36,
          v == null ? "#582c49" : "#f9dfc2",
          v == null ? "#ffbca2" : "#722e48",
        );
        m.rotation.x = -0.25;
        rollObjects.push(m);
        destination.push(m.rotation.clone());
      });
    } else if (g === "mines") {
      for (let i = 0; i < 16; i++)
        box(
          ((i % 4) - 1.5) * 0.94,
          -0.12,
          (Math.floor(i / 4) - 1.5) * 0.92,
          0.83,
          0.3,
          0.81,
          q?.safe?.includes(i) ? colors.gold : colors.teal,
        );
    } else {
      for (let i = 0; i < 14; i++)
        box(
          (i - 6.5) * 0.32,
          0.05 + i * 0.055,
          0,
          0.21,
          0.3 + i * 0.11,
          0.4,
          i < (q?.steps || 0) ? colors.pink : colors.teal,
        );
    }
    camera.position.set(0, 3.7, 6.6);
    camera.lookAt(0, -0.12, 0);
  }
  function dispose() {
    cancelAnimationFrame(frame);
    scene?.traverse((o) => {
      o.geometry?.dispose();
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        m?.map?.dispose();
        m?.dispose();
      }
    });
  }
  function paint() {
    renderer.render(scene, camera);
  }
  function attach(host, g, q) {
    dispose();
    host.replaceChildren(canvas);
    activeGrid = [];
    rollObjects = [];
    destination = [];
    ballPath = [];
    movingBall = null;
    scene = new T.Scene();
    scene.background = new T.Color(0x201b2e);
    group = new T.Group();
    scene.add(group);
    const w = Math.max(1, host.clientWidth),
      h = Math.max(1, host.clientHeight),
      ratio = w / h;
    renderer.setSize(
      Math.min(820, Math.round(w * 0.83)),
      Math.min(460, Math.round(h * 0.83)),
      false,
    );
    camera = new T.PerspectiveCamera(45, ratio, 0.1, 60);
    scene.add(new T.HemisphereLight(0xffdbde, 0x508d91, 2));
    const key = new T.DirectionalLight(0xffb68e, 2.7);
    key.position.set(-3, 6, 4);
    scene.add(key);
    if (g === "lobby") atrium();
    else if (g === "slots") cabinet(q);
    else table(g, q);
    if (ratio < 1.42) camera.position.multiplyScalar(1.42 / ratio);
    paint();
  }
  function animate(g, rapid) {
    if (matchMedia("(prefers-reduced-motion:reduce)").matches) return;
    const start = performance.now(),
      duration = rapid ? 230 : 850;
    function step(t) {
      const f = Math.min(1, (t - start) / duration);
      activeGrid.forEach((m, i) => {
        const col = Math.floor(i / 5),
          row = i % 5,
          k = Math.min(1, f / (0.62 + 0.095 * col));
        const travel = (1 - k) ** 2 * (10 + 5 * col);
        const wrapped = ((row + travel + 0.5) % 5) - 0.5;
        m.position.y = (2 - wrapped) * 1.01;
        m.scale.y = 1 - 0.12 * Math.sin(k * Math.PI);
      });
      if (movingBall && g === "plinko" && ballPath.length > 1) {
        const travel = f * (ballPath.length - 1),
          i = Math.min(Math.floor(travel), ballPath.length - 2),
          t = travel - i;
        const [ax, ay] = ballPath[i],
          [bx, by] = ballPath[i + 1];
        movingBall.position.set(
          ax + (bx - ax) * t,
          ay + (by - ay) * t + 0.07 * Math.sin(Math.PI * t),
          0.1,
        );
      } else if (movingBall) {
        const angle = movingBall.userData.angle + (1 - f) ** 2 * Math.PI * 6;
        movingBall.position.set(
          2.34 * Math.cos(angle),
          0.01 + 0.12 * (1 - f),
          -2.34 * Math.sin(angle),
        );
      }
      rollObjects.forEach((o, i) => {
        o.rotation.x = destination[i].x + 2 * Math.PI * (1 - f);
        o.rotation.y = destination[i].y + 2 * Math.PI * (1 - f);
      });
      paint();
      if (f < 1) frame = requestAnimationFrame(step);
    }
    frame = requestAnimationFrame(step);
  }
  return {
    attach,
    animate,
    highlight(line) {
      activeGrid.forEach((m, i) =>
        m.material.color.setHex(
          !line || line[Math.floor(i / 5)] === i % 5 ? 0xffffff : 0x53525e,
        ),
      );
      paint();
    },
  };
}
