import { NextResponse } from "next/server";

// Public reset-to-CI did not verify ownership. Recovery is administrative.
export async function POST() {
  return NextResponse.json(
    {
      error:
        "Solicita a un administrador que restablezca tu contrase\u00f1a desde Usuarios.",
    },
    { status: 410 },
  );
}
