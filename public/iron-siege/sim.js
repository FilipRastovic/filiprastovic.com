'use strict';
// Pure game logic: no graphics, no DOM. Fixed timestep, every loop is bounded.
const Sim = (() => {
  const DT = 1 / 120, G = 25, BLAST = 2.6, TRIGGER = 3.6, THRUST = 34, MAX_DEBRIS = 400, CAP = 7000;
  const PIVOT = { x: -37, y: 21 }, BARREL = 9.5;         // launcher hinge and length
  const AIM_MIN = -16, AIM_MAX = 250, ANG_MIN = 5 * Math.PI / 180, ANG_MAX = 70 * Math.PI / 180;
  const X0 = -60, NX = 325, NY = 64, Z0 = -7, NZ = 15;
  const grid = new Int16Array(NX * NY * NZ).fill(-1);
  const heap = new Float32Array(NX * NZ);                // rubble pile heights
  const F = () => new Float32Array(CAP);
  const x = F(), y = F(), z = F(), vx = F(), vy = F(), vz = F(), rx = F(), ry = F(), rz = F(), sx = F(), sy = F(), sz = F(), age = F();
  const gx = new Int16Array(CAP), gy = new Int16Array(CAP), gz = new Int16Array(CAP), owner = new Int16Array(CAP);
  const state = new Uint8Array(CAP);                     // 0 standing, 1 flying, 2 rubble, 3 gone
  const charred = new Uint8Array(CAP), perched = new Uint8Array(CAP), color = new Uint32Array(CAP);
  const S = { n: 0, buildings: [], targets: [], volatile: [], pending: [], active: [], dirty: new Set(), dust: [] };
  const rnd = (a, b) => a + Math.random() * (b - a), int = (a, b) => Math.floor(rnd(a, b + 1)), pick = a => a[int(0, a.length - 1)];

  const gi = (X, Y, Z) => (X < X0 || X >= X0 + NX || Y < 0 || Y >= NY || Z < Z0 || Z >= Z0 + NZ) ? -1 : ((X - X0) * NY + Y) * NZ + (Z - Z0);
  const at = (X, Y, Z) => { const k = gi(X, Y, Z); return k < 0 ? -1 : grid[k]; };
  const hi = (X, Z) => (X < X0 || X >= X0 + NX || Z < Z0 || Z >= Z0 + NZ) ? -1 : (X - X0) * NZ + (Z - Z0);

  // ----- village -----
  const WALLS = [0xe6d8b8, 0xd6c6a2, 0xc9bb9a, 0xb9b79e], ROOFS = [0x2c5c62, 0x3d7473, 0x1f464e, 0x55857c];
  function add(X, Y, Z, c, b) {
    const k = gi(X, Y, Z);
    if (k < 0 || grid[k] >= 0 || S.n >= CAP) return;
    const i = S.n++;
    grid[k] = i; gx[i] = X; gy[i] = Y; gz[i] = Z; x[i] = X; y[i] = Y + .5; z[i] = Z;
    rx[i] = ry[i] = rz[i] = 0; state[i] = 0; charred[i] = perched[i] = 0; owner[i] = b; color[i] = c;
    const B = S.buildings[b]; B.blocks.push(i); B.levels[Y] = (B.levels[Y] || 0) + 1;
  }
  const start = () => { S.buildings.push({ blocks: [], levels: [] }); return S.buildings.length - 1; };
  function house(ox, w, d, h) {
    const b = start(), wall = pick(WALLS), roof = pick(ROOFS), z0 = -(d >> 1), z1 = z0 + d - 1;
    for (let Y = 0; Y < h; Y++) for (let i = 0; i < w; i++) for (let Z = z0; Z <= z1; Z++) {
      const ex = i === 0 || i === w - 1, ez = Z === z0 || Z === z1;
      if (!ex && !ez) continue;
      let c = wall;
      if (ez && !ex && Y % 3 === 1 && i % 2 === 1) c = 0x13262c;
      if (Z === z1 && i === (w >> 1) && Y === 0) c = 0x1f464e;
      add(ox + i, Y, Z, c, b);
    }
    for (let k = 0; z0 + k <= z1 - k; k++) for (let i = 0; i < w; i++) for (let Z = z0 + k; Z <= z1 - k; Z++) {
      if (Z === z0 + k || Z === z1 - k) add(ox + i, h + k, Z, roof, b); else if (i === 0 || i === w - 1) add(ox + i, h + k, Z, wall, b);
    }
    add(ox + w - 2, h + (d >> 1) + 1, 0, 0x55857c, b);
  }
  function tower(ox, w, d, h) {
    const b = start(), wall = pick([0xa9b8a6, 0x8da79d, 0xc9bb9a]), z0 = -(d >> 1), z1 = z0 + d - 1;
    for (let Y = 0; Y <= h; Y++) for (let i = 0; i < w; i++) for (let Z = z0; Z <= z1; Z++) {
      const ex = i === 0 || i === w - 1, ez = Z === z0 || Z === z1;
      if (Y === h) { add(ox + i, Y, Z, 0x2c5c62, b); continue; }
      if (!ex && !ez) continue;
      add(ox + i, Y, Z, (ex !== ez) && Y % 3 !== 0 && (i + Z + 20) % 2 === 1 ? 0x13262c : wall, b);
    }
    add(ox + 1, h + 1, 0, 0x1f464e, b); add(ox + 1, h + 2, 0, 0x1f464e, b);
  }
  function church(ox) {
    house(ox + 3, 8, 5, 5);
    const b = start();
    for (let Y = 0; Y < 13; Y++) for (let i = 0; i < 3; i++) for (let Z = -1; Z <= 1; Z++) if (i !== 1 || Z !== 0) add(ox + i, Y, Z, Y === 10 && (i === 1 || Z === 0) ? 0x13262c : 0xe6ddc8, b);
    for (let i = 0; i < 3; i++) for (let Z = -1; Z <= 1; Z++) add(ox + i, 13, Z, 0x2c5c62, b);
    for (let Y = 14; Y < 17; Y++) add(ox + 1, Y, 0, 0x2c5c62, b);
  }
  function tree(ox) {
    const b = start(), leaf = pick([0x1f5a50, 0x2a6b5b]);
    add(ox, 0, 0, 0x13262c, b); add(ox, 1, 0, 0x13262c, b);
    for (let Y = 2; Y < 4; Y++) for (let i = -1; i < 2; i++) for (let Z = -1; Z < 2; Z++) add(ox + i, Y, Z, leaf, b);
    add(ox, 4, 0, leaf, b);
  }
  // Targets: the only red things in the world
  const RED = 0xe2401f, RED2 = 0xb82c14, PALE = 0xf4e6c3, INK = 0x13262c;
  function target(ox) {
    const b = start(), kind = int(0, 2); let w = 7, top = 0;
    const put = (i, Y, Z, c) => { add(ox + i, Y, Z, c, b); top = Math.max(top, Y); };
    if (kind === 0) {                                      // radar station
      for (let Y = 0; Y < 4; Y++) for (let i = 0; i < 7; i++) for (let Z = -2; Z < 3; Z++) if (i === 0 || i === 6 || Z === -2 || Z === 2 || Y === 3) put(i, Y, Z, Y === 2 ? PALE : RED);
      for (let Y = 4; Y < 7; Y++) put(3, Y, 0, INK);
      for (let i = -2; i < 3; i++) for (let k = -2; k < 3; k++) if (i * i + k * k < 7) put(3 + i, 8 + k + (i > 0 ? 1 : 0), 0, i * i + k * k < 2 ? PALE : RED);
    } else if (kind === 1) {                               // fuel tanks
      w = 9;
      for (const c of [2, 6]) for (let Y = 0; Y < 7; Y++) for (let i = -2; i < 3; i++) for (let Z = -2; Z < 3; Z++) { const q = i * i + Z * Z; if (q < 7 && (q > 2 || Y === 6)) put(c + i, Y, Z, Y === 3 ? PALE : RED); }
    } else {                                               // rocket on its pad
      for (let i = 0; i < 7; i++) for (let Z = -2; Z < 3; Z++) put(i, 0, Z, INK);
      for (let Y = 1; Y < 11; Y++) for (let i = 2; i < 5; i++) for (let Z = -1; Z < 2; Z++) put(i, Y, Z, Y === 4 || Y === 8 ? PALE : RED);
      for (const i of [1, 5]) for (let Y = 1; Y < 4; Y++) put(i, Y, 0, RED2);
      put(3, 11, 0, RED); put(3, 12, 0, RED);
    }
    S.targets.push({ b, x0: ox - .5, x1: ox + w - .5, x: ox + (w - 1) / 2, top: top + 1, alive: true });
    return w;
  }
  // gold fuel drum: not a target, but anything near it goes up too
  function drum(ox) {
    const b = start();
    for (let Y = 0; Y < 4; Y++) for (let i = 0; i < 3; i++) for (let Z = -1; Z < 2; Z++) add(ox + i, Y, Z, Y === 2 ? INK : 0xffb02e, b);
    S.volatile.push({ b, x: ox + 1, y: 2, r: 7, live: true });
  }
  function airship(cx, cy) {
    const b = start();
    for (let i = -8; i <= 8; i++) for (let Y = -3; Y <= 3; Y++) for (let Z = -3; Z <= 3; Z++) {
      const q = i * i / 68 + Y * Y / 11 + Z * Z / 11; if (q <= 1 && q > .4) add(cx + i, cy + Y, Z, Y === 0 ? PALE : RED, b);
    }
    for (let Y = -3; Y <= 3; Y++) add(cx - 9, cy + Y, 0, RED2, b);
    for (let i = -2; i < 3; i++) add(cx + i, cy - 4, 0, INK, b);
    S.targets.push({ b, x0: cx - 9.5, x1: cx + 8.5, x: cx, top: cy + 4, alive: true, ship: true });
  }
  function moveShip(t, d) {                                // slide one block sideways
    const B = S.buildings[t.b].blocks.filter(i => state[i] === 0);
    for (const i of B) grid[gi(gx[i], gy[i], gz[i])] = -1;
    for (const i of B) { gx[i] += d; x[i] += d; grid[gi(gx[i], gy[i], gz[i])] = i; S.dirty.add(i); }
    t.x += d; t.x0 += d; t.x1 += d;
  }
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = int(0, i);[a[i], a[j]] = [a[j], a[i]]; } return a; };
  function newMap(count, ships = 0) {
    count -= ships;
    for (let attempt = 0; attempt < 30; attempt++) {
      grid.fill(-1); heap.fill(0);
      Object.assign(S, { n: 0, buildings: [], targets: [], volatile: [], pending: [], active: [], dust: [] }); S.dirty.clear();
      let X = -8;
      for (let t = 0; t < 4; t++) {                        // four towns with open country between them
        const mine = Math.floor((count + 3 - t) / 4), kinds = ['h', 'h', pick(['t', 'c'])];
        if (mine < 2) kinds.push(pick(['h', 't']));
        if (mine > 1 && Math.random() < .6) { kinds.push('xdx'); for (let k = 2; k < mine; k++) kinds.push('x'); }  // one good shot takes both
        else for (let k = 0; k < mine; k++) kinds.push(k ? 'x' : pick(['xd', 'dx']));
        for (const k of shuffle(kinds).flatMap(k => k.includes('x') ? [...k] : [k])) {
          if (k === 'x') X += target(X);
          else if (k === 'd') { drum(X); X += 3; }
          else if (k === 'h') { const w = int(6, 8); house(X, w, 5, int(3, 5)); X += w; }
          else if (k === 't') { const w = int(5, 7); tower(X, w, 5, int(9, 17)); X += w; }
          else { church(X); X += 11; }
          X += 2;
        }
        if (t < 3) { for (let k = int(1, 2); k > 0; k--) { tree(X + 2); X += int(4, 6); } X += 3; }
      }
      if (X >= 246) continue;
      for (let k = 0; k < ships; k++) airship(int(60, 190), 31 + k * 13);
      const special = new Set([...S.targets, ...S.volatile].map(t => t.b)); S.town = S.townLost = 0;
      S.buildings.forEach((B, b) => { B.town = !special.has(b); B.target = S.targets.some(t => t.b === b); if (B.town) S.town += B.blocks.length; });
      return;
    }
  }

  // ----- aiming: one integrator shared by the preview and the real rocket -----
  // Force runs 0..1 and is linear in speed squared, so range grows evenly while you hold the key
  const V0 = 7 * 7, V1 = 82 * 82;
  function forceFor(aimX, ang) {
    const c = Math.cos(ang), s = Math.sin(ang), d = aimX - PIVOT.x - BARREL * c;
    return (G * d * d / (2 * c * c * (d * s / c + PIVOT.y + BARREL * s)) - V0) / (V1 - V0);
  }
  function launch(force, ang) {
    const c = Math.cos(ang), s = Math.sin(ang), px = PIVOT.x + BARREL * c, py = PIVOT.y + BARREL * s, v = Math.sqrt(V0 + (V1 - V0) * force);
    return { x: px, y: py, vx: v * c, vy: v * s };
  }
  function stepRocket(r) {                                 // true on impact
    r.vy -= G * DT;
    for (let k = 0; k < 2; k++) {
      r.x += r.vx * DT / 2; r.y += r.vy * DT / 2;
      if (r.y <= 0) { r.y = 0; return true; }
      if (at(Math.round(r.x), Math.floor(r.y), 0) >= 0) return true;
    }
    return false;
  }
  function predict(force, ang, path) {
    const r = launch(force, ang); path.length = 0; path.push(r.x, r.y);
    for (let k = 0; k < 1500; k++) { const hit = stepRocket(r); path.push(r.x, r.y); if (hit) break; }
    return r;
  }

  // Guidance: works once the rocket has tipped over, until its steering fuel is gone
  function steer(r, dir) {
    if (!dir || r.vy >= 0 || r.fuel <= 0) return false;
    r.vx += dir * THRUST * DT; r.fuel -= DT; return true;
  }
  // Where a rocket in flight will hit if nobody steers, and what that would do
  function track(r, path, trigger = TRIGGER) {
    const q = { ...r }; let k = 0; path.length = 0;
    for (; k < 1500; k++) { path.push(q.x, q.y); if (stepRocket(q)) break; }
    let what = 'clear';
    for (let i = 0; i < S.n && what !== 'target'; i++) {
      if (state[i] !== 0) continue;
      const d = Math.hypot(x[i] - q.x, y[i] - q.y, z[i]), B = S.buildings[owner[i]];
      if (B.target && d <= trigger) what = 'target'; else if (!B.target && d <= BLAST) what = B.town ? 'town' : what === 'town' ? what : 'fuel';
    }
    return { x: q.x, y: q.y, t: k * DT, what };
  }
  // Where a shot comes down through height h (null if it never gets that high)
  function fallX(force, ang, h) {
    const r = launch(force, ang), q = r.vy * r.vy + 2 * G * (r.y - h);
    return q < 0 ? null : r.x + r.vx * (r.vy + Math.sqrt(q)) / G;
  }
  // The crew's estimate: a band that holds the true landing point, but rarely in its middle.
  // It is tight near places where earlier shots of this mission were seen to land.
  function zone(force, ang, h, seen, phase, sharp = 1) {
    const X = fallX(force, ang, h); if (X === null) return null;
    const ground = fallX(force, ang, 5), near = seen.reduce((m, s) => Math.min(m, Math.abs(s - ground)), 1e9);
    const half = Math.min(24, 9 + near * .18) * sharp;
    return { x: X + half * .7 * Math.sin(ground * .025 + phase), half };
  }

  // ----- destruction -----
  function fling(i, a, b, c, burn) {
    if (state[i] === 0) { grid[gi(gx[i], gy[i], gz[i])] = -1; if (S.buildings[owner[i]].town) S.townLost++; }
    if (state[i] === 2 && !perched[i]) { const h = hi(Math.round(x[i]), Math.round(z[i])); if (h >= 0) heap[h] = Math.max(0, heap[h] - .3); }
    S.dirty.add(i); if (burn) charred[i] = 1;
    if (S.active.length >= MAX_DEBRIS) { state[i] = 3; return; }
    state[i] = 1; age[i] = 0; perched[i] = 0; vx[i] = a; vy[i] = b; vz[i] = c;
    sx[i] = rnd(-5, 5); sy[i] = rnd(-5, 5); sz[i] = rnd(-5, 5); S.active.push(i);
  }
  function floorAt(i) {
    const X = Math.round(x[i]), Z = Math.round(z[i]), Y = Math.floor(y[i] - .45);
    if (at(X, Y, Z) >= 0) return Y + 1;
    const h = hi(X, Z); return h < 0 ? 0 : heap[h];
  }
  const seen = new Uint8Array(CAP), NB = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  function collapse(b, fromX) {
    const B = S.buildings[b], left = []; let cut = NY;
    for (const i of B.blocks) if (state[i] === 0) left[gy[i]] = (left[gy[i]] || 0) + 1;
    for (let Y = 0; Y < B.levels.length; Y++) if ((left[Y] || 0) < B.levels[Y] * .3) { cut = Y; break; }  // a gutted floor can't hold the rest
    const stack = [];
    for (const i of B.blocks) { seen[i] = 0; if (state[i] === 0 && gy[i] === 0) { seen[i] = 1; stack.push(i); } }
    while (stack.length) {
      const i = stack.pop();
      for (const [a, c, d] of NB) { const j = at(gx[i] + a, gy[i] + c, gz[i] + d); if (j >= 0 && owner[j] === b && !seen[j]) { seen[j] = 1; stack.push(j); } }
    }
    let fell = 0;
    for (const i of B.blocks) if (state[i] === 0 && (!seen[i] || gy[i] > cut)) { const lean = Math.sign(gx[i] - fromX) * gy[i] * .18; fling(i, lean + rnd(-.8, .8), rnd(-1, .5), rnd(-1, 1.5), false); fell++; }
    return fell;
  }
  function dropLoose() { for (let i = 0; i < S.n; i++) if (state[i] === 2 && perched[i] && floorAt(i) < y[i] - .9) fling(i, 0, 0, 0, false); }
  // R is the blast that breaks buildings; targets are touchy and go off anywhere within `trigger`
  function explode(px, py, R = BLAST, trigger = TRIGGER) {
    const hit = new Set();
    for (let i = 0; i < S.n; i++) {
      if (state[i] === 1 || state[i] === 3) continue;
      const a = x[i] - px, b = y[i] - py, c = z[i], d = Math.hypot(a, b, c);
      if (d > R) continue;
      if (state[i] === 0) hit.add(owner[i]);
      const p = (7 + 15 * (1 - d / R)) / (d || 1);
      fling(i, a * p + rnd(-2, 2), b * p + rnd(3, 8), c * p + rnd(-2, 3), true);
    }
    for (const t of S.targets) if (t.alive && S.buildings[t.b].blocks.some(i => state[i] === 0 && Math.hypot(x[i] - px, y[i] - py, z[i]) <= trigger)) hit.add(t.b);
    let fell = 0, hits = 0, direct = false;
    for (const t of S.targets) if (t.alive && hit.has(t.b)) {  // any blast contact destroys a target completely
      t.alive = false; hits++; if (px >= t.x0 && px <= t.x1) direct = true;
      for (const i of S.buildings[t.b].blocks) if (state[i] === 0) fling(i, rnd(-9, 9), rnd(6, 20), rnd(-4, 9), Math.random() < .4);
    }
    for (const v of S.volatile) if (v.live && hit.has(v.b)) { v.live = false; for (const i of S.buildings[v.b].blocks) if (state[i] === 0) fling(i, rnd(-9, 9), rnd(6, 20), rnd(-4, 9), true); S.pending.push({ x: v.x, y: v.y, r: v.r, t: .3 }); }
    for (const b of hit) fell += collapse(b, px);
    dropLoose();
    return { fell, hits, direct };
  }
  function stepDebris() {
    const A = S.active;
    for (let n = A.length - 1; n >= 0; n--) {
      const i = A[n]; age[i] += DT; vy[i] -= G * DT;
      x[i] += vx[i] * DT; y[i] += vy[i] * DT; z[i] += vz[i] * DT;
      rx[i] += sx[i] * DT; ry[i] += sy[i] * DT; rz[i] += sz[i] * DT; S.dirty.add(i);
      const f = floorAt(i);
      if (y[i] - .45 > f && age[i] < 6) continue;
      const bump = -vy[i];
      y[i] = f + .45; vy[i] = bump > 3 ? bump * .25 : 0; vx[i] *= .6; vz[i] *= .6; sx[i] *= .6; sy[i] *= .6; sz[i] *= .6;
      if (bump > 9 && S.dust.length < 12 && Math.random() < .2) S.dust.push(x[i], f, z[i]);
      if ((bump < 3 && Math.abs(vx[i]) + Math.abs(vz[i]) < 1.5) || age[i] >= 6) {
        state[i] = 2; y[i] = f + .35; A[n] = A[A.length - 1]; A.pop();
        const X = Math.round(x[i]), Z = Math.round(z[i]), h = hi(X, Z);
        perched[i] = at(X, Math.floor(f - .5), Z) >= 0 ? 1 : 0;
        if (!perched[i] && h >= 0) heap[h] = Math.min(2.4, heap[h] + .3);
      }
    }
  }
  return { DT, BLAST, TRIGGER, CAP, PIVOT, BARREL, AIM_MIN, AIM_MAX, ANG_MIN, ANG_MAX, S, x, y, z, rx, ry, rz, state, charred, color, newMap, moveShip, dropLoose, forceFor, launch, stepRocket, predict, fallX, zone, steer, track, explode, stepDebris };
})();
if (typeof module !== 'undefined') module.exports = Sim;
