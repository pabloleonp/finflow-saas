import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { parseSpreadsheetBuffer } from "@/lib/import-parser";

export async function GET() {
  const { error } = await requireApiAuth("transactions:read");
  if (error) return error;

  const batches = await prisma.importBatch.findMany({
    orderBy: { createdAt: "desc" },
    take: 15,
    include: {
      uploadedBy: {
        select: { name: true, email: true, role: true },
      },
    },
  });

  return NextResponse.json({ batches });
}

export async function POST(request: Request) {
  const { user, error } = await requireApiAuth("import:run");
  if (error) return error;

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { error: "Debes adjuntar un archivo CSV o Excel (.xlsx / .xls)." },
        { status: 400 }
      );
    }

    const lowerName = file.name.toLowerCase();
    if (
      !lowerName.endsWith(".csv") &&
      !lowerName.endsWith(".xlsx") &&
      !lowerName.endsWith(".xls")
    ) {
      return NextResponse.json(
        { error: "Formato no soportado. Usa archivos .csv, .xlsx o .xls." },
        { status: 400 }
      );
    }

    const buffer = await file.arrayBuffer();
    const { validRows, errors } = parseSpreadsheetBuffer(buffer);

    if (validRows.length === 0) {
      return NextResponse.json(
        {
          error: "No se encontraron filas válidas para importar.",
          errors,
        },
        { status: 400 }
      );
    }

    // Deduplicate against existing transactions by (reference + amount + date) when reference exists
    const existing = await prisma.transaction.findMany({
      select: { date: true, amount: true, reference: true, description: true },
    });
    const existingKeys = new Set(
      existing.map((e) =>
        `${e.date.toISOString().slice(0, 10)}|${e.amount}|${(
          e.reference || e.description
        )
          .trim()
          .toLowerCase()}`
      )
    );

    const toInsert = [];
    let skippedDuplicates = 0;

    for (const row of validRows) {
      const key = `${row.date.slice(0, 10)}|${row.amount}|${(
        row.reference || row.description
      )
        .trim()
        .toLowerCase()}`;
      if (existingKeys.has(key)) {
        skippedDuplicates++;
        continue;
      }
      existingKeys.add(key);
      toInsert.push(row);
    }

    const batch = await prisma.importBatch.create({
      data: {
        fileName: file.name,
        totalRows: validRows.length + errors.length,
        importedRows: toInsert.length,
        skippedRows: skippedDuplicates + errors.length,
        uploadedById: user.id,
      },
    });

    for (const row of toInsert) {
      await prisma.transaction.create({
        data: {
          date: new Date(`${row.date.slice(0, 10)}T12:00:00Z`),
          description: row.description,
          vendor: row.vendor,
          category: row.category,
          type: row.type,
          amount: row.amount,
          reference: row.reference ?? null,
          status: "PENDING",
          importBatchId: batch.id,
          createdById: user.id,
        },
      });
    }

    return NextResponse.json(
      {
        batch,
        importedCount: toInsert.length,
        skippedDuplicates,
        validationErrors: errors,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Import error:", err);
    return NextResponse.json(
      { error: "Error procesando el archivo importado." },
      { status: 500 }
    );
  }
}
