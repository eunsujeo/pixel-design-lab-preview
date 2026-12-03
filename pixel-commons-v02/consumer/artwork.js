// Original two-colour print plates. Proof artwork is independent of interface colours.
export function drawProof(canvas, proof) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width = 560;
  const h = canvas.height = 396;
  ctx.fillStyle = proof.sheet;
  ctx.fillRect(0, 0, w, h);
  ctx.save();
  ctx.translate(24, 22);
  const width = w - 48;
  const height = h - 44;
  ctx.beginPath();
  ctx.rect(0, 0, width, height);
  ctx.clip();
  const [inkA, inkB] = proof.inks.map(([, colour]) => colour);
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = inkB;
  if (proof.art === 'tide') {
    ctx.beginPath();
    ctx.arc(348, 106, 85, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = inkA;
    for (let row = 0; row < 22; row++) {
      const base = 83 + row * 13;
      for (let x = 0; x < width; x += 4) {
        const swell = Math.sin(x / 68 + row * 0.09) * 26 + Math.sin(x / 38) * 5;
        const y = Math.round((base - swell - x * .12) / 3) * 3;
        ctx.fillRect(x, y, 4, row < 10 ? 6 : 8);
      }
    }
  } else if (proof.art === 'stone') {
    for (const [x, y, a, b, tilt] of [[137, 104, 110, 65, -.45], [348, 218, 132, 81, .4], [71, 294, 96, 50, .22]]) {
      ctx.beginPath();
      ctx.ellipse(x, y, a, b, tilt, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = inkA;
    for (let y = 14; y < height; y += 7) {
      for (let x = 3; x < width; x += 7) {
        const inside = ((x-268)/199)**2 + ((y-120)/76)**2 < 1 || ((x-160)/126)**2 + ((y-270)/78)**2 < 1;
        if (inside) ctx.fillRect(x, y, 5, 5);
      }
    }
  } else {
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 6; col++) {
        const x = col * 91 - 5;
        const y = row * 104 - 7;
        ctx.fillStyle = inkB;
        ctx.fillRect(x + 15 + (row % 2)*7, y + 13, 58, 72);
        ctx.fillStyle = inkA;
        for (let i = 0; i < 7; i++) ctx.fillRect(x+i*8, y+5+i*2, 4, 75);
      }
    }
  }
  ctx.restore();
  let seed = Number(proof.id.slice(2));
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  ctx.globalAlpha = .34;
  ctx.fillStyle = proof.sheet;
  for (let i = 0; i < 13500; i++) ctx.fillRect(random()*w, random()*h, 1+random()*2, 1+random()*2);
  ctx.globalAlpha = 1;
}
