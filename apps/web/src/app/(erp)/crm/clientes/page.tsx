"use client";

import { FormEvent, useEffect, useState } from "react";
import { api } from "@/lib/api";

type Client = { id: number; notes?: string; person: { first_name: string; last_name: string; document_number: string; phone?: string; email?: string } };

export default function ClientesPage() {
  const [rows, setRows] = useState<Client[]>([]);
  const [form, setForm] = useState({ first_name: "", last_name: "", document_number: "", phone: "", email: "" });

  async function load() {
    const res = await api<{ data: Client[] }>("/clients");
    setRows(res.data);
  }
  useEffect(() => { load(); }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    await api("/clients", { method: "POST", body: JSON.stringify({ ...form, document_type: "dni" }) });
    setForm({ first_name: "", last_name: "", document_number: "", phone: "", email: "" });
    load();
  }

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold">Clientes</h1>
      <form onSubmit={onSubmit} className="card grid gap-2 p-4 md:grid-cols-5">
        <input className="rounded-xl border border-[var(--line)] px-3 py-2" placeholder="Nombres" value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} />
        <input className="rounded-xl border border-[var(--line)] px-3 py-2" placeholder="Apellidos" value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} />
        <input className="rounded-xl border border-[var(--line)] px-3 py-2" placeholder="DNI" value={form.document_number} onChange={(e) => setForm({ ...form, document_number: e.target.value })} />
        <input className="rounded-xl border border-[var(--line)] px-3 py-2" placeholder="Teléfono" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        <button className="rounded-xl bg-teal-700 px-4 py-2 text-white">Registrar</button>
      </form>
      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-[var(--bg-soft)] text-left text-[var(--muted)]">
            <tr><th className="p-3">Cliente</th><th>DNI</th><th>Teléfono</th><th>Correo</th></tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-t border-[var(--line)]">
                <td className="p-3 font-medium">{row.person.first_name} {row.person.last_name}</td>
                <td>{row.person.document_number}</td>
                <td>{row.person.phone}</td>
                <td>{row.person.email}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
