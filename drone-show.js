(() => {
  "use strict";

  // --- DOM Elements ---
  const canvas = document.getElementById("canvas");
  const ctx = canvas.getContext("2d", { alpha: false });
  const bgSong = document.getElementById("bg-song");

  // --- Helpers ---
  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const smoothstep = (x) => {
    const t = clamp(x, 0, 1);
    return t * t * (3 - 2 * t);
  };
  const smootherstep = (x) => {
    const t = clamp(x, 0, 1);
    return t * t * t * (t * (t * 6 - 15) + 10);
  };
  const hash = (a, b, c = 0) => {
    const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
    return s - Math.floor(s);
  };

  // Animated ASCII Portrait & Tribute Texts
  const ASCII_RAMP = "  .:-=+*#%@08";
  const ASCII_SCRAMBLE = "!<>-_\\/[]{}=+*^?#%@$&0123456789";
  const ASCII_FONT = "'Courier New', ui-monospace, Menlo, monospace";
  const CHAR_ASPECT = 0.6;
  const CHAR_SIZE = 6.5;
  const LOOP_DURATION = 63;

  const LETTER_PARAGRAPHS = [
    "Thank you for being such a loving, caring and supportive teacher. We are truly grateful for every effort you've made for us.",
    "We are deeply sorry for the day our actions hurt you. Despite everything, you never stopped supporting us, and we'll always cherish that.",
    "As our journey comes to an end, we'll miss you and every little moment spent with you. We love you, Ma'am. Stay happy and healthy, and please don't forget us, because we never will."
  ];
  const BOTTOM_TRIBUTE = "Thank you for building these little Co-Programmers.. \u{1F979}";
  const NIGHT_CHANGES_LYRICS = [
    [8.3, 12.3, "Goin' out tonight, changes into something red"],
    [12.3, 16.3, "Her mother doesn't like that kind of dress"],
    [16.3, 24.3, "Everything she never had, she's showin' off"],
    [24.3, 29.0, "Drivin' too fast, moon is breakin' through her hair"],
    [29.0, 33.0, "She's headin' for somethin' that she won't forget"],
    [33.0, 40.3, "Havin' no regrets is all that she really wants"],
    [40.3, 44.3, "We're only gettin' older, baby"],
    [44.3, 48.3, "And I've been thinkin' about it lately"],
    [48.3, 52.3, "Does it ever drive you crazy"],
    [52.3, 56.3, "Just how fast the night changes"]
  ];

  function percentile(arr, p) {
    if (!arr.length) return 0;
    const sorted = Float64Array.from(arr).sort();
    const idx = clamp(p * (sorted.length - 1), 0, sorted.length - 1);
    const lo = Math.floor(idx);
    const hi = Math.ceil(idx);
    return lerp(sorted[lo], sorted[hi], idx - lo);
  }

  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const d = max - min;
    const l = (max + min) / 2;
    let h = 0;
    let s = 0;
    if (d > 1e-6) {
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
      else if (max === g) h = ((b - r) / d + 2) * 60;
      else h = ((r - g) / d + 4) * 60;
    }
    return { h, s, l };
  }

  // --- Single-stroke drone font (4x6 box, y down) ---
  const O_ = [[1,0],[3,0],[4,1],[4,5],[3,6],[1,6],[0,5],[0,1],[1,0]];
  const P_ = [[0,6],[0,0],[3,0],[4,1],[4,2],[3,3],[0,3]];
  const GLYPHS = {
    A: [[[0,6],[2,0],[4,6]], [[0.7,4],[3.3,4]]],
    B: [P_, [[3,3],[4,4],[4,5],[3,6],[0,6]]],
    C: [[[4,1],[3,0],[1,0],[0,1],[0,5],[1,6],[3,6],[4,5]]],
    D: [[[0,0],[0,6],[2.5,6],[4,4.5],[4,1.5],[2.5,0],[0,0]]],
    E: [[[4,0],[0,0],[0,6],[4,6]], [[0,3],[3,3]]],
    F: [[[4,0],[0,0],[0,6]], [[0,3],[3,3]]],
    G: [[[4,1],[3,0],[1,0],[0,1],[0,5],[1,6],[3,6],[4,5],[4,3.5],[2.5,3.5]]],
    H: [[[0,0],[0,6]], [[4,0],[4,6]], [[0,3],[4,3]]],
    I: [[[1,0],[3,0]], [[2,0],[2,6]], [[1,6],[3,6]]],
    J: [[[4,0],[4,5],[3,6],[1,6],[0,5]]],
    K: [[[0,0],[0,6]], [[4,0],[0,3.5]], [[1.3,2.6],[4,6]]],
    L: [[[0,0],[0,6],[4,6]]],
    M: [[[0,6],[0,0],[2,3],[4,0],[4,6]]],
    N: [[[0,6],[0,0],[4,6],[4,0]]],
    O: [O_],
    P: [P_],
    Q: [O_, [[2.5,4.5],[4,6]]],
    R: [P_, [[2,3],[4,6]]],
    S: [[[4,1],[3,0],[1,0],[0,1],[0,2],[1,3],[3,3],[4,4],[4,5],[3,6],[1,6],[0,5]]],
    T: [[[0,0],[4,0]], [[2,0],[2,6]]],
    U: [[[0,0],[0,5],[1,6],[3,6],[4,5],[4,0]]],
    V: [[[0,0],[2,6],[4,0]]],
    W: [[[0,0],[1,6],[2,3],[3,6],[4,0]]],
    X: [[[0,0],[4,6]], [[4,0],[0,6]]],
    Y: [[[0,0],[2,3],[4,0]], [[2,3],[2,6]]],
    Z: [[[0,0],[4,0],[0,6],[4,6]]],
    0: [O_],
    1: [[[1,1],[2,0],[2,6]], [[1,6],[3,6]]],
    2: [[[0,1],[1,0],[3,0],[4,1],[4,2],[0,6],[4,6]]],
    3: [[[0,1],[1,0],[3,0],[4,1],[4,2],[3,3],[1.5,3]], [[3,3],[4,4],[4,5],[3,6],[1,6],[0,5]]],
    4: [[[3,6],[3,0],[0,4],[4,4]]],
    5: [[[4,0],[0,0],[0,3],[3,3],[4,4],[4,5],[3,6],[0,6]]],
    6: [[[4,0.5],[3,0],[1,0],[0,1],[0,5],[1,6],[3,6],[4,5],[4,4],[3,3],[0,3]]],
    7: [[[0,0],[4,0],[1.5,6]]],
    8: [[[1,3],[0,2],[0,1],[1,0],[3,0],[4,1],[4,2],[3,3],[1,3],[0,4],[0,5],[1,6],[3,6],[4,5],[4,4],[3,3]]],
    9: [[[4,3],[1,3],[0,2],[0,1],[1,0],[3,0],[4,1],[4,5],[3,6],[1,6]]],
    "-": [[[1,3],[3,3]]],
    "!": [[[2,0],[2,4.2]], [[2,6],[2,6]]],
    ".": [[[2,6],[2,6]]],
    "♥": [[[2,6],[0,3],[0,1],[1,0],[2,1],[3,0],[4,1],[4,3],[2,6]]]
  };

  // --- App State ---
  const params = new URLSearchParams(window.location.search);
  let currentPhotoSrc = params.get("photo") || (window.PHOTO_SRC || "");
  let currentName = (params.get("name") !== null
    ? params.get("name")
    : (localStorage.getItem("droneShowName") || "")
  ).trim().slice(0, 24);

  let W = 0, H = 0, dpr = 1, horizon = 0;
  let skylineCanvas = null;
  let loadedImage = null;
  let drones = [];
  let portraitBox = { left: 0, top: 0, width: 0, height: 0, faceCx: 0, faceCy: 0, faceBottomY: 0 };
  let avgSkinRGB = [220, 175, 145];
  let showTime = 0;
  let totalElapsed = 0;
  let lastFrameTime = performance.now();

  // --- Fireworks State ---
  let rockets = [];
  let sparks = [];
  let flashes = [];
  let nextRocketTimer = 0.6;
  const FIREWORK_HUES = [[0, 30], [45, 55], [120, 160], [190, 210], [280, 320], [330, 350]];

  // --- Audio (plays Night Changes MP3 automatically when lyrics start at t=8.3s) ---
  let soundWanted = true;
  let playAttemptPending = false;
  let lastPlayAttemptMs = -2000;
  let audioUnlocked = false;

  function tryStartSong(t) {
    if (!bgSong || !soundWanted || !bgSong.paused || playAttemptPending) return;
    const now = performance.now();
    if (now - lastPlayAttemptMs < 800) return;
    lastPlayAttemptMs = now;
    playAttemptPending = true;
    const targetPos = Math.max(0, t - 8.3);
    if (Math.abs(bgSong.currentTime - targetPos) > 0.6) {
      bgSong.currentTime = targetPos;
    }
    bgSong.play().then(() => {
      playAttemptPending = false;
      audioUnlocked = true;
    }).catch(() => {
      playAttemptPending = false;
    });
  }

  function updateSongPlayback(t) {
    if (!bgSong || !soundWanted) return;
    if (t >= 8.3 && t < 56.3) {
      tryStartSong(t);
    } else if (!bgSong.paused) {
      bgSong.pause();
      bgSong.currentTime = 0;
    }
  }

  // Silently prime audio if user happens to interact during the intro (needed by mobile/Chrome autoplay rules)
  function silentUnlock() {
    if (!bgSong || audioUnlocked) return;
    if (showTime >= 8.3 && showTime < 56.3) {
      lastPlayAttemptMs = -2000;
      tryStartSong(showTime);
      return;
    }
    bgSong.play().then(() => {
      audioUnlocked = true;
      if (showTime < 8.3 || showTime >= 56.3) {
        bgSong.pause();
        bgSong.currentTime = 0;
      }
    }).catch(() => {});
  }
  window.addEventListener("pointerdown", silentUnlock, { passive: true });
  window.addEventListener("touchstart", silentUnlock, { passive: true });
  window.addEventListener("keydown", silentUnlock, { passive: true });

  function playLaunchSound() {}
  function playBurstSound() {}

  // --- Skyline Pre-render ---
  function buildSkyline() {
    skylineCanvas = document.createElement("canvas");
    skylineCanvas.width = Math.max(1, Math.floor(W * dpr));
    skylineCanvas.height = Math.max(1, Math.floor(H * dpr));
    const sctx = skylineCanvas.getContext("2d");
    sctx.scale(dpr, dpr);

    // Faint city glow behind buildings: 80% H to horizon
    const glowGrad = sctx.createLinearGradient(0, H * 0.8, 0, horizon);
    glowGrad.addColorStop(0, "rgba(70,35,90,0)");
    glowGrad.addColorStop(1, "rgba(90,45,80,0.45)");
    sctx.fillStyle = glowGrad;
    sctx.fillRect(0, H * 0.8, W, horizon - H * 0.8);

    // Buildings side by side
    const wScale = clamp(W / 1100, 0.45, 1);
    const maxHFactor = W > H ? 0.10 : 0.07;
    let bx = 0;
    while (bx < W) {
      const bw = Math.round((18 + Math.random() * 55) * wScale);
      const r1 = Math.random();
      const bh = Math.round(H * (0.03 + r1 * r1 * maxHFactor));
      const by = horizon - bh;

      sctx.fillStyle = "#030306";
      sctx.fillRect(bx, by, bw + 1, bh + 1);

      // 12% get a 2px antenna of height 2.5% H
      if (Math.random() < 0.12) {
        const ah = Math.round(H * 0.025);
        sctx.fillRect(bx + Math.floor(bw / 2) - 1, by - ah, 2, ah);
      }

      // Windows on 6x7 px grid, 6% lit as 2x2 px dots
      for (let wy = by + 4; wy < horizon - 4; wy += 7) {
        for (let wx = bx + 3; wx < bx + bw - 4; wx += 6) {
          if (Math.random() < 0.06) {
            const g = Math.floor(190 + Math.random() * 50);
            const a = (0.25 + Math.random() * 0.35).toFixed(2);
            sctx.fillStyle = `rgba(255,${g},120,${a})`;
            sctx.fillRect(wx, wy, 2, 2);
          }
        }
      }

      bx += bw;
    }

    // Solid black below the base
    sctx.fillStyle = "#000000";
    sctx.fillRect(0, horizon, W, H - horizon + 2);
  }

  // --- Photo Processing Pipeline ---
  function sampleImageData(img, crop) {
    const tmp = document.createElement("canvas");
    let sw = img.width, sh = img.height, sx = 0, sy = 0;
    if (crop) {
      sx = clamp(Math.floor(crop.x), 0, img.width - 1);
      sy = clamp(Math.floor(crop.y), 0, img.height - 1);
      sw = clamp(Math.floor(crop.w), 1, img.width - sx);
      sh = clamp(Math.floor(crop.h), 1, img.height - sy);
    }
    const AW = 360;
    const AH = Math.max(1, Math.round((sh * AW) / sw));
    tmp.width = AW;
    tmp.height = AH;
    const tctx = tmp.getContext("2d");
    tctx.drawImage(img, sx, sy, sw, sh, 0, 0, AW, AH);
    return { data: tctx.getImageData(0, 0, AW, AH).data, AW, AH, sx, sy, sw, sh };
  }

  function removeBackground(data, AW, AH, protectedOval) {
    const N = AW * AH;
    // Collect samples from TOP 3 rows and outer 3 columns of upper 62%
    const samples = [];
    const upperLim = Math.floor(AH * 0.62);
    for (let y = 0; y < AH; y++) {
      for (let x = 0; x < AW; x++) {
        if (y < 3 || (y < upperLim && (x < 3 || x >= AW - 3))) {
          const i = (y * AW + x) * 4;
          if (data[i + 3] >= 128) {
            samples.push([data[i], data[i + 1], data[i + 2]]);
          }
        }
      }
    }

    if (samples.length < 10) {
      const mask = new Uint8Array(N);
      for (let i = 0; i < N; i++) mask[i] = data[i * 4 + 3] >= 128 ? 1 : 0;
      return { mask, cantSeparate: false };
    }

    // k-means (k=4, 10 iterations)
    const k = 4;
    let centroids = [];
    for (let c = 0; c < k; c++) {
      const idx = Math.floor((c / k) * samples.length);
      centroids.push(samples[idx].slice());
    }
    const assign = new Uint8Array(samples.length);
    for (let iter = 0; iter < 10; iter++) {
      const sums = Array.from({ length: k }, () => [0, 0, 0, 0]);
      for (let s = 0; s < samples.length; s++) {
        const p = samples[s];
        let best = 0, bestD = Infinity;
        for (let c = 0; c < k; c++) {
          const ct = centroids[c];
          const dr = p[0] - ct[0], dg = p[1] - ct[1], db = p[2] - ct[2];
          const d = dr * dr + dg * dg + db * db;
          if (d < bestD) { bestD = d; best = c; }
        }
        assign[s] = best;
        sums[best][0] += p[0];
        sums[best][1] += p[1];
        sums[best][2] += p[2];
        sums[best][3] += 1;
      }
      for (let c = 0; c < k; c++) {
        if (sums[c][3] > 0) {
          centroids[c][0] = sums[c][0] / sums[c][3];
          centroids[c][1] = sums[c][1] / sums[c][3];
          centroids[c][2] = sums[c][2] / sums[c][3];
        }
      }
    }

    // Drop clusters with under 4% of samples
    const counts = new Int32Array(k);
    for (let s = 0; s < samples.length; s++) counts[assign[s]]++;
    let kept = centroids.filter((_, c) => counts[c] >= samples.length * 0.04);
    if (!kept.length) {
      let maxC = 0;
      for (let c = 1; c < k; c++) if (counts[c] > counts[maxC]) maxC = c;
      kept = [centroids[maxC]];
    }

    function nearestDist(r, g, b) {
      let bestD = Infinity;
      for (let c = 0; c < kept.length; c++) {
        const ct = kept[c];
        const dr = r - ct[0], dg = g - ct[1], db = b - ct[2];
        const d = dr * dr + dg * dg + db * db;
        if (d < bestD) bestD = d;
      }
      return Math.sqrt(bestD);
    }

    const sampleDists = new Float64Array(samples.length);
    for (let s = 0; s < samples.length; s++) {
      sampleDists[s] = nearestDist(samples[s][0], samples[s][1], samples[s][2]);
    }
    const spread = percentile(sampleDists, 0.85);
    const tol = clamp(spread * 1.15 + 12, 22, 38);

    const isBg = new Uint8Array(N);
    const { cx, cy, rx, ry } = protectedOval;
    const rx2 = rx * rx, ry2 = ry * ry;

    function inProtected(x, y) {
      const dx = x - cx, dy = y - cy;
      return (dx * dx) / rx2 + (dy * dy) / ry2 <= 1;
    }

    // Flood-fill from all four borders
    const queue = new Int32Array(N);
    let qHead = 0, qTail = 0;

    function tryPush(x, y) {
      if (x < 0 || x >= AW || y < 0 || y >= AH) return;
      const idx = y * AW + x;
      if (isBg[idx]) return;
      if (inProtected(x, y)) return;
      const p = idx * 4;
      const alpha = data[p + 3];
      const r = data[p], g = data[p + 1], b = data[p + 2];
      const isBlueBg = (y < AH * 0.35) && (b > r + 18) && (b > g + 5);
      if (alpha < 128 || nearestDist(r, g, b) < tol || isBlueBg) {
        isBg[idx] = 1;
        queue[qTail++] = idx;
      }
    }

    for (let x = 0; x < AW; x++) { tryPush(x, 0); tryPush(x, AH - 1); }
    for (let y = 0; y < AH; y++) { tryPush(0, y); tryPush(AW - 1, y); }

    while (qHead < qTail) {
      const idx = queue[qHead++];
      const x = idx % AW;
      const y = (idx - x) / AW;
      tryPush(x + 1, y);
      tryPush(x - 1, y);
      tryPush(x, y + 1);
      tryPush(x, y - 1);
    }

    // Keep only largest connected foreground piece
    const mask = new Uint8Array(N);
    const visited = new Uint8Array(N);
    let bestComp = null;
    let bestSize = 0;
    const compQueue = new Int32Array(N);

    for (let i = 0; i < N; i++) {
      if (isBg[i] || visited[i] || data[i * 4 + 3] < 128) continue;
      let ch = 0, ct = 0;
      visited[i] = 1;
      compQueue[ct++] = i;
      while (ch < ct) {
        const cur = compQueue[ch++];
        const x = cur % AW;
        const y = (cur - x) / AW;
        if (x + 1 < AW) { const n = cur + 1; if (!isBg[n] && !visited[n] && data[n * 4 + 3] >= 128) { visited[n] = 1; compQueue[ct++] = n; } }
        if (x - 1 >= 0) { const n = cur - 1; if (!isBg[n] && !visited[n] && data[n * 4 + 3] >= 128) { visited[n] = 1; compQueue[ct++] = n; } }
        if (y + 1 < AH) { const n = cur + AW; if (!isBg[n] && !visited[n] && data[n * 4 + 3] >= 128) { visited[n] = 1; compQueue[ct++] = n; } }
        if (y - 1 >= 0) { const n = cur - AW; if (!isBg[n] && !visited[n] && data[n * 4 + 3] >= 128) { visited[n] = 1; compQueue[ct++] = n; } }
      }
      if (ct > bestSize) {
        bestSize = ct;
        bestComp = compQueue.slice(0, ct);
      }
    }

    if (bestComp) {
      for (let i = 0; i < bestComp.length; i++) mask[bestComp[i]] = 1;
    }

    const ratio = bestSize / N;
    const cantSeparate = ratio < 0.05 || ratio > 0.92;
    return { mask, cantSeparate };
  }

  function findFace(data, mask, AW, AH) {
    const N = AW * AH;
    const lum = new Float32Array(N);
    let chromaSum = 0, subjCount = 0;
    let subjMinY = AH, subjMaxY = 0;
    const skinCandidates = [];

    for (let y = 0; y < AH; y++) {
      for (let x = 0; x < AW; x++) {
        const idx = y * AW + x;
        if (!mask[idx]) continue;
        if (y < subjMinY) subjMinY = y;
        if (y > subjMaxY) subjMaxY = y;
        const p = idx * 4;
        const r = data[p], g = data[p + 1], b = data[p + 2];
        const Y = 0.299 * r + 0.587 * g + 0.114 * b;
        lum[idx] = Y;
        chromaSum += Math.max(r, g, b) - Math.min(r, g, b);
        subjCount++;

        const Cb = 128 - 0.1687 * r - 0.3313 * g + 0.5 * b;
        const Cr = 128 + 0.5 * r - 0.4187 * g - 0.0813 * b;
        if (Y > 30 && Cr > 136 && Cr < 178 && Cb > 80 && Cb < 132 && r > b) {
          skinCandidates.push(idx);
        }
      }
    }

    const isBW = subjCount > 0 && (chromaSum / subjCount) < 16;
    const candMap = new Uint8Array(N);

    if (!isBW && skinCandidates.length > 20) {
      const skinLums = skinCandidates.map(idx => lum[idx]);
      const p90 = percentile(skinLums, 0.9);
      const cut = 0.55 * p90;
      for (let i = 0; i < skinCandidates.length; i++) {
        const idx = skinCandidates[i];
        if (lum[idx] > cut) candMap[idx] = 1;
      }
    } else {
      // Black-and-white fallback: pixels brighter than 62nd percentile in upper 70% of subject
      const upperMaxY = subjMinY + (subjMaxY - subjMinY) * 0.7;
      const upperLums = [];
      for (let y = subjMinY; y <= upperMaxY; y++) {
        for (let x = 0; x < AW; x++) {
          const idx = y * AW + x;
          if (mask[idx]) upperLums.push(lum[idx]);
        }
      }
      const p62 = percentile(upperLums, 0.62);
      for (let y = subjMinY; y <= upperMaxY; y++) {
        for (let x = 0; x < AW; x++) {
          const idx = y * AW + x;
          if (mask[idx] && lum[idx] > p62) candMap[idx] = 1;
        }
      }
    }

    // Connected blobs
    const minSize = Math.max(30, 0.0004 * N);
    const visited = new Uint8Array(N);
    const q = new Int32Array(N);
    let bestBlob = null;
    let bestScore = -1;

    for (let i = 0; i < N; i++) {
      if (!candMap[i] || visited[i]) continue;
      let qh = 0, qt = 0;
      visited[i] = 1;
      q[qt++] = i;
      let minX = AW, maxX = 0, minY = AH, maxY = 0;
      let sumX = 0, sumY = 0;

      while (qh < qt) {
        const cur = q[qh++];
        const x = cur % AW;
        const y = (cur - x) / AW;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        sumX += x;
        sumY += y;

        if (x + 1 < AW && candMap[cur + 1] && !visited[cur + 1]) { visited[cur + 1] = 1; q[qt++] = cur + 1; }
        if (x - 1 >= 0 && candMap[cur - 1] && !visited[cur - 1]) { visited[cur - 1] = 1; q[qt++] = cur - 1; }
        if (y + 1 < AH && candMap[cur + AW] && !visited[cur + AW]) { visited[cur + AW] = 1; q[qt++] = cur + AW; }
        if (y - 1 >= 0 && candMap[cur - AW] && !visited[cur - AW]) { visited[cur - AW] = 1; q[qt++] = cur - AW; }
      }

      if (qt < minSize) continue;
      const bw = maxX - minX + 1;
      const bh = maxY - minY + 1;
      const aspect = bh / bw;
      const fillRatio = qt / (bw * bh);
      const shape = (aspect >= 0.7 && aspect <= 3 ? 1 : 0.35) * (fillRatio > 0.4 ? 1 : fillRatio > 0.25 ? 0.6 : 0.3);
      const touchesEdge = (minX === 0 || maxX === AW - 1 || minY === 0 || maxY === AH - 1) ? 0.12 : 1;
      const tooLarge = qt > 0.25 * N ? 0.1 : 1;
      const cx = sumX / qt;
      const cy = sumY / qt;
      const centrality = clamp(1 - 0.5 * Math.abs(cx - AW * 0.5) / (AW * 0.5), 0.2, 1);
      const topness = clamp(1 - 0.5 * (cy - subjMinY) / Math.max(1, subjMaxY - subjMinY), 0.2, 1);
      const score = Math.sqrt(qt) * shape * touchesEdge * tooLarge * centrality * topness;

      if (score > bestScore) {
        bestScore = score;
        bestBlob = { pixels: q.slice(0, qt), minX, maxX, minY, maxY };
      }
    }

    if (!bestBlob) {
      // Fallback centred face box
      const fw = AW * 0.32, fh = fw * 1.32;
      const fcx = AW * 0.5, fcy = AH * 0.38;
      return {
        cx: fcx, cy: fcy, w: fw, h: fh,
        top: fcy - fh / 2,
        rx: (fw / 2) * 1.06, ry: (fh / 2) * 1.06
      };
    }

    // Size the face from its TOP 45% of rows
    const topLimitY = Math.floor(bestBlob.minY + 0.45 * (bestBlob.maxY - bestBlob.minY));
    const rowMinX = new Map();
    const rowMaxX = new Map();
    for (let i = 0; i < bestBlob.pixels.length; i++) {
      const idx = bestBlob.pixels[i];
      const x = idx % AW;
      const y = (idx - x) / AW;
      if (y > topLimitY) continue;
      if (!rowMinX.has(y) || x < rowMinX.get(y)) rowMinX.set(y, x);
      if (!rowMaxX.has(y) || x > rowMaxX.get(y)) rowMaxX.set(y, x);
    }

    const rowWidths = [];
    const rowCenters = [];
    rowMinX.forEach((lx, y) => {
      const rx = rowMaxX.get(y);
      rowWidths.push(rx - lx + 1);
      rowCenters.push((lx + rx) * 0.5);
    });

    const faceW = Math.max(24, percentile(rowWidths, 0.7));
    const faceH = 1.32 * faceW;
    const faceCx = rowCenters.length ? percentile(rowCenters, 0.5) : (bestBlob.minX + bestBlob.maxX) * 0.5;
    const faceTop = bestBlob.minY - 0.08 * faceW;
    const faceCy = faceTop + faceH * 0.5;

    return {
      cx: faceCx,
      cy: faceCy,
      w: faceW,
      h: faceH,
      top: faceTop,
      rx: (faceW * 0.5) * 1.06,
      ry: (faceH * 0.5) * 1.06
    };
  }

  function processPhoto(img) {
    let sample = sampleImageData(img, null);
    let { data, AW, AH } = sample;

    // First pass background removal
    let bgRes = removeBackground(data, AW, AH, {
      cx: AW * 0.5, cy: AH * 0.42, rx: AW * 0.13, ry: AH * 0.18
    });
    let mask = bgRes.mask;
    let face = findFace(data, mask, AW, AH);

    // Small person crop & redo (a) and (b) once
    if (face.h < 0.24 * AH && face.w < 0.26 * AW) {
      const scaleToOrig = img.width / AW;
      const cropW = 3.6 * face.w * scaleToOrig;
      const cropH = 3.3 * face.h * scaleToOrig;
      const cropX = (face.cx - 1.8 * face.w) * scaleToOrig;
      const cropY = (face.top - 0.75 * face.h) * scaleToOrig;
      sample = sampleImageData(img, { x: cropX, y: cropY, w: cropW, h: cropH });
      data = sample.data;
      AW = sample.AW;
      AH = sample.AH;
      bgRes = removeBackground(data, AW, AH, {
        cx: AW * 0.5, cy: AH * 0.42, rx: AW * 0.13, ry: AH * 0.18
      });
      mask = bgRes.mask;
      face = findFace(data, mask, AW, AH);
    }

    // Final pass background removal with protected head+hair oval
    bgRes = removeBackground(data, AW, AH, {
      cx: face.cx + face.w * 0.08, cy: face.cy - face.h * 0.05, rx: face.rx * 1.38, ry: face.ry * 1.28
    });
    mask = bgRes.mask;

    // If "can't separate", build a soft head-and-shoulders oval around the face
    if (bgRes.cantSeparate) {
      mask = new Uint8Array(AW * AH);
      const headRx = face.rx * 1.35;
      const headRy = face.ry * 1.3;
      const shCx = face.cx;
      const shCy = face.cy + face.h * 1.15;
      const shRx = face.w * 1.9;
      const shRy = face.h * 1.3;
      for (let y = 0; y < AH; y++) {
        for (let x = 0; x < AW; x++) {
          const dHead = ((x - face.cx) ** 2) / (headRx ** 2) + ((y - face.cy) ** 2) / (headRy ** 2);
          const dSh = ((x - shCx) ** 2) / (shRx ** 2) + ((y - shCy) ** 2) / (shRy ** 2);
          if (dHead <= 1 || dSh <= 1) mask[y * AW + x] = 1;
        }
      }
    }

    // d) Exposure normalization inside the subject
    const N = AW * AH;
    const rawL = new Float32Array(N);
    const subjLums = [];
    for (let i = 0; i < N; i++) {
      const p = i * 4;
      const l = (0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2]) / 255;
      rawL[i] = l;
      if (mask[i]) subjLums.push(l);
    }
    const p2 = percentile(subjLums, 0.02);
    const p985 = Math.max(p2 + 0.05, percentile(subjLums, 0.985));

    // Stretch brightness 2nd -> 0, 98.5th -> 1
    const stretchedL = new Float32Array(N);
    const faceStretchedLums = [];
    for (let y = 0; y < AH; y++) {
      for (let x = 0; x < AW; x++) {
        const i = y * AW + x;
        const sl = clamp((rawL[i] - p2) / (p985 - p2), 0, 1);
        stretchedL[i] = sl;
        if (mask[i]) {
          const fd = ((x - face.cx) ** 2) / (face.rx ** 2) + ((y - face.cy) ** 2) / (face.ry ** 2);
          if (fd <= 1) faceStretchedLums.push(sl);
        }
      }
    }
    const faceP60 = clamp(percentile(faceStretchedLums, 0.6), 0.08, 0.92);
    const gamma = Math.log(0.66) / Math.log(faceP60);

    const normRGB = new Float32Array(N * 3);
    const normL = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const p = i * 4;
      const oldL = Math.max(0.004, rawL[i]);
      const newL = Math.pow(stretchedL[i], gamma);
      normL[i] = newL;
      const factor = newL / oldL;
      normRGB[i * 3] = clamp(data[p] * factor, 0, 255);
      normRGB[i * 3 + 1] = clamp(data[p + 1] * factor, 0, 255);
      normRGB[i * 3 + 2] = clamp(data[p + 2] * factor, 0, 255);
    }

    // e) Skin map from centre half of face oval
    let fR = 0, fG = 0, fB = 0, fL = 0, fCnt = 0;
    for (let y = 0; y < AH; y++) {
      for (let x = 0; x < AW; x++) {
        const i = y * AW + x;
        if (!mask[i]) continue;
        const fd = ((x - face.cx) ** 2) / ((face.rx * 0.5) ** 2) + ((y - face.cy) ** 2) / ((face.ry * 0.5) ** 2);
        if (fd <= 1) {
          fR += normRGB[i * 3];
          fG += normRGB[i * 3 + 1];
          fB += normRGB[i * 3 + 2];
          fL += normL[i];
          fCnt++;
        }
      }
    }
    if (fCnt > 0) {
      fR /= fCnt; fG /= fCnt; fB /= fCnt; fL /= fCnt;
    } else {
      fR = 210; fG = 165; fB = 135; fL = 0.65;
    }
    avgSkinRGB = [fR, fG, fB];
    const FACE_L = Math.max(0.3, fL);

    const skinMask = new Uint8Array(N);
    const inFaceOval = new Uint8Array(N);
    const bustMask = new Uint8Array(N);

    const fSum = Math.max(1, fR + fG + fB);
    const fCr = fR / fSum, fCg = fG / fSum, fCb = fB / fSum;

    for (let y = 0; y < AH; y++) {
      for (let x = 0; x < AW; x++) {
        const i = y * AW + x;
        if (!mask[i]) continue;
        // f) Bust shape
        const dx = (x - face.cx) / (AW * 0.5);
        if (y < AH * 0.985 - AH * 0.06 * dx * dx) {
          bustMask[i] = 1;
        }
        const fd = ((x - face.cx) ** 2) / (face.rx ** 2) + ((y - face.cy) ** 2) / (face.ry ** 2);
        if (fd <= 1) inFaceOval[i] = 1;
        // Use normalized chromaticity so shaded skin (chin, jaw, neck) stays in skinMask
        const nr = normRGB[i * 3], ng = normRGB[i * 3 + 1], nb = normRGB[i * 3 + 2];
        const nSum = Math.max(1, nr + ng + nb);
        const chromDist = Math.hypot(nr / nSum - fCr, ng / nSum - fCg, nb / nSum - fCb);
        if (chromDist < 0.09 && normL[i] > 0.22 * fL && y < face.cy + face.h * 1.45) {
          skinMask[i] = 1;
        }
      }
    }

    return { AW, AH, face, FACE_L, normRGB, normL, mask, bustMask, skinMask, inFaceOval };
  }

  // --- Drone & ASCII Portrait Layout ---
  let asciiMeta = { cellW: 4.0, cellH: 6.5, cols: 0, rows: 0 };
  const bloomCanvas = document.createElement("canvas");
  const bloomCtx = bloomCanvas.getContext("2d");
  const softPortraitCanvas = document.createElement("canvas");
  const softPortraitCtx = softPortraitCanvas.getContext("2d");

  function buildDronesFromProcessed(proc) {
    const { AW, AH, face, normL, mask } = proc;

    // 3. LAYOUT: make the portrait big and clear on the left, leaving the right side for the letter & lyrics
    const isWide = W > H * 1.15;
    const bottomReserve = H * 0.075;
    const room = horizon - H * (isWide ? 0.06 : 0.34) - bottomReserve;
    const imgAspect = loadedImage.width / Math.max(1, loadedImage.height);
    const maxW = isWide ? W * 0.52 : W * 0.88;
    const portraitH = Math.min(room, maxW / imgAspect);
    const portraitW = portraitH * imgAspect;
    const spare = room - portraitH;
    const top = Math.max(H * 0.018, spare * 0.32);
    const left = isWide ? Math.max(W * 0.02, (W * 0.53 - portraitW) * 0.5) : (W - portraitW) * 0.5;

    const scale = portraitW / AW;
    portraitBox = {
      left, top, width: portraitW, height: portraitH,
      faceCx: left + face.cx * scale,
      faceCy: top + face.cy * scale,
      faceBottomY: top + (face.cy + face.ry) * scale
    };

    // 4. ASCII PORTRAIT GRID (high density for clear facial recognition)
    const charSize = W > H ? CHAR_SIZE : Math.max(5.2, CHAR_SIZE * 0.8);
    const rows = clamp(Math.round(portraitH / charSize), 50, 155);
    const cols = Math.max(25, Math.round((rows * imgAspect) / CHAR_ASPECT));
    const cellH = portraitH / rows;
    const cellW = cellH * CHAR_ASPECT;
    const offsetX = left + (portraitW - cols * cellW) * 0.5;
    const offsetY = top;
    asciiMeta = { cellW, cellH, cols, rows };

    // Sample original image at exact grid resolution
    const off = document.createElement("canvas");
    off.width = cols; off.height = rows;
    const octx = off.getContext("2d", { willReadFrequently: true });
    octx.imageSmoothingQuality = "high";
    octx.drawImage(loadedImage, 0, 0, cols, rows);
    const px = octx.getImageData(0, 0, cols, rows).data;

    // Map foreground mask from 360px space into grid space
    const gridMask = new Uint8Array(cols * rows);
    for (let r = 0; r < rows; r++) {
      const sy = clamp(Math.floor((r / rows) * AH), 0, AH - 1);
      for (let c = 0; c < cols; c++) {
        const sx = clamp(Math.floor((c / cols) * AW), 0, AW - 1);
        gridMask[r * cols + c] = mask[sy * AW + sx];
      }
    }

    const bgAt = (c, r) => (c < 0 || r < 0 || c >= cols || r >= rows ? r < rows : !gridMask[r * cols + c]);
    const lumAt = (c, r) => {
      const j = (clamp(r, 0, rows - 1) * cols + clamp(c, 0, cols - 1)) * 4;
      return (0.299 * px[j] + 0.587 * px[j + 1] + 0.114 * px[j + 2]) / 255;
    };
    const localMean = (c, r) => {
      let sum = 0, n = 0;
      for (let y = r - 2; y <= r + 2; y++) {
        for (let x = c - 4; x <= c + 4; x++) { sum += lumAt(x, y); n++; }
      }
      return sum / n;
    };

    // Distance transform for feathering (~28px soft edge outside face)
    const FEATHER = Math.max(2.5, Math.round(28 / cellH));
    const dist = new Float32Array(cols * rows).fill(FEATHER);
    const queue = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const i = r * cols + c;
        if (!gridMask[i]) { dist[i] = 0; queue.push(i); }
        else {
          const edge = Math.min(c + 1, cols - c);
          if (edge < FEATHER) { dist[i] = edge; queue.push(i); }
        }
      }
    }
    for (let q = 0; q < queue.length; q++) {
      const i = queue[q], c = i % cols, r = (i / cols) | 0, d = dist[i] + 1;
      if (d >= FEATHER) continue;
      if (c > 0 && dist[i - 1] > d) { dist[i - 1] = d; queue.push(i - 1); }
      if (c < cols - 1 && dist[i + 1] > d) { dist[i + 1] = d; queue.push(i + 1); }
      if (r > 0 && dist[i - cols] > d) { dist[i - cols] = d; queue.push(i - cols); }
      if (r < rows - 1 && dist[i + cols] > d) { dist[i + cols] = d; queue.push(i + cols); }
    }

    const gFcx = (face.cx / AW) * cols;
    const gFcy = (face.cy / AH) * rows;
    const gFrx = (face.rx / AW) * cols;
    const gFry = (face.ry / AH) * rows;
    const eyeTopRow = ((face.top + face.h * 0.14) / AH) * rows;
    const eyeBotRow = ((face.top + face.h * 0.48) / AH) * rows;

    const rawCells = [];
    const fgLums = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        // Erode 1 cell off background edge to remove halos
        if (bgAt(c, r) || bgAt(c - 1, r) || bgAt(c + 1, r) || bgAt(c, r - 1) || (r < rows - 1 && bgAt(c, r + 1))) continue;
        const i = (r * cols + c) * 4;
        const R = px[i], G = px[i + 1], B = px[i + 2];
        const base = lumAt(c, r);
        const detail = base - localMean(c, r);
        const lum = clamp(base + detail * 1.6, 0, 1);
        fgLums.push(lum);
        rawCells.push({ c, r, R, G, B, lum });
      }
    }

    // Tone stretch 3rd to 97th percentile
    fgLums.sort((a, b) => a - b);
    const lo = fgLums[Math.floor(fgLums.length * 0.03)] || 0;
    const hi = Math.max(lo + 0.05, fgLums[Math.floor(fgLums.length * 0.97)] || 1);

    const placed = [];
    for (let idx = 0; idx < rawCells.length; idx++) {
      const cell = rawCells[idx];
      const { c, r, R, G, B } = cell;
      const lum = clamp((cell.lum - lo) / (hi - lo), 0, 1);

      const fd = Math.hypot((c - gFcx) / gFrx, (r - gFcy) / gFry);
      const inFace = fd <= 1.08;
      let fade = inFace ? 1 : smoothstep(dist[r * cols + c] / FEATHER);
      fade *= 0.15 + 0.85 * smoothstep((rows - r) / (rows * 0.16));
      if (fade < 0.04) continue;

      const n = clamp((lum - 0.04) / 0.92, 0, 1);
      const ink = (0.22 + 0.78 * Math.pow(n, 0.85)) * (0.45 + 0.55 * fade);
      const ch = ASCII_RAMP[clamp(Math.round(ink * (ASCII_RAMP.length - 1)), 0, ASCII_RAMP.length - 1)];
      if (ch === " ") continue;

      // Colour: photo's own colour, slightly boosted saturation & tone value
      const grey = (R + G + B) / 3, sat = 1.35;
      let rc = grey + (R - grey) * sat, gc = grey + (G - grey) * sat, bc = grey + (B - grey) * sat;
      const m = Math.max(rc, gc, bc, 1);
      const val = 120 + ink * 135;
      rc = clamp((rc / m) * val, 0, 255) | 0;
      gc = clamp((gc / m) * val, 0, 255) | 0;
      bc = clamp((bc / m) * val, 0, 255) | 0;

      const isHair = !inFace && lum < 0.36 && r < gFcy + gFry * 1.4;
      const strand = Math.floor((c + Math.sin(r * 0.08) * 2.5) / 1.5);
      const isEye = fd <= 0.92 && r >= eyeTopRow && r <= eyeBotRow && lum < 0.35;

      placed.push({
        tx: offsetX + c * cellW,
        ty: offsetY + r * cellH,
        c, r,
        ch,
        r: rc, g: gc, b: bc,
        color: `rgb(${rc},${gc},${bc})`,
        baseAlpha: fade,
        radius: Math.max(1.2, cellW * 0.32),
        isPortrait: true,
        isAscii: true,
        body: r / rows,
        isHair,
        hairWeight: isHair ? clamp((fd - 1) * 1.2, 0, 1) * smoothstep((r - (gFcy - gFry)) / (rows * 0.5)) : 0,
        hairSide: c < gFcx ? -1 : 1,
        sPhase: hash(strand, 1) * 6.283,
        sSpeed: 0.6 + hash(strand, 2) * 0.8,
        sAmp: isHair && hash(strand, 4) > 0.7 ? (0.5 + hash(strand, 3) * 0.7) : 0.08,
        isEye,
        hiddenEye: false,
        seed: hash(r, c, 7)
      });
    }

    // Name in single-stroke drone font underneath
    if (currentName) {
      const upper = currentName.toUpperCase().slice(0, 24);
      const chars = Array.from(upper);
      const charW = 4, spacing = 1.6;
      const totalUnits = chars.length * charW + Math.max(0, chars.length - 1) * spacing;
      const unit = Math.min(textH / 6, (W * 0.82) / Math.max(1, totalUnits));
      const startX = (W - totalUnits * unit) * 0.5;
      const startY = top + portraitH + gap + (textH - 6 * unit) * 0.5;
      const stepUnits = 0.78;
      const minStepPx = 0.7 * stepUnits * unit;
      const nameDots = [];

      for (let ci = 0; ci < chars.length; ci++) {
        const ch = chars[ci];
        const ox = startX + ci * (charW + spacing) * unit;
        const strokes = GLYPHS[ch];
        if (!strokes) continue;
        for (let si = 0; si < strokes.length; si++) {
          const poly = strokes[si];
          for (let pi = 0; pi < poly.length - 1; pi++) {
            const p0 = poly[pi], p1 = poly[pi + 1];
            const segLen = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
            const steps = Math.max(1, Math.round(segLen / stepUnits));
            for (let k = 0; k <= steps; k++) {
              const u = steps === 0 ? 0 : k / steps;
              const lx = ox + lerp(p0[0], p1[0], u) * unit;
              const ly = startY + lerp(p0[1], p1[1], u) * unit;
              let dup = false;
              for (let d = 0; d < nameDots.length; d++) {
                const dx = lx - nameDots[d].tx, dy = ly - nameDots[d].ty;
                if (dx * dx + dy * dy < minStepPx * minStepPx) { dup = true; break; }
              }
              if (!dup) {
                nameDots.push({
                  tx: lx, ty: ly, r: 255, g: 196, b: 140,
                  color: "rgb(255,196,140)",
                  baseAlpha: 1, radius: Math.max(1.5, cellW * 0.35),
                  isPortrait: false, isAscii: false, isHair: false, isEye: false, hiddenEye: false,
                  seed: hash(ci, k, 3)
                });
              }
            }
          }
        }
      }
      for (let i = 0; i < nameDots.length; i++) placed.push(nameDots[i]);
    }

    // 5. Assign launch spots, globe Fibonacci points, and staggers
    const total = placed.length;
    if (total === 0) { drones = []; return; }

    // Sort indices left-to-right by target x for launch spots (10 rows)
    const byX = placed.map((_, i) => i).sort((a, b) => placed[a].tx - placed[b].tx);
    const lRows = 10;
    const colsPerRow = Math.ceil(total / lRows);
    for (let rank = 0; rank < total; rank++) {
      const idx = byX[rank];
      const row = rank % lRows;
      const col = Math.floor(rank / lRows);
      placed[idx].lx = 0.06 * W + (col / Math.max(1, colsPerRow - 1)) * 0.88 * W;
      placed[idx].ly = 0.975 * H + row * 0.0016 * H;
      placed[idx].d = Math.random() * 0.22;
    }

    // Fibonacci sphere (y from top to bottom)
    const sphere = [];
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < total; i++) {
      const y = -1 + (2 * (i + 0.5)) / total;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = i * golden;
      sphere.push({ x: Math.cos(theta) * r, y, z: Math.sin(theta) * r });
    }
    sphere.sort((a, b) => a.y - b.y);

    // Pair by bands so swirl from globe into portrait is smooth
    const byY = placed.map((_, i) => i).sort((a, b) => placed[a].ty - placed[b].ty);
    const bands = Math.max(1, Math.round(Math.sqrt(total) / 1.4));
    for (let b = 0; b < bands; b++) {
      const start = Math.floor((b * total) / bands);
      const end = Math.floor(((b + 1) * total) / bands);
      const dSlice = byY.slice(start, end).sort((a, b2) => placed[a].tx - placed[b2].tx);
      const sSlice = sphere.slice(start, end).sort((a, b2) => a.x - b2.x);
      for (let i = 0; i < dSlice.length; i++) {
        const dr = placed[dSlice[i]];
        const spPt = sSlice[i];
        dr.sx = spPt.x;
        dr.sy = spPt.y;
        dr.sz = spPt.z;
      }
    }

    // Precompute mixed-70%-white centre colour for drone dot mode & eyelid colour
    const skinMixR = Math.round(avgSkinRGB[0] * 0.3 + 255 * 0.7);
    const skinMixG = Math.round(avgSkinRGB[1] * 0.3 + 255 * 0.7);
    const skinMixB = Math.round(avgSkinRGB[2] * 0.3 + 255 * 0.7);
    for (let i = 0; i < total; i++) {
      const dr = placed[i];
      dr.cr = Math.round(dr.r * 0.3 + 255 * 0.7);
      dr.cg = Math.round(dr.g * 0.3 + 255 * 0.7);
      dr.cb = Math.round(dr.b * 0.3 + 255 * 0.7);
      dr.skinR = Math.round(avgSkinRGB[0]);
      dr.skinG = Math.round(avgSkinRGB[1]);
      dr.skinB = Math.round(avgSkinRGB[2]);
      dr.skinColor = `rgb(${dr.skinR},${dr.skinG},${dr.skinB})`;
      dr.skinCR = skinMixR;
      dr.skinCG = skinMixG;
      dr.skinCB = skinMixB;
    }

    // Precompute soft feathered portrait underlay so anyone can immediately recognize who it is
    const sw = Math.max(1, Math.round(portraitW));
    const sh = Math.max(1, Math.round(portraitH));
    softPortraitCanvas.width = sw;
    softPortraitCanvas.height = sh;
    softPortraitCtx.clearRect(0, 0, sw, sh);
    const spMaskCanvas = document.createElement("canvas");
    spMaskCanvas.width = cols;
    spMaskCanvas.height = rows;
    const spmCtx = spMaskCanvas.getContext("2d");
    const spImgData = spmCtx.createImageData(cols, rows);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const i = r * cols + c;
        const j = i * 4;
        const fd = Math.hypot((c - gFcx) / gFrx, (r - gFcy) / gFry);
        const inFace = fd <= 1.08;
        let a = gridMask[i] ? (inFace ? 1 : smoothstep(dist[i] / FEATHER)) : 0;
        a *= 0.15 + 0.85 * smoothstep((rows - r) / (rows * 0.16));
        spImgData.data[j] = 255;
        spImgData.data[j + 1] = 255;
        spImgData.data[j + 2] = 255;
        spImgData.data[j + 3] = Math.round(a * 255);
      }
    }
    spmCtx.putImageData(spImgData, 0, 0);
    softPortraitCtx.save();
    softPortraitCtx.drawImage(loadedImage, 0, 0, sw, sh);
    softPortraitCtx.globalCompositeOperation = "destination-in";
    softPortraitCtx.drawImage(spMaskCanvas, 0, 0, sw, sh);
    softPortraitCtx.restore();

    drones = placed;
  }

  let lastProcessedPhotoSrc = null;
  let cachedProc = null;

  function rebuildAll(photoChanged) {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    horizon = H * 0.965;
    canvas.width = Math.max(1, Math.floor(W * dpr));
    canvas.height = Math.max(1, Math.floor(H * dpr));
    buildSkyline();

    if (loadedImage) {
      if (photoChanged || !cachedProc) {
        cachedProc = processPhoto(loadedImage);
      }
      buildDronesFromProcessed(cachedProc);
    } else {
      drones = [];
      portraitBox = { left: W * 0.3, top: H * 0.2, width: W * 0.4, height: H * 0.5, faceCx: W * 0.5, faceCy: H * 0.45, faceBottomY: H * 0.6 };
    }
  }

  function loadPhoto(src) {
    if (!src) {
      currentPhotoSrc = "";
      loadedImage = null;
      cachedProc = null;
      rebuildAll(true);
      return;
    }
    const img = new Image();
    img.onload = () => {
      currentPhotoSrc = src;
      loadedImage = img;
      lastProcessedPhotoSrc = src;
      rebuildAll(true);
      showTime = 0;
    };
    img.src = src;
  }

  // --- Fireworks ---
  function pickBurstTarget() {
    const pad = Math.min(W, H) * 0.1;
    const bx0 = portraitBox.left - pad;
    const bx1 = portraitBox.left + portraitBox.width + pad;
    const by0 = portraitBox.top - pad;
    const by1 = portraitBox.top + portraitBox.height + pad;
    let tx = W * 0.5, ty = horizon * 0.3;
    for (let attempt = 0; attempt < 30; attempt++) {
      tx = W * (0.04 + Math.random() * 0.92);
      ty = horizon * (0.08 + Math.random() * 0.72);
      if (!loadedImage || tx < bx0 || tx > bx1 || ty < by0 || ty > by1) break;
    }
    return { tx, ty };
  }

  function spawnBurst(x, y, silent) {
    const isRing = Math.random() < 0.30;
    const isWillow = !isRing && Math.random() < 0.18;
    const count = Math.floor(110 + Math.random() * 81);
    const baseSpeed = Math.min(W, H) * (0.20 + Math.random() * 0.12);
    const palette = FIREWORK_HUES[Math.floor(Math.random() * FIREWORK_HUES.length)];
    const hue = palette[0] + Math.random() * (palette[1] - palette[0]);
    const color = isWillow ? "rgb(255,200,120)" : `hsl(${hue.toFixed(0)},100%,64%)`;
    const drag = isWillow ? 1.6 : 1.1;

    for (let i = 0; i < count; i++) {
      const angle = isRing ? (i / count) * Math.PI * 2 : Math.random() * Math.PI * 2;
      const spd = isRing ? baseSpeed : baseSpeed * (0.25 + Math.random() * 0.85);
      const maxLife = isWillow ? (2.6 + Math.random()) : (1.3 + Math.random() * 0.9);
      sparks.push({
        x, y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        life: 0,
        maxLife,
        drag,
        color
      });
    }

    flashes.push({
      x, y,
      radius: 0.32 * Math.min(W, H),
      life: 0,
      maxLife: 0.6,
      color: isWillow ? "255,200,120" : `hsl(${hue.toFixed(0)},100%,64%)`,
      isWillow,
      hue
    });

    if (!silent) playBurstSound(x, y, isWillow);
  }

  function launchRocket() {
    const { tx, ty } = pickBurstTarget();
    const sx = tx + (Math.random() - 0.5) * W * 0.08;
    const dur = 0.9 + Math.random() * 0.6;
    rockets.push({ sx, sy: horizon, tx, ty, t: 0, dur, x: sx, y: horizon });
    playLaunchSound(sx, dur);
  }

  function updateFireworks(dt) {
    nextRocketTimer -= dt;
    if (nextRocketTimer <= 0) {
      launchRocket();
      const peak = showTime >= 6 && showTime <= 56;
      if (peak && Math.random() < 0.3) launchRocket();
      nextRocketTimer = peak ? (0.3 + Math.random() * 0.5) : (0.9 + Math.random() * 1.3);
    }

    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.t += dt;
      const u = clamp(r.t / r.dur, 0, 1);
      const e = 1 - (1 - u) * (1 - u); // ease-out
      r.x = lerp(r.sx, r.tx, e);
      r.y = lerp(r.sy, r.ty, e);
      if (u >= 1) {
        spawnBurst(r.tx, r.ty, false);
        rockets.splice(i, 1);
      }
    }

    const grav = H * 0.09;
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.life += dt;
      if (s.life >= s.maxLife) {
        sparks.splice(i, 1);
        continue;
      }
      const damp = Math.exp(-s.drag * dt);
      s.vx *= damp;
      s.vy = s.vy * damp + grav * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
    }

    for (let i = flashes.length - 1; i >= 0; i--) {
      flashes[i].life += dt;
      if (flashes[i].life >= flashes[i].maxLife) flashes.splice(i, 1);
    }
  }

  function drawFireworks(targetCtx) {
    targetCtx.save();
    targetCtx.globalCompositeOperation = "lighter";

    // Soft radial flashes
    for (let i = 0; i < flashes.length; i++) {
      const f = flashes[i];
      const a = 0.22 * (1 - f.life / f.maxLife);
      const grad = targetCtx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.radius);
      if (f.isWillow) {
        grad.addColorStop(0, `rgba(255,200,120,${a.toFixed(3)})`);
        grad.addColorStop(1, "rgba(255,200,120,0)");
      } else {
        grad.addColorStop(0, `hsla(${f.hue.toFixed(0)},100%,64%,${a.toFixed(3)})`);
        grad.addColorStop(1, `hsla(${f.hue.toFixed(0)},100%,64%,0)`);
      }
      targetCtx.fillStyle = grad;
      targetCtx.beginPath();
      targetCtx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
      targetCtx.fill();
    }

    // Rockets
    targetCtx.strokeStyle = "rgba(255,220,180,0.8)";
    targetCtx.lineWidth = 2;
    targetCtx.lineCap = "round";
    for (let i = 0; i < rockets.length; i++) {
      const r = rockets[i];
      const u = clamp(r.t / r.dur, 0, 1);
      const uPrev = Math.max(0, u - 0.045);
      const ePrev = 1 - (1 - uPrev) * (1 - uPrev);
      const px = lerp(r.sx, r.tx, ePrev);
      const py = lerp(r.sy, r.ty, ePrev);
      targetCtx.beginPath();
      targetCtx.moveTo(px, py);
      targetCtx.lineTo(r.x, r.y);
      targetCtx.stroke();
    }

    // Sparks
    targetCtx.lineWidth = 1.8;
    for (let i = 0; i < sparks.length; i++) {
      const s = sparks[i];
      const frac = s.life / s.maxLife;
      let a = Math.pow(1 - frac, 1.5);
      if (frac > 0.6) a *= 0.6 + 0.4 * Math.sin(40 * s.life);
      targetCtx.globalAlpha = clamp(a, 0, 1);
      targetCtx.strokeStyle = s.color;
      targetCtx.beginPath();
      targetCtx.moveTo(s.x - s.vx * 0.07, s.y - s.vy * 0.07);
      targetCtx.lineTo(s.x, s.y);
      targetCtx.stroke();
    }

    targetCtx.restore();
  }

  // --- Blinking Helper ---
  const BLINK_TIMES = [1.2, 5.1, 5.45, 9.6, 13.4];
  function getBlinkAmount(T) {
    const m = T % 15.5;
    for (let i = 0; i < BLINK_TIMES.length; i++) {
      const dt = m - BLINK_TIMES[i];
      if (dt >= 0 && dt <= 0.26) {
        return Math.pow(Math.sin((Math.PI * dt) / 0.26), 0.7);
      }
    }
    return 0;
  }

  // --- Render Frame ---
  const asciiLayer = document.createElement("canvas");
  const asciiCtx = asciiLayer.getContext("2d");

  function renderFrame(targetCtx, t, elapsed, allowBlink) {
    // 1. Sky
    const skyGrad = targetCtx.createLinearGradient(0, 0, 0, horizon);
    skyGrad.addColorStop(0, "#010207");
    skyGrad.addColorStop(1, "#0a0b1a");
    targetCtx.fillStyle = skyGrad;
    targetCtx.fillRect(0, 0, W, H);

    // 2. Fireworks behind drones
    drawFireworks(targetCtx);

    // 3. Drones + Gathering Numbers/ASCII Portrait
    if (drones.length > 0) {
      const rot = 2 * Math.PI * (smootherstep((t - 1.5) / 6.5) + smootherstep((t - 56.5) / 6.5));
      const cosR = Math.cos(rot), sinR = Math.sin(rot);
      const gx = W * 0.5;
      const gy = H * 0.45;
      const gr = 0.36 * Math.min(W, H);

      // Hold weight for smooth alive motion
      const holdIn = smoothstep((t - 7.8) / 0.8);
      const holdOut = 1 - smoothstep((t - 55.8) / 0.6);
      const holdW = holdIn * holdOut;

      const breathe = Math.sin(elapsed * 1.25) * holdW;
      const chestX = portraitBox.left + portraitBox.width * 0.5;
      const blink = allowBlink ? getBlinkAmount(elapsed) * holdW : 0;
      const fadeOut = t >= 62 ? 1 - smootherstep(clamp((t - 62) / 1, 0, 1)) : 1;

      const useAsciiLayer = t >= 4.8 && t <= 59.8;
      if (useAsciiLayer) {
        const lw = Math.max(1, Math.floor(W));
        const lh = Math.max(1, Math.floor(H));
        if (asciiLayer.width !== lw || asciiLayer.height !== lh) {
          asciiLayer.width = lw;
          asciiLayer.height = lh;
        } else {
          asciiCtx.clearRect(0, 0, lw, lh);
        }
        asciiCtx.font = `bold ${asciiMeta.cellH * 1.12}px ${ASCII_FONT}`;
        asciiCtx.textBaseline = "top";
      }

      const dotCtx = targetCtx;
      let lastAsciiStyle = "";
      const glowing = [];
      const scrambleTick = Math.floor(elapsed * 28);

      for (let i = 0; i < drones.length; i++) {
        const dr = drones[i];
        const d = dr.d;

        // Compute globe position
        const rx = dr.sx * cosR - dr.sz * sinR;
        const rz = dr.sx * sinR + dr.sz * cosR;
        const ry = dr.sy;
        const persp = 1 / (1.6 - rz * 0.5);
        const globeX = gx + rx * gr * 1.25 * persp;
        const globeY = gy + ry * gr * 1.25 * persp;
        const globeAlpha = 0.35 + 0.65 * (rz + 1) * 0.5;

        // Compute portrait target position with alive motion (animated-ascii.js breathing & hair sway)
        let portX = dr.tx;
        let portY = dr.ty;
        if (dr.isPortrait && holdW > 0) {
          const lower = smoothstep((dr.body - 0.45) / 0.55);
          portY -= breathe * 3.2 * lower;
          portX += (portX - chestX) * 0.006 * breathe * lower + Math.sin(elapsed * 0.55) * 1.6 * lower * holdW;
          if (dr.isHair && dr.hairWeight > 0) {
            const w = dr.hairWeight * dr.sAmp * holdW;
            const gust = Math.pow(0.5 + 0.5 * Math.sin(elapsed * dr.sSpeed + dr.sPhase - dr.r * 0.09), 2);
            const flutter = Math.sin(elapsed * dr.sSpeed * 3.1 + dr.r * 0.35 + dr.sPhase * 2) * 0.25;
            portX += (gust * 2.4 + flutter) * w * asciiMeta.cellW;
          }
        }

        let x, y, alpha, morphQ = 0;
        if (t < 1.2) {
          x = dr.lx; y = dr.ly;
          alpha = 0.5 * smootherstep(clamp((t - d * 2.5) / 0.5, 0, 1));
        } else if (t < 4.0) {
          const q = smootherstep(clamp(((t - 1.2) / 2.8 - d) / (1 - d), 0, 1));
          x = lerp(dr.lx, globeX, q);
          y = lerp(dr.ly, globeY, q);
          alpha = lerp(0.5, globeAlpha, q);
        } else if (t < 4.8) {
          x = globeX; y = globeY;
          alpha = globeAlpha;
        } else if (t < 8.3) {
          const q = smootherstep(clamp(((t - 4.8) / 3.5 - d) / (1 - d), 0, 1));
          x = lerp(globeX, portX, q);
          y = lerp(globeY, portY, q);
          alpha = lerp(globeAlpha, dr.baseAlpha, q);
          morphQ = q;
        } else if (t < 56.3) {
          x = portX; y = portY;
          alpha = dr.baseAlpha;
          morphQ = 1;
        } else if (t < 59.8) {
          const q = smootherstep(clamp(((t - 56.3) / 3.5 - d) / (1 - d), 0, 1));
          x = lerp(portX, globeX, q);
          y = lerp(portY, globeY, q);
          alpha = lerp(dr.baseAlpha, globeAlpha, q);
          morphQ = 1 - q;
        } else {
          const q = smootherstep(clamp(((t - 59.8) / 3.2 - d) / (1 - d), 0, 1));
          x = lerp(globeX, dr.lx, q);
          y = lerp(globeY, dr.ly, q);
          alpha = lerp(globeAlpha, 0.5, q) * fadeOut;
        }

        if (alpha <= 0.01) continue;

        if (dr.isAscii && useAsciiLayer && morphQ >= 0.32) {
          // Gather numbers/symbols during flight, then lock into the ASCII portrait glyph
          let ch = dr.ch;
          let color = dr.color;
          if (morphQ < 0.94) {
            ch = ASCII_SCRAMBLE[(scrambleTick + Math.floor(dr.seed * 100)) % ASCII_SCRAMBLE.length];
          } else if (dr.isEye && blink > 0.25) {
            ch = "-";
            color = dr.skinColor;
          }
          const aRound = Math.round(alpha * 25) / 25;
          const styleKey = color + "|" + aRound;
          if (styleKey !== lastAsciiStyle) {
            asciiCtx.fillStyle = color;
            asciiCtx.globalAlpha = aRound;
            lastAsciiStyle = styleKey;
          }
          asciiCtx.fillText(ch, x, y);

          if (morphQ >= 0.98 && hash(dr.c, dr.r, Math.floor(elapsed * 4)) > 0.996) {
            glowing.push(ch, x, y, 0.6 * alpha);
          }
        } else {
          // Glowing drone dot (skyline launch, 3D globe, early flight, or name)
          dotCtx.globalAlpha = clamp(alpha, 0, 1);
          dotCtx.fillStyle = dr.color;
          dotCtx.beginPath();
          dotCtx.arc(x, y, dr.radius, 0, Math.PI * 2);
          dotCtx.fill();

          dotCtx.fillStyle = `rgb(${dr.cr},${dr.cg},${dr.cb})`;
          dotCtx.beginPath();
          dotCtx.arc(x, y, dr.radius * 0.58, 0, Math.PI * 2);
          dotCtx.fill();
        }
      }

      dotCtx.globalAlpha = 1;

      if (useAsciiLayer) {
        if (glowing.length > 0) {
          asciiCtx.fillStyle = "#ffffff";
          for (let i = 0; i < glowing.length; i += 4) {
            asciiCtx.globalAlpha = Math.min(1, glowing[i + 3] * 0.8);
            asciiCtx.fillText(glowing[i], glowing[i + 1], glowing[i + 2]);
          }
        }
        asciiCtx.globalAlpha = 1;

        // Soft luminous portrait underlay during hold so facial features read with unmistakable clarity
        if (holdW > 0.01 && softPortraitCanvas.width > 1) {
          targetCtx.save();
          targetCtx.globalAlpha = 0.28 * holdW;
          targetCtx.drawImage(softPortraitCanvas, portraitBox.left, portraitBox.top, portraitBox.width, portraitBox.height);
          targetCtx.restore();
        }

        // Draw crisp ASCII portrait onto scene
        targetCtx.drawImage(asciiLayer, 0, 0, W, H);

        // Soft bloom (blurred copy added on top like animated-ascii.js)
        const bw = Math.max(1, Math.ceil(W / 3));
        const bh = Math.max(1, Math.ceil(H / 3));
        if (bloomCanvas.width !== bw || bloomCanvas.height !== bh) {
          bloomCanvas.width = bw;
          bloomCanvas.height = bh;
        } else {
          bloomCtx.clearRect(0, 0, bw, bh);
        }
        bloomCtx.drawImage(asciiLayer, 0, 0, bw, bh);
        targetCtx.save();
        targetCtx.globalCompositeOperation = "lighter";
        targetCtx.globalAlpha = 0.55;
        targetCtx.filter = "blur(5px)";
        targetCtx.drawImage(bloomCanvas, 0, 0, W, H);
        targetCtx.restore();
      }
      // Text inside the starting 3D globe: "LAST PYTHON CLASS"
      const globeTextAlpha = Math.max(
        smoothstep((t - 1.6) / 0.8) * (1 - smoothstep((t - 4.7) / 0.7)),
        smoothstep((t - 58.2) / 0.8) * (1 - smoothstep((t - 61.5) / 0.7))
      );
      if (globeTextAlpha > 0.01) {
        targetCtx.save();
        targetCtx.globalAlpha = globeTextAlpha;
        const gSize = Math.max(16, Math.round(gr * 0.135));
        targetCtx.font = `700 ${gSize}px 'Segoe UI', system-ui, sans-serif`;
        targetCtx.textAlign = "center";
        targetCtx.textBaseline = "middle";
        targetCtx.shadowColor = "rgba(255, 205, 130, 0.9)";
        targetCtx.shadowBlur = 18;
        targetCtx.fillStyle = "#fff5e2";
        targetCtx.fillText("LAST PYTHON CLASS", gx, gy);
        targetCtx.restore();
      }
    }

    // 4. Skyline on top of drones & fireworks
    if (skylineCanvas) {
      targetCtx.drawImage(skylineCanvas, 0, 0, W, H);
    }

    // 5. Tribute letter, Night Changes lyrics, and bottom caption on top so skyline never clips text
    const tributeFadeOut = 1 - smoothstep((t - 55.4) / 0.9);
    if (drones.length > 0 && t >= 8.0 && tributeFadeOut > 0.01) {
      drawTributeTexts(targetCtx, t, tributeFadeOut);
    }
  }

  function wrapLines(targetCtx, text, maxWidth) {
    const words = text.split(" ");
    const lines = [];
    let line = "";
    for (let i = 0; i < words.length; i++) {
      const test = line ? line + " " + words[i] : words[i];
      if (targetCtx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = words[i];
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);
    return lines;
  }

  function drawTributeTexts(targetCtx, t, masterFade) {
    const isWide = W > H * 1.15;

    // 1) Bottom-middle text just below the portrait (from 2nd pic)
    const botAlpha = smoothstep((t - 11.2) / 1.2) * masterFade;
    if (botAlpha > 0.01) {
      targetCtx.save();
      targetCtx.globalAlpha = botAlpha;
      let bSize = Math.max(13, Math.round(Math.min(W * 0.019, H * 0.032)));
      targetCtx.font = `italic 600 ${bSize}px Georgia, 'Times New Roman', serif`;
      let tw = targetCtx.measureText(BOTTOM_TRIBUTE).width;
      if (tw > W * 0.92) {
        bSize = Math.max(11, Math.floor(bSize * (W * 0.92 / tw)));
        targetCtx.font = `italic 600 ${bSize}px Georgia, 'Times New Roman', serif`;
        tw = targetCtx.measureText(BOTTOM_TRIBUTE).width;
      }
      targetCtx.textAlign = "center";
      targetCtx.textBaseline = "top";
      targetCtx.shadowColor = "rgba(255, 196, 130, 0.75)";
      targetCtx.shadowBlur = 14;
      targetCtx.fillStyle = "#ffe9c8";
      const minBx = tw * 0.5 + W * 0.03;
      const maxBx = W - tw * 0.5 - W * 0.03;
      const rawBx = isWide ? (portraitBox.left + portraitBox.width * 0.5) : W * 0.5;
      const bx = minBx <= maxBx ? clamp(rawBx, minBx, maxBx) : W * 0.5;
      const by = Math.min(horizon - bSize * 1.4, portraitBox.top + portraitBox.height + H * 0.030);
      targetCtx.fillText(BOTTOM_TRIBUTE, bx, by);
      targetCtx.restore();
    }

    // 2) Right side: 1st pic letter (3 paragraphs) + Night Changes lyrics below it
    const rx = isWide ? Math.max(portraitBox.left + portraitBox.width + W * 0.025, W * 0.55) : W * 0.07;
    const rw = isWide ? (W - rx - W * 0.04) : (W * 0.86);
    let cy = isWide ? Math.max(H * 0.09, portraitBox.top + H * 0.015) : (portraitBox.top + portraitBox.height + H * 0.075);

    const fontSize = isWide
      ? clamp(Math.round(Math.min(W * 0.017, H * 0.029)), 14, 24)
      : clamp(Math.round(W * 0.032), 11, 16);
    const lineH = fontSize * 1.42;
    const paraGap = fontSize * 0.85;

    targetCtx.save();
    targetCtx.font = `italic 500 ${fontSize}px Georgia, 'Times New Roman', serif`;
    targetCtx.textAlign = "left";
    targetCtx.textBaseline = "top";
    targetCtx.shadowColor = "rgba(255, 215, 170, 0.45)";
    targetCtx.shadowBlur = 10;
    targetCtx.fillStyle = "#fff5e6";

    const paraTimes = [8.5, 12.2, 16.0];
    for (let p = 0; p < LETTER_PARAGRAPHS.length; p++) {
      const pAlpha = smoothstep((t - paraTimes[p]) / 1.1) * masterFade;
      const lines = wrapLines(targetCtx, LETTER_PARAGRAPHS[p], rw);
      if (pAlpha > 0.01) {
        targetCtx.globalAlpha = pAlpha;
        for (let l = 0; l < lines.length; l++) {
          targetCtx.fillText(lines[l], rx, cy + l * lineH);
        }
      }
      cy += lines.length * lineH + paraGap;
    }

    // 3) Synced "Night Changes" lyrics cleanly underneath the letter on the right side
    const lyricY = Math.min(horizon - fontSize * 4.5, cy + H * 0.025);
    let activeIdx = -1;
    for (let i = 0; i < NIGHT_CHANGES_LYRICS.length; i++) {
      if (t >= NIGHT_CHANGES_LYRICS[i][0] && t < NIGHT_CHANGES_LYRICS[i][1]) {
        activeIdx = i;
        break;
      }
    }
    if (activeIdx >= 0) {
      const [t0, t1, text] = NIGHT_CHANGES_LYRICS[activeIdx];
      const lAlpha = smoothstep((t - t0) / 0.5) * (1 - smoothstep((t - (t1 - 0.4)) / 0.4)) * masterFade;
      if (lAlpha > 0.01) {
        targetCtx.globalAlpha = 0.85 * masterFade;
        const tagSize = Math.max(11, Math.round(fontSize * 0.72));
        targetCtx.font = `600 ${tagSize}px 'Segoe UI', system-ui, sans-serif`;
        targetCtx.fillStyle = "#ffb894";
        targetCtx.shadowBlur = 8;
        targetCtx.fillText("\u266A  Night Changes", rx, lyricY);

        targetCtx.globalAlpha = lAlpha;
        const lyrSize = Math.max(13, Math.round(fontSize * 1.05));
        targetCtx.font = `600 ${lyrSize}px 'Segoe UI', system-ui, sans-serif`;
        targetCtx.fillStyle = "#ffffff";
        targetCtx.shadowColor = "rgba(255, 170, 130, 0.7)";
        targetCtx.shadowBlur = 14;
        const lLines = wrapLines(targetCtx, text, rw);
        for (let l = 0; l < lLines.length; l++) {
          targetCtx.fillText(lLines[l], rx, lyricY + tagSize * 1.5 + l * (lyrSize * 1.3));
        }
      }
    }
    targetCtx.restore();
  }

  // --- Main Animation Loop ---
  function tick(now) {
    const dt = Math.min(0.05, Math.max(0, (now - lastFrameTime) / 1000));
    lastFrameTime = now;

    showTime = (showTime + dt) % LOOP_DURATION;
    totalElapsed += dt;

    updateSongPlayback(showTime);
    updateFireworks(dt);

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    renderFrame(ctx, showTime, totalElapsed, true);
    ctx.restore();

    requestAnimationFrame(tick);
  }

  // --- Interactions ---
  // Clicking the sky jumps straight to the reveal (t = 4.8)
  canvas.addEventListener("click", () => {
    if (loadedImage && showTime < 4.8) showTime = 4.8;
  });

  // Keyboard shortcuts: R replay, M mute/unmute
  window.addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (k === "r") {
      showTime = 0;
      if (bgSong) { bgSong.pause(); bgSong.currentTime = 0; }
    } else if (k === "m") {
      soundWanted = !soundWanted;
      if (bgSong && !soundWanted) bgSong.pause();
    }
  });

  window.addEventListener("resize", () => rebuildAll(false));

  // --- Boot ---
  rebuildAll(false);
  loadPhoto(currentPhotoSrc);
  requestAnimationFrame(tick);
})();