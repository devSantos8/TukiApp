/* eslint-disable @typescript-eslint/no-require-imports */

const { spawnSync } = require("child_process");

const isDev = process.argv.includes("--dev");
const cmd = process.platform === "win32" ? "npx.cmd" : "npx";

console.log("\x1b[35m%s\x1b[0m", "\n🔍 Verificando estado del código (TypeScript & ESLint)...");

// 1. Run TypeScript Compiler
console.log("\x1b[36m%s\x1b[0m", "💡 Ejecutando verificación de tipos TypeScript...");
const tscResult = spawnSync(cmd, ["tsc", "--noEmit"], { stdio: "inherit" });

// 2. Run ESLint
console.log("\x1b[36m%s\x1b[0m", "💅 Ejecutando linter ESLint...");
const eslintResult = spawnSync(cmd, ["eslint", "."], { stdio: "inherit" });

const tscFailed = tscResult.status !== 0;
const eslintFailed = eslintResult.status !== 0;

if (tscFailed || eslintFailed) {
  console.log("\n\x1b[31m%s\x1b[0m", "❌ Se encontraron problemas en el código.");
  if (tscFailed) console.log("\x1b[33m%s\x1b[0m", "  - Error en tipos TypeScript (revisa la terminal arriba)");
  if (eslintFailed) console.log("\x1b[33m%s\x1b[0m", "  - Error en reglas de estilo/sintaxis ESLint (revisa la terminal arriba)");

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
