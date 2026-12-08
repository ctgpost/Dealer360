"use client";

import Link from "next/link";
import DraftNotice from "@/components/DraftNotice";
import { useDealerStore } from "@/lib/useStore";
import { formatPaisa } from "@/lib/money";
import { num, str } from "@/lib/store";

export default function InventoryPage() {
  const { state, remove } = useDealerStore();
  const soldImeis = new Set(state.sales.map((s) => s.imei));
  return (
    <main>
      <header className="hero">
        <span className="badge">Inventory — খসড়া মোড</span>
        <h1>IMEI Inventory</h1>
        <DraftNotice extra="এটি আসল স্টক নয়।" />
      </header>
      <section className="panel">
        <h2>খসড়া IMEI তালিকা ({state.inventory.length})</h2>
        {state.inventory.length === 0 ? (
          <p className="hint">
            এখনো কোনো IMEI যোগ করা হয়নি।{" "}
            <Link href="/entry">Entry পেজ থেকে IMEI যোগ করুন</Link>।
          </p>
        ) : (
          <ul className="draftlist">
            {state.inventory.map((item) => (
              <li key={item.id}>
                <div>
                  <strong>IMEI {str(item, "imei")}</strong>
                  {soldImeis.has(str(item, "imei")) && <> · <span className="status">খসড়া বিক্রয়ে আছে</span></>}
                  <br />
                  <span className="hint">
                    {str(item, "brand")} {str(item, "model")} · {str(item, "branch")}
                    {num(item, "purchaseCostPaisa") > 0 &&
                      ` · ক্রয়মূল্য ${formatPaisa(num(item, "purchaseCostPaisa"))}`}
                  </span>
                </div>
                <button className="ghost" onClick={() => remove("inventory", item.id)}>
                  খসড়া মুছুন
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
