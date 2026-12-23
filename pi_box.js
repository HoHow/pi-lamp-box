(function (root) {
  'use strict';
  const Base = (typeof module !== 'undefined' && module.exports) ? require('./psu_box.js') : root.PsuBox;

  const PI = { L: 85, W: 56, T: 1.6, holes: [[3.5, 3.5], [61.5, 3.5], [3.5, 52.5], [61.5, 52.5]] };
  const LAMP = { foot: 70, pitch: 54, hole: 5.5, height: 243, body: 50 };
  const CORNER = { size: 7, pilot: 2.6, depth: 16, lidHole: 3.6 };   // 鎖蓋子：M3 自攻螺絲
  const CASE = { L: 98.5, W: 70.3, H: 25, usbEnd: 5.4, sdEnd: 8.1, side: 7.15, boardTop: 8.1, tab: 2, tabH: 8, clr: 0.4 };   // 紅白外殼與盒底擋片
  const USB = { side: 2, down: 3, up: 20 };                           // USB 窗比板子左右各寬 2、從板面下 3 開到板面上 20
  const SEAT = { size: 74, wall: 3.2, gap: 0.3, post: 15.2, pilot: 4.2, pilotDepth: 18,   // 燈座：四角柱子鎖警示燈，M5 自攻螺絲
    tabD: 10, tabW: 36, tabT: 6, clr: 0.3, floor: 3, screwX: 5.5, screwY: 12 };              // 盒身伸出一片舌頭，燈座壓在上面用 2 顆 M3 鎖
  // 底座在盒內：蓋子開槽到後緣才套得進燈桿（燈頭 ø50 比槽寬），後面用補片蓋住
  // 燈桿離底座 40 的地方是半徑 22.6、厚 ±11.6 的關節圓盤，50 以上是半徑 13.5 的桿子（日機尺寸圖＋照片）
  const NECK = { r: 13.5, discR: 22.6, discT: 11.6, discZ: 40 };
  const IN = { margin: 4.5, post: 12, pilot: 4.2, slot: 18, front: 15, capW: 26, capT: 3, u: 14.5, boss: 22, bossY: 24, fit: 0.3 };
  const BTN = { bezel: 45, depth: 54, tail: 25, clr: 1, flange: 33, pinR: 14, pin: 2.5 };   // clr：孔比螺牙大多少。外圈背面有一根定位小柱（離中心約 14、粗約 2.5），轉到方孔的角落就放得進去                               // 按鈕外圈直徑、面板下方長度

  // 盒子厚度三種：牆、底、蓋子裙邊、蓋子一起變（12-23 怕邊緣太脆弱，預設從 2.4 改 3.6）。都往外加，盒內空間不變
  const THICK = { 2.4: { wall: 2.4, floor: 2.4, skirtT: 2, lidT: 3 }, 3.6: { wall: 3.6, floor: 3.2, skirtT: 3.2, lidT: 4 }, 4.8: { wall: 4.8, floor: 4, skirtT: 4, lidT: 5 } };

  function defaults(pos) {
    pos = pos || 'in';
    return Object.assign({
      psuL: 110, psuW: 65, psuH: 40, psuClr: 2, psuX: 7.5,   // 變壓器長寬高、每邊空隙、離左牆（避開角落的螺絲柱）
      divT: 2, divH: 45,      // 隔板厚、高
      acW: 36, acH: 36,       // 電源插頭的窗
      IH: 65,                 // 盒內高度（要比按鈕在蓋子下面的長度大）
      caseL: CASE.L, caseW: CASE.W,   // 樹莓派紅白外殼的長寬
      free: 74,               // 外殼右邊留給按鈕、端子台、線的長度（按鈕尾端連接線要 25，離右牆至少 2）
      wireGap: 7.5,           // 插電源、螢幕線那一側，外殼到牆的距離（避開角落的螺絲柱）
      hdrGap: 0.6, endGap: 1, // 另一側（隔板那邊）、USB 那端的距離
      ...THICK[3.6], skirt: 6, lidGap: 0.25,
      btnD: 24,               // 按鈕螺牙直徑（孔會再大 1）；IMG_5161、5162、5166 三張照片算出約 23～24
      cableW: 14,             // 警示燈出線孔（正方形邊長）
      lampPos: pos, seatH: 26,   // 燈的位置、旁邊燈座的高度
      lampH: 15,              // 底座在盒內時墊多高（底下要讓線轉彎）
      vents: true, ears: false, cable: 'full'   // vents：true 四面都有散熱孔、'back' 正面實心、false 整面實心。cable：24V 線 'full' 1 公尺不剪（12-23 定案）、'cut' 剪短（只影響畫面，不影響列印）
    }, pos === 'in' ? { free: 76.5, hdrGap: 20.2, IH: 70 } : {});
  }

  function dims(p) {
    const psuY = p.psuW + 2 * p.psuClr, zoneY = psuY + p.divT;   // 樹莓派那一半從 zoneY 開始
    const caseX = p.endGap, caseY = zoneY + p.hdrGap, caseR = caseX + p.caseL;
    const IL = caseR + p.free, IW = caseY + p.caseW + p.wireGap;
    const psuEnd = p.psuX + p.psuL;
    const OL = IL + 2 * p.wall, OW = IW + 2 * p.wall, OH = p.floor + p.IH;
    const off = p.lidGap + p.skirtT;
    const inside = p.lampPos === 'in', side = p.lampPos === 'side', half = SEAT.size / 2;
    const seatX = OL + SEAT.gap, seatY = OW - SEAT.size;      // 燈座的最小角（盒身外部座標），後緣跟盒子切齊
    return {
      side, seatX, seatY, inside, lampZ: inside ? p.floor + p.lampH : side ? p.seatH : OH + p.lidT,  // 燈底座的高度
      fullL: side ? off + seatX + SEAT.size : OL + 2 * off,      // 裝好後的總長
      IL, IW, OL, OW, OH, off, psuY, zoneY, psuEnd, LL: OL + 2 * off, LW: OW + 2 * off, LH: p.lidT + p.skirt,
      caseX, caseY, caseR, boardTop: CASE.boardTop,   // 盒內座標
      piX: caseR - CASE.sdEnd - PI.L, piY: caseY + (p.caseW - PI.W) / 2,   // 板子在盒內的最小角
      lamp: inside ? [IL - IN.margin - LAMP.foot / 2, IW - IN.margin - LAMP.foot / 2] : side ? [seatX + half - p.wall, seatY + half - p.wall] : [caseX + p.caseL / 2, (zoneY + IW) / 2],  // 警示燈中心（盒內座標）
      btn: [(psuEnd + IL) / 2, zoneY - 20]     // 按鈕中心
    };
  }

  // 外殼的 USB／網路孔朝 x=0 那面牆，電源與 HDMI（也是繼電器接線那側）朝 y 大的那面牆。
  // 擋片：[x0, x1, y0, y1]，圍住外殼不讓它滑動；避開電源、HDMI 孔和記憶卡
  function caseTabs(p) {
    const d = dims(p), c = CASE.clr, t = CASE.tab, x0 = d.caseX, x1 = d.caseR, y0 = d.caseY, y1 = y0 + p.caseW, o = [];
    for (const y of [y0 + 7, y1 - 7 - 12]) o.push([x1 + c, x1 + c + t, y, y + 12]);
    for (const x of [x0 + 7, x1 - 11]) o.push([x, x + 8, y1 + c, y1 + c + t]);
    if (p.hdrGap > c + t) for (const x of [x0 + 10, x1 - 22]) o.push([x, x + 12, y0 - c - t, y0 - c]);   // 沒貼著隔板才要
    return o;
  }
  function cornerCenters(p) {
    const d = dims(p), h = CORNER.size / 2;
    return [[h, h], [d.IL - h, h], [h, d.IW - h], [d.IL - h, d.IW - h]];
  }

  function bodyOps(p) {
    const d = dims(p), o = [], w = p.wall, f = p.floor;
    // 用盒內座標寫，自動加上壁厚、底厚
    const B = (add, x0, x1, y0, y1, z0, z1) => o.push({ add, b: [x0 + w, x1 + w, y0 + w, y1 + w, z0 + f, z1 + f] });
    o.push({ add: 1, b: [0, d.OL, 0, d.OW, 0, d.OH] });
    B(0, 0, d.IL, 0, d.IW, 0, p.IH);
    // 四個角的柱子：鎖蓋子
    for (const [cx, cy] of cornerCenters(p)) {
      const h = CORNER.size / 2, k = CORNER.pilot / 2;
      B(1, cx - h, cx + h, cy - h, cy + h, 0, p.IH);
      B(0, cx - k, cx + k, cy - k, cy + k, p.IH - CORNER.depth, p.IH);
    }
    // 樹莓派外殼的擋片
    for (const [x0, x1, y0, y1] of caseTabs(p)) B(1, x0, x1, y0, y1, 0, CASE.tabH);
    const bt = d.boardTop;
    // USB／網路孔的窗（x=0 那面牆）：四周留 2～3.6，一般 USB 插頭的塑膠頭約 16 寬
    B(0, -w, 0, d.piY - USB.side, d.piY + PI.W + USB.side, bt - USB.down, bt + USB.up);
    // 電源線、HDMI 線的缺口（y 大的那面牆，從上緣開到板子的高度）
    B(0, d.caseR - 42, d.caseR - 11.5, d.IW, d.IW + w, bt - 1, p.IH);
    // 電源插頭的窗（x=0 那面牆，變壓器的插座就在牆後面）
    const pc = d.psuY / 2;
    B(0, -w, 0, pc - p.acW / 2, pc + p.acW / 2, 2, 2 + p.acH);
    B(1, 0, p.psuX - 0.5, d.psuY - 7, d.psuY, 0, 24);   // 左邊擋片（另一側由角落柱子擋）
    // 隔板，和擋住變壓器不往右滑的兩塊擋片（中間留給 24V 線）
    B(1, 0, d.psuEnd + 1, d.psuY, d.zoneY, 0, p.divH);
    B(1, d.psuEnd + 1.03, d.psuEnd + 3.43, 0, 12, 0, 24);
    B(1, d.psuEnd + 1.03, d.psuEnd + 3.43, d.psuY - 12, d.zoneY, 0, 24);
    if (p.vents) {
      const z0 = 10, z1 = p.IH - p.skirt - 6;
      if (z1 - z0 >= 8) {
        if (p.vents !== 'back') for (const x of slitList(12, d.IL - 12, 3, 5)) B(0, x, x + 3, -w, 0, z0, z1);
        for (const x of slitList(d.caseR + 4, d.IL - 12, 3, 5)) B(0, x, x + 3, d.IW, d.IW + w, z0, z1);
        for (const y of slitList(d.side ? 12 : d.zoneY + 8, d.IW - 10, 3, 5)) {
          const behind = d.side && y + 3 > d.seatY - w - 2;            // 燈座後面那幾條只開上半截
          B(0, d.IL, d.IL + w, y, y + 3, behind ? p.seatH + 10 : z0, z1);
        }
      }
    }
    if (d.inside) for (const i of [-1, 1]) for (const j of [-1, 1]) {          // 盒底四根柱子，鎖警示燈
      const x = d.lamp[0] + i * LAMP.pitch / 2, y = d.lamp[1] + j * LAMP.pitch / 2, h = IN.post / 2, k = IN.pilot / 2;
      B(1, x - h, x + h, y - h, y + h, 0, p.lampH);
      B(0, x - k, x + k, y - k, y + k, 0.6, p.lampH);
    }
    if (d.side) {
      const cy = d.seatY + SEAT.size / 2, S = SEAT;
      o.push({ add: 1, b: [d.OL, d.OL + S.tabD, cy - S.tabW / 2, cy + S.tabW / 2, 0, S.tabT] });
      for (const k of [-1, 1]) o.push({ add: 0, b: [d.seatX + S.screwX - 1.3, d.seatX + S.screwX + 1.3, cy + k * S.screwY - 1.3, cy + k * S.screwY + 1.3, 0, S.tabT] });
      o.push({ add: 0, b: [d.OL - w, d.OL, cy - p.cableW / 2, cy + p.cableW / 2, 10, 24] });   // 警示燈的線進盒子
    }
    if (p.ears) {
      const E = Base.EAR;
      for (const x0 of [E.inset, d.OL - E.inset - E.w]) for (const far of [0, 1]) {
        const y0 = far ? d.OW : -E.d;
        o.push({ add: 1, b: [x0, x0 + E.w, y0, y0 + E.d, 0, E.t] });
        const hx = x0 + (E.w - E.holeW) / 2, hy = y0 + (E.d - E.holeL) / 2;
        o.push({ add: 0, b: [hx, hx + E.holeW, hy, hy + E.holeL, 0, E.t] });
      }
    }
    return o;
  }

  function slitList(from, to, wd, gap) {
    const span = to - from, n = Math.floor((span + gap) / (wd + gap));
    if (n < 1) return [];
    const start = from + (span - (n * wd + (n - 1) * gap)) / 2;
    return Array.from({ length: n }, (_, i) => start + i * (wd + gap));
  }

  // 蓋子照列印方向畫：平的那面貼平台（z=0），裙邊朝上。
  // 蓋上去要翻面，前後會對調，所以孔位的 y 要先反過來（lidXY）。
  function lidXY(p, cx, cy) { const d = dims(p), s = d.off + p.wall; return [cx + s, d.LW - (cy + s)]; }
  function lidOps(p) {
    const d = dims(p), o = [], s = d.off + p.wall;   // 盒內座標 → 蓋子座標
    const H = (cx, cy, size) => { const [x, y] = lidXY(p, cx, cy); o.push({ add: 0, b: [x - size / 2, x + size / 2, y - size / 2, y + size / 2, 0, p.lidT] }); };
    o.push({ add: 1, b: [0, d.LL, 0, d.LW, 0, d.LH] });
    o.push({ add: 0, b: [p.skirtT, d.LL - p.skirtT, p.skirtT, d.LW - p.skirtT, p.lidT, d.LH] });
    // 蓋子背面的十字肋：蓋子變大、上面有 24 公分高的燈，加強不讓它軟
    const [rx, ry] = lidXY(p, 93, d.zoneY - 1);
    o.push({ add: 1, b: [s + 1, s + d.IL - 1, ry - 1, ry + 1, p.lidT, d.LH] });
    o.push({ add: 1, b: [rx - 1, rx + 1, s + 1, s + d.IW - 1, p.lidT, d.LH] });
    const [lx, ly] = d.lamp, half = LAMP.pitch / 2;
    if (d.inside) {                                   // 燈桿的槽，一路開到後緣；兩旁的柱子鎖補片
      const [cx, y1] = lidXY(p, lx, ly - IN.front), by = lidXY(p, lx, ly + IN.bossY)[1];
      o.push({ add: 0, b: [cx - IN.slot, cx + IN.slot, 0, y1, 0, d.LH] });
      for (const k of [-1, 1]) {
        const x = cx + k * IN.boss;
        o.push({ add: 1, b: [x - 4, x + 4, by - 4, by + 4, p.lidT, d.LH] });
        o.push({ add: 0, b: [x - 1.3, x + 1.3, by - 1.3, by + 1.3, 0, d.LH] });
      }
    }
    const onLid = !d.side && !d.inside;
    if (onLid) for (const dx of [-half, half]) for (const dy of [-half, half]) H(lx + dx, ly + dy, LAMP.hole + 0.3);
    if (onLid) H(lx, ly, p.cableW);                              // 警示燈的線從底座正下方中央出來，孔會被底座蓋住
    H(d.btn[0], d.btn[1], p.btnD + BTN.clr);
    for (const [cx, cy] of cornerCenters(p)) H(cx, cy, CORNER.lidHole);
    return o;
  }

  // 補片：蓋住蓋子後面那道槽。外面那面朝下印；y=0 是蓋子後緣，x 原點見 capX
  const capX = p => lidXY(p, ...dims(p).lamp)[0] - IN.capW;
  function capOps(p) {
    const d = dims(p), [lx, ly] = d.lamp, Y = y => lidXY(p, lx, y)[1], c = IN.capW, n = IN.slot - IN.fit, t = IN.capT, o = [];
    const B = (add, ...b) => o.push({ add, b });
    B(1, 0, 2 * c, 0, Y(ly - IN.front), 0, t);                       // 蓋在外面的板子
    B(1, c - n, c + n, 0, Y(ly + IN.front + 2), t, t + p.lidT);      // 塞進槽裡的部分
    B(1, c - n, c + n, 0, p.skirtT, t, t + d.LH);                    // 補上裙邊的缺口
    B(0, c - IN.u, c + IN.u, Y(ly + IN.u), Y(ly - IN.front), 0, t);  // 讓燈桿穿過的 U 形口
    for (const k of [-1, 1]) B(0, c + k * IN.boss - 1.7, c + k * IN.boss + 1.7, Y(ly + IN.bossY) - 1.7, Y(ly + IN.bossY) + 1.7, 0, t);
    return o;
  }
  // 每一版要印的東西
  function prints(p) {
    const d = dims(p);
    return [['盒身', bodyOps(p)], ['蓋子', lidOps(p)]].concat(d.side ? [['燈座', seatOps(p)]] : d.inside ? [['補片', capOps(p)]] : []);
  }

  // 燈座：上面開口的淺盒，警示燈的底座（70 × 70）鎖上去就是它的蓋子。座標原點在燈座自己的角落（盒身座標 seatX、seatY）
  function seatOps(p) {
    const S = SEAT, n = S.size, c = n / 2, h = p.seatH, t = S.wall, o = [], B = (add, ...b) => o.push({ add, b });
    const tx = S.tabD - S.gap + S.clr, ty = S.tabW / 2 + S.clr, tz = S.tabT + 0.2;
    B(1, 0, n, 0, n, 0, h);
    B(0, t, n - t, t, n - t, t, h);
    B(1, 0, tx + t, c - ty - t, c + ty + t, 0, tz + S.floor);                            // 壓在舌頭上的那塊
    B(0, 0, tx, c - ty, c + ty, 0, tz);                                                  // 舌頭的位置
    for (const k of [-1, 1]) B(0, S.screwX - 1.8, S.screwX + 1.8, c + k * S.screwY - 1.8, c + k * S.screwY + 1.8, tz, tz + S.floor);
    // 左牆在舌頭上方整段打開：線從中間走，螺絲起子也下得去
    B(0, 0, t, c - ty, c + ty, tz + S.floor, h);
    const e = LAMP.pitch / 2, r = S.pilot / 2;
    for (const i of [-1, 1]) for (const j of [-1, 1]) {
      const x = c + i * e, y = c + j * e, q = S.post / 2;
      B(1, Math.max(0, x - q), Math.min(n, x + q), Math.max(0, y - q), Math.min(n, y + q), 0, h);
      B(0, x - r, x + r, y - r, y + r, h - S.pilotDepth, h);
    }
    return o;
  }

  // 示意用的零件（只拿來畫圖，不會印）。全部是盒身的外部座標。
  function ghosts(p) {
    const d = dims(p), w = p.wall, f = p.floor, top = d.OH + p.lidT;
    const box = (x0, x1, y0, y1, z0, z1) => [{ add: 1, b: [x0 + w, x1 + w, y0 + w, y1 + w, z0, z1] }];
    const bt = f + d.boardTop, [lx, ly] = d.lamp, [bx, by] = d.btn;
    return {
      psu: box(p.psuX, d.psuEnd, p.psuClr, p.psuClr + p.psuW, f, f + p.psuH)
        .concat(box(d.psuEnd, d.psuEnd + 18, d.psuY / 2 - 4.5, d.psuY / 2 + 4.5, f + 23, f + 32)),
      case: box(d.caseX, d.caseR, d.caseY, d.caseY + p.caseW, f, f + 8)
        .concat(box(d.caseX, d.caseX + 22, d.caseY, d.caseY + p.caseW, f + 23, f + CASE.H), box(d.caseX, d.caseR, d.caseY, d.caseY + 3, f, f + CASE.H),
          box(d.caseX, d.caseR, d.caseY + p.caseW - 3, d.caseY + p.caseW, f, f + CASE.H), box(d.caseR - 3, d.caseR, d.caseY, d.caseY + p.caseW, f, f + CASE.H)),
      pi: box(d.piX, d.piX + PI.L, d.piY, d.piY + PI.W, bt - PI.T, bt)
        .concat(box(d.piX - 3, d.piX + 18, d.piY + 2, d.piY + PI.W - 2, bt, bt + 16)),        // USB／網路孔
      hat: box(d.piX + PI.L - 65.15, d.piX + PI.L, d.piY, d.piY + PI.W, bt + 11, bt + 12.6)
        .concat(box(d.piX + PI.L - 62, d.piX + PI.L - 6, d.piY + 20, d.piY + PI.W - 1, bt + 12.6, bt + 30)), // 繼電器與端子
      lamp: box(lx - 35, lx + 35, ly - 35, ly + 35, d.lampZ, d.lampZ + 6)
        .concat(box(lx - 13, lx + 13, ly - 13, ly + 13, d.lampZ + 6, d.lampZ + 105))
        .concat(box(lx - 25, lx + 25, ly - 25, ly + 25, d.lampZ + 105, d.lampZ + LAMP.height)),
      btn: box(bx - BTN.bezel / 2, bx + BTN.bezel / 2, by - BTN.bezel / 2, by + BTN.bezel / 2, top, top + 12)
        .concat(box(bx - 18, bx + 18, by - 18, by + 18, top + 12, top + 17))
        .concat(box(bx - p.btnD / 2, bx + p.btnD / 2, by - p.btnD / 2, by + p.btnD / 2, top - BTN.depth + 20, top))
        .concat(box(bx - 14, bx + BTN.tail, by - 8, by + 8, top - BTN.depth, top - BTN.depth + 20))
    };
  }

  // 變壓器 24V 線的走法（底座在盒內那版）。回傳盒內座標的點，總長（從變壓器出口算到剝線處）剛好等於 length。
  //   cut＝剪短：多的線在按鈕下面的盒底繞；full＝不剪：捲在變壓器上面
  // 線粗 6 是從 IMG_4814 的照片比例估的
  const CABLE = { r: 3, boot: 18, cut: 300, full: 1000 };
  function curve(ctrl) {                       // 向心 Catmull-Rom，取樣成約 1.5 mm 一點
    const P = [ctrl[0].map((v, i) => 2 * v - ctrl[1][i]), ...ctrl, ctrl[ctrl.length - 1].map((v, i) => 2 * v - ctrl[ctrl.length - 2][i])], out = [ctrl[0]];
    const mix = (a, b, ta, tb, t) => a.map((v, i) => ((tb - t) * v + (t - ta) * b[i]) / (tb - ta)), dist = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
    for (let i = 1; i < P.length - 2; i++) {
      const [a, b, c, d] = P.slice(i - 1, i + 3), t0 = 0, t1 = t0 + Math.sqrt(dist(a, b)), t2 = t1 + Math.sqrt(dist(b, c)), t3 = t2 + Math.sqrt(dist(c, d)), n = Math.max(2, Math.ceil(dist(b, c) / 1.5));
      for (let k = 1; k <= n; k++) { const t = t1 + (t2 - t1) * k / n, A = mix(a, b, t0, t1, t), B = mix(b, c, t1, t2, t), C = mix(c, d, t2, t3, t); out.push(mix(mix(A, B, t0, t2, t), mix(B, C, t1, t3, t), t1, t2, t)); }
    }
    return out;
  }
  const pathLen = q => q.slice(1).reduce((s, v, i) => s + Math.hypot(...v.map((x, k) => x - q[i][k])), 0);
  function cable24(p, mode) {
    const d = dims(p), x0 = d.psuEnd, y0 = d.psuY / 2, end = [x0 + 25, d.zoneY - 3, 10], ease = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
    const start = [[x0, y0, 27], [x0 + 9, y0, 27], [x0 + CABLE.boot, y0, 27]];
    const make = k => {
      const c = [...start];
      if (mode === 'full') {                   // 先往前彎上去，在變壓器上面繞 3.5 圈：下層外圈 → 下層內圈 → 上層內圈 → 上層外圈
        const T = 3.5, W = d.psuY - 8, N = 20, zb = p.psuH + CABLE.r + 0.5, gap = 2 * CABLE.r + 0.8, xr = x0 - 2;
        c.push([x0 + 25, y0 + 2.4, 27]);
        for (let i = 0; i <= 8; i++) { const a = Math.PI * (0.5 - i / 8); c.push([x0 + 35 + 17.6 * Math.cos(a), 21.4 + 17.6 * Math.sin(a), 28 + 12.5 * i / 8]); }
        c.push([x0 + 18, 4, 42.5]);
        for (let i = 0; i <= T * N; i++) {
          const t = i / N, ins = gap * (ease((t - 0.86) / 0.14) - ease((t - 2.62) / 0.14)), z = zb + gap * ease((t - 1.74) / 0.14), h = W / 2 - ins, st = k - W;   // 直線段長 st、兩端半圓半徑 h
          let u = (t % 1) * (2 * st + 2 * Math.PI * h); const cy = d.psuY / 2, xl = xr - W / 2 - st;
          if (u < st) c.push([xr - W / 2 - u, cy - h, z]);
          else if ((u -= st) < Math.PI * h) c.push([xl - h * Math.sin(u / h), cy - h * Math.cos(u / h), z]);
          else if ((u -= Math.PI * h) < st) c.push([xl + u, cy + h, z]);
          else { u -= st; c.push([xr - W / 2 + h * Math.sin(u / h), cy + h * Math.cos(u / h), z]); }
        }
        c.push([x0 - 20, d.psuY - 4, zb + gap], [x0 - 6, d.psuY - 4, zb + gap - 2], [x0 + 6, d.psuY - 4, zb + gap - 10], [x0 + 13, d.psuY - 3.5, 28], [x0 + 18, d.psuY - 3, 16]);
      } else {                                 // 在按鈕下面的盒底繞將近一圈半
        const cx = x0 + 31, cy = 30, b = 22.5, N = 14, T = 1.357;
        c.push([x0 + 25, 36.4, 26.8], [x0 + 32, 38.4, 26.5], [x0 + 41, 36, 26], [x0 + 47.6, 29.4, 25.6], [x0 + 49.8, 21, 25.2]);
        for (let i = 0; i <= T * N; i++) {
          const t = i / N, th = -0.9 - t * 2 * Math.PI;
          c.push([cx + k * Math.cos(th), cy + b * Math.sin(th), 25 - 9.5 * ease(t / 0.42) - 12 * ease((t - 0.8) / 0.45)]);
        }
        c.push([x0 + 13, 54, 4.5]);
      }
      c.push(end); return curve(c);
    };
    let lo = mode === 'full' ? 64 : 12, hi = mode === 'full' ? 130 : 40, want = CABLE[mode === 'full' ? 'full' : 'cut'];
    for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (pathLen(make(m)) < want) lo = m; else hi = m; }
    const pts = make(lo); pts.k = lo; return pts;
  }
  // 線的長度、最高點、最小彎曲半徑、離自己最近的距離
  function cableStats(p, pts) {
    let R = 1e9, self = 1e9, atR, atS; const top = Math.max(...pts.map(q => q[2])) + CABLE.r, S = [0]; for (let i = 1; i < pts.length; i++) S[i] = S[i - 1] + Math.hypot(...pts[i].map((v, k) => v - pts[i - 1][k]));
    for (let i = 4; i < pts.length - 4; i++) { const a = pts[i - 4], b = pts[i], c = pts[i + 4], l = (u, v) => Math.hypot(...u.map((x, k) => x - v[k])), A = l(b, c), B = l(a, c), C = l(a, b), s = (A + B + C) / 2, ar = Math.sqrt(Math.max(1e-9, s * (s - A) * (s - B) * (s - C))); const q = A * B * C / 4 / ar; if (q < R) { R = q; atR = b; } }
    for (let i = 0; i < pts.length; i += 2) for (let j = i + 1; j < pts.length; j++) if (S[j] - S[i] > 30) { const q = Math.hypot(...pts[i].map((v, k) => v - pts[j][k])); if (q < self) { self = q; atS = [pts[i], pts[j]]; } }
    return { length: S[S.length - 1], top, room: p.IH - p.skirt - top, bend: R, self, atR, atS };
  }

  const api = { USB, CABLE, cable24, cableStats, defaults, dims, lidXY, bodyOps, lidOps, seatOps, capOps, capX, prints, ghosts, caseTabs, cornerCenters, PI, CASE, LAMP, CORNER, BTN, THICK, SEAT, IN, NECK };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.PiBox = api;
})(typeof window !== 'undefined' ? window : this);
