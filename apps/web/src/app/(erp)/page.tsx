"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Building2, FileText, Shield, Users } from "lucide-react";
import { api, money } from "@/lib/api";

type Dashboard = {
  lots: { available: number; reserved: number; sold: number; in_process: number; total: number };
  reservations_active: number;
  income_month: number;
  collections_month: number;
  overdue_installments: number;
};

type Company = {
  name: string | null;
  ruc: string | null;
  address: string | null;
  city: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
};

export default function DashboardPage() {
  const [data, setData] = useState<Dashboard | null>(null);
  const [company, setCompany] = useState<Company | null>(null);

  useEffect(() => {
    api<Dashboard>("/dashboard").then(setData);
    api<Company>("/company").then(setCompany);
  }, []);

  const brand = company?.name || "ERP Inmobiliario";
  const city = company?.city || "Perú";

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-3xl bg-gradient-to-r from-slate-800 via-slate-700 to-teal-800 p-8 text-white shadow-[var(--shadow)]">
        <p className="text-xs uppercase tracking-[0.28em] text-white/70">Dashboard corporativo</p>
        <h1 className="mt-2 text-4xl font-extrabold">{brand}</h1>
        <p className="mt-1 text-sm text-white/80">{city} · construyendo el futuro de tus proyectos</p>
        <div className="mt-6 grid max-w-xl grid-cols-2 gap-3">
          <div className="rounded-2xl bg-white/10 p-4 backdrop-blur">
            <p className="text-3xl font-bold">{data?.lots.total ?? "—"}</p>
            <p className="text-xs uppercase tracking-wide text-white/70">Lotes en inventario</p>
          </div>
          <div className="rounded-2xl bg-white/10 p-4 backdrop-blur">
            <p className="text-3xl font-bold">{data?.lots.sold ?? "—"}</p>
            <p className="text-xs uppercase tracking-wide text-white/70">Lotes vendidos</p>
          </div>
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-4">
        <Kpi label="Disponibles" value={data?.lots.available} />
        <Kpi label="Separados" value={data?.lots.reserved} />
        <Kpi label="Ingresos del mes" value={data ? money(data.income_month) : "—"} />
        <Kpi label="Cuotas en mora" value={data?.overdue_installments} warn />
      </div>

      <section className="card p-6">
        <h2 className="text-lg font-bold">Información corporativa</h2>
        <p className="mt-1 text-sm text-[var(--muted)]">
          {company?.name
            ? "Datos de la empresa configurados en Ajustes."
            : "Aún no hay marca cargada. Un administrador puede completar nombre, RUC y logo sin redeploy."}
        </p>
        <div className="mt-4 grid gap-3 text-sm md:grid-cols-2">
          <p><span className="text-[var(--muted)]">Dirección:</span> {company?.address || "—"}</p>
          <p><span className="text-[var(--muted)]">Web:</span> {company?.website || "—"}</p>
          <p><span className="text-[var(--muted)]">Teléfono:</span> {company?.phone || "—"}</p>
          <p><span className="text-[var(--muted)]">Correo:</span> {company?.email || "—"}</p>
          <p><span className="text-[var(--muted)]">RUC:</span> {company?.ruc || "—"}</p>
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-bold">Navegación del ERP · acceso directo</h2>
        <div className="grid gap-3 md:grid-cols-4">
          <Quick href="/ajustes/empresa" icon={Shield} title="Roles y permisos" subtitle="Ajustes de empresa" />
          <Quick href="/crm/clientes" icon={Users} title="Clientes" subtitle="CRM básico" />
          <Quick href="/inventario" icon={Building2} title="Obras" subtitle="Proyectos y lotes" />
          <Quick href="/contratos" icon={FileText} title="Contratos" subtitle="PDF automático" />
        </div>
      </section>
    </div>
  );
}

function Kpi({ label, value, warn }: { label: string; value?: number | string; warn?: boolean }) {
  return (
    <div className="kpi">
      <p className="text-xs uppercase tracking-wide text-[var(--muted)]">{label}</p>
      <p className={`mt-2 text-2xl font-bold ${warn && Number(value) > 0 ? "text-amber-600" : ""}`}>{value ?? "—"}</p>
    </div>
  );
}

function Quick({ href, icon: Icon, title, subtitle }: { href: string; icon: typeof Shield; title: string; subtitle: string }) {
  return (
    <Link href={href} className="card flex items-center gap-3 p-4 hover:border-teal-300">
      <span className="grid h-11 w-11 place-items-center rounded-2xl bg-teal-50 text-teal-700">
        <Icon size={18} />
      </span>
      <span>
        <span className="block font-semibold">{title}</span>
        <span className="text-xs text-[var(--muted)]">{subtitle}</span>
      </span>
    </Link>
  );
}
