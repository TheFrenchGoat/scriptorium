// Rassemble les licences des composants livres avec Scriptorium.
// A relancer quand une dependance change : node scripts/generer-licences.cjs
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const root = path.join(__dirname, "..");
const packages = new Map();

function texts(dir) {
  return fs.readdirSync(dir)
    .filter((f) => /^(licen[cs]e|copying|notice|unlicense|copyright)/i.test(f) && fs.statSync(path.join(dir, f)).isFile())
    .sort()
    .map((f) => fs.readFileSync(path.join(dir, f), "utf8").replace(/\r\n/g, "\n").trim());
}

// Modules JavaScript : les dependances du logiciel, directes et indirectes.
function visit(name, from) {
  let base = from;
  while (!fs.existsSync(path.join(base, "node_modules", name, "package.json"))) {
    const parent = path.dirname(base);
    if (parent === base) return;
    base = parent;
  }
  const dir = path.join(base, "node_modules", name);
  const info = JSON.parse(fs.readFileSync(path.join(dir, "package.json"), "utf8"));
  const id = info.name + " " + info.version;
  if (packages.has(id)) return;
  packages.set(id, { license: info.license || "?", texts: texts(dir) });
  Object.keys(info.dependencies || {}).forEach((dep) => visit(dep, dir));
}
Object.keys(require(path.join(root, "package.json")).dependencies).forEach((dep) => visit(dep, root));

// Modules Rust (Windows), sans les outils de test.
const local = path.join(process.env.USERPROFILE || "", ".cargo", "bin", "cargo.exe");
const meta = JSON.parse(execFileSync(fs.existsSync(local) ? local : "cargo",
  ["metadata", "--format-version", "1", "--filter-platform", "x86_64-pc-windows-msvc", "--manifest-path", path.join(root, "src-tauri", "Cargo.toml")],
  { maxBuffer: 1 << 26 }).toString());
const nodes = new Map(meta.resolve.nodes.map((n) => [n.id, n]));
const byId = new Map(meta.packages.map((p) => [p.id, p]));
const seen = new Set();
const queue = [meta.resolve.root];
while (queue.length) {
  const id = queue.pop();
  if (seen.has(id)) continue;
  seen.add(id);
  nodes.get(id).deps.filter((d) => d.dep_kinds.some((k) => k.kind === null)).forEach((d) => queue.push(d.pkg));
  if (id === meta.resolve.root) continue;
  const p = byId.get(id);
  packages.set(p.name + " " + p.version + " (Rust)", { license: p.license || "?", texts: texts(path.dirname(p.manifest_path)) });
}

// Composants publies sans leur texte de licence : texte pris chez leur auteur.
const missing = { "alloc-stdlib": "alloc-stdlib", selectors: "selectors", "webview2-com": "webview2-com", "webview2-com-macros": "webview2-com", "webview2-com-sys": "webview2-com" };
packages.forEach((value, id) => {
  const file = missing[id.split(" ")[0]];
  if (!value.texts.length && file) value.texts = [fs.readFileSync(path.join(__dirname, "licences", file + ".txt"), "utf8").replace(/\r\n/g, "\n").trim()];
});

// Un meme texte n est ecrit qu une fois.
const names = [...packages.keys()].sort();
const blocks = new Map();
names.forEach((id) => packages.get(id).texts.forEach((t) => blocks.set(t, [...(blocks.get(t) || []), id])));
const line = "\n\n" + "=".repeat(70) + "\n";
let out = "Composants libres livres avec Scriptorium\n\n" +
  names.map((id) => id + " : " + packages.get(id).license).join("\n");
blocks.forEach((ids, text) => { out += line + ids.join(", ") + "\n" + "=".repeat(70) + "\n\n" + text; });
fs.writeFileSync(path.join(root, "src", "renderer", "public", "LICENCES-TIERCES.txt"), out + "\n", "utf8");

console.log(names.length + " composants, " + Math.round(out.length / 1024) + " Ko");
console.log("Licences : " + [...new Set(names.map((id) => packages.get(id).license))].join(" | "));
console.log("Sans texte joint : " + names.filter((id) => !packages.get(id).texts.length).join(", "));
