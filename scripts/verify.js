/* eslint-disable @typescript-eslint/no-require-imports */
const { spawnSync } = require("child_process");
const path = require("path");

const isDev = process.argv.includes("--dev");

// Use local node_modules/.bin binaries directly to avoid npx shell overhead/errors
const binDir = path.join(__dirname, "..", "node_modules", ".bin");
const tscCmd = process.platform === "win32" ? path.join(binDir, "tsc.cmd") : path.join(binDir, "tsc");
const eslintCmd = process.platform === "win32" ? path.join(binDir, "eslint.cmd") : path.join(binDir, "eslint");

console.log("\x1b[35m%s\x1b[0m", "\n🔍 Verificando estado del código (TypeScript & ESLint)...");

// 1. Run TypeScript Compiler
console.log("\x1b[36m%s\x1b[0m", "💡 Ejecutando verificación de tipos TypeScript...");
const tscResult = spawnSync(`"${tscCmd}" --noEmit`, { shell: true, stdio: "pipe", encoding: "utf-8" });
if (tscResult.stdout) process.stdout.write(tscResult.stdout);
if (tscResult.stderr) process.stderr.write(tscResult.stderr);

// 2. Run ESLint
console.log("\x1b[36m%s\x1b[0m", "💅 Ejecutando linter ESLint...");
const eslintResult = spawnSync(`"${eslintCmd}" .`, { shell: true, stdio: "pipe", encoding: "utf-8" });
if (eslintResult.stdout) process.stdout.write(eslintResult.stdout);
if (eslintResult.stderr) process.stderr.write(eslintResult.stderr);

const tscFailed = tscResult.status !== 0 || !!tscResult.error;
const eslintFailed = eslintResult.status !== 0 || !!eslintResult.error;

if (tscFailed || eslintFailed) {
  console.log("\n\x1b[31m%s\x1b[0m", "❌ Se encontraron problemas en el código.");
  if (tscFailed) {
    console.log("\x1b[33m%s\x1b[0m", "  - Error en tipos TypeScript (revisa la terminal arriba)");
    if (tscResult.error) console.log("\x1b[31m%s\x1b[0m", `    Detalle del error de ejecución: ${tscResult.error.message}`);
  }
  if (eslintFailed) {
    console.log("\x1b[33m%s\x1b[0m", "  - Error en reglas de estilo/sintaxis ESLint (revisa la terminal arriba)");
    if (eslintResult.error) console.log("\x1b[31m%s\x1b[0m", `    Detalle del error de ejecución: ${eslintResult.error.message}`);
  }

  if (!isDev) {
    console.log("\x1b[31m%s\x1b[0m", "🚨 Compilación abortada (Modo Producción). Corrige los errores antes de hacer build.");
    process.exit(1);
  } else {
    console.log("\x1b[33m%s\x1b[0m", "⚠️ Iniciando servidor dev... Corrige los errores anteriores lo antes posible.");
  }
} else {
  console.log("\n\x1b[32m%s\x1b[0m", "✅ ¡Código en orden! TypeScript y ESLint pasaron sin errores.");
}
console.log("");
