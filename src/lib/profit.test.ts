import { test } from "node:test";
import assert from "node:assert/strict";
import {
  calculateProfit,
  calculateReturnReversal,
  createProfitSnapshot,
  splitDiscount,
  taka,
} from "./profit.ts";

test("discount split: brand 600 / dealer 400 is never double-counted", () => {
  const split = splitDiscount(taka(1000), taka(600));
  assert.equal(split.brandPaisa, taka(600));
  assert.equal(split.dealerPaisa, taka(400));

  // List price 22,000, customer pays net 21,000 after 1,000 discount.
  // Dealer share (400) is already inside the lower net price.
  const result = calculateProfit({
    netCustomerPricePaisa: taka(21000),
    purchaseCostPaisa: taka(20000),
    imeiCommissionPaisa: taka(500),
    imeiCommissionState: "eligible",
    brandContributionPaisa: split.brandPaisa,
    brandContributionApproved: true,
    srCommissionPaisa: taka(100),
    giftCostPaisa: taka(200),
  });
  // 21000 - 20000 + 500 + 600 - 100 - 200 = 1800 (dealer 400 NOT cut again)
  assert.equal(result.accruedNetProfitPaisa, taka(1800));
  assert.equal(result.status, "complete");
});

test("no rule found: pending commission, never assumed zero", () => {
  const result = calculateProfit({
    netCustomerPricePaisa: taka(21000),
    purchaseCostPaisa: taka(20000),
    imeiCommissionPaisa: null,
    imeiCommissionState: "pending",
    brandContributionPaisa: 0,
    brandContributionApproved: false,
  });
  assert.equal(result.status, "pending_commission");
  assert.equal(result.pendingCommissionPaisa, null);
  assert.equal(result.accruedNetProfitPaisa, taka(1000));
});

test("expected commission stays out of accrued profit until eligible", () => {
  const base = {
    netCustomerPricePaisa: taka(21000),
    purchaseCostPaisa: taka(20000),
    imeiCommissionPaisa: taka(500),
    brandContributionPaisa: 0,
    brandContributionApproved: false,
  };
  const expected = calculateProfit({ ...base, imeiCommissionState: "expected" });
  assert.equal(expected.status, "pending_commission");
  assert.equal(expected.pendingCommissionPaisa, taka(500));
  assert.equal(expected.accruedNetProfitPaisa, taka(1000));

  const eligible = calculateProfit({ ...base, imeiCommissionState: "eligible" });
  assert.equal(eligible.status, "complete");
  assert.equal(eligible.accruedNetProfitPaisa, taka(1500));
});

test("rate change does not rewrite an old snapshot", () => {
  const january = createProfitSnapshot(
    {
      netCustomerPricePaisa: taka(21000),
      purchaseCostPaisa: taka(20000),
      imeiCommissionPaisa: taka(500),
      imeiCommissionState: "eligible",
      brandContributionPaisa: 0,
      brandContributionApproved: false,
    },
    "rule-version-january",
    "2027-01-15T10:00:00+06:00",
  );
  // February rate rises to 700; January snapshot must stay at 500.
  const february = calculateProfit({
    netCustomerPricePaisa: taka(21000),
    purchaseCostPaisa: taka(20000),
    imeiCommissionPaisa: taka(700),
    imeiCommissionState: "eligible",
    brandContributionPaisa: 0,
    brandContributionApproved: false,
  });
  assert.equal(january.result.accruedNetProfitPaisa, taka(1500));
  assert.equal(january.input.imeiCommissionPaisa, taka(500));
  assert.equal(february.accruedNetProfitPaisa, taka(1700));
  assert.throws(() => {
    // @ts-expect-error snapshot input is frozen
    january.input.imeiCommissionPaisa = taka(700);
  });
});

test("return reversal negates original profit and SR commission", () => {
  const snapshot = createProfitSnapshot(
    {
      netCustomerPricePaisa: taka(21000),
      purchaseCostPaisa: taka(20000),
      imeiCommissionPaisa: taka(500),
      imeiCommissionState: "eligible",
      brandContributionPaisa: taka(600),
      brandContributionApproved: true,
      srCommissionPaisa: taka(100),
      giftCostPaisa: taka(200),
    },
    "rule-version-1",
    "2027-01-15T10:00:00+06:00",
  );
  const reversal = calculateReturnReversal(snapshot);
  assert.equal(
    snapshot.result.accruedNetProfitPaisa + reversal.reversalProfitPaisa,
    0,
  );
  assert.equal(reversal.srCommissionToReversePaisa, taka(100));
});

test("floating point money is rejected", () => {
  assert.throws(() =>
    calculateProfit({
      netCustomerPricePaisa: 21000.5,
      purchaseCostPaisa: taka(20000),
      imeiCommissionPaisa: null,
      imeiCommissionState: "pending",
      brandContributionPaisa: 0,
      brandContributionApproved: false,
    }),
  );
});
