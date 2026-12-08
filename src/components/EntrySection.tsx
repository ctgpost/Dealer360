"use client";

import { useState } from "react";
import { useDealerStore } from "@/lib/useStore";
import { newDraftId, str, type CollectionName, type DraftRecord } from "@/lib/store";
import { isValidImei, parseTakaToPaisa, formatPaisa } from "@/lib/money";

export interface FieldDef {
  key: string;
  label: string;
  type?: "text" | "date" | "select" | "checkbox" | "month";
  options?: string[];
  required?: boolean;
  money?: boolean;
}

export function EntrySection({
  title, collection, fields, validate, titleOf, detailOf,
}: {
  title: string;
  collection: CollectionName;
  fields: FieldDef[];
  validate?: (values: Record<string, string>) => string[];
  titleOf?: (item: DraftRecord) => string;
  detailOf?: (item: DraftRecord) => string;
}) {
  const { state, add, remove } = useDealerStore();
  const items = state[collection] as DraftRecord[];
  const [values, setValues] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<string[]>([]);

  function addItem() {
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
    const record: DraftRecord = {
      id: newDraftId(),
      createdAt: new Date().toISOString(),
    };
    for (const f of fields) {
      const v = (values[f.key] ?? "").trim();
      if (f.type === "checkbox") record[f.key] = values[f.key] === "yes";
      else if (f.money) record[`${f.key}Paisa`] = parseTakaToPaisa(v) ?? 0;
      else if (v) record[f.key] = v;
      else if (f.type === "select" && f.options?.[0]) record[f.key] = f.options[0];
    }
    add(collection, record);
    setValues({});
  }

  const defaultTitle = (item: DraftRecord) =>
    str(item, fields[0].key) || title;
  const defaultDetail = (item: DraftRecord) =>
    fields.slice(1).map((f) => {
      if (f.money) {
        const v = item[`${f.key}Paisa`];
        return typeof v === "number" && v !== 0
          ? `${f.label}: ${formatPaisa(v)}` : null;
      }
      if (f.type === "checkbox") return `${f.label}: ${item[f.key] ? "হ্যাঁ" : "না"}`;
      const v = str(item, f.key);
      return v ? `${f.label}: ${v}` : null;
    }).filter(Boolean).join(" · ");

  return (
    <section className="panel">
      <h2>{title} — খসড়া তালিকা ({items.length})</h2>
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
                type={f.type === "date" ? "date" : f.type === "month" ? "month" : "text"}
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
      <button className="primary" onClick={addItem}>খসড়ায় যোগ করুন</button>
      {items.length === 0 ? (
        <p className="hint">এখনো কিছু যোগ করা হয়নি।</p>
      ) : (
        <ul className="draftlist">
          {items.map((item) => (
            <li key={item.id}>
              <div>
                <strong>{(titleOf ?? defaultTitle)(item)}</strong>
                {(detailOf ?? defaultDetail)(item) && (
                  <><br /><span className="hint">{(detailOf ?? defaultDetail)(item)}</span></>
                )}
              </div>
              <button className="ghost" onClick={() => remove(collection, item.id)}>মুছুন</button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function dateRangeCheck(fromKey: string, toKey: string) {
  return (values: Record<string, string>) => {
    const from = values[fromKey];
    const to = values[toKey];
    if (from && to && to < from) return ["শেষের তারিখ শুরুর তারিখের আগে হতে পারবে না"];
    return [];
  };
}

