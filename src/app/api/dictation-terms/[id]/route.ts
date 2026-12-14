import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma/prisma";
import { requireAdmin } from "@/lib/auth/apiAuth";
import { cleanTerm } from "@/lib/dictation/terms";

// PATCH /api/dictation-terms/[id] — edit a term (admin only)
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAdmin();
    if ("error" in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const { id } = await params;
    const body = await request.json();

    const correct = cleanTerm(body.correct);
    if (!correct) {
      return NextResponse.json(
        { error: "The correct spelling is required" },
        { status: 400 }
      );
    }
    const heard = cleanTerm(body.heard);

    const term = await prisma.dictationTerm.update({
      where: { id },
      data: { correct, heard: heard && heard !== correct ? heard : null },
    });
    return NextResponse.json(term);
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        { error: "DUPLICATE_HEARD" },
        { status: 409 }
      );
    }
    console.error("Dictation term PATCH error:", error);
    return NextResponse.json(
      { error: "Failed to update dictation term" },
      { status: 500 }
    );
  }
}

// DELETE /api/dictation-terms/[id] — remove a term (admin only)
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAdmin();
    if ("error" in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const { id } = await params;
    await prisma.dictationTerm.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Dictation term DELETE error:", error);
    return NextResponse.json(
      { error: "Failed to delete dictation term" },
      { status: 500 }
    );
  }
}
