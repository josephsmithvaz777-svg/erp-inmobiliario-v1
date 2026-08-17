"use client";

import { FormEvent, useEffect, useState } from "react";
import { api } from "@/lib/api";

type Client = { id: number; person: { first_name: string; last_name: string } };
type Lot = { id: number; code: string };
type Contract = { id: number; number: string; status: string; pdf_url?: string; client?: { person: { first_name: string; last_name: string } }; lot?: { code: string } };

export default function ContratosPage() {
  const [rows, setRows] = useState<Contract[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [lots, setLots] = useState<Lot[]>([]);
  const [form, setForm] = useState({ client_id: "", lot_id: "" });

  async function load() {
    setRows((await api<{ data: Contract[] }>("/contracts")).data);
    setClients((await api<{ data: Client[] }>("/clients")).data);
    const inventory = await api<{ data: { urbanizations: { stages: { blocks: { lots: Lot[] }[] }[] }[] }[] }>("/inventory");
    setLots(inventory.data.flatMap((p) => p.urbanizations.flatMap((u) => u.stages.flatMap((s) => s.blocks.flatMap((b) => b.lots)))));
  }
  useEffect(() => { load(); }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    await api("/contracts", { method: "POST", body: JSON.stringify({ client_id: Number(form.client_id), lot_id: Number(form.lot_id) }) });
    load();
  }

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold">Contratos</h1>
      <form onSubmit={onSubmit} className="card grid gap-2 p-4 md:grid-cols-3">
        <select className="rounded-xl border border-[var(--line)] px-3 py-2" value={form.client_id} onChange={(e) => setForm({ ...form, client_id: e.target.value })}>
          <option value="">Cliente</option>
          {clients.map((c) => <option key={c.id} value={c.id}>{c.person.first_name} {c.person.last_name}</option>)}
        </select>
        <select className="rounded-xl border border-[var(--line)] px-3 py-2" value={form.lot_id} onChange={(e) => setForm({ ...form, lot_id: e.target.value })}>
          <option value="">Lote</option>
          {lots.map((l) => <option key={l.id} value={l.id}>{l.code}</option>)}
        </select>
        <button className="rounded-xl bg-teal-700 px-4 py-2 text-white">Generar PDF</button>
      </form>
      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-[var(--bg-soft)] text-left text-[var(--muted)]">
            <tr><th className="p-3">Número</th><th>Cliente</th><th>Lote</th><th>Estado</th><th></th></tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-t border-[var(--line)]">
                <td className="p-3 font-medium">{row.number}</td>
                <td>{row.client?.person.first_name} {row.client?.person.last_name}</td>
                <td>{row.lot?.code}</td>
                <td>{row.status}</td>
                <td className="p-3">
                  <button className="text-teal-700" onClick={() => api(`/contracts/${row.id}/generate`, { method: "POST" }).then(load)}>Regenerar</button>
                  {" · "}
                  <button className="text-teal-700" onClick={async () => {
                    const token = localStorage.getItem("erp_token");
                    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL ?? "/api"}/contracts/${row.id}/pdf`, { headers: { Authorization: `Bearer ${token}` } });
                    const blob = await res.blob();
                    const url = URL.createObjectURL(blob);
                    window.open(url, "_blank");
                  }}>Descargar</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
