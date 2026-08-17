"use client";

import { FormEvent, useEffect, useState } from "react";
import { api } from "@/lib/api";

type Lead = { id: number; source?: string; status: string; person: { first_name: string; last_name: string; phone?: string; document_number: string } };

export default function ProspectosPage() {
  const [rows, setRows] = useState<Lead[]>([]);
  const [form, setForm] = useState({ first_name: "", last_name: "", document_number: "", phone: "", source: "Visita" });
  const [note, setNote] = useState("");

  async function load() {
    setRows((await api<{ data: Lead[] }>("/leads")).data);
  }
  useEffect(() => { load(); }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    await api("/leads", { method: "POST", body: JSON.stringify({ ...form, document_type: "dni" }) });
    setForm({ first_name: "", last_name: "", document_number: "", phone: "", source: "Visita" });
    load();
  }

  async function follow(id: number) {
    if (!note) return;
    await api("/activities", { method: "POST", body: JSON.stringify({ lead_id: id, type: "note", subject: "Seguimiento", body: note }) });
    setNote("");
  }

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold">Prospectos y visitas</h1>
      <form onSubmit={onSubmit} className="card grid gap-2 p-4 md:grid-cols-5">
        <input className="rounded-xl border border-[var(--line)] px-3 py-2" placeholder="Nombres" value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} />
        <input className="rounded-xl border border-[var(--line)] px-3 py-2" placeholder="Apellidos" value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} />
        <input className="rounded-xl border border-[var(--line)] px-3 py-2" placeholder="DNI" value={form.document_number} onChange={(e) => setForm({ ...form, document_number: e.target.value })} />
        <input className="rounded-xl border border-[var(--line)] px-3 py-2" placeholder="Teléfono" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        <button className="rounded-xl bg-teal-700 px-4 py-2 text-white">Registrar</button>
      </form>
      <div className="space-y-3">
        {rows.map((row) => (
          <div key={row.id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
            <div>
              <p className="font-semibold">{row.person.first_name} {row.person.last_name}</p>
              <p className="text-sm text-[var(--muted)]">{row.person.document_number} · {row.source} · {row.status}</p>
            </div>
            <div className="flex gap-2">
              <input className="rounded-xl border border-[var(--line)] px-3 py-2" placeholder="Nota de seguimiento" value={note} onChange={(e) => setNote(e.target.value)} />
              <button onClick={() => follow(row.id)} className="rounded-xl border border-[var(--line)] px-3">Guardar</button>
              <button onClick={() => api(`/leads/${row.id}/convert`, { method: "POST" }).then(load)} className="rounded-xl bg-slate-800 px-3 py-2 text-white">Convertir a cliente</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
