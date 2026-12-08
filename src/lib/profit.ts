/**
 * Dealer360 core profit calculation.
 *
 * All money is integer paisa (1 taka = 100 paisa). No floating point.
 * Canonical formula (docs/02-accounting-rules.md):
 *   accrued net profit = net_customer_price - purchase_cost
 *     + eligible IMEI commission + approved brand contribution
 *     + partner commission + allocated target incentive
 *     - SR commission - gift cost - other direct costs
 * The dealer-funded part of a customer discount is NOT subtracted again:
 * it is already reflected in net_customer_price.
 */

export type Paisa = number;

export type CommissionState =
  | "pending"
  | "expected"
  | "eligible"
  | "approved";

export interface ProfitInput {
  netCustomerPricePaisa: Paisa;
  purchaseCostPaisa: Paisa;
  /** null when no commission rule was found. Never guess zero. */
  imeiCommissionPaisa: Paisa | null;
  imeiCommissionState: CommissionState;
  brandContributionPaisa: Paisa;
  brandContributionApproved: boolean;
  partnerCommissionPaisa?: Paisa;
  allocatedTargetIncentivePaisa?: Paisa;
  srCommissionPaisa?: Paisa;
  giftCostPaisa?: Paisa;
  otherDirectCostsPaisa?: Paisa;
}

export interface ProfitResult {
  status: "complete" | "pending_commission";
  /** Profit excluding any not-yet-eligible/pending commission. */
  accruedNetProfitPaisa: Paisa;
  /** Commission that exists but is not yet eligible/approved, if known. */
  pendingCommissionPaisa: Paisa | null;
  breakdown: Record<string, Paisa>;
}

function assertPaisa(name: string, value: Paisa): void {
  if (!Number.isSafeInteger(value)) {
    throw new Error(`${name} must be integer paisa, got ${value}`);
  }
}

export function calculateProfit(input: ProfitInput): ProfitResult {
  const partner = input.partnerCommissionPaisa ?? 0;
  const target = input.allocatedTargetIncentivePaisa ?? 0;
  const sr = input.srCommissionPaisa ?? 0;
  const gift = input.giftCostPaisa ?? 0;
  const other = input.otherDirectCostsPaisa ?? 0;

  for (const [name, value] of Object.entries({
    netCustomerPricePaisa: input.netCustomerPricePaisa,
    purchaseCostPaisa: input.purchaseCostPaisa,
    brandContributionPaisa: input.brandContributionPaisa,
    partnerCommissionPaisa: partner,
    allocatedTargetIncentivePaisa: target,
    srCommissionPaisa: sr,
    giftCostPaisa: gift,
    otherDirectCostsPaisa: other,
  })) assertPaisa(name, value);
  if (input.imeiCommissionPaisa !== null) {
    assertPaisa("imeiCommissionPaisa", input.imeiCommissionPaisa);
  }

  const commissionEligible =
    input.imeiCommissionPaisa !== null &&
    (input.imeiCommissionState === "eligible" ||
      input.imeiCommissionState === "approved");
  const eligibleCommission = commissionEligible
    ? (input.imeiCommissionPaisa as Paisa)
    : 0;
  const approvedBrandContribution = input.brandContributionApproved
    ? input.brandContributionPaisa
    : 0;

  const accruedNetProfitPaisa =
    input.netCustomerPricePaisa -
    input.purchaseCostPaisa +
    eligibleCommission +
    approvedBrandContribution +
    partner +
    target -
    sr -
    gift -
    other;

  const pending =
    input.imeiCommissionPaisa === null ||
    input.imeiCommissionState === "pending" ||
    input.imeiCommissionState === "expected";

  return {
    status: pending ? "pending_commission" : "complete",
    accruedNetProfitPaisa,
    pendingCommissionPaisa: pending ? input.imeiCommissionPaisa : null,
    breakdown: {
      netCustomerPricePaisa: input.netCustomerPricePaisa,
      purchaseCostPaisa: -input.purchaseCostPaisa,
      eligibleImeiCommissionPaisa: eligibleCommission,
      approvedBrandContributionPaisa: approvedBrandContribution,
      partnerCommissionPaisa: partner,
      allocatedTargetIncentivePaisa: target,
      srCommissionPaisa: -sr,
      giftCostPaisa: -gift,
      otherDirectCostsPaisa: -other,
    },
  };
}

/** Immutable sale-profit snapshot: later rate changes never rewrite it. */
export interface ProfitSnapshot {
  calculationVersion: number;
  ruleVersionId: string | null;
  input: Readonly<ProfitInput>;
  result: Readonly<ProfitResult>;
  createdAt: string;
}

export function createProfitSnapshot(
  input: ProfitInput,
  ruleVersionId: string | null,
  createdAt: string,
  calculationVersion = 1,
): ProfitSnapshot {
  const frozenInput = Object.freeze({ ...input });
  const result = calculateProfit(frozenInput);
  return Object.freeze({
    calculationVersion,
    ruleVersionId,
    input: frozenInput,
    result: Object.freeze({
      ...result,
      breakdown: Object.freeze({ ...result.breakdown }),
    }),
    createdAt,
  });
}

/**
 * Return reversal: negate the original snapshot's profit.
 * The original entry is never deleted or edited; a reversal entry is posted.
 * If commission was already collected, the caller must also raise a
 * refundable/adjustment payable for that collected amount.
 */
export function calculateReturnReversal(snapshot: ProfitSnapshot): {
  reversalProfitPaisa: Paisa;
  srCommissionToReversePaisa: Paisa;
} {
  return {
    reversalProfitPaisa: -snapshot.result.accruedNetProfitPaisa,
    srCommissionToReversePaisa: snapshot.input.srCommissionPaisa ?? 0,
  };
}

/** Split a customer discount between brand and dealer (integer paisa). */
export function splitDiscount(
  totalDiscountPaisa: Paisa,
  brandSharePaisa: Paisa,
): { brandPaisa: Paisa; dealerPaisa: Paisa } {
  assertPaisa("totalDiscountPaisa", totalDiscountPaisa);
  assertPaisa("brandSharePaisa", brandSharePaisa);
  if (brandSharePaisa < 0 || brandSharePaisa > totalDiscountPaisa) {
    throw new Error("brand share must be between 0 and total discount");
  }
  return {
    brandPaisa: brandSharePaisa,
    dealerPaisa: totalDiscountPaisa - brandSharePaisa,
  };
}

export const taka = (amount: number): Paisa => {
  const paisa = Math.round(amount * 100);
  assertPaisa("taka", paisa);
  return paisa;
};
