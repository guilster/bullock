const fs = require("fs");
const path = require("path");
const dir = __dirname;
const template = fs.readFileSync(path.join(dir, "src-template.html"), "utf8");
const jsqr = fs.readFileSync(path.join(dir, "vendor", "jsqr.min.js"), "utf8");
const core = fs.readFileSync(path.join(dir, "matter-core.js"), "utf8");
const app = fs.readFileSync(path.join(dir, "app.js"), "utf8");
const out = template
  .replace("/*__JSQR__*/", () => jsqr)
  .replace("/*__CORE__*/", () => core)
  .replace("/*__APP__*/", () => app);
if (out.includes("__JSQR__") || out.includes("__CORE__") || out.includes("__APP__")) {
  throw new Error("placeholder replacement failed");
}
fs.writeFileSync(path.join(dir, "index.html"), out);
console.log("built index.html:", out.length, "bytes");
