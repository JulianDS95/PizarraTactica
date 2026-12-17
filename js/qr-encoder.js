// Compact Reed-Solomon QR Code Matrix Encoder (Byte mode, Versions 1..10, ECC Low)
// Generates exact scannable QR matrices for URLs and short club codes with zero external dependencies.

const QR_VERSION_CAPACITY_L = [0, 17, 32, 53, 78, 106, 134, 154, 192, 230, 271];
const QR_EC_CODEWORDS_L = [0, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18];
const QR_NUM_BLOCKS_L = [0, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4];
const QR_ALIGNMENT_POSITIONS = [
  [],
  [],
  [6, 18],
  [6, 22],
  [6, 26],
  [6, 30],
  [6, 34],
  [6, 22, 38],
  [6, 24, 42],
  [6, 26, 46],
  [6, 28, 50]
];

function gfMultiply(x, y) {
  let z = 0;
  for (let i = 7; i >= 0; i--) {
    z = (z << 1) ^ ((z >>> 7) * 0x11d);
    if (((y >>> i) & 1) !== 0) {
      z ^= x;
    }
  }
  return z;
}

function rsComputeDivisor(degree) {
  const result = new Uint8Array(degree);
  result[degree - 1] = 1;
  let root = 1;
  for (let i = 0; i < degree; i++) {
    for (let j = 0; j < result.length; j++) {
      result[j] = gfMultiply(result[j], root);
      if (j + 1 < result.length) {
        result[j] ^= result[j + 1];
      }
    }
    root = gfMultiply(root, 0x02);
  }
  return result;
}

function rsComputeRemainder(data, divisor) {
  const result = new Uint8Array(divisor.length);
  for (let i = 0; i < data.length; i++) {
    const factor = data[i] ^ result[0];
    result.copyWithin(0, 1);
    result[result.length - 1] = 0;
    for (let j = 0; j < divisor.length; j++) {
      result[j] ^= gfMultiply(divisor[j], factor);
    }
  }
  return result;
}

function getNumRawDataModules(ver) {
  let result = (16 * ver + 128) * ver + 64;
  if (ver >= 2) {
    const numAlign = Math.floor(ver / 7) + 2;
    result -= (25 * numAlign - 10) * numAlign - 55;
    if (ver >= 7) {
      result -= 36;
    }
  }
  return result;
}

function addEccAndInterleave(data, ver) {
  const numBlocks = QR_NUM_BLOCKS_L[ver];
  const blockEccLen = QR_EC_CODEWORDS_L[ver];
  const rawCodewords = Math.floor(getNumRawDataModules(ver) / 8);
  const numShortBlocks = numBlocks - (rawCodewords % numBlocks);
  const shortBlockLen = Math.floor(rawCodewords / numBlocks);

  const blocks = [];
  const rsDiv = rsComputeDivisor(blockEccLen);
  let k = 0;
  for (let i = 0; i < numBlocks; i++) {
    const datLen = shortBlockLen - blockEccLen + (i < numShortBlocks ? 0 : 1);
    const dat = data.slice(k, k + datLen);
    k += datLen;
    const ecc = rsComputeRemainder(dat, rsDiv);
    const fullBlock = new Uint8Array(dat.length + ecc.length + (i < numShortBlocks ? 1 : 0));
    fullBlock.set(dat, 0);
    fullBlock.set(ecc, dat.length + (i < numShortBlocks ? 1 : 0));
    blocks.push({ dat, ecc, shortPad: i < numShortBlocks });
  }

  const result = [];
  const maxDatLen = Math.max(...blocks.map((b) => b.dat.length));
  for (let i = 0; i < maxDatLen; i++) {
    for (let j = 0; j < blocks.length; j++) {
      if (i < blocks[j].dat.length) {
        result.push(blocks[j].dat[i]);
      }
    }
  }
  for (let i = 0; i < blockEccLen; i++) {
    for (let j = 0; j < blocks.length; j++) {
      result.push(blocks[j].ecc[i]);
    }
  }
  return new Uint8Array(result);
}

function createMatrix(size) {
  return Array.from({ length: size }, () => new Uint8Array(size));
}

function setFunctionModule(modules, isFunction, x, y, isDark) {
  modules[y][x] = isDark ? 1 : 0;
  isFunction[y][x] = 1;
}

function drawFinderPattern(modules, isFunction, size, cx, cy) {
  for (let dy = -4; dy <= 4; dy++) {
    for (let dx = -4; dx <= 4; dx++) {
      const x = cx + dx;
      const y = cy + dy;
      if (x >= 0 && x < size && y >= 0 && y < size) {
        const dist = Math.max(Math.abs(dx), Math.abs(dy));
        setFunctionModule(modules, isFunction, x, y, dist !== 2 && dist !== 4);
      }
    }
  }
}

function drawAlignmentPattern(modules, isFunction, cx, cy) {
  for (let dy = -2; dy <= 2; dy++) {
    for (let dx = -2; dx <= 2; dx++) {
      const dist = Math.max(Math.abs(dx), Math.abs(dy));
      setFunctionModule(modules, isFunction, cx + dx, cy + dy, dist !== 1);
    }
  }
}

function drawFormatBits(modules, isFunction, size, mask) {
  const data = (1 << 3) | mask; // ECC Low = 01
  let rem = data;
  for (let i = 0; i < 10; i++) {
    rem = (rem << 1) ^ (((rem >>> 9) & 1) * 0x537);
  }
  const bits = ((data << 10) | rem) ^ 0x5412;

  for (let i = 0; i <= 5; i++) setFunctionModule(modules, isFunction, 8, i, ((bits >>> i) & 1) !== 0);
  setFunctionModule(modules, isFunction, 8, 7, ((bits >>> 6) & 1) !== 0);
  setFunctionModule(modules, isFunction, 8, 8, ((bits >>> 7) & 1) !== 0);
  setFunctionModule(modules, isFunction, 7, 8, ((bits >>> 8) & 1) !== 0);
  for (let i = 9; i < 15; i++) setFunctionModule(modules, isFunction, 14 - i, 8, ((bits >>> i) & 1) !== 0);

  for (let i = 0; i < 8; i++) setFunctionModule(modules, isFunction, size - 1 - i, 8, ((bits >>> i) & 1) !== 0);
  for (let i = 8; i < 15; i++) setFunctionModule(modules, isFunction, 8, size - 15 + i, ((bits >>> i) & 1) !== 0);
  setFunctionModule(modules, isFunction, 8, size - 8, true);
}

function drawVersionBits(modules, isFunction, size, ver) {
  if (ver < 7) return;
  let rem = ver;
  for (let i = 0; i < 12; i++) {
    rem = (rem << 1) ^ (((rem >>> 11) & 1) * 0x1f25);
  }
  const bits = (ver << 12) | rem;
  for (let i = 0; i < 18; i++) {
    const bit = ((bits >>> i) & 1) !== 0;
    const a = size - 11 + (i % 3);
    const b = Math.floor(i / 3);
    setFunctionModule(modules, isFunction, a, b, bit);
    setFunctionModule(modules, isFunction, b, a, bit);
  }
}

function applyMask(modules, isFunction, size, mask) {
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (isFunction[y][x]) continue;
      let invert = false;
      switch (mask) {
        case 0: invert = (x + y) % 2 === 0; break;
        case 1: invert = y % 2 === 0; break;
        case 2: invert = x % 3 === 0; break;
        case 3: invert = (x + y) % 3 === 0; break;
        case 4: invert = (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0; break;
        case 5: invert = ((x * y) % 2) + ((x * y) % 3) === 0; break;
        case 6: invert = (((x * y) % 2) + ((x * y) % 3)) % 2 === 0; break;
        case 7: invert = (((x + y) % 2) + ((x * y) % 3)) % 2 === 0; break;
      }
      if (invert) modules[y][x] ^= 1;
    }
  }
}

function getPenaltyScore(modules, size) {
  let result = 0;
  for (let y = 0; y < size; y++) {
    let runColor = 0;
    let runX = 0;
    for (let x = 0; x < size; x++) {
      if (modules[y][x] === runColor) {
        runX++;
        if (runX === 5) result += 3;
        else if (runX > 5) result += 1;
      } else {
        runColor = modules[y][x];
        runX = 1;
      }
    }
  }
  for (let x = 0; x < size; x++) {
    let runColor = 0;
    let runY = 0;
    for (let y = 0; y < size; y++) {
      if (modules[y][x] === runColor) {
        runY++;
        if (runY === 5) result += 3;
        else if (runY > 5) result += 1;
      } else {
        runColor = modules[y][x];
        runY = 1;
      }
    }
  }
  for (let y = 0; y < size - 1; y++) {
    for (let x = 0; x < size - 1; x++) {
      const c = modules[y][x];
      if (c === modules[y][x + 1] && c === modules[y + 1][x] && c === modules[y + 1][x + 1]) {
        result += 3;
      }
    }
  }
  return result;
}

export function encodeQrMatrix(text) {
  const bytes = new TextEncoder().encode(String(text || ''));
  let ver = 1;
  while (ver <= 10 && bytes.length > QR_VERSION_CAPACITY_L[ver]) {
    ver++;
  }
  if (ver > 10) {
    throw new Error('QR payload too long');
  }

  const rawCodewords = Math.floor(getNumRawDataModules(ver) / 8);
  const dataCapacityBits = (rawCodewords - QR_EC_CODEWORDS_L[ver] * QR_NUM_BLOCKS_L[ver]) * 8;
  const bitBuf = [];

  function appendBits(val, len) {
    for (let i = len - 1; i >= 0; i--) {
      bitBuf.push((val >>> i) & 1);
    }
  }

  appendBits(0x4, 4); // Byte mode
  appendBits(bytes.length, ver <= 9 ? 8 : 16);
  for (let i = 0; i < bytes.length; i++) {
    appendBits(bytes[i], 8);
  }
  appendBits(0, Math.min(4, dataCapacityBits - bitBuf.length));
  while (bitBuf.length % 8 !== 0) bitBuf.push(0);
  for (let padByte = 0xec; bitBuf.length < dataCapacityBits; padByte ^= 0xec ^ 0x11) {
    appendBits(padByte, 8);
  }

  const dataBytes = new Uint8Array(bitBuf.length / 8);
  for (let i = 0; i < bitBuf.length; i++) {
    dataBytes[i >>> 3] |= bitBuf[i] << (7 - (i & 7));
  }

  const allCodewords = addEccAndInterleave(dataBytes, ver);
  const size = ver * 4 + 17;
  const modules = createMatrix(size);
  const isFunction = createMatrix(size);

  // Timing patterns
  for (let i = 0; i < size; i++) {
    setFunctionModule(modules, isFunction, 6, i, i % 2 === 0);
    setFunctionModule(modules, isFunction, i, 6, i % 2 === 0);
  }

  // Finder patterns
  drawFinderPattern(modules, isFunction, size, 3, 3);
  drawFinderPattern(modules, isFunction, size, size - 4, 3);
  drawFinderPattern(modules, isFunction, size, 3, size - 4);

  // Alignment patterns
  const alignPos = QR_ALIGNMENT_POSITIONS[ver];
  for (let i = 0; i < alignPos.length; i++) {
    for (let j = 0; j < alignPos.length; j++) {
      if ((i === 0 && j === 0) || (i === 0 && j === alignPos.length - 1) || (i === alignPos.length - 1 && j === 0)) {
        continue;
      }
      drawAlignmentPattern(modules, isFunction, alignPos[i], alignPos[j]);
    }
  }

  drawFormatBits(modules, isFunction, size, 0);
  drawVersionBits(modules, isFunction, size, ver);

  // Place codewords
  let bitIdx = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert++) {
      for (let j = 0; j < 2; j++) {
        const x = right - j;
        const upward = ((right + 1) & 2) === 0;
        const y = upward ? size - 1 - vert : vert;
        if (!isFunction[y][x] && bitIdx < allCodewords.length * 8) {
          modules[y][x] = ((allCodewords[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1);
          bitIdx++;
        }
      }
    }
  }

  // Choose lowest penalty mask
  let bestMask = 0;
  let minPenalty = Infinity;
  for (let m = 0; m < 8; m++) {
    applyMask(modules, isFunction, size, m);
    drawFormatBits(modules, isFunction, size, m);
    const penalty = getPenaltyScore(modules, size);
    if (penalty < minPenalty) {
      minPenalty = penalty;
      bestMask = m;
    }
    applyMask(modules, isFunction, size, m);
  }

  applyMask(modules, isFunction, size, bestMask);
  drawFormatBits(modules, isFunction, size, bestMask);

  return { size, modules };
}

export function renderQrToCanvas(canvasEl, text, pixelSize = 220) {
  if (!canvasEl) return false;
  try {
    const { size, modules } = encodeQrMatrix(text);
    const quiet = 3;
    const total = size + quiet * 2;
    const scale = Math.max(2, Math.floor(pixelSize / total));
    const dim = total * scale;
    canvasEl.width = dim;
    canvasEl.height = dim;
    const ctx = canvasEl.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, dim, dim);
    ctx.fillStyle = '#0B1220';
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if (modules[y][x]) {
          ctx.fillRect((x + quiet) * scale, (y + quiet) * scale, scale, scale);
        }
      }
    }
    return true;
  } catch (err) {
    return false;
  }
}
