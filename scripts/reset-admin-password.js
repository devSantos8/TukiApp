/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require("fs");
const path = require("path");
const admin = require("firebase-admin");

async function main() {
  const newPassword = process.argv[2];

  if (!newPassword || newPassword.length < 6) {
    console.error("\x1b[31m%s\x1b[0m", "❌ Error: Debes ingresar una contraseña nueva de al menos 6 caracteres.");
    console.log("\nUso: node scripts/reset-admin-password.js <nueva_contraseña>");
    process.exit(1);
  }

  const serviceAccountPath = path.join(__dirname, "..", "serviceAccountKey.json");
  if (!fs.existsSync(serviceAccountPath)) {
    console.log("\x1b[33m%s\x1b[0m", "\n⚠️  No se encontró el archivo 'serviceAccountKey.json' en la raíz del proyecto.");
    process.exit(1);
  }

  try {
    console.log("🔄 Inicializando Firebase Admin SDK...");
    const serviceAccount = require(serviceAccountPath);
    
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount)
    });

    const db = admin.firestore();
    const auth = admin.auth();

    console.log("🔄 Buscando usuario administrador en Firestore...");
    const usersSnapshot = await db.collection("users").get();
    let adminUser = null;

    usersSnapshot.forEach((doc) => {
      const data = doc.data();
      const role = String(data.role || "").toLowerCase();
      const email = String(data.email || "").toLowerCase();
      const name = String(data.name || "").toLowerCase();

      // Look for a user with admin roles, or name containing "santos", or email containing "santos"
      if (
        role === "admin" ||
        role === "administrador" ||
        email.includes("santos") ||
        name.includes("santos")
      ) {
        adminUser = { uid: doc.id, email: data.email, name: data.name };
      }
    });

    if (!adminUser) {
      console.error("\x1b[31m%s\x1b[0m", "❌ No se encontró ningún usuario administrador en Firestore.");
      process.exit(1);
    }

    console.log(`👤 Usuario admin encontrado: ${adminUser.name} (${adminUser.email})`);
    console.log("🔄 Actualizando contraseña en Firebase Auth...");

    await auth.updateUser(adminUser.uid, {
      password: newPassword,
    });

    console.log("\x1b[32m%s\x1b[0m", `\n✅ ¡Contraseña actualizada con éxito para ${adminUser.email}!`);
    console.log(`Nueva contraseña: "${newPassword}"`);

  } catch (error) {
    console.error("\x1b[31m%s\x1b[0m", "❌ Error al intentar actualizar la contraseña:", error.message || error);
    process.exit(1);
  }
}

main();
