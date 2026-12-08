/**
 * Dealer360 খসড়া ডেটা থেকে হিসাব: dashboard, target, collection,
 * reports ও reconciliation। সব টাকা integer paisa।
 * এগুলো খসড়া হিসাব — database পোস্টিং নয়।
 */
import type { Dealer360State, DraftRecord, SaleDraft } from "./store.ts";
import { num, str } from "./store.ts";

export function isReturned(sale: SaleDraft, state: Dealer360State): boolean {
  return Boolean(sale.returned) ||
    state.returns.some((r) => str(r, "saleId") === sale.id);
}

export function activeSales(state: Dealer360State): SaleDraft[] {
  return state.sales.filter((s) => !isReturned(s, state));
}

export interface DashboardStats {
  todaySalesPaisa: number;
  todayUnits: number;
  todayProfitPaisa: number;
  totalSalesPaisa: number;
  totalUnits: number;
  totalProfitPaisa: number;
  pendingCount: number;
  pendingKnownPaisa: number;
  returnCount: number;
}

export function dashboardStats(
  state: Dealer360State,
  todayIso: string,
): DashboardStats {
  const sales = activeSales(state);
  const today = sales.filter((s) => s.createdAt.slice(0, 10) === todayIso);
  const pending = sales.filter((s) => s.status.includes("Pending"));
  const sum = (list: SaleDraft[], f: (s: SaleDraft) => number) =>
    list.reduce((a, s) => a + f(s), 0);
  return {
    todaySalesPaisa: sum(today, (s) => s.netPricePaisa),
    todayUnits: today.length,
    todayProfitPaisa: sum(today, (s) => s.profitPaisa),
    totalSalesPaisa: sum(sales, (s) => s.netPricePaisa),
    totalUnits: sales.length,
    totalProfitPaisa: sum(sales, (s) => s.profitPaisa),
    pendingCount: pending.length,
    pendingKnownPaisa: sum(pending, (s) => s.pendingCommissionPaisa ?? 0),
    returnCount: state.returns.length,
  };
}

export interface SaleFilter {
  query?: string;
  date?: string;
  branch?: string;
  channel?: string;
  sr?: string;
  brand?: string;
}

export function filterSales(
  sales: SaleDraft[],
  filter: SaleFilter,
): SaleDraft[] {
  const q = (filter.query ?? "").trim().toLowerCase();
  return sales.filter((s) => {
    if (filter.date && s.createdAt.slice(0, 10) !== filter.date) return false;
    if (filter.branch && s.branch !== filter.branch) return false;
    if (filter.channel && s.channel !== filter.channel) return false;
    if (filter.sr && s.sr !== filter.sr) return false;
    if (filter.brand && s.brand !== filter.brand) return false;
    if (q) {
      const hay = `${s.imei} ${s.brand} ${s.model} ${s.customer} ${s.retailer} ${s.sr}`
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

/* ---------- Target incentive ---------- */

export interface TargetSlab {
  threshold: number;
  rewardPaisa: number;
}

export function parseSlabs(record: DraftRecord): TargetSlab[] {
  try {
    const parsed = JSON.parse(str(record, "slabsJson") || "[]") as TargetSlab[];
    return parsed
      .filter((s) => Number.isFinite(s.threshold) && Number.isFinite(s.rewardPaisa))
      .sort((a, b) => a.threshold - b.threshold);
  } catch {
    return [];
  }
}

/**
 * Slab incentive: cumulative হলে প্রতিটি অর্জিত slab-এর reward যোগ হয়;
 * slab-wise হলে শুধু সর্বোচ্চ অর্জিত slab-এর reward।
 */
export function slabIncentive(
  achievement: number,
  slabs: TargetSlab[],
  mode: "cumulative" | "slab",
): number {
  const reached = slabs.filter((s) => achievement >= s.threshold);
  if (reached.length === 0) return 0;
  if (mode === "cumulative") {
    return reached.reduce((a, s) => a + s.rewardPaisa, 0);
  }
  return reached[reached.length - 1].rewardPaisa;
}

export interface TargetProgress {
  scheme: DraftRecord;
  achievement: number;
  targetUnits: number;
  shortfall: number;
  incentivePaisa: number;
  profitWithoutTargetPaisa: number;
  profitWithTargetPaisa: number;
}

export function targetProgress(
  state: Dealer360State,
  scheme: DraftRecord,
): TargetProgress {
  const month = str(scheme, "month"); // YYYY-MM
  const kind = str(scheme, "kind"); // dealer | sr
  const sr = str(scheme, "sr");
  const brand = str(scheme, "brand");
  const model = str(scheme, "model");
  const branch = str(scheme, "branch");
  const sales = activeSales(state).filter((s) => {
    if (month && s.createdAt.slice(0, 7) !== month) return false;
    if (kind === "sr" && sr && s.sr !== sr) return false;
    if (brand && s.brand !== brand) return false;
    if (model && s.model !== model) return false;
    if (branch && s.branch !== branch) return false;
    return true;
  });
  const slabs = parseSlabs(scheme);
  const targetUnits = slabs.length
    ? slabs[slabs.length - 1].threshold
    : num(scheme, "targetUnits");
  const mode = str(scheme, "mode") === "cumulative" ? "cumulative" : "slab";
  const incentive = slabIncentive(sales.length, slabs, mode);
  const profit = sales.reduce((a, s) => a + s.profitPaisa, 0);
  return {
    scheme,
    achievement: sales.length,
    targetUnits,
    shortfall: Math.max(0, targetUnits - sales.length),
    incentivePaisa: incentive,
    profitWithoutTargetPaisa: profit,
    profitWithTargetPaisa: profit + incentive,
  };
}

/* ---------- Commission collection ---------- */

export type ClaimStatus =
  | "claimed" | "approved" | "rejected" | "partially_received" | "received";

export interface ReceivableRow {
  sale: SaleDraft;
  brand: string;
  amountPaisa: number | null;
  state: string;
  claimed: boolean;
}

export function receivableRows(state: Dealer360State): ReceivableRow[] {
  const claimedSaleIds = new Set<string>();
  for (const claim of state.claims) {
    if (str(claim, "status") === "rejected") continue;
    for (const id of str(claim, "saleIds").split(",").filter(Boolean)) {
      claimedSaleIds.add(id);
    }
  }
  return activeSales(state)
    .filter((s) => s.commissionChoice !== "none" || s.commissionPaisa !== null)
    .map((sale) => ({
      sale,
      brand: sale.brand,
      amountPaisa: sale.commissionPaisa,
      state: sale.commissionChoice,
      claimed: claimedSaleIds.has(sale.id),
    }));
}

export function unclaimedRows(state: Dealer360State): ReceivableRow[] {
  return receivableRows(state).filter(
    (r) => !r.claimed && (r.state === "eligible" || r.state === "approved"),
  );
}

export interface ClaimTotals {
  claimedPaisa: number;
  approvedPaisa: number;
  receivedPaisa: number;
  outstandingPaisa: number;
}

export function claimTotals(
  state: Dealer360State,
  claim: DraftRecord,
): ClaimTotals {
  const claimed = num(claim, "amountPaisa");
  const status = str(claim, "status");
  const approved = status === "rejected"
    ? 0
    : num(claim, "approvedPaisa") || (status === "claimed" ? 0 : claimed);
  const received = state.payments
    .filter((p) => str(p, "claimId") === claim.id)
    .reduce((a, p) => a + num(p, "amountPaisa"), 0);
  return {
    claimedPaisa: claimed,
    approvedPaisa: approved,
    receivedPaisa: received,
    outstandingPaisa: Math.max(0, approved - received),
  };
}

/** একই reference-এ payment দুইবার নয়। */
export function isDuplicatePayment(
  state: Dealer360State,
  reference: string,
): boolean {
  const ref = reference.trim().toLowerCase();
  if (!ref) return false;
  return state.payments.some(
    (p) => str(p, "reference").trim().toLowerCase() === ref,
  );
}

/* ---------- Retailer margin ---------- */

export function retailerMargins(input: {
  purchaseCostPaisa: number;
  retailerInvoicePaisa: number;
  suggestedRetailPaisa: number;
}): { dealerMarginPaisa: number; retailerMarginPaisa: number } {
  return {
    dealerMarginPaisa: input.retailerInvoicePaisa - input.purchaseCostPaisa,
    retailerMarginPaisa:
      input.suggestedRetailPaisa - input.retailerInvoicePaisa,
  };
}

/* ---------- Reports ---------- */

export interface GroupRow {
  key: string;
  units: number;
  salesPaisa: number;
  profitPaisa: number;
  pendingCount: number;
}

export function groupSales(
  sales: SaleDraft[],
  keyOf: (s: SaleDraft) => string,
): GroupRow[] {
  const map = new Map<string, GroupRow>();
  for (const s of sales) {
    const key = keyOf(s) || "(খালি)";
    const row = map.get(key) ?? {
      key, units: 0, salesPaisa: 0, profitPaisa: 0, pendingCount: 0,
    };
    row.units += 1;
    row.salesPaisa += s.netPricePaisa;
    row.profitPaisa += s.profitPaisa;
    if (s.status.includes("Pending")) row.pendingCount += 1;
    map.set(key, row);
  }
  return [...map.values()].sort((a, b) => b.profitPaisa - a.profitPaisa);
}

export function periodSales(
  state: Dealer360State,
  period: "daily" | "weekly" | "monthly",
  anchorIso: string,
): SaleDraft[] {
  const sales = activeSales(state);
  if (period === "daily") {
    return sales.filter((s) => s.createdAt.slice(0, 10) === anchorIso);
  }
  if (period === "monthly") {
    return sales.filter((s) => s.createdAt.slice(0, 7) === anchorIso.slice(0, 7));
  }
  const anchor = new Date(`${anchorIso}T00:00:00Z`).getTime();
  const start = anchor - 6 * 24 * 60 * 60 * 1000;
  return sales.filter((s) => {
    const t = new Date(s.createdAt).getTime();
    return t >= start && t < anchor + 24 * 60 * 60 * 1000;
  });
}

export function salesToCsv(sales: SaleDraft[]): string {
  const esc = (v: string | number) => {
    const text = String(v);
    return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  const header = [
    "date", "imei", "brand", "model", "branch", "channel", "customer",
    "retailer", "sr", "net_price_taka", "profit_taka", "status",
  ].join(",");
  const lines = sales.map((s) =>
    [
      s.createdAt.slice(0, 10), s.imei, s.brand, s.model, s.branch,
      s.channel, s.customer, s.retailer, s.sr,
      (s.netPricePaisa / 100).toFixed(2), (s.profitPaisa / 100).toFixed(2),
      s.status,
    ].map(esc).join(","),
  );
  return [header, ...lines].join("\n");
}

/* ---------- Reconciliation ---------- */

export interface ReconCheck {
  name: string;
  ok: boolean;
  detail: string;
}

export function reconciliationChecks(state: Dealer360State): ReconCheck[] {
  const checks: ReconCheck[] = [];
  const sales = activeSales(state);
  const inventoryImeis = new Set(
    state.inventory.map((i) => str(i, "imei")).filter(Boolean),
  );
  const soldNotInInventory = sales.filter(
    (s) => s.imei && inventoryImeis.size > 0 && !inventoryImeis.has(s.imei),
  );
  checks.push({
    name: "বিক্রয় বনাম IMEI Inventory",
    ok: soldNotInInventory.length === 0,
    detail: inventoryImeis.size === 0
      ? "Inventory খসড়া ফাঁকা — মেলানো যায়নি"
      : soldNotInInventory.length === 0
        ? "সব বিক্রীত IMEI inventory খসড়ায় আছে"
        : `${soldNotInInventory.length}টি বিক্রীত IMEI inventory-তে নেই`,
  });

  const imeiCounts = new Map<string, number>();
  for (const s of sales) {
    if (s.imei) imeiCounts.set(s.imei, (imeiCounts.get(s.imei) ?? 0) + 1);
  }
  const dupImei = [...imeiCounts.values()].filter((c) => c > 1).length;
  checks.push({
    name: "এক IMEI-তে একটাই active বিক্রয়",
    ok: dupImei === 0,
    detail: dupImei === 0
      ? "কোনো IMEI দুইবার বিক্রয় হয়নি"
      : `${dupImei}টি IMEI একাধিক active বিক্রয়ে আছে`,
  });

  const unclaimed = unclaimedRows(state);
  checks.push({
    name: "Commission বনাম Claim",
    ok: unclaimed.length === 0,
    detail: unclaimed.length === 0
      ? "Eligible/approved কমিশনের সবগুলো claim করা হয়েছে"
      : `${unclaimed.length}টি eligible কমিশন এখনো claim হয়নি`,
  });

  let claimMismatch = 0;
  for (const claim of state.claims) {
    const totals = claimTotals(state, claim);
    if (totals.receivedPaisa > totals.approvedPaisa && totals.approvedPaisa > 0) {
      claimMismatch += 1;
    }
    if (str(claim, "status") === "received" && totals.outstandingPaisa > 0) {
      claimMismatch += 1;
    }
  }
  checks.push({
    name: "Claim বনাম Payment",
    ok: claimMismatch === 0,
    detail: claimMismatch === 0
      ? "কোনো claim-এ অনুমোদনের বেশি আদায় নেই"
      : `${claimMismatch}টি claim-এ payment অমিল আছে`,
  });

  const refs = state.payments.map((p) => str(p, "reference").trim().toLowerCase()).filter(Boolean);
  const dupRefs = refs.length - new Set(refs).size;
  checks.push({
    name: "একই payment দুইবার নয়",
    ok: dupRefs === 0,
    detail: dupRefs === 0
      ? "কোনো duplicate payment reference নেই"
      : `${dupRefs}টি duplicate payment reference আছে`,
  });

  return checks;
}
