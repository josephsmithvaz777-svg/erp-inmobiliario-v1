"use client";

import { FormEvent, useEffect, useState } from "react";
import { api, getToken } from "@/lib/api";

type Company = {
  name: string | null;
  ruc: string | null;
  address: string | null;
  city: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  logo_url: string | null;
};

export default function EmpresaPage() {
  const [form, setForm] = useState<Company>({ name: "", ruc: "", address: "", city: "", phone: "", email: "", website: "", logo_url: null });
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    api<Company>("/company").then((c) => setForm({
      name: c.name ?? "",
      ruc: c.ruc ?? "",
      address: c.address ?? "",
      city: c.city ?? "",
      phone: c.phone ?? "",
      email: c.email ?? "",
      website: c.website ?? "",
      logo_url: c.logo_url,
    }));
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const { logo_url, ...payload } = form;
    void logo_url;
    await api("/company", { method: "PUT", body: JSON.stringify(payload) });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  async function upload(file: File) {
    const body = new FormData();
    body.append("logo", file);
    const token = getToken();
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/company/logo`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body,
    });
    const data = await res.json();
    setForm((prev) => ({ ...prev, logo_url: data.logo_url }));
  }

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold">Ajustes · Empresa</h1>
      <p className="text-sm text-[var(--muted)]">La marca no está hardcodeada. Si dejas los campos vacíos, el ERP se muestra como producto genérico.</p>
      <form onSubmit={onSubmit} className="card grid gap-3 p-6 md:grid-cols-2">
        <label className="text-sm">Nombre<input className="mt-1 w-full rounded-xl border border-[var(--line)] px-3 py-2" value={form.name ?? ""} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
        <label className="text-sm">RUC<input className="mt-1 w-full rounded-xl border border-[var(--line)] px-3 py-2" value={form.ruc ?? ""} onChange={(e) => setForm({ ...form, ruc: e.target.value })} /></label>
        <label className="text-sm">Dirección<input className="mt-1 w-full rounded-xl border border-[var(--line)] px-3 py-2" value={form.address ?? ""} onChange={(e) => setForm({ ...form, address: e.target.value })} /></label>
        <label className="text-sm">Ciudad<input className="mt-1 w-full rounded-xl border border-[var(--line)] px-3 py-2" value={form.city ?? ""} onChange={(e) => setForm({ ...form, city: e.target.value })} /></label>
        <label className="text-sm">Teléfono<input className="mt-1 w-full rounded-xl border border-[var(--line)] px-3 py-2" value={form.phone ?? ""} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></label>
        <label className="text-sm">Correo<input className="mt-1 w-full rounded-xl border border-[var(--line)] px-3 py-2" value={form.email ?? ""} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
        <label className="text-sm md:col-span-2">Sitio web<input className="mt-1 w-full rounded-xl border border-[var(--line)] px-3 py-2" value={form.website ?? ""} onChange={(e) => setForm({ ...form, website: e.target.value })} /></label>
        <label className="text-sm">Logo
          <input type="file" accept="image/*" className="mt-1 block" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
        </label>
        {form.logo_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={form.logo_url} alt="Logo" className="h-16 w-16 rounded-xl object-cover" />
        )}
        <div className="md:col-span-2">
          <button className="rounded-xl bg-teal-700 px-5 py-2 text-white">Guardar</button>
          {saved && <span className="ml-3 text-sm text-teal-700">Guardado</span>}
        </div>
      </form>
    </div>
  );
}
