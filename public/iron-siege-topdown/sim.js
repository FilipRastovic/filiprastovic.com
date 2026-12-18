'use strict';
// Top-down game logic: no graphics, no DOM. Fixed timestep, fixed limits on everything.
const Sim = (() => {
  const DT = 1 / 120, W = 66, D = 46, HY = 8, CAP = 4200, MAX_DEBRIS = 260, MAX_SHOTS = 260, G = 30;
  const rnd = (a, b) => a + Math.random() * (b - a), int = (a, b) => Math.floor(rnd(a, b + 1)), pick = a => a[int(0, a.length - 1)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), TAU = Math.PI * 2;
  const F = () => new Float32Array(CAP);
  const x = F(), y = F(), z = F(), vx = F(), vy = F(), vz = F(), rx = F(), ry = F(), rz = F(), spin = F(), age = F();
  const gx = new Int16Array(CAP), gy = new Int16Array(CAP), gz = new Int16Array(CAP), drumOf = new Int16Array(CAP);
  const state = new Uint8Array(CAP), color = new Uint32Array(CAP);   // 0 standing, 1 flying, 2 rubble, 3 gone
  const grid = new Int16Array(W * D * HY), flow = new Int16Array(W * D);
  const S = { n: 0, dirty: new Set(), active: [], drums: [], enemies: [], shots: [], rockets: [], zones: [], kits: [], events: [], waves: [], arena: 1, time: 0, score: 0, over: false, clear: false, p: null };
  const ev = (type, X = 0, Z = 0, a = 0, b = 0) => { if (S.events.length < 200) S.events.push({ type, x: X, z: Z, a, b }); };
  const cell = (X, Y, Z) => (X < 0 || X >= W || Z < 0 || Z >= D || Y < 0 || Y >= HY) ? -1 : (X * D + Z) * HY + Y;
  const solid = (X, Z) => { const k = cell(X, 0, Z); return k < 0 || grid[k] >= 0 || grid[k + 1] >= 0; };

  // ----- upgrades -----
  const BASE = { rate: 0, dmg: 0, multi: 0, mortar: 0, plate: 0, dash: 0, speed: 0, seek: 0 };
  let gear = { ...BASE };
  const stat = {
    reload: () => .21 * .84 ** gear.rate, dmg: () => 1 + gear.dmg * .4, barrels: () => 1 + gear.multi, mortarCd: () => 2.4 * .78 ** gear.mortar,
    maxHp: () => 5 + gear.plate, dashCd: () => 1 * .78 ** gear.dash, speed: () => 14.5 * (1 + .09 * gear.speed),
  };

  // ----- arena -----
  const WALLS = [0xe6d8b8, 0xd6c6a2, 0xc9bb9a, 0xa9b8a6], ROOFS = [0x2c5c62, 0x3d7473, 0x1f464e, 0x55857c], INK = 0x13262c;
  function add(X, Y, Z, c, drum = -1) {
    const k = cell(X, Y, Z); if (k < 0 || grid[k] >= 0 || S.n >= CAP) return;
    const i = S.n++; grid[k] = i; gx[i] = X; gy[i] = Y; gz[i] = Z; x[i] = X; y[i] = Y + .5; z[i] = Z; rx[i] = ry[i] = rz[i] = 0; state[i] = 0; color[i] = c; drumOf[i] = drum; S.dirty.add(i);
  }
  function building(X, Z, w, d, h) {
    const wall = pick(WALLS), roof = pick(ROOFS);
    for (let i = 0; i < w; i++) for (let k = 0; k < d; k++) {
      const ex = i === 0 || i === w - 1, ez = k === 0 || k === d - 1;
      for (let Y = 0; Y < h; Y++) add(X + i, Y, Z + k, (ex !== ez) && Y === 1 && (i + k) % 2 ? INK : wall);
      add(X + i, h, Z + k, roof);
      if (!ex && !ez) add(X + i, h + 1, Z + k, roof);
    }
  }
  function newArena(n) {
    Object.assign(S, { n: 0, active: [], drums: [], enemies: [], shots: [], rockets: [], zones: [], kits: [], events: [], waves: [], arena: n, clear: false, boss: n % 5 === 0 });
    S.dirty.clear(); grid.fill(-1);
    const used = [{ x: W / 2 - 6, z: D - 15, w: 12, d: 12 }]; if (S.boss) used.push({ x: W / 2 - 8, z: 5, w: 16, d: 12 });
    const place = (w, d, m, fn) => {
      for (let t = 0; t < 40; t++) {
        const X = int(4, W - 5 - w), Z = int(4, D - 5 - d);
        if (used.some(u => X < u.x + u.w + m && X + w + m > u.x && Z < u.z + u.d + m && Z + d + m > u.z)) continue;
        used.push({ x: X, z: Z, w, d }); fn(X, Z); return;
      }
    };
    for (let i = 0; i < (S.boss ? 6 : 11); i++) { const w = int(4, 8), d = int(4, 6); place(w, d, 4, (X, Z) => building(X, Z, w, d, int(2, 3))); }
    for (let i = 0; i < 5; i++) place(2, 2, 2, (X, Z) => { const id = S.drums.length; S.drums.push({ x: X + .5, z: Z + .5, live: true, t: -1 }); for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let Y = 0; Y < 3; Y++) add(X + a, Y, Z + b, Y === 1 ? INK : 0xffb02e, id); });
    for (let i = 0; i < 9; i++) place(1, 1, 2, (X, Z) => { const leaf = pick([0x1f5a50, 0x2a6b5b]); add(X, 0, Z, INK); for (let Y = 1; Y < 4; Y++) add(X, Y, Z, leaf, -2); });
    const hp = S.p ? Math.min(stat.maxHp(), S.p.hp + 1) : stat.maxHp();
    S.p = { x: W / 2, z: D - 8, vx: 0, vz: 0, hp, inv: 1, dash: 0, dashCd: 0, dx: 0, dz: 0, reload: 0, mortar: 0, aim: -Math.PI / 2 };
    if (S.boss) S.waves = [['boss']];
    else {
      const count = n < 3 ? 2 : 3;
      for (let w = 0; w < count; w++) {
        let b = 3 + n * .9 + w; const list = [];
        while (b > 0) { const k = n === 1 ? pick(['drone', 'drone', 'turret']) : pick(['drone', 'drone', 'turret', 'truck']); list.push(k); b -= { drone: 1, turret: 1.8, truck: 2.2 }[k]; }
        S.waves.push(list);
      }
    }
    S.waveT = .8; buildFlow();
  }
  function newRun() { gear = { ...BASE }; S.p = null; S.score = 0; S.time = 0; S.kills = 0; S.over = false; newArena(1); }

  // ----- movement -----
  function collide(o, r) {
    for (let pass = 0; pass < 2; pass++) for (let X = Math.round(o.x - r); X <= Math.round(o.x + r); X++) for (let Z = Math.round(o.z - r); Z <= Math.round(o.z + r); Z++) {
      if (cell(X, 0, Z) < 0 || !solid(X, Z)) continue;
      const cx = clamp(o.x, X - .5, X + .5), cz = clamp(o.z, Z - .5, Z + .5), a = o.x - cx, b = o.z - cz, d = Math.hypot(a, b);
      if (d >= r) continue;
      if (d > 1e-4) { o.x = cx + a / d * r; o.z = cz + b / d * r; }
      else { const ax = o.x - X, az = o.z - Z; if (Math.abs(ax) > Math.abs(az)) o.x = X + Math.sign(ax || 1) * (.5 + r); else o.z = Z + Math.sign(az || 1) * (.5 + r); }
    }
    o.x = clamp(o.x, r, W - 1 - r); o.z = clamp(o.z, r, D - 1 - r);
  }
  const queue = new Int32Array(W * D);
  function buildFlow() { // steps to the player from every open cell, so machines walk around houses
    flow.fill(-1); const X = clamp(Math.round(S.p.x), 0, W - 1), Z = clamp(Math.round(S.p.z), 0, D - 1);
    let a = 0, b = 0; queue[b++] = X * D + Z; flow[X * D + Z] = 0;
    while (a < b) { const k = queue[a++], X = (k / D) | 0, Z = k % D; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const P = X + i, Q = Z + j; if (P < 0 || Q < 0 || P >= W || Q >= D) continue; const m = P * D + Q; if (flow[m] >= 0 || solid(P, Q)) continue; flow[m] = flow[k] + 1; queue[b++] = m; } }
  }
  function heading(e) {
    const X = Math.round(e.x), Z = Math.round(e.z); let best = 1e9, hx = S.p.x - e.x, hz = S.p.z - e.z;
    if (Math.hypot(hx, hz) > 4) for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) {
      const P = X + i, Q = Z + j; if (P < 0 || Q < 0 || P >= W || Q >= D) continue;
      const f = flow[P * D + Q]; if (f < 0 || (i && j && (solid(X + i, Z) || solid(X, Z + j)))) continue;
      const v = f + (i && j ? .4 : 0); if (v < best) { best = v; hx = P - e.x; hz = Q - e.z; }
    }
    const d = Math.hypot(hx, hz) || 1; return [hx / d, hz / d];
  }

  // ----- destruction -----
  function fling(i, a, b, c) {
    if (state[i] === 0) grid[cell(gx[i], gy[i], gz[i])] = -1;
    S.dirty.add(i);
    if (S.active.length >= MAX_DEBRIS) { state[i] = 3; return; }
    state[i] = 1; age[i] = 0; vx[i] = a; vy[i] = b; vz[i] = c; spin[i] = rnd(-9, 9); S.active.push(i);
  }
  function breakAt(X, Z, R) {
    for (let a = Math.floor(X - R); a <= Math.ceil(X + R); a++) for (let b = Math.floor(Z - R); b <= Math.ceil(Z + R); b++) {
      const d = Math.hypot(a - X, b - Z); if (d > R || cell(a, 0, b) < 0) continue;
      for (let Y = 0; Y < HY; Y++) {
        const i = grid[cell(a, Y, b)]; if (i < 0) continue;
        if (drumOf[i] >= 0) { const q = S.drums[drumOf[i]]; if (q.live && q.t < 0) q.t = .12; continue; }
        const p = 5 + 5 * (1 - d / R); fling(i, (a - X) / (d || 1) * p + rnd(-2, 2), rnd(4, 11), (b - Z) / (d || 1) * p + rnd(-2, 2));
      }
    }
  }
  function hurt(e, dmg) {
    if (e.hp <= 0) return; e.hp -= dmg; e.flash = .09;
    if (e.hp > 0) return;
    S.score += e.worth; S.kills++; ev('kill', e.x, e.z, e.r, e.kind === 'boss' ? 1 : 0);
    if (e.kind === 'boss') { S.shots.length = 0; S.enemies.forEach(o => { if (o !== e && o.hp > 0) { o.hp = 0; ev('kill', o.x, o.z, o.r); } }); S.zones = S.zones.filter(q => q.mine); }
    if (Math.random() < .09 && S.p.hp < stat.maxHp()) S.kits.push({ x: e.x, z: e.z });
  }
  function blast(X, Z, R, dmg) { breakAt(X, Z, R); for (const e of S.enemies) if (Math.hypot(e.x - X, e.z - Z) < R + e.r * .6) hurt(e, dmg); }
  function hitPlayer(X, Z) {
    const p = S.p; if (p.inv > 0 || p.dash > 0 || S.over || S.clear) return false;
    p.hp--; p.inv = 1; ev('hurt', p.x, p.z);
    S.shots = S.shots.filter(s => Math.hypot(s.x - p.x, s.z - p.z) > 6); // a breather after every hit
    if (p.hp <= 0) { S.over = true; ev('dead', p.x, p.z); }
    return true;
  }
  function stepDebris() {
    const A = S.active;
    for (let n = A.length - 1; n >= 0; n--) {
      const i = A[n]; age[i] += DT; vy[i] -= G * DT; x[i] += vx[i] * DT; y[i] += vy[i] * DT; z[i] += vz[i] * DT; rx[i] += spin[i] * DT; rz[i] += spin[i] * .7 * DT; S.dirty.add(i);
      if (y[i] > .35 && age[i] < 4) continue;
      y[i] = .35; const b = -vy[i]; vy[i] = b > 4 ? b * .3 : 0; vx[i] *= .5; vz[i] *= .5; spin[i] *= .5;
      if (b <= 4 || age[i] >= 4) { state[i] = 2; y[i] = .18; rx[i] = rz[i] = 0; ry[i] = rnd(0, 3); A[n] = A[A.length - 1]; A.pop(); }
    }
  }

  // ----- enemies: every attack has a visible warning -----
  const KIND = { drone: { hp: 2, r: 1, worth: 50 }, turret: { hp: 6, r: 1.4, worth: 120 }, truck: { hp: 4, r: 1.4, worth: 150 }, boss: { hp: 90, r: 3.4, worth: 2000 } };
  function enemy(kind, X, Z) {
    const k = KIND[kind], hp = k.hp * (kind === 'boss' ? 1 + (S.arena / 5 - 1) * .7 : 1 + (S.arena - 1) * .07);
    S.enemies.push({ kind, x: X, z: Z, r: k.r, hp, max: hp, worth: k.worth, cd: rnd(.8, 1.6), aim: 1.5, flash: 0, fuse: -1, step: 0, n: 0, side: Math.random() < .5 ? -1 : 1 });
  }
  function shoot(X, Z, a, v) { if (S.shots.length < MAX_SHOTS) S.shots.push({ x: X, z: Z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, t: 0 }); }
  const zone = (X, Z, r, T, mine = false, spawn = null) => S.zones.push({ x: clamp(X, 1, W - 2), z: clamp(Z, 1, D - 2), r, t: 0, T, mine, spawn });
  function spawnWave() {
    for (const kind of S.waves.shift()) {
      let X = W / 2, Z = 10;
      if (kind !== 'boss') for (let t = 0; t < 60; t++) { X = int(3, W - 4); Z = int(3, D - 4); let ok = Math.hypot(X - S.p.x, Z - S.p.z) > 15 && flow[X * D + Z] >= 0; for (let a = -1; a < 2 && ok; a++) for (let b = -1; b < 2; b++) if (solid(X + a, Z + b)) ok = false; if (ok) break; }
      zone(X, Z, KIND[kind].r + .8, 1, false, kind);
    }
  }
  function stepEnemy(e) {
    const p = S.p, dx = p.x - e.x, dz = p.z - e.z, d = Math.hypot(dx, dz) || 1, a = Math.atan2(dz, dx), pace = 1 + Math.min(.35, S.arena * .02);
    e.flash -= DT; e.cd -= DT;
    let da = a - e.aim; da -= TAU * Math.round(da / TAU); e.aim += clamp(da, -4 * DT, 4 * DT);
    if (e.kind === 'drone') {
      if (e.fuse >= 0) { e.fuse -= DT; if (e.fuse < 0) { e.hp = 0; ev('blast', e.x, e.z, 2.8); breakAt(e.x, e.z, 2); if (Math.hypot(p.x - e.x, p.z - e.z) < 2.8 + .6) hitPlayer(); } return; }
      if (d < 2.6) { e.fuse = .42; ev('fuse', e.x, e.z); return; }
      const [hx, hz] = heading(e); e.x += hx * 9 * pace * DT; e.z += hz * 9 * pace * DT;
    } else if (e.kind === 'turret') {
      if (e.cd < 0) { e.cd = rnd(1.5, 2) / pace; e.n++; if (e.n % 3 === 0) for (let i = 0; i < 12; i++) shoot(e.x, e.z, i / 12 * TAU, 10); else for (const k of [-.2, 0, .2]) shoot(e.x, e.z, a + k, 14); ev('eshot', e.x, e.z); }
    } else if (e.kind === 'truck') {
      const [hx, hz] = heading(e), go = d > 17 ? 1 : d < 10 ? -1 : 0; e.x += (hx * go - hz * e.side * .5) * 5 * DT; e.z += (hz * go + hx * e.side * .5) * 5 * DT; if (Math.random() < .004) e.side *= -1;
      if (e.cd < 0) { e.cd = 2.6 / pace; zone(p.x + p.vx * .5, p.z + p.vz * .5, 3.2, 1.05); ev('elob', e.x, e.z); }
    } else {
      if (d > 11) { e.x += dx / d * 4 * DT; e.z += dz / d * 4 * DT; } breakAt(e.x, e.z, 3.2); // it drives straight through houses
      if (e.cd < 0) {
        const k = e.n++ % 4, rage = e.hp < e.max / 2;
        if (k === 0) { for (let i = 0; i < 22; i++) shoot(e.x, e.z, (i + e.n * .3) / 22 * TAU, 11); e.cd = 1; }
        else if (k === 1) { e.volley = rage ? 7 : 5; e.vt = 0; e.cd = 2; }
        else if (k === 2) { for (let i = 0; i < (rage ? 7 : 5); i++) zone(p.x + rnd(-7, 7) * (i ? 1 : 0), p.z + rnd(-7, 7) * (i ? 1 : 0), 3, 1.1 + i * .12); e.cd = 1.8; }
        else { if (S.enemies.length < 9) for (const s of [-1, 1]) zone(e.x + s * 6, e.z, 1.8, .8, false, 'drone'); e.cd = 1.6; }
        ev('eshot', e.x, e.z);
      }
      if (e.volley > 0 && (e.vt -= DT) < 0) { e.volley--; e.vt = .2; for (const k of [-.3, -.1, .1, .3]) shoot(e.x, e.z, a + k, 15); ev('eshot', e.x, e.z); }
      if (d < e.r + 1) hitPlayer();
    }
    if (e.kind !== 'boss') collide(e, e.r);
  }

  // ----- one step. input: {mx, mz, ax, az, fire, mortar, dash} with ax/az the point aimed at -----
  function step(I) {
    const p = S.p; S.time += DT; stepDebris();
    if (S.over) return;
    if (((S.time * 120) | 0) % 24 === 0) buildFlow();
    // player
    p.inv -= DT; p.dash -= DT; p.dashCd -= DT; p.reload -= DT; p.mortar -= DT; p.aim = Math.atan2(I.az - p.z, I.ax - p.x);
    const m = Math.hypot(I.mx, I.mz), ux = m ? I.mx / m : 0, uz = m ? I.mz / m : 0;
    if (I.dash && p.dashCd <= 0) { p.dash = .17; p.dashCd = stat.dashCd(); p.dx = m ? ux : Math.cos(p.aim); p.dz = m ? uz : Math.sin(p.aim); ev('dash', p.x, p.z); }
    if (p.dash > 0) { p.vx = p.dx * 44; p.vz = p.dz * 44; }
    else { const v = stat.speed(), k = Math.min(1, 14 * DT); p.vx += (ux * v - p.vx) * k; p.vz += (uz * v - p.vz) * k; }
    p.x += p.vx * DT; p.z += p.vz * DT; collide(p, 1.3);
    if (I.fire && p.reload <= 0) {
      p.reload = stat.reload(); const n = stat.barrels();
      for (let i = 0; i < n; i++) { const a = p.aim + (i - (n - 1) / 2) * .1 + rnd(-.012, .012); S.rockets.push({ x: p.x + Math.cos(a) * 1.2, z: p.z + Math.sin(a) * 1.2, a, t: 0 }); }
      ev('shot', p.x + Math.cos(p.aim) * 2.6, p.z + Math.sin(p.aim) * 2.6, p.aim);
    }
    if (I.mortar && p.mortar <= 0) { p.mortar = stat.mortarCd(); zone(I.ax, I.az, 4.2, .62, true); const q = S.zones[S.zones.length - 1]; q.fx = p.x; q.fz = p.z; ev('lob', p.x, p.z); }
    // player rockets
    for (let n = S.rockets.length - 1; n >= 0; n--) {
      const r = S.rockets[n]; r.t += DT;
      if (gear.seek) { let best = null, bd = 9; for (const e of S.enemies) { const d = Math.hypot(e.x - r.x, e.z - r.z); if (d < bd) { bd = d; best = e; } } if (best) { let da = Math.atan2(best.z - r.z, best.x - r.x) - r.a; da -= TAU * Math.round(da / TAU); if (Math.abs(da) < 1) r.a += clamp(da, -2.6 * gear.seek * DT, 2.6 * gear.seek * DT); } }
      r.x += Math.cos(r.a) * 42 * DT; r.z += Math.sin(r.a) * 42 * DT;
      let hit = solid(Math.round(r.x), Math.round(r.z)) || r.t > 1.6;
      if (hit) { if (r.t <= 1.6) breakAt(r.x, r.z, 1.5); } else for (const e of S.enemies) if (Math.hypot(e.x - r.x, e.z - r.z) < e.r + .45) { hurt(e, stat.dmg()); if (e.kind !== 'turret' && e.kind !== 'boss') { e.x += Math.cos(r.a) * .35; e.z += Math.sin(r.a) * .35; } hit = true; break; }
      if (hit) { ev('hit', r.x, r.z, r.a); S.rockets.splice(n, 1); }
    }
    // enemy shots: houses stop them, one block at a time
    for (let n = S.shots.length - 1; n >= 0; n--) {
      const s = S.shots[n]; s.t += DT; s.x += s.vx * DT; s.z += s.vz * DT; let gone = s.t > 6;
      const X = Math.round(s.x), Z = Math.round(s.z);
      if (cell(X, 0, Z) < 0) gone = true; else if (solid(X, Z)) { breakAt(X, Z, .6); gone = true; }
      else if (Math.hypot(s.x - S.p.x, s.z - S.p.z) < 1.15 && hitPlayer()) { break; }
      if (gone) { S.shots[n] = S.shots[S.shots.length - 1]; S.shots.pop(); }
    }
    // warnings on the ground
    for (let n = S.zones.length - 1; n >= 0; n--) {
      const q = S.zones[n]; if (!q) continue; /* a dying boss clears the list */ if ((q.t += DT) < q.T) continue; S.zones.splice(n, 1);
      if (q.spawn) { if (!S.clear) enemy(q.spawn, q.x, q.z); ev('spawn', q.x, q.z); }
      else { ev('blast', q.x, q.z, q.r, q.mine ? 1 : 0); if (q.mine) blast(q.x, q.z, q.r, 4 * stat.dmg()); else { breakAt(q.x, q.z, q.r * .7); if (Math.hypot(p.x - q.x, p.z - q.z) < q.r + .4) hitPlayer(); } }
    }
    for (const q of S.drums) if (q.live && q.t >= 0 && (q.t -= DT) < 0) {
      q.live = false; for (let i = 0; i < S.n; i++) if (state[i] === 0 && drumOf[i] >= 0 && S.drums[drumOf[i]] === q) fling(i, rnd(-12, 12), rnd(8, 18), rnd(-12, 12));
      ev('blast', q.x, q.z, 5.5, 2); blast(q.x, q.z, 5.5, 5); if (Math.hypot(p.x - q.x, p.z - q.z) < 5.2) hitPlayer();
    }
    for (const e of S.enemies) if (e.hp > 0) stepEnemy(e);
    for (let i = 0; i < S.enemies.length; i++) for (let j = i + 1; j < S.enemies.length; j++) { const a = S.enemies[i], b = S.enemies[j], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || .01, o = a.r + b.r - d; if (o > 0) { const k = o / d * .1; if (a.kind !== 'turret' && a.kind !== 'boss') { a.x -= dx * k; a.z -= dz * k; } if (b.kind !== 'turret' && b.kind !== 'boss') { b.x += dx * k; b.z += dz * k; } } }
    S.enemies = S.enemies.filter(e => e.hp > 0);
    for (let n = S.kits.length - 1; n >= 0; n--) if (Math.hypot(S.kits[n].x - p.x, S.kits[n].z - p.z) < 2.2) { p.hp = Math.min(stat.maxHp(), p.hp + 1); S.kits.splice(n, 1); ev('heal', p.x, p.z); }
    if (!S.clear && !S.enemies.length && !S.zones.some(q => q.spawn)) {
      if (S.waves.length) { if ((S.waveT -= DT) < 0) { S.waveT = .7; spawnWave(); } }
      else { S.clear = true; S.shots.length = 0; S.zones = S.zones.filter(q => q.mine); S.score += 200 * S.arena; ev('clear', p.x, p.z); }
    }
  }
  const upgrade = k => { gear[k]++; if (k === 'plate' && S.p) S.p.hp++; };
  return { DT, W, D, CAP, S, x, y, z, rx, ry, rz, state, color, drumOf, stat, newRun, newArena, step, upgrade, solid, get gear() { return gear; } };
})();
if (typeof module !== 'undefined') module.exports = Sim;
