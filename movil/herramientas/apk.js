/** Pide el APK a EAS. Uso: npm run apk | npm run apk:pruebas. Sube sólo movil/ y compartido/ (ver ../.easignore). */
const { spawnSync } = require("node:child_process");
const path = require("node:path");
const proyecto = require("../proyecto.json");

const perfil = process.argv[2] === "pruebas" ? "pruebas" : "apk";
const falta = ["cuenta", "idExpo", ...(perfil === "apk" ? ["servidor"] : [])].filter(k => !proyecto[k]);
if (falta.length) {
  console.error(`Complete en movil/proyecto.json: ${falta.join(", ")}. Los pasos están en docs/APP-MOVIL.md.`);
  process.exit(1);
}
const r = spawnSync("npx", ["--yes", "eas-cli@latest", "build", "--platform", "android", "--profile", perfil], {
  cwd: path.resolve(__dirname, ".."),
  stdio: "inherit",
  shell: true,
  env: { ...process.env, EAS_NO_VCS: "1", EAS_PROJECT_ROOT: path.resolve(__dirname, "../..") },
});
process.exit(r.status ?? 1);
