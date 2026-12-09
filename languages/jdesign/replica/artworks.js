// High-impact procedural & interactive visual canvases for the J'Design 1:1 Replica
// (Original visual compositions — zero copyrighted third-party artwork copied)

window.JDESIGN_ART = {
  // Section 1: Cinematic Angled Cyberpunk HUD & Halftone Opening Canvas (replicates hero-top.png)
  initHeroCanvas(canvas) {
    const ctx = canvas.getContext('2d');
    let t = 0;
    function resize() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.floor(canvas.clientWidth * dpr);
      canvas.height = Math.floor(canvas.clientHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener('resize', resize);

    function drawCard(x, y, w, h, rot, accent) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.fillStyle = 'rgba(12, 20, 38, 0.78)';
      ctx.strokeStyle = 'rgba(84, 156, 255, 0.28)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(-w / 2, -h / 2, w, h, 10);
      ctx.fill();
      ctx.stroke();

      // Header pills
      ctx.fillStyle = accent;
      ctx.globalAlpha = 0.75;
      ctx.fillRect(-w / 2 + 18, -h / 2 + 20, w * 0.28, 10);
      ctx.fillStyle = 'rgba(130, 195, 255, 0.35)';
      ctx.fillRect(-w / 2 + 18, -h / 2 + 40, w * 0.62, 6);

      // Animated wave chart inside card
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 1.6;
      for (let i = 0; i <= 24; i++) {
        const px = -w / 2 + 18 + (i / 24) * (w - 36);
        const py = Math.sin(i * 0.45 + t * 1.4 + x * 0.01) * (h * 0.14) + 12;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Bottom metric bars
      for (let r = 0; r < 3; r++) {
        ctx.fillStyle = r === 1 ? 'rgba(191,238,22,0.55)' : 'rgba(148,185,255,0.22)';
        ctx.fillRect(-w / 2 + 18, h / 2 - 48 + r * 12, (w - 36) * (0.45 + 0.35 * Math.sin(r + t)), 6);
      }
      ctx.restore();
    }

    function frame() {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      t += 0.014;

      // Deep cinematic navy-black background
      const grad = ctx.createRadialGradient(w * 0.52, h * 0.44, 40, w * 0.5, h * 0.5, w * 0.75);
      grad.addColorStop(0, '#0c1b36');
      grad.addColorStop(0.5, '#060c18');
      grad.addColorStop(1, '#020306');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Perspective cyber grid floor/ceiling lines
      ctx.strokeStyle = 'rgba(56, 152, 255, 0.12)';
      ctx.lineWidth = 1;
      for (let x = 0; x < w; x += 64) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
      }
      for (let y = 0; y < h; y += 64) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
      }

      // Angled floating UI hologram planes (exact hero-top.png depth composition)
      const drift = Math.sin(t * 0.6) * 14;
      drawCard(w * 0.22, h * 0.68 + drift * 0.5, 320, 220, -0.32, '#2563EB');
      drawCard(w * 0.52, h * 0.50 - drift * 0.4, 410, 300, -0.34, '#38BDF8');
      drawCard(w * 0.78, h * 0.28 + drift * 0.6, 300, 220, -0.30, '#FF3B5C');
      drawCard(w * 0.76, h * 0.74 - drift * 0.5, 260, 170, -0.28, '#60A5FA');

      // Horizontal glowing electric cyan scan beam across top third
      const beamY = h * 0.21 + Math.sin(t * 0.8) * 6;
      const bg = ctx.createLinearGradient(0, beamY - 22, 0, beamY + 22);
      bg.addColorStop(0, 'transparent');
      bg.addColorStop(0.5, 'rgba(96, 185, 255, 0.34)');
      bg.addColorStop(1, 'transparent');
      ctx.fillStyle = bg;
      ctx.fillRect(0, beamY - 22, w, 44);
      ctx.fillStyle = 'rgba(180, 230, 255, 0.75)';
      ctx.fillRect(0, beamY, w, 1.5);

      requestAnimationFrame(frame);
    }
    frame();
  },

  // Card 03: Interactive Glowing 3D Isometric Semiconductor AI Chip Canvas
  initChipCanvas(canvas) {
    const ctx = canvas.getContext('2d');
    let t = 0;
    function resize() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.floor(canvas.clientWidth * dpr);
      canvas.height = Math.floor(canvas.clientHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener('resize', resize);

    function drawIsoDiamond(cx, cy, rx, ry, fill, stroke, lw = 1.5) {
      ctx.beginPath();
      ctx.moveTo(cx, cy - ry);
      ctx.lineTo(cx + rx, cy);
      ctx.lineTo(cx, cy + ry);
      ctx.lineTo(cx - rx, cy);
      ctx.closePath();
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
    }

    function frame() {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      t += 0.02;

      const bg = ctx.createRadialGradient(w * 0.5, h * 0.45, 20, w * 0.5, h * 0.5, w * 0.7);
      bg.addColorStop(0, '#0068ff');
      bg.addColorStop(0.45, '#042a8c');
      bg.addColorStop(1, '#02091c');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      const cx = w * 0.5, cy = h * 0.5;
      // Glowing circuit traces radiating out in isometric axes
      for (let i = -9; i <= 9; i++) {
        const off = i * 24;
        const pulse = (Math.sin(t * 2.4 + i * 0.7) + 1) * 0.5;
        ctx.strokeStyle = `rgba(0, 234, 255, ${0.18 + pulse * 0.55})`;
        ctx.lineWidth = i % 3 === 0 ? 2.2 : 1;
        ctx.beginPath();
        ctx.moveTo(cx + off - 340, cy + off * 0.58 + 196);
        ctx.lineTo(cx + off + 340, cy + off * 0.58 - 196);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(cx + off - 340, cy - off * 0.58 - 196);
        ctx.lineTo(cx + off + 340, cy - off * 0.58 + 196);
        ctx.stroke();
      }

      // Layered 3D silicon wafer stack
      const floatY = Math.sin(t) * 6;
      for (let layer = 4; layer >= 0; layer--) {
        const ly = cy + layer * 18 - 28 + floatY;
        const rx = 185 - layer * 18;
        const ry = rx * 0.58;
        const g = ctx.createLinearGradient(cx - rx, ly - ry, cx + rx, ly + ry);
        g.addColorStop(0, layer === 0 ? '#00f0ff' : '#082254');
        g.addColorStop(0.5, layer === 0 ? '#1864ff' : '#0d3b8c');
        g.addColorStop(1, '#051434');
        drawIsoDiamond(cx, ly, rx, ry, g, layer === 0 ? '#a8ffff' : 'rgba(0, 225, 255, 0.72)', layer === 0 ? 2.5 : 1.4);
      }

      // Bright core die highlight
      drawIsoDiamond(cx, cy - 28 + floatY, 74, 43, 'rgba(180, 255, 255, 0.22)', '#ffffff', 2);
      // Laser flare
      const flare = ctx.createRadialGradient(cx, cy - 28 + floatY, 2, cx, cy - 28 + floatY, 130);
      flare.addColorStop(0, 'rgba(160, 255, 255, 0.72)');
      flare.addColorStop(0.35, 'rgba(0, 200, 255, 0.25)');
      flare.addColorStop(1, 'transparent');
      ctx.fillStyle = flare;
      ctx.fillRect(0, 0, w, h);

      requestAnimationFrame(frame);
    }
    frame();
  }
};
