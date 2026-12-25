export interface ReconcilableTransaction {
  id: string;
  date: Date | string;
  description: string;
  vendor: string;
  type: string; // INCOME | EXPENSE
  amount: number;
  reference: string | null;
}

export interface ReconcilableStatement {
  id: string;
  date: Date | string;
  description: string;
  amount: number; // Positive for credit, negative for debit
  reference: string | null;
}

export interface MatchCandidate {
  transactionId: string;
  statementId: string;
  score: number;
  reasons: string[];
}

export function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function computeTokenSimilarity(a: string, b: string): number {
  const tokensA = new Set(
    normalizeText(a)
      .split(" ")
      .filter((t) => t.length >= 3)
  );
  const tokensB = new Set(
    normalizeText(b)
      .split(" ")
      .filter((t) => t.length >= 3)
  );

  if (tokensA.size === 0 || tokensB.size === 0) return 0;

  let overlap = 0;
  for (const token of tokensA) {
    if (tokensB.has(token)) overlap++;
  }

  return overlap / Math.min(tokensA.size, tokensB.size);
}

export function daysBetween(a: Date | string, b: Date | string): number {
  const dateA = typeof a === "string" ? new Date(a) : a;
  const dateB = typeof b === "string" ? new Date(b) : b;
  const diffMs = Math.abs(dateA.getTime() - dateB.getTime());
  return Math.floor(diffMs / (1000 * 60 * 60 * 24));
}

export function scoreMatch(
  tx: ReconcilableTransaction,
  stmt: ReconcilableStatement
): { score: number; reasons: string[] } {
  // Direction must match: INCOME <-> positive bank amount, EXPENSE <-> negative bank amount
  const isIncome = tx.type === "INCOME";
  if ((isIncome && stmt.amount < 0) || (!isIncome && stmt.amount > 0)) {
    return { score: 0, reasons: [] };
  }

  const txAbs = Math.abs(tx.amount);
  const stmtAbs = Math.abs(stmt.amount);
  const amountDiff = Math.abs(txAbs - stmtAbs);

  // If amount differs by more than 1%, it's not an automatic match
  if (amountDiff > Math.max(1, txAbs * 0.01)) {
    return { score: 0, reasons: [] };
  }

  let score = 0;
  const reasons: string[] = [];

  if (amountDiff < 0.01) {
    score += 55;
    reasons.push("Monto exacto");
  } else {
    score += 35;
    reasons.push("Monto dentro de tolerancia (1%)");
  }

  const diffDays = daysBetween(tx.date, stmt.date);
  if (diffDays <= 1) {
    score += 20;
    reasons.push("Fecha coincidente (±1 día)");
  } else if (diffDays <= 3) {
    score += 15;
    reasons.push(`Fecha cercana (${diffDays} días)`);
  } else if (diffDays <= 7) {
    score += 8;
    reasons.push(`Ventana de fecha (${diffDays} días)`);
  } else {
    return { score: 0, reasons: [] };
  }

  // Reference exact match
  const txRef = tx.reference ? normalizeText(tx.reference) : "";
  const stmtRef = stmt.reference ? normalizeText(stmt.reference) : "";
  const stmtDescNorm = normalizeText(stmt.description);

  if (txRef && (txRef === stmtRef || stmtDescNorm.includes(txRef))) {
    score += 15;
    reasons.push(`Referencia ${tx.reference}`);
  }

  // Vendor & description token similarity
  const combinedTxText = `${tx.vendor} ${tx.description}`;
  const similarity = computeTokenSimilarity(combinedTxText, stmt.description);
  if (similarity >= 0.5) {
    score += 10;
    reasons.push("Alta similitud de glosa/proveedor");
  } else if (similarity >= 0.25) {
    score += 5;
    reasons.push("Similitud parcial de proveedor");
  }

  return { score: Math.min(100, score), reasons };
}

export function findAutoMatches(
  transactions: ReconcilableTransaction[],
  statements: ReconcilableStatement[],
  minScore = 70
): MatchCandidate[] {
  const allCandidates: MatchCandidate[] = [];

  for (const tx of transactions) {
    for (const stmt of statements) {
      const { score, reasons } = scoreMatch(tx, stmt);
      if (score >= minScore) {
        allCandidates.push({
          transactionId: tx.id,
          statementId: stmt.id,
          score,
          reasons,
        });
      }
    }
  }

  // Sort by highest confidence first, then pick unique 1-to-1 pairs
  allCandidates.sort((a, b) => b.score - a.score);

  const usedTx = new Set<string>();
  const usedStmt = new Set<string>();
  const selected: MatchCandidate[] = [];

  for (const candidate of allCandidates) {
    if (usedTx.has(candidate.transactionId) || usedStmt.has(candidate.statementId)) {
      continue;
    }
    usedTx.add(candidate.transactionId);
    usedStmt.add(candidate.statementId);
    selected.push(candidate);
  }

  return selected;
}
