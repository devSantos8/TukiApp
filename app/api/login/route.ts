import { NextResponse } from "next/server";

const USERS = [
  { username: "isidora", password: "contraseña123", name: "Isidora" },
  { username: "admin", password: "[PASSWORD]", name: "Admin General" }
];

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { username, password } = body;

    const user = USERS.find(u => u.username === username && u.password === password);

    if (user) {
      await new Promise(resolve => setTimeout(resolve, 500));

      return NextResponse.json({
        success: true,
        user: { username: user.username, name: user.name }
      });
    } else {
      return NextResponse.json(
        { success: false, error: "Usuario o contraseña incorrectos" },
        { status: 401 }
      );
    }
  } catch (error) {
    return NextResponse.json(
      { success: false, error: "Error procesando la solicitud" },
      { status: 400 }
    );
  }
}
