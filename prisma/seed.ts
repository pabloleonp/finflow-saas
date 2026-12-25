import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding FinFlow SaaS database...");

  // Clear existing data in safe order
  await prisma.bankStatement.deleteMany();
  await prisma.transaction.deleteMany();
  await prisma.importBatch.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash("demo1234", 10);

  const admin = await prisma.user.create({
    data: {
      name: "Camila Morales",
      email: "admin@finflow.cl",
      passwordHash,
      role: "ADMIN",
      department: "Dirección Financiera",
    },
  });

  const analyst = await prisma.user.create({
    data: {
      name: "Diego Soto",
      email: "analista@finflow.cl",
      passwordHash,
      role: "ANALYST",
      department: "Contabilidad y Tesorería",
    },
  });

  await prisma.user.create({
    data: {
      name: "Valentina Rojas",
      email: "viewer@finflow.cl",
      passwordHash,
      role: "VIEWER",
      department: "Gerencia Comercial",
    },
  });

  // Realistic 6-month PyME financial dataset (USD/CLP-friendly numeric values)
  const transactionsData = [
    // Octubre
    {
      date: new Date("2026-07-05T10:00:00Z"),
      description: "Pago factura #F-1041 suscripción anual cliente Retail Sur",
      vendor: "Retail Sur SpA",
      category: "Ventas SaaS",
      type: "INCOME",
      amount: 14500,
      reference: "FAC-1041",
      status: "RECONCILED",
      reconciledAt: new Date("2026-07-06T12:00:00Z"),
      createdById: admin.id,
    },
    {
      date: new Date("2026-07-12T14:30:00Z"),
      description: "Infraestructura cloud producción AWS",
      vendor: "Amazon Web Services",
      category: "Infraestructura Cloud",
      type: "EXPENSE",
      amount: 2180,
      reference: "AWS-202607",
      status: "RECONCILED",
      reconciledAt: new Date("2026-07-13T09:00:00Z"),
      createdById: analyst.id,
    },
    {
      date: new Date("2026-07-28T16:00:00Z"),
      description: "Nómina mensual equipo ingeniería y ventas",
      vendor: "Nómina Interna",
      category: "Nómina",
      type: "EXPENSE",
      amount: 9400,
      reference: "NOM-202607",
      status: "RECONCILED",
      reconciledAt: new Date("2026-07-29T10:00:00Z"),
      createdById: admin.id,
    },
    // Agosto
    {
      date: new Date("2026-08-03T11:00:00Z"),
      description: "Cobro mensualidad plan Enterprise Logística Andina",
      vendor: "Logística Andina Ltda",
      category: "Ventas SaaS",
      type: "INCOME",
      amount: 16800,
      reference: "FAC-1052",
      status: "RECONCILED",
      reconciledAt: new Date("2026-08-04T10:00:00Z"),
      createdById: admin.id,
    },
    {
      date: new Date("2026-08-10T09:15:00Z"),
      description: "Campaña pauta Google Ads y LinkedIn B2B",
      vendor: "Google Ads",
      category: "Marketing",
      type: "EXPENSE",
      amount: 1950,
      reference: "MKT-202608",
      status: "RECONCILED",
      reconciledAt: new Date("2026-08-11T15:00:00Z"),
      createdById: analyst.id,
    },
    {
      date: new Date("2026-08-18T13:00:00Z"),
      description: "Servicios contables y declaración tributaria mensual",
      vendor: "Estudio Contable Pacífico",
      category: "Servicios Legales",
      type: "EXPENSE",
      amount: 1200,
      reference: "CON-8821",
      status: "RECONCILED",
      reconciledAt: new Date("2026-08-19T09:00:00Z"),
      createdById: analyst.id,
    },
    {
      date: new Date("2026-08-29T16:00:00Z"),
      description: "Nómina mensual equipo completo",
      vendor: "Nómina Interna",
      category: "Nómina",
      type: "EXPENSE",
      amount: 9600,
      reference: "NOM-202608",
      status: "RECONCILED",
      reconciledAt: new Date("2026-08-30T10:00:00Z"),
      createdById: admin.id,
    },
    // Septiembre
    {
      date: new Date("2026-09-04T10:00:00Z"),
      description: "Implementación y onboarding Grupo Norte",
      vendor: "Grupo Norte S.A.",
      category: "Consultoría",
      type: "INCOME",
      amount: 19200,
      reference: "FAC-1068",
      status: "RECONCILED",
      reconciledAt: new Date("2026-09-05T11:00:00Z"),
      createdById: admin.id,
    },
    {
      date: new Date("2026-09-12T12:00:00Z"),
      description: "Suscripción herramientas DevOps, GitHub y Figma",
      vendor: "GitHub & Figma",
      category: "Software & SaaS",
      type: "EXPENSE",
      amount: 840,
      reference: "SAAS-202609",
      status: "RECONCILED",
      reconciledAt: new Date("2026-09-12T18:00:00Z"),
      createdById: analyst.id,
    },
    {
      date: new Date("2026-09-19T14:00:00Z"),
      description: "Arriendo oficina coworking Providencia",
      vendor: "WeWork Santiago",
      category: "Oficina y Operaciones",
      type: "EXPENSE",
      amount: 2400,
      reference: "OFI-202609",
      status: "RECONCILED",
      reconciledAt: new Date("2026-09-20T09:00:00Z"),
      createdById: admin.id,
    },
    {
      date: new Date("2026-09-28T16:00:00Z"),
      description: "Nómina mensual equipo completo",
      vendor: "Nómina Interna",
      category: "Nómina",
      type: "EXPENSE",
      amount: 9600,
      reference: "NOM-202609",
      status: "RECONCILED",
      reconciledAt: new Date("2026-09-29T10:00:00Z"),
      createdById: admin.id,
    },
    // Octubre
    {
      date: new Date("2026-10-05T09:30:00Z"),
      description: "Renovación trimestral AgroExport Chile",
      vendor: "AgroExport Chile",
      category: "Ventas SaaS",
      type: "INCOME",
      amount: 21400,
      reference: "FAC-1080",
      status: "RECONCILED",
      reconciledAt: new Date("2026-10-06T09:00:00Z"),
      createdById: admin.id,
    },
    {
      date: new Date("2026-10-14T15:00:00Z"),
      description: "Infraestructura cloud AWS + base de datos",
      vendor: "Amazon Web Services",
      category: "Infraestructura Cloud",
      type: "EXPENSE",
      amount: 2490,
      reference: "AWS-202610",
      status: "RECONCILED",
      reconciledAt: new Date("2026-10-15T11:00:00Z"),
      createdById: analyst.id,
    },
    {
      date: new Date("2026-10-22T10:45:00Z"),
      description: "Viaje comercial feria fintech Bogotá",
      vendor: "LATAM Airlines",
      category: "Viajes y Viáticos",
      type: "EXPENSE",
      amount: 1650,
      reference: "VJE-4410",
      status: "FLAGGED",
      reconciliationNote: "Falta boleta de hotel adjunta para cierre contable",
      createdById: analyst.id,
    },
    {
      date: new Date("2026-10-30T16:00:00Z"),
      description: "Nómina mensual equipo completo",
      vendor: "Nómina Interna",
      category: "Nómina",
      type: "EXPENSE",
      amount: 10100,
      reference: "NOM-202610",
      status: "RECONCILED",
      reconciledAt: new Date("2026-10-31T08:00:00Z"),
      createdById: admin.id,
    },
    // Noviembre
    {
      date: new Date("2026-11-06T11:00:00Z"),
      description: "Facturación mensual clientes PyME lote noviembre",
      vendor: "Stripe Payouts",
      category: "Ventas SaaS",
      type: "INCOME",
      amount: 24800,
      reference: "STR-202611",
      status: "RECONCILED",
      reconciledAt: new Date("2026-11-07T10:00:00Z"),
      createdById: admin.id,
    },
    {
      date: new Date("2026-11-15T13:30:00Z"),
      description: "Campaña Black Friday adquisición PyMEs",
      vendor: "Meta Ads",
      category: "Marketing",
      type: "EXPENSE",
      amount: 3100,
      reference: "MKT-202611",
      status: "RECONCILED",
      reconciledAt: new Date("2026-11-16T09:00:00Z"),
      createdById: analyst.id,
    },
    {
      date: new Date("2026-11-28T16:00:00Z"),
      description: "Nómina mensual equipo completo",
      vendor: "Nómina Interna",
      category: "Nómina",
      type: "EXPENSE",
      amount: 10100,
      reference: "NOM-202611",
      status: "RECONCILED",
      reconciledAt: new Date("2026-11-29T10:00:00Z"),
      createdById: admin.id,
    },
    // Diciembre — Pendientes listas para conciliación automática en demo
    {
      date: new Date("2026-12-04T10:00:00Z"),
      description: "Pago factura #F-1102 cliente Constructora Valle",
      vendor: "Constructora Valle S.A.",
      category: "Ventas SaaS",
      type: "INCOME",
      amount: 18500,
      reference: "FAC-1102",
      status: "PENDING",
      createdById: admin.id,
    },
    {
      date: new Date("2026-12-09T12:15:00Z"),
      description: "Factura cloud AWS diciembre producción",
      vendor: "Amazon Web Services",
      category: "Infraestructura Cloud",
      type: "EXPENSE",
      amount: 2640,
      reference: "AWS-202612",
      status: "PENDING",
      createdById: analyst.id,
    },
    {
      date: new Date("2026-12-12T15:00:00Z"),
      description: "Arriendo oficina coworking diciembre",
      vendor: "WeWork Santiago",
      category: "Oficina y Operaciones",
      type: "EXPENSE",
      amount: 2400,
      reference: "OFI-202612",
      status: "PENDING",
      createdById: analyst.id,
    },
    {
      date: new Date("2026-12-15T09:00:00Z"),
      description: "Consultoría integración ERP Clínica Central",
      vendor: "Clínica Central",
      category: "Consultoría",
      type: "INCOME",
      amount: 9800,
      reference: "FAC-1109",
      status: "PENDING",
      createdById: admin.id,
    },
    {
      date: new Date("2026-12-18T11:30:00Z"),
      description: "Licencias anuales HubSpot CRM y Notion",
      vendor: "HubSpot Inc.",
      category: "Software & SaaS",
      type: "EXPENSE",
      amount: 1890,
      reference: "HUB-202612",
      status: "PENDING",
      createdById: analyst.id,
    },
    {
      date: new Date("2026-12-20T14:00:00Z"),
      description: "Asesoría legal contratos SaaS internacionales",
      vendor: "Estudio Jurídico Sur",
      category: "Servicios Legales",
      type: "EXPENSE",
      amount: 1450,
      reference: "LEG-993",
      status: "FLAGGED",
      reconciliationNote: "Monto difiere en USD 50 respecto a cotización aprobada",
      createdById: analyst.id,
    },
  ];

  const createdTransactions = [];
  for (const tx of transactionsData) {
    const created = await prisma.transaction.create({ data: tx });
    createdTransactions.push(created);
  }

  // Create Bank Statements:
  // 1) Matched statements for already-reconciled recent items
  const reconciledSample = createdTransactions.filter((t) => t.status === "RECONCILED").slice(-4);
  for (const tx of reconciledSample) {
    await prisma.bankStatement.create({
      data: {
        date: tx.date,
        description: `MOV BANCO ${tx.vendor.toUpperCase()} ${tx.reference ?? ""}`.trim(),
        amount: tx.type === "INCOME" ? tx.amount : -tx.amount,
        reference: tx.reference,
        bankName: "Banco de Chile Empresas",
        status: "MATCHED",
        matchedTransactionId: tx.id,
        matchScore: 98,
      },
    });
  }

  // 2) Unmatched bank statements ready for automatic reconciliation!
  const unmatchedStatements = [
    {
      date: new Date("2026-12-05T08:00:00Z"),
      description: "ABONO TRANSF CONSTRUCTORA VALLE SA FAC-1102",
      amount: 18500,
      reference: "FAC-1102",
      bankName: "Banco de Chile Empresas",
      status: "UNMATCHED",
    },
    {
      date: new Date("2026-12-10T10:00:00Z"),
      description: "CARGO TARJETA AMAZON WEB SERVICES AWS-202612",
      amount: -2640,
      reference: "AWS-202612",
      bankName: "Banco de Chile Empresas",
      status: "UNMATCHED",
    },
    {
      date: new Date("2026-12-13T09:00:00Z"),
      description: "TEF WEWORK SANTIAGO ARRIENDO OFI-202612",
      amount: -2400,
      reference: "OFI-202612",
      bankName: "Banco de Chile Empresas",
      status: "UNMATCHED",
    },
    {
      date: new Date("2026-12-16T12:00:00Z"),
      description: "DEPOSITO CLINICA CENTRAL CONSULTORIA ERP",
      amount: 9800,
      reference: "FAC-1109",
      bankName: "Banco Santander PyME",
      status: "UNMATCHED",
    },
    {
      date: new Date("2026-12-19T14:20:00Z"),
      description: "CARGO INTERNAC HUBSPOT INC LICENCIAS",
      amount: -1890,
      reference: "HUB-202612",
      bankName: "Banco Santander PyME",
      status: "UNMATCHED",
    },
    {
      date: new Date("2026-12-22T17:00:00Z"),
      description: "COMISION MANTENCION CUENTA CORRIENTE DIC",
      amount: -65,
      reference: "COM-122026",
      bankName: "Banco de Chile Empresas",
      status: "UNMATCHED",
    },
  ];

  for (const stmt of unmatchedStatements) {
    await prisma.bankStatement.create({ data: stmt });
  }

  console.log(
    `Seed complete: 3 users, ${createdTransactions.length} transactions, ${reconciledSample.length + unmatchedStatements.length} bank statements.`
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
