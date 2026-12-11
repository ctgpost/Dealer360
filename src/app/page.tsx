"use client";

import Link from "next/link";
import { useDealerStore } from "@/lib/useStore";
import { dashboardStats } from "@/lib/domain";
import { formatPaisa } from "@/lib/money";
import { isSupabaseConfigured } from "@/lib/supabase/client";

const modules: { name: string; detail: string; release: string; done?: boolean }[] = [
  { name: "Branch ও Sales Channel", detail: "একাধিক ব্রাঞ্চ ও সব ধরনের বিক্রয় চ্যানেল", release: "Release 1", done: true },
  { name: "Brand, Product ও IMEI Inventory", detail: "প্রতিটি ফোন নির্দিষ্ট IMEI দিয়ে ট্র্যাক", release: "Release 1", done: true },
  { name: "Commission Rules", detail: "মাসে মাসে বদলানো রেট, effective-date ও version", release: "Release 1", done: true },
  { name: "Offers ও Discount Split", detail: "ব্র্যান্ড ও ডিলারের খরচ ভাগ, stacking নিয়ম", release: "Release 1", done: true },
  { name: "Sales POS ও Profit Snapshot", detail: "Manual বিক্রয়মূল্য, automatic কমিশন ও লাভ", release: "Release 1", done: true },
  { name: "লাভের হিসাব (Core Library)", detail: "Integer paisa হিসাব, Pending Commission, আর্থিক test সহ", release: "Release 1", done: true },
  { name: "SR ও Retailer", detail: "ব্র্যান্ড/মডেলভিত্তিক SR কমিশন, রিটেইলার মার্জিনের দুই পদ্ধতি", release: "Release 2", done: true },
  { name: "Target Incentive", detail: "ডিলার ও SR দুই ভিত্তিতে আলাদা হিসাব", release: "Release 2", done: true },
  { name: "Commission Collection", detail: "Claim, approval, partial collection ও outstanding", release: "Release 3", done: true },
  { name: "Reports ও Reconciliation", detail: "Daily/weekly/monthly লাভ, ledger মিলিয়ে দেখা", release: "Release 4", done: true },
];

export default function HomePage() {
  const { state, loaded } = useDealerStore();
  const today = new Date().toISOString().slice(0, 10);
  const stats = dashboardStats(state, today);
  const cards = [
    { label: "আজকের খসড়া বিক্রয়", value: formatPaisa(stats.todaySalesPaisa) },
    { label: "আজকের unit (খসড়া)", value: String(stats.todayUnits) },
    { label: "আজকের accrued লাভ (খসড়া)", value: formatPaisa(stats.todayProfitPaisa) },
    { label: "মোট খসড়া বিক্রয়", value: formatPaisa(stats.totalSalesPaisa) },
    { label: "মোট accrued লাভ (খসড়া)", value: formatPaisa(stats.totalProfitPaisa) },
    { label: "Pending Commission", value: `${stats.pendingCount}টি · জানা ${formatPaisa(stats.pendingKnownPaisa)}` },
  ];
  return (
    <main>
      <header className="hero">
        <span className="badge">সব স্ক্রিনের UI তৈরি (খসড়া মোড), database সংযোগ বাকি</span>
        <h1>Dealer360</h1>
        <p>
          মোবাইল ডিলার হাউসের IMEI-ভিত্তিক Dealer Management ও Profit
          Intelligence সিস্টেম। প্রতিটি ফোনের বিক্রয়, ব্র্যান্ড কমিশন, অফারের
          খরচ, SR কমিশন, রিটেইলার মার্জিন, টার্গেট ইনসেনটিভ ও প্রকৃত লাভ —
          সব একই হিসাবের ধারায়।
        </p>
        <div className="notice">
          POS ও Entry পেজের UI তৈরি। Supabase সংযুক্ত না হওয়ায় এখনকার সব entry
          শুধু এই ব্রাউজারে খসড়া (draft) হিসেবে থাকে — database-এ সংরক্ষিত নয়।
          কোনো নমুনা সংখ্যাকে আসল হিসেবে দেখানো হচ্ছে না।{" "}
          {isSupabaseConfigured
            ? "Supabase সংযোগ কনফিগার করা আছে।"
            : "Supabase এখনো কনফিগার করা হয়নি — .env.example দেখে .env.local তৈরি করতে হবে।"}
        </div>
        <div className="quicklinks">
          <Link href="/pos">POS বিক্রয় খুলুন</Link>
          <Link href="/sales" className="secondary">বিক্রয় তালিকা</Link>
          <Link href="/entry" className="secondary">Entry / Master</Link>
          <Link href="/inventory" className="secondary">Inventory (IMEI)</Link>
          <Link href="/sr-retailer" className="secondary">SR ও Retailer</Link>
          <Link href="/targets" className="secondary">টার্গেট ইনসেনটিভ</Link>
          <Link href="/collection" className="secondary">কমিশন কালেকশন</Link>
          <Link href="/returns" className="secondary">Return / Exchange</Link>
          <Link href="/reports" className="secondary">রিপোর্ট</Link>
        </div>
      </header>

      <section>
        <h2>খসড়া ডেটার সারাংশ {loaded ? "" : "(লোড হচ্ছে…)"}</h2>
        <p className="hint">নিচের সংখ্যাগুলো শুধু এই ব্রাউজারের খসড়া বিক্রয় থেকে হিসাব করা — আসল ব্যবসায়িক হিসাব নয়।</p>
        <div className="statgrid">
          {cards.map((c) => (
            <article className="statcard" key={c.label}>
              <div className="label">{c.label}</div>
              <div className="value">{c.value}</div>
            </article>
          ))}
        </div>
      </section>

      <section>
        <h2>মূল মডিউল ও অবস্থা</h2>
        <div className="grid">
          {modules.map((m) => (
            <article className="card" key={m.name}>
              <span className={m.done ? "status" : "status todo"}>
                {m.release}
                {m.done ? " · UI তৈরি" : " · পরিকল্পনায়"}
              </span>
              <h3>{m.name}</h3>
              <p>{m.detail}</p>
            </article>
          ))}
        </div>
      </section>

      <section>
        <h2>হিসাবের মূল নিয়ম</h2>
        <ol className="steps">
          <li>বিক্রয়মূল্য manual, কমিশন ও লাভের হিসাব automatic।</li>
          <li>Rule না পাওয়া গেলে Pending Commission — অনুমান করে শূন্য নয়।</li>
          <li>ডিসকাউন্টে ডিলারের অংশ দুইবার কাটা হবে না।</li>
          <li>পুরোনো বিক্রয়ের snapshot নতুন রেটে বদলাবে না।</li>
          <li>Return-এ পুরোনো entry মুছবে না, reversal entry হবে।</li>
        </ol>
      </section>

      <footer>
        বিস্তারিত: docs/01-prd.md · docs/02-accounting-rules.md ·
        docs/03-release-plan.md
      </footer>
    </main>
  );
}
