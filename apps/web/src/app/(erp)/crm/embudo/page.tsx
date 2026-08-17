"use client";

import { useEffect, useState } from "react";
import { api, money } from "@/lib/api";

type Deal = { id: number; title: string; amount: string; lead?: { person: { first_name: string; last_name: string } } };
type Stage = { id: number; name: string; color: string; deals: Deal[] };

export default function EmbudoPage() {
  const [stages, setStages] = useState<Stage[]>([]);

  async function load() {
    setStages((await api<{ data: Stage[] }>("/pipeline")).data);
  }
  useEffect(() => { load(); }, []);

  async function move(dealId: number, stageId: number) {
    await api(`/deals/${dealId}/move`, { method: "PUT", body: JSON.stringify({ pipeline_stage_id: stageId }) });
    load();
  }

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold">Embudo de ventas</h1>
      <div className="grid gap-4 md:grid-cols-5">
        {stages.map((stage) => (
          <div key={stage.id} className="rounded-2xl bg-[var(--bg-elev)] p-3">
            <p className="mb-3 text-sm font-bold" style={{ color: stage.color }}>{stage.name}</p>
            <div className="space-y-2">
              {stage.deals.map((deal) => (
                <div key={deal.id} className="rounded-xl border border-[var(--line)] bg-[var(--bg-soft)] p-3">
                  <p className="text-sm font-semibold">{deal.title}</p>
                  <p className="text-xs text-[var(--muted)]">{deal.lead?.person.first_name} {deal.lead?.person.last_name}</p>
                  <p className="mt-1 text-sm">{money(deal.amount)}</p>
                  <select className="mt-2 w-full rounded-lg border border-[var(--line)] px-2 py-1 text-xs" defaultValue={stage.id} onChange={(e) => move(deal.id, Number(e.target.value))}>
                    {stages.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
