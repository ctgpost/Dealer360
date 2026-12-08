"use client";

import Link from "next/link";
import { useDraftList } from "@/lib/drafts";

interface DraftItem {
  id: string;
  title: string;
  detail: string;
}

export default function InventoryPage() {
  const inventory = useDraftList<DraftItem>("dealer360.inventory");

  return (
    <main>
      <header className="hero">
        <span className="badge">Inventory — খসড়া মোড</span>
        <h1>IMEI Inventory</h1>
        <div className="notice">
          Supabase সংযুক্ত না হওয়ায় এখানে শুধু এই ব্রাউজারে খসড়া হিসেবে যোগ করা
          IMEI-গুলো দেখা যাচ্ছে। এটি আসল স্টক নয়।
        </div>
      </header>

      <section className="panel">
        <h2>খসড়া IMEI তালিকা ({inventory.items.length})</h2>
        {inventory.items.length === 0 ? (
          <p className="hint">
            এখনো কোনো IMEI যোগ করা হয়নি।{" "}
            <Link href="/entry">Entry পেজ থেকে IMEI যোগ করুন</Link>।
          </p>
        ) : (
          <ul className="draftlist">
            {inventory.items.map((item) => (
              <li key={item.id}>
                <div>
                  <strong>IMEI {item.title}</strong>
                  {item.detail && <><br /><span className="hint">{item.detail}</span></>}
                </div>
                <button className="ghost" onClick={() => inventory.remove(item.id)}>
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
