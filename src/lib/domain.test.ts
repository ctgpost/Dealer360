import { test } from "node:test";
import assert from "node:assert/strict";
import { emptyState, migrateLegacy, type SaleDraft } from "./store.ts";
import {
  claimTotals,
  dashboardStats,
  filterSales,
  isDuplicatePayment,
  reconciliationChecks,
  retailerMargins,
  salesToCsv,
  slabIncentive,
  targetProgress,
  unclaimedRows,
} from "./domain.ts";
import { taka } from "./profit.ts";

function sale(partial: Partial<SaleDraft>): SaleDraft {
  return {
    id: "s1", createdAt: "2026-12-08T10:00:00.000Z", imei: "356938035643809",
    brand: "BrandA", model: "Model X", branch: "Main", channel: "শোরুম",
    customer: "", retailer: "", sr: "SR-1",
    purchaseCostPaisa: taka(20000), netPricePaisa: taka(21000),
    totalDiscountPaisa: 0, brandSharePaisa: 0, brandApproved: false,
    commissionChoice: "eligible", commissionPaisa: taka(500),
    partnerCommissionPaisa: 0, srCommissionPaisa: taka(100),
    giftCostPaisa: 0, otherCostsPaisa: 0,
    profitPaisa: taka(1400), pendingCommissionPaisa: null,
    status: "সম্পূর্ণ হিসাব", breakdownJson: "{}",
    ...partial,
  };
}

test("legacy draft data migrates into unified state without loss", () => {
  const state = migrateLegacy({
    "dealer360.branches": [
      { id: "b1", title: "Main Branch", detail: "কোড: MB · ঠিকানা: Dhaka" },
    ],
    "dealer360.posDrafts": [
      {
        id: "p1", createdAt: "2026-12-06T10:00:00.000Z",
        imei: "356938035643809", brandModel: "BrandA Model X",
        branch: "Main", channel: "শোরুম", customer: "", sr: "",
        netPricePaisa: taka(21000), profitPaisa: taka(1000),
        status: "Pending Commission",
      },
    ],
  });
  assert.equal(state.branches[0].name, "Main Branch");
  assert.equal(state.branches[0].code, "MB");
  assert.equal(state.sales[0].brand, "BrandA");
  assert.equal(state.sales[0].model, "Model X");
  assert.equal(state.sales[0].status, "Pending Commission");
});

test("dashboard stats separate today, totals and pending", () => {
  const state = emptyState();
  state.sales = [
    sale({ id: "a" }),
    sale({
      id: "b", createdAt: "2026-12-01T10:00:00.000Z",
      status: "Pending Commission", commissionChoice: "none",
      commissionPaisa: null, pendingCommissionPaisa: taka(300),
      profitPaisa: taka(900),
    }),
  ];
  const stats = dashboardStats(state, "2026-12-08");
  assert.equal(stats.todayUnits, 1);
  assert.equal(stats.totalUnits, 2);
  assert.equal(stats.pendingCount, 1);
  assert.equal(stats.pendingKnownPaisa, taka(300));
});

test("sales filter by branch, sr and query", () => {
  const sales = [sale({ id: "a" }), sale({ id: "b", branch: "Other", sr: "SR-2" })];
  assert.equal(filterSales(sales, { branch: "Main" }).length, 1);
  assert.equal(filterSales(sales, { sr: "SR-2" }).length, 1);
  assert.equal(filterSales(sales, { query: "model x" }).length, 2);
});

test("slab incentive: cumulative vs slab-wise", () => {
  const slabs = [
    { threshold: 30, rewardPaisa: taka(3000) },
    { threshold: 50, rewardPaisa: taka(7000) },
    { threshold: 100, rewardPaisa: taka(18000) },
  ];
  assert.equal(slabIncentive(50, slabs, "slab"), taka(7000));
  assert.equal(slabIncentive(50, slabs, "cumulative"), taka(10000));
  assert.equal(slabIncentive(10, slabs, "slab"), 0);
});

test("target progress keeps profit with and without target separate", () => {
  const state = emptyState();
  state.sales = [sale({ id: "a" }), sale({ id: "b" })];
  const progress = targetProgress(state, {
    id: "t1", createdAt: "", kind: "dealer", month: "2026-12", mode: "slab",
    slabsJson: JSON.stringify([{ threshold: 2, rewardPaisa: taka(5000) }]),
  });
  assert.equal(progress.achievement, 2);
  assert.equal(progress.shortfall, 0);
  assert.equal(progress.profitWithoutTargetPaisa, taka(2800));
  assert.equal(progress.profitWithTargetPaisa, taka(7800));
});

test("claim totals: partial collection leaves outstanding", () => {
  const state = emptyState();
  const claim = {
    id: "c1", createdAt: "", brand: "BrandA", status: "approved",
    amountPaisa: taka(50000), approvedPaisa: taka(50000), saleIds: "a",
  };
  state.claims = [claim];
  state.payments = [{
    id: "pay1", createdAt: "", claimId: "c1",
    amountPaisa: taka(30000), reference: "REF-1",
  }];
  const totals = claimTotals(state, claim);
  assert.equal(totals.receivedPaisa, taka(30000));
  assert.equal(totals.outstandingPaisa, taka(20000));
  assert.equal(isDuplicatePayment(state, "ref-1"), true);
  assert.equal(isDuplicatePayment(state, "REF-2"), false);
});

test("unclaimed eligible commission is flagged", () => {
  const state = emptyState();
  state.sales = [sale({ id: "a" })];
  assert.equal(unclaimedRows(state).length, 1);
  state.claims = [{
    id: "c1", createdAt: "", brand: "BrandA", status: "claimed",
    amountPaisa: taka(500), saleIds: "a",
  }];
  assert.equal(unclaimedRows(state).length, 0);
});

test("retailer dual margins are separate", () => {
  const margins = retailerMargins({
    purchaseCostPaisa: taka(20000),
    retailerInvoicePaisa: taka(21000),
    suggestedRetailPaisa: taka(22000),
  });
  assert.equal(margins.dealerMarginPaisa, taka(1000));
  assert.equal(margins.retailerMarginPaisa, taka(1000));
});

test("csv export escapes and reconciliation catches duplicate imei", () => {
  const state = emptyState();
  state.sales = [sale({ id: "a" }), sale({ id: "b" })];
  const csv = salesToCsv(state.sales);
  assert.ok(csv.startsWith("date,imei,brand"));
  assert.equal(csv.trim().split("\n").length, 3);
  const checks = reconciliationChecks(state);
  const dup = checks.find((c) => c.name.includes("এক IMEI"));
  assert.equal(dup?.ok, false);
});
