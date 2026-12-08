/**
 * Dealer360 draft data layer.
 *
 * Supabase সংযুক্ত না হওয়া পর্যন্ত সব ডেটা ব্রাউজারের localStorage-এ
 * খসড়া (draft) হিসেবে থাকে। এটি database-এ পোস্ট করা হিসাব নয়।
 * পরে এই store-এর interface রেখেই ভেতরে Supabase বসানো যাবে।
 */

export interface DraftRecord {
  id: string;
  createdAt: string;
  [key: string]: string | number | boolean | null | undefined;
}

export type CommissionChoice =
  | "none"
  | "pending"
  | "expected"
  | "eligible"
  | "approved";

export interface SaleDraft extends DraftRecord {
  imei: string;
  brand: string;
  model: string;
  branch: string;
  channel: string;
  customer: string;
  retailer: string;
  sr: string;
  purchaseCostPaisa: number;
  netPricePaisa: number;
  totalDiscountPaisa: number;
  brandSharePaisa: number;
  brandApproved: boolean;
  commissionChoice: CommissionChoice;
  commissionPaisa: number | null;
  partnerCommissionPaisa: number;
  srCommissionPaisa: number;
  giftCostPaisa: number;
  otherCostsPaisa: number;
  profitPaisa: number;
  pendingCommissionPaisa: number | null;
  status: string;
  breakdownJson: string;
  returned?: boolean;
}

export type CollectionName =
  | "branches"
  | "channels"
  | "brands"
  | "products"
  | "inventory"
  | "commissionRules"
  | "offers"
  | "srs"
  | "srCommissionRules"
  | "retailers"
  | "sales"
  | "targetSchemes"
  | "claims"
  | "payments"
  | "returns";

export interface Dealer360State {
  version: 2;
  branches: DraftRecord[];
  channels: DraftRecord[];
  brands: DraftRecord[];
  products: DraftRecord[];
  inventory: DraftRecord[];
  commissionRules: DraftRecord[];
  offers: DraftRecord[];
  srs: DraftRecord[];
  srCommissionRules: DraftRecord[];
  retailers: DraftRecord[];
  sales: SaleDraft[];
  targetSchemes: DraftRecord[];
  claims: DraftRecord[];
  payments: DraftRecord[];
  returns: DraftRecord[];
}

export const COLLECTIONS: CollectionName[] = [
  "branches", "channels", "brands", "products", "inventory",
  "commissionRules", "offers", "srs", "srCommissionRules", "retailers",
  "sales", "targetSchemes", "claims", "payments", "returns",
];

export function emptyState(): Dealer360State {
  return {
    version: 2,
    branches: [], channels: [], brands: [], products: [], inventory: [],
    commissionRules: [], offers: [], srs: [], srCommissionRules: [],
    retailers: [], sales: [], targetSchemes: [], claims: [], payments: [],
    returns: [],
  };
}

export const STATE_KEY = "dealer360.state.v2";

/** পুরোনো আলাদা localStorage key গুলো (migration-এর জন্য)। */
export const LEGACY_KEYS: Record<string, CollectionName> = {
  "dealer360.branches": "branches",
  "dealer360.channels": "channels",
  "dealer360.brands": "brands",
  "dealer360.products": "products",
  "dealer360.inventory": "inventory",
  "dealer360.commissionRules": "commissionRules",
  "dealer360.offers": "offers",
};

interface LegacyItem {
  id: string;
  title?: string;
  detail?: string;
  [key: string]: unknown;
}

/** "লেবেল: মান · লেবেল: মান" আকারের পুরোনো detail ভেঙে field বানানো। */
function parseDetail(detail: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!detail) return out;
  for (const part of detail.split("·")) {
    const idx = part.indexOf(":");
    if (idx > 0) out[part.slice(0, idx).trim()] = part.slice(idx + 1).trim();
  }
  return out;
}

const LABEL_TO_FIELD: Record<string, string> = {
  "কোড": "code", "ঠিকানা": "address", "নোট": "note", "ব্র্যান্ড": "brand",
  "মডেল": "model", "ক্যাটাগরি": "category", "ব্রাঞ্চ": "branch",
  "ক্রয়মূল্য (টাকা)": "purchaseCost", "ধরন": "type",
  "পরিমাণ / রেট": "amount", "Effective from": "from", "Effective to": "to",
  "Eligibility শর্ত": "eligibility", "শুরু": "from", "শেষ": "to",
  "অন্য অফারের সঙ্গে একসঙ্গে চলবে (stackable)": "stackable",
  "ডিসকাউন্টে ব্র্যান্ডের অংশ (%)": "brandSharePercent",
  "মডেল (সব মডেল হলে ফাঁকা)": "model",
};

const TITLE_FIELD: Partial<Record<CollectionName, string>> = {
  branches: "name", channels: "name", brands: "name", products: "model",
  inventory: "imei", commissionRules: "brand", offers: "name",
};

function migrateLegacyItem(
  collection: CollectionName,
  item: LegacyItem,
): DraftRecord {
  const record: DraftRecord = {
    id: item.id,
    createdAt: typeof item.createdAt === "string" ? item.createdAt : new Date(0).toISOString(),
  };
  const titleField = TITLE_FIELD[collection];
  if (titleField && item.title) record[titleField] = item.title;
  for (const [label, value] of Object.entries(parseDetail(item.detail))) {
    const field = LABEL_TO_FIELD[label];
    if (field && record[field] === undefined) record[field] = value;
  }
  record.legacyDetail = item.detail ?? "";
  return record;
}

interface LegacySale {
  id: string;
  createdAt?: string;
  imei?: string;
  brandModel?: string;
  branch?: string;
  channel?: string;
  customer?: string;
  sr?: string;
  netPricePaisa?: number;
  profitPaisa?: number;
  status?: string;
}

function migrateLegacySale(item: LegacySale): SaleDraft {
  const parts = (item.brandModel ?? "").trim().split(/\s+/);
  const brand = parts[0] ?? "";
  const model = parts.slice(1).join(" ");
  const pending = (item.status ?? "").includes("Pending");
  return {
    id: item.id,
    createdAt: item.createdAt ?? new Date(0).toISOString(),
    imei: item.imei ?? "",
    brand, model,
    branch: item.branch ?? "",
    channel: item.channel ?? "",
    customer: item.customer ?? "",
    retailer: "",
    sr: item.sr ?? "",
    purchaseCostPaisa: 0,
    netPricePaisa: item.netPricePaisa ?? 0,
    totalDiscountPaisa: 0,
    brandSharePaisa: 0,
    brandApproved: false,
    commissionChoice: pending ? "none" : "eligible",
    commissionPaisa: null,
    partnerCommissionPaisa: 0,
    srCommissionPaisa: 0,
    giftCostPaisa: 0,
    otherCostsPaisa: 0,
    profitPaisa: item.profitPaisa ?? 0,
    pendingCommissionPaisa: null,
    status: item.status ?? (pending ? "Pending Commission" : "সম্পূর্ণ হিসাব"),
    breakdownJson: "{}",
    legacy: true,
  };
}

/**
 * পুরোনো আলাদা key-র খসড়া ডেটা একীভূত state-এ আনা।
 * legacy: localStorage key -> parsed JSON (array)।
 */
export function migrateLegacy(
  legacy: Record<string, unknown>,
): Dealer360State {
  const state = emptyState();
  for (const [key, collection] of Object.entries(LEGACY_KEYS)) {
    const items = legacy[key];
    if (!Array.isArray(items)) continue;
    for (const item of items as LegacyItem[]) {
      if (item && typeof item.id === "string") {
        (state[collection] as DraftRecord[]).push(
          migrateLegacyItem(collection, item),
        );
      }
    }
  }
  const posDrafts = legacy["dealer360.posDrafts"];
  if (Array.isArray(posDrafts)) {
    for (const item of posDrafts as LegacySale[]) {
      if (item && typeof item.id === "string") {
        state.sales.push(migrateLegacySale(item));
      }
    }
  }
  return state;
}

/** সংরক্ষিত JSON যাচাই করে state বানানো; ভুল হলে ফাঁকা state। */
export function parseState(raw: string | null): Dealer360State | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<Dealer360State>;
    if (parsed.version !== 2) return null;
    const state = emptyState();
    for (const name of COLLECTIONS) {
      const value = parsed[name];
      if (Array.isArray(value)) {
        (state[name] as unknown[]) = value.filter(
          (i) => i && typeof (i as DraftRecord).id === "string",
        );
      }
    }
    return state;
  } catch {
    return null;
  }
}

export function newDraftId(): string {
  return `draft-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function str(record: DraftRecord, field: string): string {
  const v = record[field];
  return v === undefined || v === null ? "" : String(v);
}

export function num(record: DraftRecord, field: string): number {
  const v = record[field];
  return typeof v === "number" && Number.isFinite(v) ? v : 0;
}
