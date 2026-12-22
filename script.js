(() => {
  // Elemen Halaman Depan (Surat Retro, Bintang Pixel, Hati 8-Bit)
  const coverScreen = document.getElementById("cover-screen");
  const coverDecorCanvas = document.getElementById("cover-decor-canvas");
  const coverDecorCtx = coverDecorCanvas.getContext("2d");
  const twinkleLayer = document.getElementById("twinkle-layer");
  const envelopeTrigger = document.getElementById("envelope-trigger");
  const openLetterBtn = document.getElementById("open-letter-btn");
  const sealCanvas = document.getElementById("seal-canvas");

  // Elemen Halaman Isi Surat (Potret Retro Mario + I LOVE YOU + Hujan Hati + Spotify)
  const portraitScreen = document.getElementById("portrait-screen");
  const backToLetterBtn = document.getElementById("back-to-letter-btn");
  const canvas = document.getElementById("gl-canvas");
  const heartsCanvas = document.getElementById("hearts-canvas");
  const heartsCtx = heartsCanvas.getContext("2d");
  const titleCanvas = document.getElementById("title-canvas");
  const stage = document.getElementById("portrait-stage");

  // Elemen Spotify Player & Modal
  const spotifyIframe = document.getElementById("spotify-iframe");
  const openSpotifyModalBtn = document.getElementById("open-spotify-modal-btn");
  const closeSpotifyModalBtn = document.getElementById("close-spotify-modal-btn");
  const saveSpotifyBtn = document.getElementById("save-spotify-btn");
  const spotifyModal = document.getElementById("spotify-modal");
  const spotifyUrlInput = document.getElementById("spotify-url-input");
  const spotifyError = document.getElementById("spotify-error");

  const DEFAULT_SPOTIFY_URL = "https://open.spotify.com/track/0tgVpDi06FyKpA1z0VMD4v";
  const SPOTIFY_STORAGE_KEY = "retro_surat_spotify_url";

  const IMG_W = 1024;
  const IMG_H = 575;
  const PIXEL_COLS = 216;
  const PIXEL_ROWS = 121;
  const EYES = {
    left: { x: 558, y: 97, rx: 27, ry: 12, angle: 0.245 },
    right: { x: 670, y: 124, rx: 25, ry: 11, angle: 0.155 },
  };
  const EYE_RANGE = 1.15;

  let isPortraitActive = false;
  let isOpeningTransition = false;

  // ---------------------------------------------------------------------------
  // Pemutar Lagu Spotify Dinamis (Bisa Ganti Link Kapan Saja + Simpan di URL/Storage)
  // ---------------------------------------------------------------------------
  function parseSpotifyEmbedUrl(rawUrl) {
    if (!rawUrl) return null;
    const text = rawUrl.trim();
    const urlMatch = text.match(
      /open\.spotify\.com\/(?:intl-[a-z-]+\/)?(track|album|playlist|episode)\/([a-zA-Z0-9]+)/i
    );
    if (urlMatch) {
      return `https://open.spotify.com/embed/${urlMatch[1].toLowerCase()}/${urlMatch[2]}?utm_source=generator&theme=0`;
    }
    const uriMatch = text.match(/^spotify:(track|album|playlist|episode):([a-zA-Z0-9]+)$/i);
    if (uriMatch) {
      return `https://open.spotify.com/embed/${uriMatch[1].toLowerCase()}/${uriMatch[2]}?utm_source=generator&theme=0`;
    }
    return null;
  }

  function loadSpotifySong() {
    const params = new URLSearchParams(window.location.search);
    const fromQuery = params.get("song") || params.get("lagu");
    let saved = null;
    try {
      saved = localStorage.getItem(SPOTIFY_STORAGE_KEY);
    } catch {
      saved = null;
    }

    const chosen = fromQuery || saved || DEFAULT_SPOTIFY_URL;
    const embed = parseSpotifyEmbedUrl(chosen) || parseSpotifyEmbedUrl(DEFAULT_SPOTIFY_URL);
    spotifyIframe.src = embed;
    spotifyUrlInput.value = parseSpotifyEmbedUrl(chosen) ? chosen : DEFAULT_SPOTIFY_URL;
  }

  loadSpotifySong();

  openSpotifyModalBtn.addEventListener("click", () => {
    spotifyError.classList.add("is-hidden");
    spotifyModal.classList.remove("is-hidden");
    spotifyUrlInput.focus();
  });

  closeSpotifyModalBtn.addEventListener("click", () => {
    spotifyModal.classList.add("is-hidden");
  });

  spotifyModal.addEventListener("click", (e) => {
    if (e.target === spotifyModal) {
      spotifyModal.classList.add("is-hidden");
    }
  });

  saveSpotifyBtn.addEventListener("click", () => {
    const raw = spotifyUrlInput.value.trim();
    const embed = parseSpotifyEmbedUrl(raw);
    if (!embed) {
      spotifyError.classList.remove("is-hidden");
      return;
    }
    spotifyError.classList.add("is-hidden");
    spotifyIframe.src = embed;
    try {
      localStorage.setItem(SPOTIFY_STORAGE_KEY, raw);
    } catch {
      // Abaikan jika storage dibatasi browser
    }
    spotifyModal.classList.add("is-hidden");
  });

  // ---------------------------------------------------------------------------
  // Bitmap Pixel 8-Bit (Hati, Bintang, Huruf I LOVE YOU)
  // ---------------------------------------------------------------------------
  const PIXEL_FONT = {
    I: ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
    L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
    O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
    V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
    E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
    Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
    U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
    HEART: ["0110110", "1111111", "1111111", "0111110", "0011100", "0001000"],
    STAR: ["00100", "00100", "11111", "00100", "00100"],
  };

  function drawPixelHeart(ctx, x, y, pxSize, color, alpha, shadowColor = "#2b0918") {
    const sprite = PIXEL_FONT.HEART;
    ctx.save();
    ctx.globalAlpha = alpha;
    const startX = Math.round(x - (7 * pxSize) / 2);
    const startY = Math.round(y - (6 * pxSize) / 2);

    ctx.fillStyle = shadowColor;
    for (let r = 0; r < sprite.length; r++) {
      for (let c = 0; c < 7; c++) {
        if (sprite[r][c] === "1") {
          ctx.fillRect(startX + (c + 1) * pxSize, startY + (r + 1) * pxSize, pxSize, pxSize);
        }
      }
    }

    ctx.fillStyle = color;
    for (let r = 0; r < sprite.length; r++) {
      for (let c = 0; c < 7; c++) {
        if (sprite[r][c] === "1") {
          ctx.fillRect(startX + c * pxSize, startY + r * pxSize, pxSize, pxSize);
        }
      }
    }
    ctx.restore();
  }

  function drawEnvelopeSeal() {
    const ctx = sealCanvas.getContext("2d");
    ctx.clearRect(0, 0, sealCanvas.width, sealCanvas.height);
    const sprite = PIXEL_FONT.HEART;
    const px = 4;
    for (let r = 0; r < sprite.length; r++) {
      for (let c = 0; c < 7; c++) {
        if (sprite[r][c] === "1") {
          ctx.fillStyle = r <= 1 ? "#ff8fab" : "#ff2e63";
          ctx.fillRect(c * px, r * px, px, px);
        }
      }
    }
  }
  drawEnvelopeSeal();

  // ---------------------------------------------------------------------------
  // 0. Halaman Depan: Bintang Pixel Berkedip & Hati 8-Bit Melayang
  // ---------------------------------------------------------------------------
  function populatePixelTwinkleStars() {
    twinkleLayer.innerHTML = "";
    const count = window.innerWidth < 640 ? 22 : 38;
    const starColors = ["#ffffff", "#fff3b0", "#ffe5ec"];

    for (let i = 0; i < count; i++) {
      const c = document.createElement("canvas");
      const px = i % 3 === 0 ? 3 : 2;
      c.width = 5 * px;
      c.height = 5 * px;
      c.className = "twinkle-star";
      c.style.left = `${(Math.random() * 96 + 2).toFixed(2)}%`;
      c.style.top = `${(Math.random() * 94 + 2).toFixed(2)}%`;
      c.style.setProperty("--dur", `${(1.4 + Math.random() * 1.8).toFixed(2)}s`);
      c.style.setProperty("--delay", `${(Math.random() * 2.2).toFixed(2)}s`);

      const ctx = c.getContext("2d");
      const sprite = PIXEL_FONT.STAR;
      const fill = starColors[i % starColors.length];
      for (let r = 0; r < 5; r++) {
        for (let col = 0; col < 5; col++) {
          if (sprite[r][col] === "1") {
            ctx.fillStyle = r === 2 && col === 2 ? "#ffffff" : fill;
            ctx.fillRect(col * px, r * px, px, px);
          }
        }
      }
      twinkleLayer.appendChild(c);
    }
  }

  populatePixelTwinkleStars();

  const coverHearts = [];
  const COVER_HEART_COUNT = 24;

  function resizeCoverDecor() {
    coverDecorCanvas.width = window.innerWidth;
    coverDecorCanvas.height = window.innerHeight;
  }

  function createCoverHeart(randomY) {
    const w = window.innerWidth || 1280;
    const h = window.innerHeight || 720;
    const palette = ["#ff4d79", "#ff7597", "#ffffff", "#ff2e63"];
    return {
      x: Math.random() * w,
      y: randomY ? Math.random() * h : h + 30 + Math.random() * 100,
      speedY: 22 + Math.random() * 34,
      pxSize: Math.random() < 0.45 ? 2 : Math.random() < 0.85 ? 3 : 4,
      sway: 10 + Math.random() * 18,
      phase: Math.random() * Math.PI * 2,
      color: palette[Math.floor(Math.random() * palette.length)],
      alpha: 0.42 + Math.random() * 0.4,
    };
  }

  resizeCoverDecor();
  for (let i = 0; i < COVER_HEART_COUNT; i++) {
    coverHearts.push(createCoverHeart(true));
  }

  function updateCoverDecor(dt, nowSec) {
    const w = coverDecorCanvas.width;
    const h = coverDecorCanvas.height;
    coverDecorCtx.clearRect(0, 0, w, h);

    for (let i = 0; i < coverHearts.length; i++) {
      const p = coverHearts[i];
      p.y -= p.speedY * dt;
      const dx = p.x + Math.sin(nowSec * 1.1 + p.phase) * p.sway;
      drawPixelHeart(coverDecorCtx, dx, p.y, p.pxSize, p.color, p.alpha, "rgba(107, 15, 53, 0.25)");
      if (p.y < -40) {
        coverHearts[i] = createCoverHeart(false);
      }
    }
  }

  // Transisi buka & tutup surat (widget Spotify tetap hidup tanpa putus)
  function openLetter() {
    if (isOpeningTransition || isPortraitActive) return;
    isOpeningTransition = true;
    envelopeTrigger.classList.add("is-opening");

    setTimeout(() => {
      document.body.classList.remove("is-cover");
      coverScreen.classList.add("is-leaving");
      portraitScreen.classList.remove("is-hidden");
      portraitScreen.classList.add("is-visible");
      portraitScreen.setAttribute("aria-hidden", "false");
      isPortraitActive = true;
      resizeHeartsCanvas();

      setTimeout(() => {
        coverScreen.classList.add("is-hidden");
        isOpeningTransition = false;
      }, 650);
    }, 650);
  }

  function closeLetter() {
    if (isOpeningTransition || !isPortraitActive) return;
    isPortraitActive = false;
    spotifyModal.classList.add("is-hidden");
    portraitScreen.classList.remove("is-visible");
    portraitScreen.classList.add("is-hidden");
    portraitScreen.setAttribute("aria-hidden", "true");

    document.body.classList.add("is-cover");
    envelopeTrigger.classList.remove("is-opening");
    coverScreen.classList.remove("is-hidden", "is-leaving");
  }

  envelopeTrigger.addEventListener("click", openLetter);
  openLetterBtn.addEventListener("click", openLetter);
  backToLetterBtn.addEventListener("click", closeLetter);

  // ---------------------------------------------------------------------------
  // 1. Render Tulisan Retro 8-Bit Pixel Art "I LOVE YOU" dengan Hati di Samping
  // ---------------------------------------------------------------------------
  function drawRetroTitle() {
    const tokens = ["HEART", " ", "I", " ", "L", "O", "V", "E", " ", "Y", "O", "U", " ", "HEART"];
    const pxSize = 6;
    const gapCols = 1;

    let totalCols = 0;
    for (const t of tokens) {
      if (t === " ") totalCols += 3;
      else if (t === "HEART") totalCols += 7 + gapCols;
      else totalCols += 5 + gapCols;
    }
    totalCols += 2;

    const rows = 9;
    titleCanvas.width = totalCols * pxSize;
    titleCanvas.height = rows * pxSize;

    const ctx = titleCanvas.getContext("2d");
    ctx.clearRect(0, 0, titleCanvas.width, titleCanvas.height);

    let cursorCol = 1;

    for (const t of tokens) {
      if (t === " ") {
        cursorCol += 3;
        continue;
      }

      const glyph = PIXEL_FONT[t];
      const isHeart = t === "HEART";
      const yOffset = isHeart ? 1 : 0;
      const gWidth = glyph[0].length;

      ctx.fillStyle = "#2b0918";
      for (let r = 0; r < glyph.length; r++) {
        for (let c = 0; c < gWidth; c++) {
          if (glyph[r][c] === "1") {
            ctx.fillRect(
              (cursorCol + c + 1) * pxSize,
              (r + yOffset + 1) * pxSize,
              pxSize,
              pxSize
            );
          }
        }
      }

      for (let r = 0; r < glyph.length; r++) {
        for (let c = 0; c < gWidth; c++) {
          if (glyph[r][c] === "1") {
            if (isHeart) {
              ctx.fillStyle = r <= 1 ? "#ff8fab" : "#ff2e63";
            } else {
              ctx.fillStyle = r === 0 ? "#fff5f7" : r <= 2 ? "#ffd6e0" : "#ff85a1";
            }
            ctx.fillRect((cursorCol + c) * pxSize, (r + yOffset) * pxSize, pxSize, pxSize);
          }
        }
      }

      cursorCol += gWidth + gapCols;
    }
  }

  drawRetroTitle();

  // ---------------------------------------------------------------------------
  // 2. Animasi Hati 8-Bit Berjatuhan dari Atas (di Halaman Foto)
  // ---------------------------------------------------------------------------
  const HEART_COLORS = ["#ff2e63", "#ff4d79", "#ff7597", "#ff9ebb"];
  const heartParticles = [];
  const HEART_COUNT = 26;

  function resizeHeartsCanvas() {
    heartsCanvas.width = window.innerWidth;
    heartsCanvas.height = window.innerHeight;
  }

  function createHeartParticle(startRandomY) {
    const w = window.innerWidth || 1280;
    const h = window.innerHeight || 720;
    return {
      x: Math.random() * w,
      y: startRandomY ? Math.random() * h : -30 - Math.random() * 140,
      speedY: 42 + Math.random() * 68,
      swayAmp: 12 + Math.random() * 26,
      swayFreq: 0.8 + Math.random() * 1.4,
      phase: Math.random() * Math.PI * 2,
      pxSize: Math.random() < 0.45 ? 2 : Math.random() < 0.8 ? 3 : 4,
      color: HEART_COLORS[Math.floor(Math.random() * HEART_COLORS.length)],
      alpha: 0.42 + Math.random() * 0.45,
    };
  }

  resizeHeartsCanvas();
  window.addEventListener("resize", () => {
    resizeHeartsCanvas();
    resizeCoverDecor();
  });

  for (let i = 0; i < HEART_COUNT; i++) {
    heartParticles.push(createHeartParticle(true));
  }

  function updateAndDrawHearts(dt, nowSec) {
    const w = heartsCanvas.width;
    const h = heartsCanvas.height;
    heartsCtx.clearRect(0, 0, w, h);

    for (let i = 0; i < heartParticles.length; i++) {
      const p = heartParticles[i];
      p.y += p.speedY * dt;
      const drawX = p.x + Math.sin(nowSec * p.swayFreq + p.phase) * p.swayAmp;

      let edgeFade = 1.0;
      if (p.y < 60) edgeFade = Math.max(0, p.y / 60);
      else if (p.y > h - 100) edgeFade = Math.max(0, (h - p.y) / 100);

      drawPixelHeart(heartsCtx, drawX, p.y, p.pxSize, p.color, p.alpha * edgeFade);

      if (p.y > h + 40) {
        heartParticles[i] = createHeartParticle(false);
      }
    }
  }

  // ---------------------------------------------------------------------------
  // 3. WebGL Shader Retro Pixel Art (Transparent Background ke Pink Gelap-Hitam)
  // ---------------------------------------------------------------------------
  const gl = canvas.getContext("webgl", {
    alpha: true,
    antialias: false,
    premultipliedAlpha: false,
  });
  if (!gl) {
    alert("Browser Anda tidak mendukung WebGL.");
    return;
  }

  const vertexShaderSource = `
    attribute vec2 a_pos;
    varying vec2 v_uv;
    void main() {
      gl_Position = vec4(a_pos, 0.0, 1.0);
      v_uv = vec2(a_pos.x * 0.5 + 0.5, 0.5 - a_pos.y * 0.5);
    }
  `;

  const fragmentShaderSource = `
    precision highp float;

    varying vec2 v_uv;
    uniform sampler2D u_tex;
    uniform vec2 u_res;
    uniform vec2 u_grid;

    uniform vec2 u_leftCenter;
    uniform vec2 u_leftRadius;
    uniform float u_leftAngle;

    uniform vec2 u_rightCenter;
    uniform vec2 u_rightRadius;
    uniform float u_rightAngle;

    uniform vec2 u_lookPx;
    uniform float u_blink;

    vec2 toLocal(vec2 px, vec2 center, float angle) {
      vec2 d = px - center;
      float c = cos(angle);
      float s = sin(angle);
      return vec2(d.x * c + d.y * s, -d.x * s + d.y * c);
    }

    vec2 toWorld(vec2 local, vec2 center, float angle) {
      float c = cos(angle);
      float s = sin(angle);
      return center + vec2(local.x * c - local.y * s, local.x * s + local.y * c);
    }

    vec3 processEye(vec2 px, vec2 center, vec2 radius, float angle, vec3 baseColor) {
      vec2 local = toLocal(px, center, angle);
      vec2 norm = local / radius;
      float dist = length(norm);

      if (dist >= 1.15) {
        return baseColor;
      }

      float moveMask = smoothstep(1.0, 0.42, dist);
      vec2 shiftedPx = px - u_lookPx * moveMask;
      vec3 eyeColor = texture2D(u_tex, clamp(shiftedPx / u_res, 0.0, 1.0)).rgb;

      if (u_blink > 0.005) {
        float xCap = clamp(abs(norm.x), 0.0, 0.999);
        float lidCurve = sqrt(max(0.0, 1.0 - xCap * xCap));
        float closeLine = 0.22 * lidCurve;
        float upperY = mix(-lidCurve, closeLine, u_blink);
        float lowerY = mix(lidCurve, closeLine, u_blink);

        float inUpper = 1.0 - smoothstep(upperY - 0.12, upperY + 0.06, norm.y);
        float inLower = smoothstep(lowerY - 0.06, lowerY + 0.12, norm.y);
        float lidMask = clamp(max(inUpper, inLower), 0.0, 1.0) * smoothstep(1.08, 0.85, dist);

        if (lidMask > 0.001) {
          vec2 skinSampleLocal = vec2(local.x, -radius.y * (1.22 - 0.18 * u_blink) + local.y * 0.18);
          vec2 skinPx = toWorld(skinSampleLocal, center, angle);
          vec3 lidSkin = texture2D(u_tex, clamp(skinPx / u_res, 0.0, 1.0)).rgb;

          float creaseDist = abs(norm.y - upperY);
          float lashLine = (1.0 - smoothstep(0.02, 0.22, creaseDist)) * u_blink * 0.55;
          lidSkin *= (1.0 - lashLine);

          eyeColor = mix(eyeColor, lidSkin, lidMask);
        }
      }

      return eyeColor;
    }

    vec3 sampleAnimatedPhoto(vec2 uv) {
      vec2 clampedUV = clamp(uv, 0.0, 1.0);
      vec2 px = clampedUV * u_res;
      vec3 col = texture2D(u_tex, clampedUV).rgb;
      col = processEye(px, u_leftCenter, u_leftRadius, u_leftAngle, col);
      col = processEye(px, u_rightCenter, u_rightRadius, u_rightAngle, col);
      return col;
    }

    float bayer4x4(vec2 pos) {
      int x = int(mod(pos.x, 4.0));
      int y = int(mod(pos.y, 4.0));
      float m = 0.0;
      if (y == 0) {
        m = (x == 0) ? 0.0 : (x == 1) ? 8.0 : (x == 2) ? 2.0 : 10.0;
      } else if (y == 1) {
        m = (x == 0) ? 12.0 : (x == 1) ? 4.0 : (x == 2) ? 14.0 : 6.0;
      } else if (y == 2) {
        m = (x == 0) ? 3.0 : (x == 1) ? 11.0 : (x == 2) ? 1.0 : 9.0;
      } else {
        m = (x == 0) ? 15.0 : (x == 1) ? 7.0 : (x == 2) ? 13.0 : 5.0;
      }
      return (m + 0.5) / 16.0 - 0.5;
    }

    void main() {
      vec2 cellCoord = v_uv * u_grid;
      vec2 cellIndex = floor(cellCoord);
      vec2 cellCenter = (cellIndex + 0.5) / u_grid;
      vec2 inCell = fract(cellCoord);

      vec2 sub = 0.24 / u_grid;
      vec3 c0 = sampleAnimatedPhoto(cellCenter + vec2(-sub.x, -sub.y));
      vec3 c1 = sampleAnimatedPhoto(cellCenter + vec2( sub.x, -sub.y));
      vec3 c2 = sampleAnimatedPhoto(cellCenter + vec2(-sub.x,  sub.y));
      vec3 c3 = sampleAnimatedPhoto(cellCenter + vec2( sub.x,  sub.y));
      vec3 avgColor = (c0 + c1 + c2 + c3) * 0.25;

      // Area hitam murni bawaan foto (RGB 0,0,0) dibuat transparan agar menyatu dengan latar pink gelap
      float maxCh = max(avgColor.r, max(avgColor.g, avgColor.b));
      float bgAlpha = smoothstep(0.008, 0.038, maxCh);
      if (bgAlpha < 0.01) {
        gl_FragColor = vec4(0.0, 0.0, 0.0, 0.0);
        return;
      }

      vec2 wideStep = 1.25 / u_grid;
      vec3 wide = (
        sampleAnimatedPhoto(cellCenter + vec2(-wideStep.x, 0.0)) +
        sampleAnimatedPhoto(cellCenter + vec2( wideStep.x, 0.0)) +
        sampleAnimatedPhoto(cellCenter + vec2(0.0, -wideStep.y)) +
        sampleAnimatedPhoto(cellCenter + vec2(0.0,  wideStep.y))
      ) * 0.25;
      vec3 sharpColor = clamp(avgColor + (avgColor - wide) * 0.45, 0.0, 1.0);

      float ditherBase = bayer4x4(cellIndex);
      float lum = dot(sharpColor, vec3(0.299, 0.587, 0.114));
      vec3 saturated = mix(vec3(lum), sharpColor, 1.22);
      vec3 lifted = pow(max(saturated, vec3(0.0001)), vec3(0.84)) * 1.06;
      float levels = 6.0;
      vec3 dithered = clamp(lifted + ditherBase * (0.85 / levels), 0.0, 1.0);
      vec3 retroColor = floor(dithered * levels + 0.5) / levels;

      vec2 edge = smoothstep(0.0, 0.09, inCell) * (1.0 - smoothstep(0.91, 1.0, inCell));
      float pixelBevel = mix(0.91, 1.0, edge.x * edge.y);
      float scanline = 0.96 + 0.04 * sin(inCell.y * 3.14159265);

      gl_FragColor = vec4(retroColor * pixelBevel * scanline, bgAlpha);
    }
  `;

  function compileShader(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.error("Shader compile error:", gl.getShaderInfoLog(shader));
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  function createProgram(vsSource, fsSource) {
    const vs = compileShader(gl.VERTEX_SHADER, vsSource);
    const fs = compileShader(gl.FRAGMENT_SHADER, fsSource);
    const program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error("Program link error:", gl.getProgramInfoLog(program));
      return null;
    }
    return program;
  }

  const program = createProgram(vertexShaderSource, fragmentShaderSource);
  gl.useProgram(program);

  const posBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, posBuffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
    gl.STATIC_DRAW
  );

  const aPos = gl.getAttribLocation(program, "a_pos");
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  const uniforms = {
    tex: gl.getUniformLocation(program, "u_tex"),
    res: gl.getUniformLocation(program, "u_res"),
    grid: gl.getUniformLocation(program, "u_grid"),
    leftCenter: gl.getUniformLocation(program, "u_leftCenter"),
    leftRadius: gl.getUniformLocation(program, "u_leftRadius"),
    leftAngle: gl.getUniformLocation(program, "u_leftAngle"),
    rightCenter: gl.getUniformLocation(program, "u_rightCenter"),
    rightRadius: gl.getUniformLocation(program, "u_rightRadius"),
    rightAngle: gl.getUniformLocation(program, "u_rightAngle"),
    lookPx: gl.getUniformLocation(program, "u_lookPx"),
    blink: gl.getUniformLocation(program, "u_blink"),
  };

  gl.uniform1i(uniforms.tex, 0);
  gl.uniform2f(uniforms.res, IMG_W, IMG_H);
  gl.uniform2f(uniforms.grid, PIXEL_COLS, PIXEL_ROWS);
  gl.uniform2f(uniforms.leftCenter, EYES.left.x, EYES.left.y);
  gl.uniform2f(uniforms.leftRadius, EYES.left.rx, EYES.left.ry);
  gl.uniform1f(uniforms.leftAngle, EYES.left.angle);
  gl.uniform2f(uniforms.rightCenter, EYES.right.x, EYES.right.y);
  gl.uniform2f(uniforms.rightRadius, EYES.right.rx, EYES.right.ry);
  gl.uniform1f(uniforms.rightAngle, EYES.right.angle);

  const photoTexture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, photoTexture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

  let textureReady = false;

  function uploadTexture(img) {
    try {
      gl.bindTexture(gl.TEXTURE_2D, photoTexture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      textureReady = true;
    } catch (err) {
      if (window.PHOTO_DATA_URL && img.src !== window.PHOTO_DATA_URL) {
        const fallbackImg = new Image();
        fallbackImg.onload = () => uploadTexture(fallbackImg);
        fallbackImg.src = window.PHOTO_DATA_URL;
      } else {
        console.error("Gagal memuat tekstur foto:", err);
      }
    }
  }

  const photo = new Image();
  photo.onload = () => uploadTexture(photo);
  photo.onerror = () => {
    if (window.PHOTO_DATA_URL) {
      photo.src = window.PHOTO_DATA_URL;
    }
  };
  photo.src =
    window.location.protocol === "file:" && window.PHOTO_DATA_URL
      ? window.PHOTO_DATA_URL
      : "photo.jpg";

  const pointer = {
    targetX: 0,
    targetY: 0,
    smoothX: 0,
    smoothY: 0,
    lastMoveTime: performance.now(),
  };

  let blinkAmount = 0;
  let isBlinking = false;
  let blinkStart = 0;
  let nextAutoBlink = performance.now() + 2600;
  const BLINK_DURATION = 190;

  function triggerBlink() {
    if (isBlinking) return;
    isBlinking = true;
    blinkStart = performance.now();
  }

  function updatePointerFromClient(clientX, clientY) {
    if (!isPortraitActive) return;
    const rect = stage.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const midEyeNormX = ((EYES.left.x + EYES.right.x) * 0.5) / IMG_W;
    const midEyeNormY = ((EYES.left.y + EYES.right.y) * 0.5) / IMG_H;
    const eyeScreenX = rect.left + rect.width * midEyeNormX;
    const eyeScreenY = rect.top + rect.height * midEyeNormY;

    const dx = (clientX - eyeScreenX) / (window.innerWidth * 0.36);
    const dy = (clientY - eyeScreenY) / (window.innerHeight * 0.36);

    const len = Math.hypot(dx, dy);
    if (len > 1) {
      pointer.targetX = dx / len;
      pointer.targetY = dy / len;
    } else {
      pointer.targetX = dx;
      pointer.targetY = dy;
    }
    pointer.lastMoveTime = performance.now();
  }

  window.addEventListener("pointermove", (e) => {
    updatePointerFromClient(e.clientX, e.clientY);
  });

  window.addEventListener(
    "touchstart",
    (e) => {
      if (e.touches.length > 0) {
        updatePointerFromClient(e.touches[0].clientX, e.touches[0].clientY);
      }
    },
    { passive: true }
  );

  window.addEventListener(
    "touchmove",
    (e) => {
      if (e.touches.length > 0) {
        updatePointerFromClient(e.touches[0].clientX, e.touches[0].clientY);
      }
    },
    { passive: true }
  );

  window.addEventListener("pointerleave", () => {
    pointer.targetX = 0;
    pointer.targetY = 0;
  });

  let prevTime = performance.now();

  function render(now) {
    const dt = Math.min(0.05, (now - prevTime) / 1000);
    prevTime = now;

    if (!isPortraitActive) {
      updateCoverDecor(dt, now * 0.001);
    } else {
      updateAndDrawHearts(dt, now * 0.001);

      let idleX = 0;
      let idleY = 0;
      if (now - pointer.lastMoveTime > 3500) {
        idleX = Math.sin(now * 0.0009) * 0.28 + Math.sin(now * 0.0021) * 0.12;
        idleY = Math.cos(now * 0.0011) * 0.18;
      }

      const goalX = pointer.targetX + idleX;
      const goalY = pointer.targetY + idleY;

      pointer.smoothX += (goalX - pointer.smoothX) * 0.14;
      pointer.smoothY += (goalY - pointer.smoothY) * 0.14;

      if (now >= nextAutoBlink && !isBlinking) {
        triggerBlink();
        nextAutoBlink = now + 2600 + Math.random() * 3400;
      }

      if (isBlinking) {
        const elapsed = now - blinkStart;
        if (elapsed >= BLINK_DURATION) {
          isBlinking = false;
          blinkAmount = 0;
        } else {
          const t = elapsed / BLINK_DURATION;
          blinkAmount = Math.sin(t * Math.PI);
        }
      }

      const lookPxX = pointer.smoothX * 6.5 * EYE_RANGE;
      const lookPxY = pointer.smoothY * 3.1 * EYE_RANGE;

      const breathY = Math.sin(now * 0.0018) * 2.5;
      const rotY = pointer.smoothX * 4.2;
      const rotX = -pointer.smoothY * 3.0;
      stage.style.transform = `translateY(${breathY.toFixed(2)}px) rotateX(${rotX.toFixed(
        2
      )}deg) rotateY(${rotY.toFixed(2)}deg)`;

      if (textureReady) {
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform2f(uniforms.lookPx, lookPxX, lookPxY);
        gl.uniform1f(uniforms.blink, blinkAmount);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      }
    }

    requestAnimationFrame(render);
  }

  requestAnimationFrame(render);
})();
