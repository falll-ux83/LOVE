/**
 * Minimal pure-JavaScript QR Code generator (Byte mode, Error Correction M, Versions 1-10).
 * Exposes window.drawQRCode(canvas, text, options)
 */
(() => {
  // [ecPerBlock, b1Count, b1Data, b2Count, b2Data]
  const VERSION_M = {
    1: [10, 1, 16, 0, 0],
    2: [16, 1, 28, 0, 0],
    3: [26, 1, 44, 0, 0],
    4: [18, 2, 32, 0, 0],
    5: [24, 2, 43, 0, 0],
    6: [16, 4, 27, 0, 0],
    7: [18, 4, 31, 0, 0],
    8: [22, 2, 38, 2, 39],
    9: [22, 3, 36, 2, 37],
    10: [26, 4, 43, 1, 44],
  };

  const ALIGN_POS = {
    1: [],
    2: [6, 18],
    3: [6, 22],
    4: [6, 26],
    5: [6, 30],
    6: [6, 34],
    7: [6, 22, 38],
    8: [6, 24, 42],
    9: [6, 26, 46],
    10: [6, 28, 50],
  };

  const GF_EXP = new Uint8Array(512);
  const GF_LOG = new Uint8Array(256);
  {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      GF_EXP[i] = x;
      GF_LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) {
      GF_EXP[i] = GF_EXP[i - 255];
    }
  }

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return GF_EXP[GF_LOG[a] + GF_LOG[b]];
  }

  function rsGeneratorPoly(degree) {
    let poly = [1];
    for (let i = 0; i < degree; i++) {
      const next = new Array(poly.length + 1).fill(0);
      const factor = GF_EXP[i];
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  }

  function rsComputeEC(data, ecCount) {
    const gen = rsGeneratorPoly(ecCount);
    const res = new Uint8Array(ecCount);
    for (let i = 0; i < data.length; i++) {
      const factor = data[i] ^ res[0];
      res.copyWithin(0, 1);
      res[ecCount - 1] = 0;
      if (factor !== 0) {
        for (let j = 0; j < ecCount; j++) {
          res[j] ^= gfMul(gen[j + 1], factor);
        }
      }
    }
    return res;
  }

  function utf8Bytes(str) {
    return new TextEncoder().encode(str);
  }

  function chooseVersion(byteLen) {
    for (let v = 1; v <= 10; v++) {
      const [, b1c, b1d, b2c, b2d] = VERSION_M[v];
      const capacityBytes = b1c * b1d + b2c * b2d;
      const ccBits = v >= 10 ? 16 : 8;
      const neededBytes = Math.ceil((4 + ccBits + byteLen * 8) / 8);
      if (neededBytes <= capacityBytes) return v;
    }
    return 10;
  }

  function buildCodewords(bytes, version) {
    const [ecLen, b1c, b1d, b2c, b2d] = VERSION_M[version];
    const totalData = b1c * b1d + b2c * b2d;
    const bits = [];

    const pushBits = (val, len) => {
      for (let i = len - 1; i >= 0; i--) {
        bits.push((val >> i) & 1);
      }
    };

    const ccBits = version >= 10 ? 16 : 8;
    const maxBytes = Math.min(bytes.length, totalData - (ccBits === 16 ? 3 : 2));
    pushBits(0b0100, 4); // Byte mode
    pushBits(maxBytes, ccBits);
    for (let i = 0; i < maxBytes; i++) {
      pushBits(bytes[i], 8);
    }

    const totalBits = totalData * 8;
    const termLen = Math.min(4, totalBits - bits.length);
    pushBits(0, termLen);
    while (bits.length % 8 !== 0) bits.push(0);

    const dataBytes = [];
    for (let i = 0; i < bits.length; i += 8) {
      let b = 0;
      for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
      dataBytes.push(b);
    }
    const pad = [0xec, 0x11];
    let p = 0;
    while (dataBytes.length < totalData) {
      dataBytes.push(pad[p % 2]);
      p++;
    }

    const dataBlocks = [];
    const ecBlocks = [];
    let offset = 0;
    for (let i = 0; i < b1c; i++) {
      const blk = dataBytes.slice(offset, offset + b1d);
      dataBlocks.push(blk);
      ecBlocks.push(rsComputeEC(blk, ecLen));
      offset += b1d;
    }
    for (let i = 0; i < b2c; i++) {
      const blk = dataBytes.slice(offset, offset + b2d);
      dataBlocks.push(blk);
      ecBlocks.push(rsComputeEC(blk, ecLen));
      offset += b2d;
    }

    const result = [];
    const maxDataLen = Math.max(b1d, b2d);
    for (let i = 0; i < maxDataLen; i++) {
      for (const blk of dataBlocks) {
        if (i < blk.length) result.push(blk[i]);
      }
    }
    for (let i = 0; i < ecLen; i++) {
      for (const blk of ecBlocks) {
        result.push(blk[i]);
      }
    }
    return result;
  }

  function makeMatrix(version, codewords) {
    const size = version * 4 + 17;
    const mod = Array.from({ length: size }, () => new Int8Array(size));
    const fixed = Array.from({ length: size }, () => new Uint8Array(size));

    const setMod = (r, c, v, isFixed = true) => {
      if (r < 0 || r >= size || c < 0 || c >= size) return;
      mod[r][c] = v ? 1 : 0;
      if (isFixed) fixed[r][c] = 1;
    };

    const drawFinder = (tr, tc) => {
      for (let r = -1; r <= 7; r++) {
        for (let c = -1; c <= 7; c++) {
          const rr = tr + r;
          const cc = tc + c;
          if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
          const inOuter = r >= 0 && r <= 6 && c >= 0 && c <= 6;
          const onBorder = r === 0 || r === 6 || c === 0 || c === 6;
          const inInner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          setMod(rr, cc, inOuter && (onBorder || inInner), true);
        }
      }
    };

    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    // Timing patterns
    for (let i = 8; i < size - 8; i++) {
      setMod(6, i, i % 2 === 0, true);
      setMod(i, 6, i % 2 === 0, true);
    }

    // Alignment patterns
    const aligns = ALIGN_POS[version];
    for (const r of aligns) {
      for (const c of aligns) {
        if (fixed[r][c]) continue;
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            const onEdge = Math.abs(dr) === 2 || Math.abs(dc) === 2;
            const center = dr === 0 && dc === 0;
            setMod(r + dr, c + dc, onEdge || center, true);
          }
        }
      }
    }

    // Dark module & reserve format/version areas
    setMod(size - 8, 8, 1, true);
    for (let i = 0; i < 9; i++) {
      if (!fixed[8][i]) fixed[8][i] = 1;
      if (!fixed[i][8]) fixed[i][8] = 1;
    }
    for (let i = 0; i < 8; i++) {
      fixed[8][size - 1 - i] = 1;
      fixed[size - 1 - i][8] = 1;
    }
    if (version >= 7) {
      for (let i = 0; i < 6; i++) {
        for (let j = 0; j < 3; j++) {
          fixed[i][size - 11 + j] = 1;
          fixed[size - 11 + j][i] = 1;
        }
      }
    }

    // Place data bits in zigzag
    let bitIdx = 0;
    const totalBits = codewords.length * 8;
    let upward = true;
    for (let col = size - 1; col > 0; col -= 2) {
      if (col === 6) col--;
      for (let step = 0; step < size; step++) {
        const r = upward ? size - 1 - step : step;
        for (let dc = 0; dc < 2; dc++) {
          const c = col - dc;
          if (!fixed[r][c]) {
            let bit = 0;
            if (bitIdx < totalBits) {
              const cw = codewords[bitIdx >> 3];
              bit = (cw >> (7 - (bitIdx & 7))) & 1;
              bitIdx++;
            }
            mod[r][c] = bit;
          }
        }
      }
      upward = !upward;
    }

    const maskFn = (m, r, c) => {
      switch (m) {
        case 0: return (r + c) % 2 === 0;
        case 1: return r % 2 === 0;
        case 2: return c % 3 === 0;
        case 3: return (r + c) % 3 === 0;
        case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
        case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
        case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
        default: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
      }
    };

    const applyFormatAndVersion = (grid, mask) => {
      // EC Level M = 00
      const fmtData = (0b00 << 3) | mask;
      let d = fmtData << 10;
      for (let i = 14; i >= 10; i--) {
        if ((d >> i) & 1) d ^= 0x537 << (i - 10);
      }
      const fmt = ((fmtData << 10) | d) ^ 0x5412;

      for (let i = 0; i <= 5; i++) grid[8][i] = (fmt >> (14 - i)) & 1;
      grid[8][7] = (fmt >> 8) & 1;
      grid[8][8] = (fmt >> 7) & 1;
      grid[7][8] = (fmt >> 6) & 1;
      for (let i = 0; i <= 5; i++) grid[5 - i][8] = (fmt >> (5 - i)) & 1;

      for (let i = 0; i < 7; i++) grid[size - 1 - i][8] = (fmt >> i) & 1;
      for (let i = 0; i < 8; i++) grid[8][size - 8 + i] = (fmt >> (7 + i)) & 1;

      if (version >= 7) {
        let vd = version << 12;
        for (let i = 17; i >= 12; i--) {
          if ((vd >> i) & 1) vd ^= 0x1f25 << (i - 12);
        }
        const vbits = (version << 12) | vd;
        for (let i = 0; i < 18; i++) {
          const bit = (vbits >> i) & 1;
          const r = Math.floor(i / 3);
          const c = size - 11 + (i % 3);
          grid[r][c] = bit;
          grid[c][r] = bit;
        }
      }
    };

    const calcPenalty = (grid) => {
      let score = 0;
      for (let r = 0; r < size; r++) {
        let run = 1;
        for (let c = 1; c < size; c++) {
          if (grid[r][c] === grid[r][c - 1]) {
            run++;
            if (run === 5) score += 3;
            else if (run > 5) score += 1;
          } else run = 1;
        }
      }
      for (let c = 0; c < size; c++) {
        let run = 1;
        for (let r = 1; r < size; r++) {
          if (grid[r][c] === grid[r - 1][c]) {
            run++;
            if (run === 5) score += 3;
            else if (run > 5) score += 1;
          } else run = 1;
        }
      }
      for (let r = 0; r < size - 1; r++) {
        for (let c = 0; c < size - 1; c++) {
          const v = grid[r][c];
          if (v === grid[r][c + 1] && v === grid[r + 1][c] && v === grid[r + 1][c + 1]) {
            score += 3;
          }
        }
      }
      return score;
    };

    let bestGrid = null;
    let bestScore = Infinity;

    for (let m = 0; m < 8; m++) {
      const candidate = mod.map((row, r) =>
        row.map((val, c) => (fixed[r][c] ? val : val ^ (maskFn(m, r, c) ? 1 : 0)))
      );
      applyFormatAndVersion(candidate, m);
      const score = calcPenalty(candidate);
      if (score < bestScore) {
        bestScore = score;
        bestGrid = candidate;
      }
    }
    return bestGrid;
  }

  window.drawQRCode = function drawQRCode(canvas, text, opts = {}) {
    const fg = opts.fg || "#4a0e2e";
    const bg = opts.bg || "#ffffff";
    const quiet = opts.quiet ?? 2;

    const bytes = utf8Bytes(text || " ");
    const version = chooseVersion(bytes.length);
    const codewords = buildCodewords(bytes, version);
    const matrix = makeMatrix(version, codewords);
    const n = matrix.length;
    const total = n + quiet * 2;

    const targetSize = opts.size || 220;
    const cell = Math.max(2, Math.floor(targetSize / total));
    const pxSize = total * cell;

    canvas.width = pxSize;
    canvas.height = pxSize;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, pxSize, pxSize);

    ctx.fillStyle = fg;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (matrix[r][c]) {
          ctx.fillRect((c + quiet) * cell, (r + quiet) * cell, cell, cell);
        }
      }
    }
  };
})();
