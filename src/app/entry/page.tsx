"use client";

import { useState } from "react";
import { useDraftList, newDraftId } from "@/lib/drafts";
import { isValidImei, parseTakaToPaisa, formatPaisa } from "@/lib/money";

interface DraftItem {
  id: string;
  title: string;
  detail: string;
}

interface FieldDef {
  key: string;
  label: string;
  type?: "text" | "date" | "select" | "checkbox";
  options?: string[];
  required?: boolean;
  money?: boolean;
}

function EntrySection({
  title, storageKey, fields, validate,
}: {
  title: string;
  storageKey: string;
  fields: FieldDef[];
  validate?: (values: Record<string, string>) => string[];
}) {
  const drafts = useDraftList<DraftItem>(storageKey);
  const [values, setValues] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<string[]>([]);

  function add() {
    const errs: string[] = [];
    for (const f of fields) {
      const v = (values[f.key] ?? "").trim();
      if (f.required && !v) errs.push(`${f.label} আবশ্যক`);
      if (f.money && v) {
        try { parseTakaToPaisa(v); }
        catch { errs.push(`${f.label}: ঋণাত্মক বা ভুল টাকার পরিমাণ দেওয়া যাবে না`); }
      }
    }
    if (validate) errs.push(...validate(values));
    setErrors(errs);
    if (errs.length > 0) return;
    const parts = fields
      .map((f) => {
        const v = (values[f.key] ?? "").trim();
        if (!v && f.type !== "checkbox") return null;
        if (f.type === "checkbox") return `${f.label}: ${values[f.key] === "yes" ? "হ্যাঁ" : "না"}`;
        if (f.money) return `${f.label}: ${formatPaisa(parseTakaToPaisa(v) ?? 0)}`;
        return `${f.label}: ${v}`;
      })
      .filter(Boolean) as string[];
    drafts.add({
      id: newDraftId(),
      title: (values[fields[0].key] ?? "").trim() || title,
      detail: parts.slice(1).join(" · "),
    });
    setValues({});
  }

  return (
    <section className="panel">
      <h2>{title} — খসড়া তালিকা ({drafts.items.length})</h2>
      <div className="formgrid">
        {fields.map((f) => (
          <label className={f.type === "checkbox" ? "field checkbox" : "field"} key={f.key}>
            {f.type !== "checkbox" && <span>{f.label}{f.required ? " *" : ""}</span>}
            {f.type === "select" ? (
              <select
                value={values[f.key] ?? f.options?.[0] ?? ""}
                onChange={(e) => setValues({ ...values, [f.key]: e.target.value })}
              >
                {f.options?.map((o) => <option key={o} value={o}>{o}</option>)}
              </select>
            ) : f.type === "checkbox" ? (
              <>
                <input
                  type="checkbox"
                  checked={values[f.key] === "yes"}
                  onChange={(e) => setValues({ ...values, [f.key]: e.target.checked ? "yes" : "no" })}
                />
                <span>{f.label}</span>
              </>
            ) : (
              <input
                type={f.type === "date" ? "date" : "text"}
                inputMode={f.money ? "decimal" : undefined}
                value={values[f.key] ?? ""}
                onChange={(e) => setValues({ ...values, [f.key]: e.target.value })}
              />
            )}
          </label>
        ))}
      </div>
      {errors.length > 0 && (
        <div className="errors" role="alert">
          {errors.map((e) => <p key={e}>• {e}</p>)}
        </div>
      )}
      <button className="primary" onClick={add}>খসড়ায় যোগ করুন</button>
      {drafts.items.length === 0 ? (
        <p className="hint">এখনো কিছু যোগ করা হয়নি।</p>
      ) : (
        <ul className="draftlist">
          {drafts.items.map((item) => (
            <li key={item.id}>
              <div>
                <strong>{item.title}</strong>
                {item.detail && <><br /><span className="hint">{item.detail}</span></>}
              </div>
              <button className="ghost" onClick={() => drafts.remove(item.id)}>মুছুন</button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function dateRangeCheck(fromKey: string, toKey: string) {
  return (values: Record<string, string>) => {
    const from = values[fromKey];
    const to = values[toKey];
    if (from && to && to < from) return ["শেষের তারিখ শুরুর তারিখের আগে হতে পারবে না"];
    return [];
  };
}

export default function EntryPage() {
  return (
    <main>
      <header className="hero">
        <span className="badge">Entry / Master — খসড়া মোড</span>
        <h1>মাস্টার ডেটা Entry</h1>
        <div className="notice">
          Supabase এখনো সংযুক্ত নয়। এখানে যোগ করা সবকিছু শুধু এই ব্রাউজারে
          <strong> খসড়া (draft)</strong> হিসেবে থাকবে — database-এ সংরক্ষিত নয়।
          আসল তালিকা পেলে এগুলোই পরে database-এ তোলা হবে।
        </div>
      </header>

      <EntrySection
        title="Branch"
        storageKey="dealer360.branches"
        fields={[
          { key: "name", label: "ব্রাঞ্চের নাম", required: true },
          { key: "code", label: "কোড", required: true },
          { key: "address", label: "ঠিকানা" },
        ]}
      />
      <EntrySection
        title="Sales Channel"
        storageKey="dealer360.channels"
        fields={[
          { key: "name", label: "চ্যানেলের নাম", required: true },
          { key: "note", label: "নোট" },
        ]}
      />
      <EntrySection
        title="Brand"
        storageKey="dealer360.brands"
        fields={[{ key: "name", label: "ব্র্যান্ডের নাম", required: true }]}
      />
      <EntrySection
        title="Product / Model"
        storageKey="dealer360.products"
        fields={[
          { key: "model", label: "মডেল", required: true },
          { key: "brand", label: "ব্র্যান্ড", required: true },
          { key: "category", label: "ক্যাটাগরি" },
        ]}
      />
      <EntrySection
        title="IMEI Inventory"
        storageKey="dealer360.inventory"
        fields={[
          { key: "imei", label: "IMEI", required: true },
          { key: "brand", label: "ব্র্যান্ড", required: true },
          { key: "model", label: "মডেল", required: true },
          { key: "branch", label: "ব্রাঞ্চ", required: true },
          { key: "purchaseCost", label: "ক্রয়মূল্য (টাকা)", required: true, money: true },
        ]}
        validate={(v) =>
          v.imei && !isValidImei(v.imei)
            ? ["IMEI সঠিক নয় — ১৫ অঙ্কের বৈধ IMEI দিন"]
            : []
        }
      />
      <EntrySection
        title="Commission Rule"
        storageKey="dealer360.commissionRules"
        fields={[
          { key: "brand", label: "ব্র্যান্ড", required: true },
          { key: "model", label: "মডেল (সব মডেল হলে ফাঁকা)" },
          { key: "type", label: "ধরন", type: "select", options: ["Fixed (টাকা)", "Percentage (%)"] },
          { key: "amount", label: "পরিমাণ / রেট", required: true, money: true },
          { key: "from", label: "Effective from", type: "date", required: true },
          { key: "to", label: "Effective to", type: "date" },
          { key: "eligibility", label: "Eligibility শর্ত", type: "select", options: ["বিক্রয়ের পর", "অ্যাক্টিভেশনের পর", "ব্র্যান্ড অনুমোদনের পর"] },
        ]}
        validate={dateRangeCheck("from", "to")}
      />
      <EntrySection
        title="Offer / Campaign"
        storageKey="dealer360.offers"
        fields={[
          { key: "name", label: "অফারের নাম", required: true },
          { key: "brand", label: "ব্র্যান্ড" },
          { key: "model", label: "মডেল" },
          { key: "from", label: "শুরু", type: "date", required: true },
          { key: "to", label: "শেষ", type: "date", required: true },
          { key: "stackable", label: "অন্য অফারের সঙ্গে একসঙ্গে চলবে (stackable)", type: "checkbox" },
          { key: "brandSharePercent", label: "ডিসকাউন্টে ব্র্যান্ডের অংশ (%)", required: true },
        ]}
        validate={(v) => {
          const errs = dateRangeCheck("from", "to")(v);
          const pct = Number(v.brandSharePercent);
          if (v.brandSharePercent && (Number.isNaN(pct) || pct < 0 || pct > 100))
            errs.push("ব্র্যান্ডের অংশ ০–১০০%-এর মধ্যে হতে হবে; বাকিটা ডিলারের অংশ");
          return errs;
        }}
      />
    </main>
  );
}
