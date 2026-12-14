import { NextResponse } from "next/server";
import prisma from "@/lib/prisma/prisma";
import { requireAdmin } from "@/lib/auth/apiAuth";
import { cleanTerm } from "@/lib/dictation/terms";

const MAX_BATCH = 50;

// GET /api/dictation-terms — the personal dictation dictionary (admin only)
export async function GET() {
  try {
    const auth = await requireAdmin();
    if ("error" in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const terms = await prisma.dictationTerm.findMany({
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(terms, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("Dictation terms GET error:", error);
    return NextResponse.json(
      { error: "Failed to fetch dictation terms" },
      { status: 500 }
    );
  }
}

// POST /api/dictation-terms — add one term or a batch ({ terms: [...] }).
// A "heard" form that already exists is re-pointed at the new correction,
// so the latest correction always wins.
export async function POST(request: Request) {
  try {
    const auth = await requireAdmin();
    if ("error" in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const body = await request.json();
    const rawTerms: unknown[] = Array.isArray(body?.terms) ? body.terms : [body];

    const inputs = rawTerms
      .slice(0, MAX_BATCH)
      .map((raw) => {
        const item = (raw || {}) as { heard?: unknown; correct?: unknown };
        const correct = cleanTerm(item.correct);
        const heard = cleanTerm(item.heard);
        return { correct, heard: heard && heard !== correct ? heard : null };
      })
      .filter((item) => item.correct);

    if (inputs.length === 0) {
      return NextResponse.json(
        { error: "The correct spelling is required" },
        { status: 400 }
      );
    }

    const saved = [];
    for (const { heard, correct } of inputs) {
      if (heard) {
        saved.push(
          await prisma.dictationTerm.upsert({
            where: { heard },
            update: { correct },
            create: { heard, correct },
          })
        );
        continue;
      }
      const existing = await prisma.dictationTerm.findFirst({
        where: { heard: null, correct },
      });
      saved.push(
        existing ?? (await prisma.dictationTerm.create({ data: { correct } }))
      );
    }

    return NextResponse.json(saved, { status: 201 });
  } catch (error) {
    console.error("Dictation terms POST error:", error);
    return NextResponse.json(
      { error: "Failed to save dictation term" },
      { status: 500 }
    );
  }
}
