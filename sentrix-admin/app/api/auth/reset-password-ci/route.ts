import { NextResponse } from "next/server";


export async function POST() {
  return NextResponse.json(
    {
      error:
        "Solicita a un administrador que restablezca tu contrase\u00f1a desde Usuarios.",
    },
    { status: 410 },
  );
}
