import { NextResponse } from "next/server";
import { compare } from "bcryptjs";
import { signToken } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function POST(request: Request) {
  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json({ error: "Email and password required" }, { status: 400 });
    }

    const supplier = await prisma.supplier.findUnique({ where: { email } });
    if (!supplier) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
    }

    if (!supplier.passwordHash) {
      return NextResponse.json({ error: "Account not activated. Contact admin." }, { status: 403 });
    }

    const valid = await compare(password, supplier.passwordHash);
    if (!valid) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
    }

    const token = await signToken({
      userId: supplier.id,
      email: supplier.email,
      role: "SUPPLIER",
    });

    const res = NextResponse.json({
      success: true,
      supplier: {
        id: supplier.id,
        name: supplier.name,
        company: supplier.company,
        email: supplier.email,
      },
    });

    res.headers.set(
      "Set-Cookie",
      `epc_token=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=604800`
    );
    return res;
  } catch (e) {
    console.error("Supplier login error:", e);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
