"use client";

import { FormEvent, useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { api, money } from "@/lib/api";

type Lot = { id: number; code: string; status: string; block?: { name: string } };
type Lead = { id: number; person: { first_name: string; last_name: string } };
type Reservation = {
  id: number;
  amount: string;
  status: string;
  reserved_at: string;
  lot?: { code: string; block?: { name: string } };
  lead?: { person: { first_name: string; last_name: string } };
  client?: { person: { first_name: string; last_name: string } };
};

export default function SeparacionesPage() {
  const [rows, setRows] = useState<Reservation[]>([]);
  const [lots, setLots] = useState<Lot[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [form, setForm] = useState({ lot_id: "", lead_id: "", amount: "500" });
  const [error, setError] = useState("");

  async function load() {
    const inventory = await api<{ data: { urbanizations: { stages: { blocks: { lots: Lot[] }[] }[] }[] }[] }>("/inventory");
    const allLots = inventory.data.flatMap((p) => p.urbanizations.flatMap((u) => u.stages.flatMap((s) => s.blocks.flatMap((b) => b.lots.map((l) => ({ ...l, block: b }))))));
    setLots(allLots.filter((l) => l.status === "available"));
    setLeads((await api<{ data: Lead[] }>("/leads")).data);
    setRows((await api<{ data: Reservation[] }>("/reservations")).data);
  }
  useEffect(() => { load(); }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    await api("/reservations", {
      method: "POST",
      body: JSON.stringify({ lot_id: Number(form.lot_id), lead_id: form.lead_id ? Number(form.lead_id) : null, amount: Number(form.amount), method: "cash" }),
    });
    setForm({ ...form, lot_id: "", amount: "500" });
    load();
  }

  async function removeReservation(id: number, label: string) {
    if (!confirm(`¿Anular separación de ${label}?`)) return;
    setError("");
    try {
      await api(`/reservations/${id}`, { method: "DELETE" });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo eliminar");
    }
  }

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold">Separaciones</h1>
      {error && <p className="rounded-xl bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p>}
      <form onSubmit={onSubmit} className="card grid gap-2 p-4 md:grid-cols-4">
        <select className="rounded-xl border border-[var(--line)] px-3 py-2" value={form.lot_id} onChange={(e) => setForm({ ...form, lot_id: e.target.value })}>
          <option value="">Lote disponible</option>
          {lots.map((lot) => <option key={lot.id} value={lot.id}>{lot.block?.name} {lot.code}</option>)}
        </select>
        <select className="rounded-xl border border-[var(--line)] px-3 py-2" value={form.lead_id} onChange={(e) => setForm({ ...form, lead_id: e.target.value })}>
          <option value="">Prospecto</option>
          {leads.map((lead) => <option key={lead.id} value={lead.id}>{lead.person.first_name} {lead.person.last_name}</option>)}
        </select>
        <input className="rounded-xl border border-[var(--line)] px-3 py-2" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
        <button className="rounded-xl bg-teal-700 px-4 py-2 text-white">Separar lote</button>
      </form>
      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-[var(--bg-soft)] text-left text-[var(--muted)]">
            <tr><th className="p-3">Lote</th><th>Cliente</th><th>Monto</th><th>Estado</th><th>Fecha</th><th></th></tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-t border-[var(--line)]">
                <td className="p-3">{row.lot?.block?.name} {row.lot?.code}</td>
                <td>{row.client?.person.first_name || row.lead?.person.first_name}</td>
                <td>{money(row.amount)}</td>
                <td>{row.status}</td>
                <td>{row.reserved_at}</td>
                <td className="p-3">
                  {row.status === "active" && (
                    <button
                      type="button"
                      onClick={() => removeReservation(row.id, `${row.lot?.code}`)}
                      className="text-red-600"
                      title="Anular separación"
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
