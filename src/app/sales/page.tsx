"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import DraftNotice, { breakdownLabels } from "@/components/DraftNotice";
import { useDealerStore } from "@/lib/useStore";
import { filterSales, isReturned } from "@/lib/domain";
import { formatPaisa } from "@/lib/money";

export default function SalesPage() {
  const { state, loaded, remove } = useDealerStore();
  const [query, setQuery] = useState("");
  const [date, setDate] = useState("");
  const [branch, setBranch] = useState("");
  const [channel, setChannel] = useState("");
  const [sr, setSr] = useState("");
  const [brand, setBrand] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);

  const options = (values: string[]) =>
    [...new Set(values.filter(Boolean))].sort();
  const filtered = useMemo(
    () => filterSales(state.sales, { query, date, branch, channel, sr, brand }),
    [state.sales, query, date, branch, channel, sr, brand],
  );
  const totalProfit = filtered
    .filter((s) => !isReturned(s, state))
    .reduce((a, s) => a + s.profitPaisa, 0);

  const select = (
    label: string,
    value: string,
    set: (v: string) => void,
    opts: string[],
  ) => (
    <label className="field">
      <span>{label}</span>
      <select value={value} onChange={(e) => set(e.target.value)}>
        <option value="">সব</option>
        {opts.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    </label>
  );

  return (
    <main>
      <header className="hero">
        <span className="badge">Sales — খসড়া মোড</span>
        <h1>বিক্রয় তালিকা</h1>
        <DraftNotice />
      </header>

      <section className="panel">
        <h2>খোঁজ ও ফিল্টার</h2>
        <div className="formgrid">
          <label className="field">
            <span>খুঁজুন (IMEI / মডেল / কাস্টমার / SR)</span>
            <input value={query} onChange={(e) => setQuery(e.target.value)} />
          </label>
          <label className="field">
            <span>তারিখ</span>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
          {select("ব্রাঞ্চ", branch, setBranch, options(state.sales.map((s) => s.branch)))}
          {select("চ্যানেল", channel, setChannel, options(state.sales.map((s) => s.channel)))}
          {select("SR", sr, setSr, options(state.sales.map((s) => s.sr)))}
          {select("ব্র্যান্ড", brand, setBrand, options(state.sales.map((s) => s.brand)))}
        </div>
        <p className="hint">
          {loaded ? `${filtered.length}টি খসড়া বিক্রয়` : "লোড হচ্ছে…"} ·
          মোট accrued লাভ (return বাদে): <strong>{formatPaisa(totalProfit)}</strong>
        </p>
      </section>

      <section className="panel">
        <h2>খসড়া বিক্রয়</h2>
        {filtered.length === 0 ? (
          <p className="hint">
            কোনো খসড়া বিক্রয় পাওয়া যায়নি। <Link href="/pos">POS থেকে খসড়া বিক্রয় যোগ করুন</Link>।
          </p>
        ) : (
          <ul className="draftlist">
            {filtered.map((s) => {
              const returned = isReturned(s, state);
              let breakdown: Record<string, number> = {};
              try { breakdown = JSON.parse(s.breakdownJson || "{}"); } catch { breakdown = {}; }
              return (
                <li key={s.id}>
                  <div>
                    <strong>{s.brand} {s.model}</strong> · IMEI {s.imei || "—"}
                    {returned && <> · <span className="status todo">Returned</span></>}
                    <br />
                    <span className="hint">
                      {s.createdAt.slice(0, 10)} · {s.branch} · {s.channel}
                      {s.customer && ` · ${s.customer}`}
                      {s.retailer && ` · রিটেইলার: ${s.retailer}`}
                      {s.sr && ` · SR: ${s.sr}`} · {s.status}
                    </span>
                    <br />
                    বিক্রয় {formatPaisa(s.netPricePaisa)} · লাভ {formatPaisa(s.profitPaisa)}
                    {s.pendingCommissionPaisa !== null && s.pendingCommissionPaisa !== undefined &&
                      <> · সম্ভাব্য কমিশন {formatPaisa(s.pendingCommissionPaisa)}</>}
                    {openId === s.id && (
                      <table className="breakdown">
                        <tbody>
                          {Object.entries(breakdown).map(([k, v]) => (
                            <tr key={k}>
                              <td>{breakdownLabels[k] ?? k}</td>
                              <td className="num">{formatPaisa(v)}</td>
                            </tr>
                          ))}
                          <tr>
                            <td>কমিশনের অবস্থা</td>
                            <td className="num">{s.commissionChoice}</td>
                          </tr>
                          <tr className="total">
                            <td>Accrued নেট লাভ</td>
                            <td className="num">{formatPaisa(s.profitPaisa)}</td>
                          </tr>
                        </tbody>
                      </table>
                    )}
                  </div>
                  <div className="actions">
                    <button className="ghost" onClick={() => setOpenId(openId === s.id ? null : s.id)}>
                      {openId === s.id ? "বন্ধ করুন" : "বিস্তারিত"}
                    </button>
                    <button className="ghost" onClick={() => remove("sales", s.id)}>
                      খসড়া মুছুন
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        <p className="hint">
          মাস্টার তালিকায় {state.branches.length}টি ব্রাঞ্চ, {state.brands.length}টি ব্র্যান্ড খসড়া আছে।
        </p>
      </section>
    </main>
  );
}
