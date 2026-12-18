"use strict";

const BASE38_ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ-.";

function base38DecodeToBytes(str) {
  const chars = str.toUpperCase().split("");
  for (const ch of chars) {
    if (BASE38_ALPHABET.indexOf(ch) < 0) throw new Error("Invalid base38 character: " + ch);
  }
  const out = [];
  let i = 0;
  while (i < chars.length) {
    const remaining = chars.length - i;
    if (remaining >= 5) {
      const value = decodeGroup(chars, i, 5);
      out.push(value & 0xff, (value >> 8) & 0xff, (value >> 16) & 0xff);
      i += 5;
    } else if (remaining === 4) {
      const value = decodeGroup(chars, i, 4);
      out.push(value & 0xff, (value >> 8) & 0xff);
      i += 4;
    } else if (remaining === 2) {
      out.push(decodeGroup(chars, i, 2) & 0xff);
      i += 2;
    } else {
      throw new Error("Invalid base38 string length");
    }
  }
  return out;

  function decodeGroup(c, offset, count) {
    let value = 0;
    for (let k = count - 1; k >= 0; k--) {
      value = value * 38 + BASE38_ALPHABET.indexOf(c[offset + k]);
    }
    // 5 chars carry 3 bytes, 4 chars 2 bytes, 2 chars 1 byte; anything larger is corrupt
    const max = count === 5 ? 0xffffff : count === 4 ? 0xffff : 0xff;
    if (value > max) throw new Error("Invalid base38 data");
    return value;
  }
}

function readField(bytes, offset, length) {
  let value = 0;
  let valueBit = 0;
  let byte = Math.floor(offset / 8);
  let bit = offset % 8;
  let remaining = length;
  while (remaining > 0) {
    const take = Math.min(remaining, 8 - bit);
    const chunk = (bytes[byte] >> bit) & ((1 << take) - 1);
    value |= chunk << valueBit;
    valueBit += take;
    remaining -= take;
    byte++;
    bit = 0;
  }
  return value;
}

function decodeQrPayload(qr) {
  const trimmed = qr.trim().toUpperCase();
  if (!trimmed.startsWith("MT:")) throw new Error("Not a Matter QR code (missing MT: prefix)");
  let body = trimmed.slice(3);
  const starIdx = body.indexOf("*");
  if (starIdx >= 0) body = body.slice(0, starIdx);
  const bytes = base38DecodeToBytes(body);
  if (bytes.length < 11) throw new Error("Payload too short");
  return {
    version: readField(bytes, 0, 3),
    vendorId: readField(bytes, 3, 16),
    productId: readField(bytes, 19, 16),
    flow: readField(bytes, 35, 2),
    discoveryCaps: readField(bytes, 37, 8),
    discriminator: readField(bytes, 45, 12),
    passcode: readField(bytes, 57, 27),
    hasTlv: bytes.length > 11,
  };
}

const VERHOEFF_D = [
  [0,1,2,3,4,5,6,7,8,9],
  [1,2,3,4,0,6,7,8,9,5],
  [2,3,4,0,1,7,8,9,5,6],
  [3,4,0,1,2,8,9,5,6,7],
  [4,0,1,2,3,9,5,6,7,8],
  [5,9,8,7,6,0,4,3,2,1],
  [6,5,9,8,7,1,0,4,3,2],
  [7,6,5,9,8,2,1,0,4,3],
  [8,7,6,5,9,3,2,1,0,4],
  [9,8,7,6,5,4,3,2,1,0],
];
const VERHOEFF_P = [
  [0,1,2,3,4,5,6,7,8,9],
  [1,5,7,6,2,8,3,0,9,4],
  [5,8,0,3,7,9,6,1,4,2],
  [8,9,1,6,0,4,3,5,2,7],
  [9,4,5,3,1,2,6,8,7,0],
  [4,2,8,6,5,7,3,9,0,1],
  [2,7,9,3,8,0,6,4,1,5],
  [7,0,4,6,9,1,3,2,5,8],
];
const VERHOEFF_INV = [0,4,3,2,1,5,6,7,8,9];

function verhoeffCheckDigit(digits) {
  let c = 0;
  const arr = String(digits).split("").map(Number);
  for (let i = 0; i < arr.length; i++) {
    c = VERHOEFF_D[c][VERHOEFF_P[(i + 1) % 8][arr[arr.length - 1 - i]]];
  }
  return VERHOEFF_INV[c];
}

function manualCodeShort(discriminator, passcode) {
  const d1 = (discriminator >> 10) & 0x3;
  const mid = ((discriminator & 0x300) << 6) | (passcode & 0x3fff);
  const tail = passcode >> 14;
  const first10 = String(d1) + String(mid).padStart(5, "0") + String(tail).padStart(4, "0");
  return first10 + verhoeffCheckDigit(first10);
}

function manualCodeLong(discriminator, passcode, vendorId, productId) {
  const d1 = ((discriminator >> 10) & 0x3) | 0x4;
  const mid = ((discriminator & 0x300) << 6) | (passcode & 0x3fff);
  const tail = passcode >> 14;
  const first20 =
    String(d1) +
    String(mid).padStart(5, "0") +
    String(tail).padStart(4, "0") +
    String(vendorId).padStart(5, "0") +
    String(productId).padStart(5, "0");
  return first20 + verhoeffCheckDigit(first20);
}

function formatManualCode(code) {
  return code.slice(0, 4) + "-" + code.slice(4, 7) + "-" + code.slice(7);
}

const FLOW_NAMES = { 0: "Standard", 1: "User-intent", 2: "Custom" };
// Matter spec "Discovery Capabilities Bitmask": bit 0 Soft-AP, 1 BLE, 2 on IP network,
// 3 Wi-Fi Public Action Frame, 4 NFC.
const CAP_NAMES = [
  [0x01, "Soft-AP"], [0x02, "BLE"], [0x04, "On-network"], [0x08, "Wi-Fi PAF"], [0x10, "NFC"],
];

// Passcodes the Matter spec forbids (trivial patterns) plus the 1..99999998 range rule.
const INVALID_PASSCODES = [0, 11111111, 22222222, 33333333, 44444444, 55555555,
  66666666, 77777777, 88888888, 99999999, 12345678, 87654321];
function isValidPasscode(p) {
  return p >= 1 && p <= 99999998 && INVALID_PASSCODES.indexOf(p) < 0;
}

function capsList(caps) {
  const out = [];
  for (const [bit, name] of CAP_NAMES) if (caps & bit) out.push(name);
  return out;
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { isValidPasscode, decodeQrPayload, manualCodeShort, manualCodeLong, verhoeffCheckDigit, capsList, formatManualCode, FLOW_NAMES, base38DecodeToBytes };
}
