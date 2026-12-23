(function (root) {
  'use strict';

  function defaults() {
    return {
      L: 110, W: 65, H: 40,   // 變壓器 長、寬、高
      clr: 1,                 // 變壓器四周留的空隙（每邊）
      wall: 2.4, floor: 2,    // 盒身壁厚、底厚
      lidT: 2, skirt: 6, skirtT: 2, lidGap: 0.25, // 蓋子：板厚、裙邊高、裙邊厚、跟盒身的間隙（每邊）
      acW: 30, dcW: 14,       // 兩端出線開口的寬度
      slotBottom: 8,          // 開口最低點離盒內底面多高
      vents: true, ventW: 3, ventGap: 5, // 散熱縫
      ears: false             // 鎖螺絲用的固定耳
    };
  }

  function dims(p) {
    const IL = p.L + 2 * p.clr, IW = p.W + 2 * p.clr, IH = p.H + p.clr;
    const OL = IL + 2 * p.wall, OW = IW + 2 * p.wall, OH = p.floor + IH;
    const off = p.lidGap + p.skirtT;
    return { IL, IW, IH, OL, OW, OH, off, LL: OL + 2 * off, LW: OW + 2 * off, LH: p.lidT + p.skirt };
  }

  // 在 from～to 之間平均排幾條寬 w、間隔 gap 的縫，回傳每條的起點
  function slits(from, to, w, gap) {
    const span = to - from, n = Math.floor((span + gap) / (w + gap));
    if (n < 1) return [];
    const start = from + (span - (n * w + (n - 1) * gap)) / 2;
    return Array.from({ length: n }, (_, i) => start + i * (w + gap));
  }

  const EAR = { w: 16, d: 14, t: 3, holeW: 4.5, holeL: 7, inset: 8 };

  function bodyOps(p) {
    const d = dims(p), o = [];
    const B = (add, x0, x1, y0, y1, z0, z1) => o.push({ add, b: [x0, x1, y0, y1, z0, z1] });
    B(1, 0, d.OL, 0, d.OW, 0, d.OH);                                           // 外形
    B(0, p.wall, p.wall + d.IL, p.wall, p.wall + d.IW, p.floor, d.OH);         // 挖空
    const zb = p.floor + p.slotBottom, cy = d.OW / 2;
    B(0, 0, p.wall, cy - p.acW / 2, cy + p.acW / 2, zb, d.OH);                 // 電源線那端的開口
    B(0, d.OL - p.wall, d.OL, cy - p.dcW / 2, cy + p.dcW / 2, zb, d.OH);       // 24V 線那端的開口
    if (p.vents) {
      const z0 = p.floor + 8, z1 = d.OH - p.skirt - 4;                         // 留在蓋子裙邊下面
      if (z1 - z0 >= 6) {
        for (const x of slits(p.wall + 12, d.OL - p.wall - 12, p.ventW, p.ventGap)) {
          B(0, x, x + p.ventW, 0, p.wall, z0, z1);
          B(0, x, x + p.ventW, d.OW - p.wall, d.OW, z0, z1);
        }
      }
    }
    if (p.ears) {
      for (const x0 of [EAR.inset, d.OL - EAR.inset - EAR.w]) {
        for (const far of [0, 1]) {
          const y0 = far ? d.OW : -EAR.d, y1 = y0 + EAR.d;
          B(1, x0, x0 + EAR.w, y0, y1, 0, EAR.t);
          const hx = x0 + (EAR.w - EAR.holeW) / 2, hy = y0 + (EAR.d - EAR.holeL) / 2;
          B(0, hx, hx + EAR.holeW, hy, hy + EAR.holeL, 0, EAR.t);              // 長孔，M4 螺絲
        }
      }
    }
    return o;
  }

  // 蓋子照列印方向畫：平的那面貼在列印平台（z=0），裙邊朝上
  function lidOps(p) {
    const d = dims(p), o = [];
    const B = (add, x0, x1, y0, y1, z0, z1) => o.push({ add, b: [x0, x1, y0, y1, z0, z1] });
    B(1, 0, d.LL, 0, d.LW, 0, d.LH);
    B(0, p.skirtT, d.LL - p.skirtT, p.skirtT, d.LW - p.skirtT, p.lidT, d.LH);
    if (p.vents) {
      const half = p.W * 0.35;
      for (const x of slits(d.off + p.wall + 15, d.LL - d.off - p.wall - 15, p.ventW, p.ventGap)) {
        B(0, x, x + p.ventW, d.LW / 2 - half, d.LW / 2 + half, 0, p.lidT);
      }
    }
    return o;
  }

  function brickOps(p) {
    const x0 = p.wall + p.clr, y0 = p.wall + p.clr;
    return [{ add: 1, b: [x0, x0 + p.L, y0, y0 + p.W, p.floor, p.floor + p.H] }];
  }

  function isSolid(ops, x, y, z) {
    let s = false;
    for (const op of ops) {
      const b = op.b;
      if (x > b[0] && x < b[1] && y > b[2] && y < b[3] && z > b[4] && z < b[5]) s = !!op.add;
    }
    return s;
  }

  function axis(ops, i) {
    const set = new Set();
    for (const op of ops) { set.add(Math.round(op.b[i] * 1e4) / 1e4); set.add(Math.round(op.b[i + 1] * 1e4) / 1e4); }
    return [...set].sort((a, b) => a - b);
  }

  // 回傳 { quads:[{v:[12 個數字], n:0..5}], volume, min, max, badEdges }
  // n：0=+x 1=-x 2=+y 3=-y 4=+z 5=-z
  function build(ops) {
    const xs = axis(ops, 0), ys = axis(ops, 2), zs = axis(ops, 4);
    const nx = xs.length - 1, ny = ys.length - 1, nz = zs.length - 1;
    const solid = new Uint8Array(nx * ny * nz);
    const at = (i, j, k) => (i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= nz) ? 0 : solid[(i * ny + j) * nz + k];
    let volume = 0;
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (let k = 0; k < nz; k++) {
      if (isSolid(ops, (xs[i] + xs[i + 1]) / 2, (ys[j] + ys[j + 1]) / 2, (zs[k] + zs[k + 1]) / 2)) {
        solid[(i * ny + j) * nz + k] = 1;
        volume += (xs[i + 1] - xs[i]) * (ys[j + 1] - ys[j]) * (zs[k + 1] - zs[k]);
      }
    }
    const quads = [], edges = new Map();
    const vid = (i, j, k) => (i * (ny + 1) + j) * (nz + 1) + k;
    const emit = (n, c) => { // c：4 個格點索引 [i,j,k]，從外面看是逆時針
      const v = [];
      for (const [i, j, k] of c) v.push(xs[i], ys[j], zs[k]);
      quads.push({ v, n });
      for (let e = 0; e < 4; e++) {
        const a = vid(...c[e]), b = vid(...c[(e + 1) % 4]), key = a + '>' + b;
        edges.set(key, (edges.get(key) || 0) + 1);
      }
    };
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (let k = 0; k < nz; k++) {
      if (!at(i, j, k)) continue;
      const I = i + 1, J = j + 1, K = k + 1;
      if (!at(i + 1, j, k)) emit(0, [[I, j, k], [I, J, k], [I, J, K], [I, j, K]]);
      if (!at(i - 1, j, k)) emit(1, [[i, j, k], [i, j, K], [i, J, K], [i, J, k]]);
      if (!at(i, j + 1, k)) emit(2, [[i, J, k], [i, J, K], [I, J, K], [I, J, k]]);
      if (!at(i, j - 1, k)) emit(3, [[i, j, k], [I, j, k], [I, j, K], [i, j, K]]);
      if (!at(i, j, k + 1)) emit(4, [[i, j, K], [I, j, K], [I, J, K], [i, J, K]]);
      if (!at(i, j, k - 1)) emit(5, [[i, j, k], [i, J, k], [I, J, k], [I, j, k]]);
    }
    // 封閉檢查：每條邊剛好被兩個面用到，而且方向相反
    let badEdges = 0;
    for (const [key, count] of edges) {
      const [a, b] = key.split('>');
      if (count !== 1 || edges.get(b + '>' + a) !== 1) badEdges++;
    }
    return {
      quads, volume, badEdges,
      min: [xs[0], ys[0], zs[0]], max: [xs[nx], ys[ny], zs[nz]]
    };
  }

  const NORMALS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];

  // 二進位 STL，模型移到原點（最小角在 0,0,0）
  function toSTL(mesh) {
    const buf = new ArrayBuffer(84 + mesh.quads.length * 2 * 50), dv = new DataView(buf);
    dv.setUint32(80, mesh.quads.length * 2, true);
    let o = 84;
    const [mx, my, mz] = mesh.min;
    for (const q of mesh.quads) {
      const n = NORMALS[q.n], v = q.v;
      for (const t of [[0, 1, 2], [0, 2, 3]]) {
        dv.setFloat32(o, n[0], true); dv.setFloat32(o + 4, n[1], true); dv.setFloat32(o + 8, n[2], true); o += 12;
        for (const i of t) {
          dv.setFloat32(o, v[i * 3] - mx, true); dv.setFloat32(o + 4, v[i * 3 + 1] - my, true); dv.setFloat32(o + 8, v[i * 3 + 2] - mz, true); o += 12;
        }
        o += 2;
      }
    }
    return buf;
  }

  const api = { defaults, dims, bodyOps, lidOps, brickOps, isSolid, build, toSTL, NORMALS, EAR };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.PsuBox = api;
})(typeof window !== 'undefined' ? window : this);
