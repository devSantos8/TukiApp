/* eslint-disable @typescript-eslint/no-require-imports */
const assert = require("assert");

function sanitizeProductData(productData) {
  const cleanData = { ...productData };
  if (cleanData.sku === undefined) {
    delete cleanData.sku;
  }
  return cleanData;
}

console.log("🧪 Ejecutando pruebas unitarias de sanitización de productos...");

// Test Case 1: SKU is undefined
const case1 = { name: "Leche Entera", sku: undefined, category: "Lácteos" };
const res1 = sanitizeProductData(case1);
assert.strictEqual(res1.sku, undefined);
assert.ok(!("sku" in res1), "El campo SKU indefinido debería ser eliminado");
console.log("✅ Caso 1 pasado: SKU indefinido eliminado correctamente.");

// Test Case 2: SKU is a valid string
const case2 = { name: "Coca Cola", sku: "123456", category: "Bebidas" };
const res2 = sanitizeProductData(case2);
assert.strictEqual(res2.sku, "123456");
assert.ok("sku" in res2, "El campo SKU válido debería conservarse");
console.log("✅ Caso 2 pasado: SKU válido conservado correctamente.");

// Test Case 3: SKU is an empty string
const case3 = { name: "Pan", sku: "", category: "Otros" };
const res3 = sanitizeProductData(case3);
assert.strictEqual(res3.sku, "");
assert.ok("sku" in res3, "El campo SKU vacío debería conservarse");
console.log("✅ Caso 3 pasado: SKU vacío conservado correctamente.");

console.log("🎉 ¡Todas las pruebas locales pasaron con éxito!");
