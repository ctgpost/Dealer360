"use client";

import { useState } from "react";
import DraftNotice from "@/components/DraftNotice";
import { useDealerStore } from "@/lib/useStore";
import { targetProgress } from "@/lib/domain";
import { formatPaisa, parseTakaToPaisa } from "@/lib/money";
import { newDraftId, str } from "@/lib/store";

interface SlabRow {
  threshold: string;
  reward: string;
}

export default function TargetsPage() {
  const { state, add, remove } = useDealerStore();
  const [form, setForm] = useState({
    kind: "dealer", month: "", sr: "", brand: "", model: "", branch: "",
    mode: "slab",
  });
  const [slabs, setSlabs] = useState<SlabRow[]>([
    { threshold: "", reward: "" },
  ]);
  const [errors, setErrors] = useState<string[]>([]);

  const set = (key: keyof typeof form) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      setForm({ ...form, [key]: e.target.value });

  function addScheme() {
    const errs: string[] = [];
    if (!form.month) errs.push("মাস আবশ্যক");
    if (form.kind === "sr" && !form.sr.trim()) errs.push("SR টার্গেটে SR-এর নাম আবশ্যক");
    const parsed: { threshold: number; rewardPaisa: number }[] = [];
    for (const row of slabs) {
      if (!row.threshold.trim() && !row.reward.trim()) continue;
      const threshold = Number(row.threshold);
      if (!Number.isInteger(threshold) || threshold <= 0) {
        errs.push("প্রতিটি slab-এর threshold পূর্ণ সংখ্যা হতে হবে");
        continue;
      }
      try {
        const reward = parseTakaToPaisa(row.reward);
        if (reward === null) errs.push("প্রতিটি slab-এর reward আবশ্যক");
        else parsed.push({ threshold, rewardPaisa: reward });
      } catch {
        errs.push("Reward-এ ঋণাত্মক বা ভুল টাকার পরিমাণ দেওয়া যাবে না");
      }
    }
    if (parsed.length === 0) errs.push("অন্তত একটি slab (threshold ও reward) দিন");
    const thresholds = parsed.map((s) => s.threshold);
    if (new Set(thresholds).size !== thresholds.length)
      errs.push("একই threshold দুইবার দেওয়া যাবে না");
    setErrors(errs);
    if (errs.length > 0) return;
    add("targetSchemes", {
      id: newDraftId(),
      createdAt: new Date().toISOString(),
      kind: form.kind,
      month: form.month,
      sr: form.sr.trim(),
      brand: form.brand.trim(),
      model: form.model.trim(),
      branch: form.branch.trim(),
      mode: form.mode,
      slabsJson: JSON.stringify(
        parsed.sort((a, b) => a.threshold - b.threshold),
      ),
    });
    setSlabs([{ threshold: "", reward: "" }]);
  }

  const srOptions = state.srs.map((s) => str(s, "name")).filter(Boolean);

  return (
    <main>
      <header className="hero">
        <span className="badge">Release 2 — Target Incentive, খসড়া মোড</span>
        <h1>টার্গেট ইনসেনটিভ</h1>
        <DraftNotice extra="Achievement খসড়া বিক্রয় থেকে হিসাব করা; মাসিক closing-এর আগে incentive সম্ভাব্য (provisional)।" />
      </header>

      <section className="panel">
        <h2>নতুন Target Scheme (খসড়া)</h2>
        <div className="formgrid">
          <label className="field">
            <span>ধরন</span>
            <select value={form.kind} onChange={set("kind")}>
              <option value="dealer">Dealer target</option>
              <option value="sr">SR target</option>
            </select>
          </label>
          <label className="field">
            <span>মাস *</span>
            <input type="month" value={form.month} onChange={set("month")} />
          </label>
          <label className="field">
            <span>SR (SR target হলে)</span>
            {srOptions.length > 0 ? (
              <select value={form.sr} onChange={set("sr")}>
                <option value="">বেছে নিন</option>
                {srOptions.map((o) => <option key={o} value={o}>{o}</option>)}
              </select>
            ) : (
              <input value={form.sr} onChange={set("sr")} />
            )}
          </label>
          <label className="field">
            <span>ব্র্যান্ড (সব হলে ফাঁকা)</span>
            <input value={form.brand} onChange={set("brand")} />
          </label>
          <label className="field">
            <span>মডেল (সব হলে ফাঁকা)</span>
            <input value={form.model} onChange={set("model")} />
          </label>
          <label className="field">
            <span>ব্রাঞ্চ (সব হলে ফাঁকা)</span>
            <input value={form.branch} onChange={set("branch")} />
          </label>
          <label className="field">
            <span>Slab হিসাবের পদ্ধতি</span>
            <select value={form.mode} onChange={set("mode")}>
              <option value="slab">Slab-wise (শুধু সর্বোচ্চ অর্জিত slab)</option>
              <option value="cumulative">Cumulative (সব অর্জিত slab যোগ)</option>
            </select>
          </label>
        </div>

        <h3>Slab তালিকা</h3>
        {slabs.map((row, i) => (
          <div className="formgrid" key={i}>
            <label className="field">
              <span>Threshold (unit)</span>
              <input
                inputMode="numeric" value={row.threshold}
                onChange={(e) => {
                  const next = [...slabs];
                  next[i] = { ...next[i], threshold: e.target.value };
                  setSlabs(next);
                }}
              />
            </label>
            <label className="field">
              <span>Reward (টাকা)</span>
              <input
                inputMode="decimal" value={row.reward}
                onChange={(e) => {
                  const next = [...slabs];
                  next[i] = { ...next[i], reward: e.target.value };
                  setSlabs(next);
                }}
              />
            </label>
          </div>
        ))}
        <div className="actions">
          <button className="ghost" onClick={() => setSlabs([...slabs, { threshold: "", reward: "" }])}>
            + আরেকটি slab
          </button>
        </div>
        {errors.length > 0 && (
          <div className="errors" role="alert">
            {errors.map((e) => <p key={e}>• {e}</p>)}
          </div>
        )}
        <p>
          <button className="primary" onClick={addScheme}>Scheme খসড়ায় যোগ করুন</button>
        </p>
      </section>

      <section className="panel">
        <h2>Scheme ও Achievement ({state.targetSchemes.length})</h2>
        {state.targetSchemes.length === 0 ? (
          <p className="hint">এখনো কোনো target scheme যোগ করা হয়নি।</p>
        ) : (
          <ul className="draftlist">
            {state.targetSchemes.map((scheme) => {
              const p = targetProgress(state, scheme);
              const kindLabel = str(scheme, "kind") === "sr"
                ? `SR target — ${str(scheme, "sr")}` : "Dealer target";
              const scope = [str(scheme, "brand"), str(scheme, "model"), str(scheme, "branch")]
                .filter(Boolean).join(" · ");
              return (
                <li key={scheme.id}>
                  <div>
                    <strong>{kindLabel}</strong> · {str(scheme, "month")}
                    {scope && <> · {scope}</>} · {str(scheme, "mode") === "cumulative" ? "Cumulative" : "Slab-wise"}
                    <br />
                    Achievement: {p.achievement}/{p.targetUnits} unit ·
                    Shortfall: {p.shortfall} unit ·
                    সম্ভাব্য incentive: {formatPaisa(p.incentivePaisa)}
                    <br />
                    <span className="hint">
                      টার্গেট ছাড়া লাভ {formatPaisa(p.profitWithoutTargetPaisa)} ·
                      সম্ভাব্য টার্গেটসহ লাভ {formatPaisa(p.profitWithTargetPaisa)}
                    </span>
                  </div>
                  <button className="ghost" onClick={() => remove("targetSchemes", scheme.id)}>
                    খসড়া মুছুন
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        <p className="hint">
          একই বিক্রয় dealer ও SR দুই টার্গেটেই গণনা হতে পারে; incentive হিসাব
          আলাদা থাকে। Return করা বিক্রয় achievement-এ ধরা হয় না।
        </p>
      </section>
    </main>
  );
}
