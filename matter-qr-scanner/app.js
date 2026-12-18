const VENDORS = {
  4447: { name: "Aqara", devices: [
    [2050, "Hub (M1/M2)"], [2051, "Hub M3"], [2052, "Hub"], [2055, "Hub M200"], [2056, "Hub M300"],
    [2065, "Hub M200 Pro"], [2068, "Hub AX200M"], [12291, "Camera Hub"], [12307, "Camera Hub G350"], [12321, "Camera Hub G520"],
    [10241, "Smart Lock U300"], [10242, "Smart Lock U200"], [20481, "Smart Lock U200 (variant)"], [10247, "Smart Lock U200 Lite"],
    [10346, "Smart Lock U200 US"], [10244, "Smart Lock U400"], [10314, "Smart Lock U600"], [10253, "Smart Lock J200"], [10245, "Smart Lock J200 Set"],
    [10254, "Smart Gate Lock U500"], [10255, "Smart Rim Lock U500"], [10256, "Smart Glass Door Lock U500"],
    [8194, "Door and Window Sensor P2"], [8195, "Motion and Light Sensor P2"], [8196, "Climate Sensor W100"],
    [8197, "Presence Multi-Sensor FP300"], [8201, "Spatial Multi-Sensor FP400"], [8203, "Multi-State Sensor P100"],
    [4098, "Smart Plug T2"], [4099, "Light Switch H2"], [4100, "Light Switch H2 (2CH)"], [4101, "Light Switch H2 (3CH)"],
    [4102, "Dimmer Switch H2"], [4103, "Light Switch H2 (variant)"], [4104, "Light Switch H2 (variant)"], [4105, "Light Switch H2 (variant)"],
    [4106, "Dimmer Switch H2 (variant)"], [4109, "Shutter Switch H2"], [4150, "Light Switch H2 (variant)"],
    [14386, "Curtain Controller C100"], [18433, "Thermostat Hub W200"], [18435, "Floor Heating Thermostat W500"],
    [18446, "Smart Thermostat W400"], [6145, "Smart Light T1"], [6146, "Smart Light"], [6147, "Smart Light"], [6148, "Smart Light"],
    [6149, "Smart Light"], [6150, "Smart Light"], [6185, "LED Downlight T2 RGB"],
  ]},
  4874: { name: "Eve", devices: [
    [77, "Door & Window"], [89, "Motion"], [87, "Weather"], [79, "Thermo"], [125, "Thermo (newer)"], [127, "Thermostat"],
    [104, "Thermo Control"], [80, "Energy"], [83, "Energy"], [84, "Energy"], [94, "Energy"], [106, "Energy"],
    [107, "Energy Outdoor"], [105, "Energy Outlet"], [85, "MotionBlinds"], [98, "MotionBlinds"], [99, "MotionBlinds"],
    [100, "MotionBlinds"], [109, "MotionBlinds"], [110, "MotionBlinds"], [111, "MotionBlinds"], [112, "MotionBlinds"],
    [113, "MotionBlinds"], [114, "MotionBlinds"], [115, "MotionBlinds"], [124, "MotionBlinds"],
    [67, "Light Switch"], [93, "Light Switch"], [121, "Dimmer Switch"], [96, "Shutter Switch"],
  ]},
  4476: { name: "IKEA", devices: [
    [32771, "DIRIGERA Hub for smart products"], [32768, "BILRESA scroll wheel"], [8193, "BILRESA scroll wheel (variant)"],
    [32769, "BILRESA dual button"], [8192, "BILRESA dual button (variant)"], [12288, "MYGGSPRAY motion sensor"], [12291, "MYGGSPRAY motion sensor (variant)"],
    [12289, "ALPSTUGA air quality monitor"], [12292, "ALPSTUGA air quality monitor (variant)"], [32773, "TIMMERFLOTTE temp/humidity sensor"],
    [32775, "MYGGBETT door/window sensor"], [12290, "MYGGBETT door/window sensor (variant)"], [32774, "KLIPPBOK water leak sensor"],
    [4096, "GRILLPLATS plug"], [4097, "TOFSMYGGA plug"], [4098, "TOFSMYGGA plug (variant)"], [20480, "LILJEBAGGE radiator thermostat"],
    [36884, "KAJPLATS E26 WS globe 1600lm"], [36882, "KAJPLATS E26 WS globe 1100lm"], [36881, "KAJPLATS E26 WS globe 450lm"],
    [36886, "KAJPLATS E26 CWS globe 1100lm"], [36865, "KAJPLATS E27 WS globe 1055lm"], [36867, "KAJPLATS E27 WS globe 1521lm"],
    [36864, "KAJPLATS E27 WS globe 470lm"], [36869, "KAJPLATS E27 CWS globe 1055lm"], [36868, "KAJPLATS E14 WS globe 806lm"],
    [36870, "KAJPLATS E14 CWS globe 806lm"], [36872, "KAJPLATS E14 WS B38 CL 470lm"], [36885, "KAJPLATS E12 WS globe 800lm"],
    [36887, "KAJPLATS E12 CWS globe 800lm"], [36889, "KAJPLATS E12 WS B38 CL 450lm"], [36866, "KAJPLATS GU10 WS 575lm"],
    [36883, "KAJPLATS GU10 WS 575lm (variant)"], [36871, "KAJPLATS GU10 CWS 575lm"], [36888, "KAJPLATS GU10 CWS 575lm (variant)"],
    [36879, "VARMBLIXT pendant lamp"], [36880, "VARMBLIXT table/wall lamp"], [36891, "DUBBELKISEL 30W"], [36893, "DUBBELKISEL 30W (variant)"],
  ]},
};
const VENDOR_NAMES = Object.fromEntries(Object.entries(VENDORS).map(([vid, v]) => [vid, v.name]));
function deviceName(vid, pid) {
  const v = VENDORS[vid];
  if (!v) return null;
  const hit = v.devices.find((entry) => entry[0] === pid);
  return hit ? hit[1] : null;
}

const LS_KEY = "matter-qr-inventory-v1";
let inventory = loadInventory();
let lastPayload = null;
let lastSeen = { payload: null, time: 0 };

const $ = (id) => document.getElementById(id);

function loadInventory() {
  try { return JSON.parse(localStorage.getItem(LS_KEY)) || []; } catch { return []; }
}
function saveInventory() {
  localStorage.setItem(LS_KEY, JSON.stringify(inventory));
}

function setStatus(msg, cls) {
  const el = $("scanStatus");
  el.textContent = msg || "";
  el.className = cls || "";
}

function parseInput(text) {
  const t = text.trim().toUpperCase();
  const digitsOnly = t.replace(/[\s-]/g, "");
  if (/^\d{11}$/.test(digitsOnly) || /^\d{21}$/.test(digitsOnly)) return parseManualCode(digitsOnly);
  const parts = t.split("*").map((s) => s.trim()).filter(Boolean);
  const payloads = parts.map((p) => decodeQrPayload(p));
  return payloads.map((p) => ({ payload: p, qr: t.includes("*") ? null : t, ...p }));
}

function parseManualCode(code) {
  const digits = code.split("").map(Number);
  let c = 0;
  for (let i = 0; i < digits.length; i++) {
    c = VERHOEFF_D[c][VERHOEFF_P[i % 8][digits[digits.length - 1 - i]]];
  }
  if (c !== 0) throw new Error("Manual code check digit (Verhoeff) is invalid");
  const d1 = digits[0];
  const vidPidPresent = (d1 >> 2) & 1;
  const shortDisc = d1 & 0x3;
  const mid = Number(code.slice(1, 6));
  const tail = Number(code.slice(6, 10));
  const disc = (shortDisc << 10) | (((mid >> 14) & 0x3) << 8);
  const passcode = ((tail << 14) | (mid & 0x3fff)) >>> 0;
  const rec = { manualOnly: true, qr: null, version: 0, vendorId: 0, productId: 0, flow: 0,
    discoveryCaps: 0, discriminator: disc, passcode, hasTlv: false };
  if (code.length === 21 && vidPidPresent) {
    rec.vendorId = Number(code.slice(10, 15));
    rec.productId = Number(code.slice(15, 20));
  }
  return [rec];
}

function showResult(rec) {
  lastPayload = rec;
  const grid = $("resultGrid");
  grid.innerHTML = "";
  const manual11 = manualCodeShort(rec.discriminator, rec.passcode);
  const manual21 = rec.vendorId ? manualCodeLong(rec.discriminator, rec.passcode, rec.vendorId, rec.productId) : null;
  const fields = [
    ["Manual pairing code (11-digit)", formatManualCode(manual11), "big codeval"],
    ["Manual pairing code (21-digit)", manual21 ? formatManualCode(manual21) : "—", "codeval"],
    ["QR payload", rec.qr || "(entered as manual code)", rec.qr ? "codeval" : ""],
    ["Discriminator", String(rec.discriminator) + (rec.manualOnly ? " (short, top 4 bits only)" : ""), ""],
    ["Setup passcode", String(rec.passcode) + (isValidPasscode(rec.passcode) ? "" : " (not a valid Matter passcode)"), "codeval"],
    ["Vendor ID", rec.vendorId ? rec.vendorId + " (0x" + rec.vendorId.toString(16).toUpperCase().padStart(4, "0") + ")" : "not present", ""],
    ["Product ID", rec.productId ? rec.productId + " (0x" + rec.productId.toString(16).toUpperCase().padStart(4, "0") + ")" : "not present", ""],
    ["Commissioning flow", (FLOW_NAMES[rec.flow] || rec.flow) + " (" + rec.flow + ")", ""],
    ["Discovery capabilities", capsList(rec.discoveryCaps).join(", ") || "none", ""],
    ["Payload version", String(rec.version), ""],
  ];
  for (const [k, v, cls] of fields) {
    const div = document.createElement("div");
    div.className = "field";
    div.innerHTML = '<div class="k"></div><div class="v ' + cls + '"></div>';
    div.querySelector(".k").textContent = k;
    div.querySelector(".v").textContent = v;
    grid.appendChild(div);
  }
  fillVendorSelect(rec.vendorId);
  fillDeviceSelect(rec.vendorId, rec.productId);
  $("inpNotes").value = "";
  $("inpName").value = "";
  $("resultSection").hidden = false;
  $("resultSection").scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function fillVendorSelect(vid) {
  const sel = $("selVendor");
  sel.innerHTML = "";
  const mk = (value, label) => { const o = document.createElement("option"); o.value = value; o.textContent = label; sel.appendChild(o); };
  mk("", "Unknown / not detected");
  for (const [v, info] of Object.entries(VENDORS)) mk(v, info.name);
  if (VENDORS[vid]) sel.value = String(vid);
  sel.onchange = () => fillDeviceSelect(Number(sel.value) || 0, lastPayload ? lastPayload.productId : 0, true);
}

function fillDeviceSelect(vid, pid, keepSelection) {
  const sel = $("selDevice");
  sel.innerHTML = "";
  const mk = (value, label) => { const o = document.createElement("option"); o.value = value; o.textContent = label; sel.appendChild(o); };
  mk("", "Unknown / not detected");
  const v = VENDORS[vid];
  if (v) {
    const sorted = [...v.devices].sort((a, b) => a[1].localeCompare(b[1]));
    for (const [p, name] of sorted) mk(String(p), name + " (PID " + p + ")");
  }
  if (vid && pid) {
    // Select by product ID: several products share a display name.
    if (!deviceName(vid, pid)) {
      mk(String(pid), "Unknown " + (VENDOR_NAMES[vid] ? VENDOR_NAMES[vid] + " " : "") + "device (PID " + pid + ")");
    }
    sel.value = String(pid);
  }
}

$("btnAdd").addEventListener("click", () => {
  if (!lastPayload) return;
  const vid = Number($("selVendor").value) || lastPayload.vendorId || 0;
  const devOpt = $("selDevice").selectedOptions[0];
  const record = {
    id: Date.now() + "-" + Math.random().toString(36).slice(2, 8),
    ts: new Date().toISOString(),
    qr: lastPayload.qr || "",
    manual11: manualCodeShort(lastPayload.discriminator, lastPayload.passcode),
    manual21: lastPayload.vendorId ? manualCodeLong(lastPayload.discriminator, lastPayload.passcode, lastPayload.vendorId, lastPayload.productId) : "",
    version: lastPayload.version, vendorId: lastPayload.vendorId, productId: lastPayload.productId,
    flow: lastPayload.flow, caps: lastPayload.discoveryCaps,
    discriminator: lastPayload.discriminator, passcode: lastPayload.passcode,
    manufacturer: VENDOR_NAMES[vid] || "",
    device: devOpt && devOpt.value ? devOpt.textContent : "",
    devicePid: devOpt && devOpt.value ? Number(devOpt.value) : 0,
    name: $("inpName").value.trim(),
    notes: $("inpNotes").value.trim(),
  };
  const dup = findDuplicate(record);
  if (dup && !confirm("This device is already in the inventory" + (dup.name ? " as \"" + dup.name + "\"" : "") +
      " (added " + new Date(dup.ts).toLocaleString() + "). Add it again anyway?")) {
    setStatus("Not added: already in the inventory.", "err");
    return;
  }
  inventory.unshift(record);
  saveInventory();
  renderInventory();
  setStatus("Added to inventory (" + inventory.length + " total).", "ok");
});

function renderInventory() {
  const tbody = $("invTable").querySelector("tbody");
  tbody.innerHTML = "";
  $("invCount").textContent = inventory.length + " device(s) stored locally";
  $("emptyNote").style.display = inventory.length ? "none" : "block";
  for (const rec of inventory) {
    const tr = document.createElement("tr");
    const td = (html, label) => { const c = document.createElement("td"); c.innerHTML = html; if (label) c.dataset.label = label; return c; };
    tr.appendChild(td(esc(new Date(rec.ts).toLocaleString()), "Scanned"));
    const ntd = document.createElement("td");
    const nin = document.createElement("input");
    nin.type = "text"; nin.value = rec.name || ""; nin.placeholder = "Name";
    nin.addEventListener("change", () => { rec.name = nin.value.trim(); saveInventory(); });
    ntd.appendChild(nin); ntd.dataset.label = "Name";
    tr.appendChild(ntd);
    const vtd = document.createElement("td");
    const vsel = document.createElement("select");
    const mk = (value, label) => { const o = document.createElement("option"); o.value = value; o.textContent = label; vsel.appendChild(o); };
    mk("", "Unknown");
    for (const [v, info] of Object.entries(VENDORS)) mk(v, info.name);
    const vidKey = Object.keys(VENDORS).find((k) => VENDORS[k].name === rec.manufacturer);
    vsel.value = vidKey || "";
    vsel.addEventListener("change", () => {
      rec.manufacturer = VENDORS[vsel.value] ? VENDORS[vsel.value].name : "";
      const dsel = tr.querySelectorAll("select")[1];
      rebuildDeviceCell(rec, dsel);
      saveInventory();
    });
    vtd.appendChild(vsel);
    vtd.dataset.label = "Manufacturer";
    tr.appendChild(vtd);
    const dtd = document.createElement("td");
    const dsel = document.createElement("select");
    rebuildDeviceCell(rec, dsel);
    dsel.addEventListener("change", () => {
      const o = dsel.selectedOptions[0];
      rec.device = o && o.value ? o.textContent : "";
      rec.devicePid = o && o.value && o.value !== "custom" ? Number(o.value) : 0;
      saveInventory();
    });
    dtd.appendChild(dsel);
    dtd.dataset.label = "Device";
    tr.appendChild(dtd);
    tr.appendChild(td('<span class="mono codeval">' + esc(formatManualCode(rec.manual11)) + "</span>", "Manual code (11-digit)"));
    tr.appendChild(td('<span class="mono' + (rec.qr ? " codeval" : "") + '">' + esc(rec.qr || "—") + "</span>", "QR payload"));
    tr.appendChild(td(String(rec.discriminator), "Discriminator"));
    tr.appendChild(td('<span class="mono codeval">' + esc(String(rec.passcode)) + "</span>", "Passcode"));
    tr.appendChild(td(rec.vendorId + " / " + rec.productId, "VID / PID"));
    tr.appendChild(td(esc(rec.notes || ""), "Notes"));
    const del = document.createElement("button");
    del.className = "danger"; del.textContent = "Delete";
    del.addEventListener("click", () => { inventory = inventory.filter((r) => r.id !== rec.id); saveInventory(); renderInventory(); });
    const std = document.createElement("td"); std.appendChild(del); std.dataset.label = "Actions";
    tr.appendChild(std);
    tbody.appendChild(tr);
  }
}

function rebuildDeviceCell(rec, dsel) {
  dsel.innerHTML = "";
  const mk = (value, label, selected) => { const o = document.createElement("option"); o.value = value; o.textContent = label; if (selected) o.selected = true; dsel.appendChild(o); };
  const device = rec.device === "Unknown / not detected" ? "" : (rec.device || "");
  mk("", "Unknown", !device);
  // Older records have no devicePid: recover it from the "(PID n)" label.
  const m = /\(PID (\d+)\)$/.exec(device);
  const pid = rec.devicePid || (m ? Number(m[1]) : 0);
  const vidKey = Object.keys(VENDORS).find((k) => VENDORS[k].name === rec.manufacturer);
  if (vidKey) {
    const v = VENDORS[vidKey];
    for (const [p, name] of [...v.devices].sort((a, b) => a[1].localeCompare(b[1]))) {
      mk(String(p), name + " (PID " + p + ")", device && p === pid);
    }
  }
  if (device && !dsel.querySelector("option[selected]")) mk("custom", device, true);
}

function esc(s) { return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }

function csvCell(v) {
  const s = String(v == null ? "" : v);
  return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

$("btnExport").addEventListener("click", () => {
  const header = ["scanned_at", "name", "manufacturer", "device", "manual_code_11", "manual_code_21", "qr_payload",
    "version", "vendor_id", "vendor_id_hex", "product_id", "product_id_hex", "commissioning_flow",
    "discovery_capabilities", "discriminator", "passcode", "notes"];
  const lines = [header.join(",")];
  for (const r of inventory) {
    lines.push([
      r.ts, r.name || "", r.manufacturer, r.device === "Unknown / not detected" ? "" : r.device, r.manual11, r.manual21, r.qr, r.version, r.vendorId,
      r.vendorId ? "0x" + r.vendorId.toString(16).toUpperCase().padStart(4, "0") : "",
      r.productId, r.productId ? "0x" + r.productId.toString(16).toUpperCase().padStart(4, "0") : "",
      r.flow, r.caps, r.discriminator, r.passcode, r.notes,
    ].map(csvCell).join(","));
  }
  const blob = new Blob(["﻿" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  const d = new Date();
  a.href = URL.createObjectURL(blob);
  a.download = "matter-devices-" + d.toISOString().slice(0, 10) + ".csv";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  setStatus("Exported " + inventory.length + " record(s) to CSV.", "ok");
});

$("btnClear").addEventListener("click", () => {
  if (!inventory.length || !confirm("Delete all " + inventory.length + " stored records?")) return;
  inventory = [];
  saveInventory();
  renderInventory();
});

$("chkMask").addEventListener("change", () => {
  document.body.classList.toggle("hidden-codes", $("chkMask").checked);
});

$("btnDecodeText").addEventListener("click", () => {
  const text = $("manualInput").value;
  if (!text.trim()) { setStatus("Enter a QR payload or manual code first.", "err"); return; }
  try {
    const recs = parseInput(text);
    // A typed manual pairing code is not a QR payload, so don't store it as one.
    showResult({ ...recs[0], qr: recs[0].manualOnly ? null : (recs[0].qr || text.trim().toUpperCase()) });
    setStatus(recs.length > 1 ? "Concatenated code: decoded first of " + recs.length + " payloads." : "Decoded.", "ok");
  } catch (e) {
    setStatus("Could not decode: " + e.message, "err");
  }
});

let stream = null, scanning = false, rafId = null, scanCanvas = null, scanCtx = null;
$("btnStartCam").addEventListener("click", async () => {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    setStatus("Camera API not available here. Use image upload or paste the QR text instead (camera needs a secure context: localhost or file://).", "err");
    return;
  }
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "environment", width: { ideal: 1920 }, height: { ideal: 1080 } },
      audio: false,
    });
    const video = $("video");
    video.srcObject = stream;
    video.style.display = "block";
    await video.play();
    const track = stream.getVideoTracks()[0];
    const caps = track && track.getCapabilities ? track.getCapabilities() : {};
    if (caps.focusMode && caps.focusMode.includes("continuous")) {
      try { await track.applyConstraints({ advanced: [{ focusMode: "continuous" }] }); } catch {}
    }
    video.onclick = (e) => focusAt(video, track, caps, e.clientX, e.clientY);
    $("zoomRow").hidden = false;
    scanning = true;
    $("btnStartCam").disabled = true;
    $("btnStopCam").disabled = false;
    setStatus("Scanning… tap the preview to focus, use zoom for small QR codes.", "ok");
    tick();
  } catch (e) {
    setStatus("Camera error: " + e.message, "err");
  }
});

async function focusAt(video, track, caps, clientX, clientY) {
  if (!track || !track.applyConstraints) return;
  const rect = video.getBoundingClientRect();
  const x = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
  const y = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));
  // Focus once on the tapped point. ("manual" mode would lock focus at its current distance.)
  const advanced = [];
  if (caps.pointOfInterest) advanced.push({ pointOfInterest: { x, y } });
  if (caps.focusMode && caps.focusMode.includes("single-shot")) advanced.push({ focusMode: "single-shot" });
  else if (caps.focusMode && caps.focusMode.includes("continuous")) advanced.push({ focusMode: "continuous" });
  if (advanced.length) {
    try { await track.applyConstraints({ advanced }); } catch {}
  }
}

$("zoom").addEventListener("input", () => { $("zoomVal").textContent = $("zoom").value + "x"; });
$("btnStopCam").addEventListener("click", stopCamera);
function stopCamera() {
  scanning = false;
  if (rafId) cancelAnimationFrame(rafId);
  if (stream) stream.getTracks().forEach((t) => t.stop());
  stream = null;
  $("video").style.display = "none";
  $("zoomRow").hidden = true;
  $("btnStartCam").disabled = false;
  $("btnStopCam").disabled = true;
}

function tick() {
  if (!scanning) return;
  rafId = requestAnimationFrame(() => setTimeout(tick, 120));
  const video = $("video");
  if (video.readyState < 2) return;
  const zoom = parseFloat($("zoom").value) || 1;
  const vw = video.videoWidth, vh = video.videoHeight;
  const cw = vw / zoom, ch = vh / zoom;
  const sx = (vw - cw) / 2, sy = (vh - ch) / 2;
  const scale = Math.min(1, 1280 / cw);
  const w = Math.max(1, Math.round(cw * scale));
  const h = Math.max(1, Math.round(ch * scale));
  if (!scanCanvas) {
    scanCanvas = document.createElement("canvas");
    scanCtx = scanCanvas.getContext("2d", { willReadFrequently: true });
  }
  const canvas = scanCanvas, ctx = scanCtx;
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  ctx.drawImage(video, sx, sy, cw, ch, 0, 0, w, h);
  const img = ctx.getImageData(0, 0, w, h);
  const res = jsQR(img.data, w, h);
  if (res && res.data) {
    const now = Date.now();
    // Ignore the code already shown, so a code left in view doesn't wipe the notes
    // and device choice being edited for it.
    const alreadyShown = lastPayload && lastPayload.qr === res.data && !$("resultSection").hidden;
    if (!alreadyShown && (lastSeen.payload !== res.data || now - lastSeen.time > 3000)) {
      lastSeen = { payload: res.data, time: now };
      try {
        const recs = parseInput(res.data);
        stopCamera();
        showResult({ ...recs[0], qr: res.data });
        setStatus("QR code captured. Camera stopped; press Start camera for the next device.", "ok");
      } catch (e) {
        setStatus("Found a QR code but it is not a Matter payload: " + e.message, "err");
      }
    }
  }
}

$("fileInput").addEventListener("change", (ev) => {
  const file = ev.target.files[0];
  if (!file) return;
  const img = new Image();
  const url = URL.createObjectURL(file);
  img.onload = () => {
    const canvas = document.createElement("canvas");
    const maxDim = 1280;
    const s = Math.min(1, maxDim / Math.max(img.width, img.height));
    canvas.width = Math.round(img.width * s);
    canvas.height = Math.round(img.height * s);
    const ctx = canvas.getContext("2d");
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const res = jsQR(data.data, canvas.width, canvas.height);
    URL.revokeObjectURL(url);
    if (res && res.data) {
      try {
        const recs = parseInput(res.data);
        showResult({ ...recs[0], qr: res.data });
        setStatus("QR code read from image.", "ok");
      } catch (e) {
        setStatus("Image contains a QR code but not a Matter payload: " + e.message, "err");
      }
    } else {
      setStatus("No QR code found in the image.", "err");
    }
    ev.target.value = "";
  };
  img.onerror = () => { URL.revokeObjectURL(url); setStatus("Could not load the image.", "err"); };
  img.src = url;
});

// Same device = same passcode and discriminator, and no conflicting vendor/product ID.
function findDuplicate(rec) {
  return inventory.find((r) => r.passcode === rec.passcode &&
    (r.discriminator >> 8) === (rec.discriminator >> 8) &&
    (!r.vendorId || !rec.vendorId || r.vendorId === rec.vendorId) &&
    (!r.productId || !rec.productId || r.productId === rec.productId));
}

function parseCsv(text) {
  const rows = [];
  let row = [], cell = "", inQuotes = false;
  text = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') inQuotes = false;
      else cell += ch;
    } else if (ch === '"') inQuotes = true;
    else if (ch === ",") { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); rows.push(row); row = []; cell = "";
    } else cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

$("importInput").addEventListener("change", (ev) => {
  const file = ev.target.files[0];
  ev.target.value = "";
  if (!file) return;
  file.text().then((text) => {
    const rows = parseCsv(text);
    if (!rows.length) throw new Error("the file is empty");
    const head = rows[0].map((h) => h.trim().toLowerCase());
    const col = (name) => head.indexOf(name);
    if (col("passcode") < 0 || col("discriminator") < 0) throw new Error("not a CSV exported by this app (no passcode/discriminator columns)");
    const get = (r, name) => (col(name) >= 0 && r[col(name)] != null ? r[col(name)].trim() : "");
    const num = (v) => (v === "" || isNaN(Number(v)) ? 0 : Number(v));
    let added = 0, skipped = 0, bad = 0;
    for (const r of rows.slice(1)) {
      const passcode = num(get(r, "passcode"));
      const discriminator = num(get(r, "discriminator"));
      if (!passcode || discriminator > 0xfff) { bad++; continue; }
      const vendorId = num(get(r, "vendor_id")), productId = num(get(r, "product_id"));
      const device = get(r, "device");
      const m = /\(PID (\d+)\)$/.exec(device);
      const rec = {
        id: Date.now() + "-" + Math.random().toString(36).slice(2, 8),
        ts: get(r, "scanned_at") && !isNaN(Date.parse(get(r, "scanned_at"))) ? get(r, "scanned_at") : new Date().toISOString(),
        qr: get(r, "qr_payload"),
        manual11: manualCodeShort(discriminator, passcode),
        manual21: vendorId ? manualCodeLong(discriminator, passcode, vendorId, productId) : "",
        version: num(get(r, "version")), vendorId, productId,
        flow: num(get(r, "commissioning_flow")), caps: num(get(r, "discovery_capabilities")),
        discriminator, passcode,
        manufacturer: get(r, "manufacturer") || VENDOR_NAMES[vendorId] || "",
        device, devicePid: m ? Number(m[1]) : 0,
        name: get(r, "name"), notes: get(r, "notes"),
      };
      if (findDuplicate(rec)) { skipped++; continue; }
      inventory.push(rec);
      added++;
    }
    inventory.sort((a, b) => (a.ts < b.ts ? 1 : a.ts > b.ts ? -1 : 0));
    saveInventory();
    renderInventory();
    setStatus("Imported " + added + " device(s)" + (skipped ? ", skipped " + skipped + " already present" : "") +
      (bad ? ", ignored " + bad + " invalid row(s)" : "") + ".", added || skipped ? "ok" : "err");
  }).catch((e) => setStatus("Could not import: " + e.message, "err"));
});

renderInventory();
