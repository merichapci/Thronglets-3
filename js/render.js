// Isometric renderer: checkered-green diamond clearing, royal-blue
// zigzag river down the left, grey-blue rocks, round pixel trees.
import { COLS, ROWS, BORDER_TREES, BORDER_ROCKS, riverCenter, isRiver, hash, clamp } from "./world.js?v=40";
import { SPRITE_W, SPRITE_H, drawThrongletSprite } from "./sprite.js?v=5";

export function project(v, x, y) {
  return { sx: v.ox + (x - y) * (v.tw / 2), sy: v.oy + (x + y) * (v.th / 2) };
}
export function unproject(v, sx, sy) {
  const a = (sx - v.ox) / (v.tw / 2);
  const b = (sy - v.oy) / (v.th / 2);
  return { x: (a + b) / 2, y: (b - a) / 2 };
}

function drawTree(ctx, sx, sy, s, seed, dark) {
  ctx.fillStyle = "rgba(0,0,0,0.16)";
  ctx.beginPath();
  ctx.ellipse(sx, sy + 1.5 * s, 13 * s, 4 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#6b4a2b";
  ctx.fillRect(sx - 2.2 * s, sy - 12 * s, 4.4 * s, 12 * s);
  ctx.fillStyle = "#54381f";
  ctx.fillRect(sx + 0.6 * s, sy - 12 * s, 1.6 * s, 12 * s);
  const blobs = [[0, -26, 15], [-11, -19, 11], [11, -19, 11],
    [-6, -31, 10], [7, -32, 10], [0, -17, 12]];
  const greens = dark ? ["#1d5c38", "#256b41", "#2c7a49"]
    : ["#2e7d3f", "#3a9a4c", "#4cb85c"];
  for (let i = 0; i < blobs.length; i++) {
    const b = blobs[i];
    ctx.fillStyle = greens[(i + seed) % greens.length];
    ctx.beginPath();
    ctx.arc(sx + b[0] * s, sy + b[1] * s, b[2] * s, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = dark ? "#3f9e5f" : "#74d97e";
  for (let i = 0; i < 9; i++) {
    const hx = sx + (hash(seed * 31 + i) - 0.5) * 30 * s;
    const hy = sy - (16 + hash(seed * 57 + i) * 20) * s;
    ctx.fillRect(hx, hy, 2.6 * s, 2.6 * s);
  }
}

function drawRock(ctx, sx, sy, s, seed) {
  const rocks = [[0, 0, 11], [-9, 2, 7.5], [9, 2.5, 8], [-4, -5, 6.5], [5, -4, 6]];
  ctx.fillStyle = "rgba(0,0,0,0.18)";
  ctx.beginPath();
  ctx.ellipse(sx, sy + 3 * s, 15 * s, 4.5 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < rocks.length; i++) {
    const r = rocks[i];
    const cx = sx + r[0] * s, cy = sy + r[1] * s, rad = r[2] * s;
    const shade = hash(seed * 13 + i);
    ctx.fillStyle = shade > 0.6 ? "#8fa3b5" : shade > 0.3 ? "#74879a" : "#5f7387";
    ctx.beginPath();
    for (let p = 0; p < 7; p++) {
      const ang = (p / 7) * Math.PI * 2;
      const rr = rad * (0.78 + hash(seed * 91 + i * 7 + p) * 0.34);
      const px = cx + Math.cos(ang) * rr;
      const py = cy + Math.sin(ang) * rr * 0.78 - rad * 0.25;
      if (p === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.28)";
    ctx.beginPath();
    ctx.ellipse(cx - rad * 0.25, cy - rad * 0.55, rad * 0.38, rad * 0.2, -0.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCreature(ctx, sx, sy, s, c, time, selected, caretakerLooking, showBubble = true) {
  const grow = c.age < 90 ? 0.58 + (c.age / 90) * 0.42 : 1;
  const px = Math.max(s * 0.68, 0.92) * grow;
  const moving = !caretakerLooking && c.state !== "idle" && c.state !== "sleep";
  const bob = moving ? Math.abs(Math.sin(c.bobPhase)) * 2.2 * px
    : Math.sin(time * 2 + c.id) * 0.35 * px;
  const spriteW = SPRITE_W * px, spriteH = SPRITE_H * px;
  ctx.fillStyle = "rgba(0,0,0,0.22)";
  ctx.beginPath();
  ctx.ellipse(sx, sy + 1.5 * px, spriteW * 0.34, 2.4 * px, 0, 0, Math.PI * 2);
  ctx.fill();
  if (selected) {
    ctx.strokeStyle = "#ffe27a"; ctx.lineWidth = 2; ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.ellipse(sx, sy + 1.5 * px, spriteW * 0.52, 4.4 * px, 0, 0, Math.PI * 2);
    ctx.stroke(); ctx.setLineDash([]);
  }
  const f = c.feelings || {};
  const feeling = f.fear > 55 ? "scared" : f.sadness > 58 ? "sad"
    : f.love > 68 ? "in love" : f.joy > 78 ? "joyful"
    : f.loneliness > 65 ? "lonely" : "content";
  if (caretakerLooking) {
    ctx.save();
    ctx.translate(sx, sy - bob - 1.4 * px);
    ctx.rotate(-0.055);
    drawThrongletSprite(ctx, 0, 0, px, {
      tint: c.tint, flip: c.facing < 0, blink: false,
      moving: false, phase: c.bobPhase, feeling, lookUp: true,
    });
    ctx.restore();
  } else {
    drawThrongletSprite(ctx, sx, sy - bob, px, {
      tint: c.tint, flip: c.facing < 0,
      blink: c.state === "sleep" || c.blinkTimer < 0,
      moving, phase: c.bobPhase, feeling,
    });
  }
  // Floating feeling indicators.
  const indicator = feeling === "in love" ? ["♥", "#ff5d85"]
    : feeling === "sad" ? ["😭", "#7ec8f2"]
    : feeling === "joyful" ? ["✦", "#ffe27a"]
    : feeling === "scared" ? ["!", "#ff8a5c"] : null;
  if (indicator && Math.sin(time * 1.7 + c.id * 2.3) > 0.35 && c.bubbleTimer <= 0) {
    ctx.fillStyle = indicator[1];
    ctx.font = `bold ${Math.max(9, 7 * px)}px ui-monospace, monospace`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(indicator[0], sx + spriteW * 0.34,
      sy - bob - spriteH - 4 * px + Math.sin(time * 3 + c.id) * 1.5);
  }
  if (showBubble && c.bubbleTimer > 0 && c.bubble) {
    const text = c.bubble;
    ctx.font = `bold ${Math.max(9, 6.2 * px)}px ui-monospace, monospace`;
    const maxWidth = Math.max(72, Math.min(148, ctx.canvas.clientWidth - 28));
    const words = text.split(/\s+/), lines = [];
    let line = "";
    for (const word of words) {
      const candidate = line ? line + " " + word : word;
      if (line && ctx.measureText(candidate).width > maxWidth - 16) { lines.push(line); line = word; }
      else line = candidate;
    }
    if (line) lines.push(line);
    while (lines.length > 3) lines.pop();
    const bw = Math.min(maxWidth, Math.max(28, ...lines.map(part => ctx.measureText(part).width + 16)));
    const lineHeight = Math.max(11, 7.2 * px), bh = Math.max(16, lines.length * lineHeight + 8);
    const bx = clamp(sx, bw / 2 + 4, ctx.canvas.clientWidth - bw / 2 - 4);
    const by = Math.max(bh / 2 + 4, sy - bob - spriteH - bh * 0.7);
    ctx.fillStyle = c.thought ? "rgba(240,246,255,0.96)" : "rgba(255,255,252,0.96)";
    ctx.strokeStyle = "rgba(40,60,48,0.65)"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.roundRect(bx - bw / 2, by - bh / 2, bw, bh, 5); ctx.fill(); ctx.stroke();
    ctx.fillStyle = text.includes("♥") ? "#ff5d85" : "#4a5a4a";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    lines.forEach((part, i) => ctx.fillText(part, bx, by - (lines.length - 1) * lineHeight / 2 + i * lineHeight, bw - 12));
  }
}

function drawEgg(ctx, sx, sy, s, egg) {
  const wob = Math.sin(egg.wobble) * (egg.hatchIn < 8 ? 0.16 : 0.04);
  ctx.fillStyle = "rgba(0,0,0,0.2)";
  ctx.beginPath(); ctx.ellipse(sx, sy + s, 5.5 * s, 2 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#3f7a34"; ctx.lineWidth = Math.max(1, 1.2 * s);
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(sx + i * 2.6 * s, sy + s);
    ctx.lineTo(sx + i * 3.4 * s, sy - 2.5 * s);
    ctx.stroke();
  }
  ctx.save(); ctx.translate(sx, sy); ctx.rotate(wob);
  ctx.fillStyle = "#f4d364";
  ctx.beginPath(); ctx.ellipse(0, -5.5 * s, 4.6 * s, 6 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(175,73,30,0.65)";
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.arc((hash(egg.id * 17 + i) - 0.5) * 6 * s,
      -(3 + hash(egg.id * 29 + i) * 6) * s, 1.1 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  if (egg.hatchIn < 8) {
    ctx.strokeStyle = "#8a6a4a"; ctx.lineWidth = Math.max(1, s);
    ctx.beginPath();
    ctx.moveTo(-3.4 * s, -7 * s); ctx.lineTo(-s, -5.4 * s);
    ctx.lineTo(1.2 * s, -7.4 * s); ctx.lineTo(3.4 * s, -5.8 * s);
    ctx.stroke();
  }
  ctx.restore();
}

function drawHouse(ctx,sx,sy,s,time,occupied){
  ctx.save();
  const bob=Math.sin(time*1.2)*0.35*s;
  ctx.fillStyle="rgba(0,0,0,0.22)";ctx.beginPath();ctx.ellipse(sx,sy+2*s,17*s,6*s,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle="#9a6741";ctx.fillRect(sx-12*s,sy-18*s+bob,24*s,18*s);
  ctx.fillStyle="#c9824d";ctx.beginPath();ctx.moveTo(sx-16*s,sy-17*s+bob);ctx.lineTo(sx,sy-31*s+bob);ctx.lineTo(sx+16*s,sy-17*s+bob);ctx.closePath();ctx.fill();
  ctx.fillStyle="#5a392c";ctx.fillRect(sx-4*s,sy-11*s+bob,8*s,11*s);
  ctx.fillStyle="#f7d58a";ctx.fillRect(sx-10*s,sy-13*s+bob,4*s,4*s);ctx.fillRect(sx+6*s,sy-13*s+bob,4*s,4*s);
  ctx.fillStyle="#ffe8a8";ctx.font=`bold ${Math.max(8,8*s)}px sans-serif`;ctx.textAlign="center";
  ctx.fillText(occupied?"🏠":"⌂",sx,sy-35*s+bob);ctx.restore();
}
function drawFood(ctx, sx, sy, s, id) {
  ctx.fillStyle = "rgba(0,0,0,0.18)";
  ctx.beginPath(); ctx.ellipse(sx, sy + s, 4.5 * s, 1.7 * s, 0, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 3; i++) {
    const px = sx + (hash(id * 7 + i) - 0.5) * 7 * s;
    const py = sy - (2 + hash(id * 11 + i) * 3) * s;
    ctx.fillStyle = i === 0 ? "#e23b4e" : "#c92a3e";
    ctx.beginPath(); ctx.arc(px, py, 2.7 * s, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    ctx.fillRect(px - 1.2 * s, py - 1.6 * s, 1.2 * s, 1.2 * s);
  }
  ctx.fillStyle = "#3a9a4c";
  ctx.beginPath();
  ctx.ellipse(sx + 1.5 * s, sy - 6 * s, 2.6 * s, 1.3 * s, -0.6, 0, Math.PI * 2);
  ctx.fill();
}

export function drawWorld(ctx, v, w, particles, time, selectedId, caretakerLooking = false) {
  const grad = ctx.createLinearGradient(0, 0, 0, v.h);
  grad.addColorStop(0, "#17463a");
  grad.addColorStop(0.55, "#1e5540");
  grad.addColorStop(1, "#143d31");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, v.w, v.h);
  for (let i = 0; i < 260; i++) {
    ctx.fillStyle = i % 3 === 0 ? "rgba(90,180,110,0.16)" : "rgba(10,40,30,0.25)";
    const sz = 3 + hash(i) * 7;
    ctx.fillRect(hash(i * 3.1) * v.w, hash(i * 7.7) * v.h, sz, sz * 0.7);
  }
  // Grass diamond tiles (checkered muted greens with blotches) + river
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const { sx, sy } = project(v, x + 0.5, y + 0.5);
      const blotch = hash(Math.floor(x / 4) * 13 + Math.floor(y / 4) * 7);
      let fill;
      if (isRiver(x + 0.5, y + 0.5)) fill = (x + y) % 2 === 0 ? "#1d46d8" : "#1a3fc4";
      else if (blotch > 0.78) fill = (x + y) % 2 === 0 ? "#527f3d" : "#4c7838";
      else if (blotch < 0.16) fill = (x + y) % 2 === 0 ? "#67984e" : "#609148";
      else fill = (x + y) % 2 === 0 ? "#5b8c45" : "#548240";
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.moveTo(sx, sy - v.th / 2 - 0.6);
      ctx.lineTo(sx + v.tw / 2 + 0.6, sy);
      ctx.lineTo(sx, sy + v.th / 2 + 0.6);
      ctx.lineTo(sx - v.tw / 2 - 0.6, sy);
      ctx.closePath(); ctx.fill();
    }
  }
  // A continuous water ribbon ties the diamond tiles into one river.
  ctx.save(); ctx.strokeStyle = "#2459d9"; ctx.lineWidth = Math.max(7, v.tw * 0.34);
  ctx.lineJoin = "round"; ctx.lineCap = "round"; ctx.beginPath();
  for (let y = 0; y <= ROWS; y += 0.25) {
    const p = project(v, riverCenter(y), y);
    if (y === 0) ctx.moveTo(p.sx, p.sy); else ctx.lineTo(p.sx, p.sy);
  }
  ctx.stroke(); ctx.strokeStyle = "rgba(112,174,255,0.42)"; ctx.lineWidth = Math.max(1.5, v.tw * 0.055); ctx.stroke(); ctx.restore();
  ctx.fillStyle = "rgba(140,190,255,0.75)";
  for (let y = 0; y < ROWS; y++) {
    const { sx, sy } = project(v, riverCenter(y + 0.5) + (hash(y * 5) - 0.5) * 0.8, y + 0.5);
    ctx.fillRect(sx - 3 + ((time * 14 + y * 23) % 16) * 0.2, sy - 1, 5, 1.6);
  }
  for (let i = 0; i < 130; i++) {
    const gx = hash(i * 1.37) * COLS, gy = hash(i * 2.91) * ROWS;
    if (isRiver(gx, gy)) continue;
    const { sx, sy } = project(v, gx, gy);
    if (i % 9 === 0) {
      ctx.fillStyle = i % 18 === 0 ? "#ffd7e8" : "#fff3a6";
      ctx.fillRect(sx - 1.4, sy - 3, 2.8, 2.8);
    } else {
      ctx.strokeStyle = "rgba(46,102,42,0.8)"; ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(sx, sy); ctx.lineTo(sx - 2, sy - 4);
      ctx.moveTo(sx, sy); ctx.lineTo(sx + 2, sy - 4.5);
      ctx.stroke();
    }
  }
  // Depth-sorted entities
  const unit = v.tw / 30;
  const ents = [];
  const removed = new Set(w.removedScenery || []);
  for (const t of BORDER_TREES) if (!removed.has(`tree:${t.seed}`)) ents.push({ d: t.x + t.y, k: "tree", x: t.x, y: t.y, s: t.s * unit * 1.02, seed: t.seed, dark: t.y < -1.2 || t.x > COLS + 1.2, border: true });
  for (const r of BORDER_ROCKS) if (!removed.has(`rock:${r.seed}`) && r.x >= 0 && r.x <= COLS && r.y >= 0 && r.y <= ROWS) ents.push({ d: r.x + r.y, k: "rock", x: r.x, y: r.y, s: r.s * unit * 0.95, seed: r.seed, border: true });
  for (const p of w.placed) ents.push({ d: p.x + p.y, k: p.kind, x: p.x, y: p.y, s: unit * (p.kind === "tree" ? 1 : 0.9), seed: p.seed, dark: false });
  for (const house of (w.houses||[])) ents.push({d:house.x+house.y,k:"house",o:house});
  for (const structure of (w.technology?.structures||[])) ents.push({d:structure.x+structure.y,k:"technology",o:structure});
  for (const robot of (w.technology?.robots||[])) ents.push({d:robot.x+robot.y,k:"robot",o:robot});
  for (const f of w.foods) ents.push({ d: f.x + f.y, k: "food", o: f });
  for (const e of w.eggs) ents.push({ d: e.x + e.y, k: "egg", o: e });
  for (const c of w.creatures) ents.push({ d: c.x + c.y, k: "creature", o: c });
  ents.sort((a, b) => a.d - b.d);
  let visibleThoughtBubbles = 0;
  for (const e of ents) {
    if (e.k === "tree") { const p = project(v, e.x, e.y); drawTree(ctx, p.sx, p.sy, e.s, e.seed, e.dark); }
    else if (e.k === "rock") { const p = project(v, e.x, e.y); drawRock(ctx, p.sx, p.sy, e.s, e.seed); }
    else if (e.k === "house") { const p=project(v,e.o.x,e.o.y); drawHouse(ctx,p.sx,p.sy,unit*1.15,time,(w.creatures||[]).some(c=>c.insideHouseId===e.o.id)); }
    else if (e.k === "robot") {
      const p=project(v,e.o.x,e.o.y),scale=unit;
      ctx.save();ctx.fillStyle="rgba(25,45,34,.25)";ctx.beginPath();ctx.ellipse(p.sx,p.sy+2*scale,7*scale,3*scale,0,0,Math.PI*2);ctx.fill();
      ctx.fillStyle=e.o.role==="cleaner"?"#8fc8ad":e.o.role==="researcher"?"#8fb9e8":e.o.role==="builder"?"#d5a86c":"#aab7c2";
      ctx.fillRect(p.sx-5*scale,p.sy-9*scale,10*scale,8*scale);
      ctx.fillStyle="#263746";ctx.fillRect(p.sx-3*scale,p.sy-7*scale,2*scale,2*scale);ctx.fillRect(p.sx+1*scale,p.sy-7*scale,2*scale,2*scale);
      ctx.strokeStyle="#526777";ctx.lineWidth=1.5*scale;ctx.strokeRect(p.sx-5*scale,p.sy-9*scale,10*scale,8*scale);
      ctx.fillStyle="#f4df9a";ctx.fillRect(p.sx-1*scale,p.sy-12*scale,2*scale,3*scale);
      ctx.restore();
    }
    else if (e.k === "technology") {
      const p=project(v,e.o.x,e.o.y), scale=unit;
      ctx.save();ctx.fillStyle="rgba(25,45,34,.28)";
      ctx.beginPath();ctx.ellipse(p.sx,p.sy+3*scale,13*scale,5*scale,0,0,Math.PI*2);ctx.fill();
      if(e.o.kind==="farm"){
        ctx.fillStyle="#79512f";ctx.fillRect(p.sx-10*scale,p.sy-5*scale,20*scale,7*scale);
        ctx.strokeStyle="#4d8b3e";ctx.lineWidth=2*scale;
        for(let n=-7;n<=7;n+=7){ctx.beginPath();ctx.moveTo(p.sx+n*scale,p.sy-5*scale);ctx.lineTo(p.sx+(n-2)*scale,p.sy-12*scale);ctx.stroke();}
        ctx.fillStyle="#e34a58";for(let n=-5;n<=5;n+=10){ctx.beginPath();ctx.arc(p.sx+n*scale,p.sy-9*scale,2.3*scale,0,Math.PI*2);ctx.fill();}
      } else if(e.o.kind==="windmill"||e.o.kind==="water-wheel"){
        ctx.fillStyle="#8a623e";ctx.fillRect(p.sx-2*scale,p.sy-18*scale,4*scale,19*scale);
        ctx.strokeStyle="#e8d6a7";ctx.lineWidth=2*scale;ctx.beginPath();ctx.arc(p.sx,p.sy-17*scale,9*scale,0,Math.PI*2);ctx.stroke();
        for(let n=0;n<4;n++){const a=n*Math.PI/2+time*.25;ctx.beginPath();ctx.moveTo(p.sx,p.sy-17*scale);ctx.lineTo(p.sx+Math.cos(a)*9*scale,p.sy-17*scale+Math.sin(a)*9*scale);ctx.stroke();}
      } else {
        ctx.fillStyle=e.o.kind==="robot"?"#8799a6":"#c7a65b";
        ctx.fillRect(p.sx-8*scale,p.sy-12*scale,16*scale,12*scale);
        ctx.fillStyle="#f7e7ae";ctx.fillRect(p.sx-4*scale,p.sy-9*scale,3*scale,3*scale);ctx.fillRect(p.sx+2*scale,p.sy-9*scale,3*scale,3*scale);
        ctx.strokeStyle="#684f34";ctx.lineWidth=2*scale;ctx.strokeRect(p.sx-8*scale,p.sy-12*scale,16*scale,12*scale);
      }
      ctx.restore();
    }
    else if (e.k === "food") { const p = project(v, e.o.x, e.o.y); drawFood(ctx, p.sx, p.sy, unit * 1.15, e.o.id); }
    else if (e.k === "egg") { const p = project(v, e.o.x, e.o.y); drawEgg(ctx, p.sx, p.sy, unit * 1.2, e.o); }
    else if(e.o.insideHouseId) { /* hidden while indoors */ }
    else { const p = project(v, e.o.x, e.o.y); const showBubble = e.o.bubbleTimer > 0 && visibleThoughtBubbles < 5; if (showBubble) visibleThoughtBubbles++; drawCreature(ctx, p.sx, p.sy, unit * 0.92, e.o, time, e.o.id === selectedId, caretakerLooking, showBubble); }
  }
  // Small signs mark communities the Thronglets founded on their own.
  for(const settlement of (w.settlements||[])) {
    const p=project(v,settlement.x,settlement.y), scale=Math.max(0.75,v.tw/30);
    ctx.save();ctx.fillStyle="rgba(28,54,35,0.82)";
    ctx.beginPath();ctx.arc(p.sx,p.sy-8*scale,7*scale,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#ffe27a";ctx.font=`bold ${Math.max(10,9*scale)}px ui-monospace, monospace`;
    ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText("⌂",p.sx,p.sy-8*scale);ctx.restore();
  }
  // Quiet little grave mounds remain after the colony has cleaned the site.
  for (const grave of (w.graves || [])) {
    const p = project(v, grave.x, grave.y), scale = v.tw / 30;
    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    ctx.beginPath(); ctx.ellipse(p.sx, p.sy + 1.5 * scale, 8 * scale, 3 * scale, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#806b55";
    ctx.beginPath(); ctx.ellipse(p.sx, p.sy - 1.5 * scale, 7 * scale, 3.8 * scale, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#d8c49a";
    ctx.fillRect(p.sx - 0.8 * scale, p.sy - 8 * scale, 1.6 * scale, 7 * scale);
    ctx.fillRect(p.sx - 3.5 * scale, p.sy - 6 * scale, 7 * scale, 1.5 * scale);
    ctx.restore();
  }
  // Temporary impact marks disappear when the colony finishes its burial.
  for (const mark of (w.splats || []).filter(mark => (mark.age || 0) < 12)) {
    const p = project(v, mark.x, mark.y);
    const scale = v.tw / 30;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - (mark.age || 0) / 12);
    ctx.fillStyle = "#a91f32";
    ctx.beginPath();
    ctx.ellipse(p.sx, p.sy, 8 * scale, 3.6 * scale, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#d44750";
    for (let i = 0; i < 5; i++) {
      const a = i * 2.399 + mark.id * 0.31;
      const r = (4 + (i % 3) * 2.2) * scale;
      ctx.beginPath();
      ctx.arc(p.sx + Math.cos(a) * r, p.sy + Math.sin(a) * r * 0.5,
        1.3 * scale, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  for (const p of particles) {
    const s = project(v, p.x, p.y);
    ctx.globalAlpha = clamp(p.life, 0, 1);
    ctx.fillStyle = p.color;
    ctx.font = `bold ${Math.max(10, unit * 13)}px ui-monospace, monospace`;
    ctx.fillText(p.glyph, s.sx, s.sy - unit * 22);
  }
  ctx.globalAlpha = 1;
  const vg = ctx.createRadialGradient(v.w / 2, v.h / 2, Math.min(v.w, v.h) * 0.42,
    v.w / 2, v.h / 2, Math.max(v.w, v.h) * 0.78);
  vg.addColorStop(0, "rgba(0,0,0,0)");
  vg.addColorStop(1, "rgba(4,20,16,0.34)");
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, v.w, v.h);
}
