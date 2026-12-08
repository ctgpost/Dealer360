export default function DraftNotice({ extra }: { extra?: string }) {
  return (
    <div className="notice">
      Supabase এখনো সংযুক্ত নয়। এখানকার সব ডেটা শুধু এই ব্রাউজারে
      <strong> খসড়া (draft)</strong> হিসেবে থাকে — database-এ সংরক্ষিত বা
      পোস্ট করা হিসাব নয়, স্টকও কমবে না।{extra ? ` ${extra}` : ""}
    </div>
  );
}

export const breakdownLabels: Record<string, string> = {
  netCustomerPricePaisa: "নেট বিক্রয়মূল্য (ডিসকাউন্টের পর)",
  purchaseCostPaisa: "ক্রয়মূল্য",
  eligibleImeiCommissionPaisa: "IMEI কমিশন (eligible)",
  approvedBrandContributionPaisa: "ব্র্যান্ড contribution (অনুমোদিত)",
  partnerCommissionPaisa: "পার্টনার কমিশন",
  allocatedTargetIncentivePaisa: "টার্গেট ইনসেনটিভ",
  srCommissionPaisa: "SR কমিশন",
  giftCostPaisa: "Gift খরচ",
  otherDirectCostsPaisa: "অন্যান্য সরাসরি খরচ",
};
