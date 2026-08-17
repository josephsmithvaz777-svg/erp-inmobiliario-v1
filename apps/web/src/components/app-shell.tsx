"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  Building2,
  ChevronDown,
  ClipboardList,
  FileText,
  HardHat,
  Home,
  Landmark,
  LayoutDashboard,
  LogOut,
  Moon,
  Settings,
  Shield,
  Sun,
  Wallet,
} from "lucide-react";
import { api, clearSession } from "@/lib/api";

type Company = {
  name: string | null;
  city: string | null;
  logo_url: string | null;
};

type User = {
  name: string;
  title: string;
  role_label: string;
};

const NAV = [
  { href: "/", label: "Inicio / Información", icon: Home, group: null },
  {
    label: "Seguridad",
    icon: Shield,
    children: [{ href: "/ajustes/empresa", label: "Empresa" }],
  },
  {
    label: "Ventas",
    icon: ClipboardList,
    children: [
      { href: "/crm/embudo", label: "Resumen ventas" },
      { href: "/crm/clientes", label: "Clientes" },
      { href: "/inventario", label: "Obras" },
      { href: "/crm/prospectos", label: "Visitas / prospectos" },
      { href: "/contratos", label: "Contratos" },
    ],
  },
  {
    label: "Tesorería",
    icon: Wallet,
    children: [
      { href: "/ventas/pagos", label: "Resumen tesorería" },
      { href: "/ventas/separaciones", label: "Registro de tesorería" },
    ],
  },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [company, setCompany] = useState<Company | null>(null);
  const [dark, setDark] = useState(false);
  const [open, setOpen] = useState<string[]>(["Ventas", "Tesorería"]);

  useEffect(() => {
    const token = localStorage.getItem("erp_token");
    if (!token) {
      router.replace("/login");
      return;
    }
    api<{ user: User }>("/me")
      .then((res) => setUser(res.user))
      .catch(() => router.replace("/login"));
    api<Company>("/company").then(setCompany).catch(() => null);
    setDark(document.documentElement.classList.contains("dark"));
  }, [router]);

  const crumb = useMemo(() => {
    const brand = company?.name || "ERP Inmobiliario";
    return `${brand.toUpperCase()}  >  PORTAL ERP`;
  }, [company]);

  function toggleTheme() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
  }

  function logout() {
    api("/logout", { method: "POST" }).catch(() => null);
    clearSession();
    router.replace("/login");
  }

  if (!user) {
    return <div className="grid min-h-screen place-items-center text-sm text-[var(--muted)]">Cargando…</div>;
  }

  return (
    <div className="flex min-h-screen">
      <aside className="flex w-[270px] shrink-0 flex-col border-r border-[var(--line)] bg-[var(--bg-elev)]">
        <div className="flex items-center gap-3 px-5 py-5">
          {company?.logo_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={company.logo_url} alt="" className="h-10 w-10 rounded-xl object-cover" />
          ) : (
            <div className="grid grid-cols-2 gap-1">
              <span className="grid h-5 w-5 place-items-center rounded-md bg-slate-700 text-white"><Settings size={11} /></span>
              <span className="grid h-5 w-5 place-items-center rounded-md bg-teal-600 text-white"><Home size={11} /></span>
              <span className="grid h-5 w-5 place-items-center rounded-md bg-amber-500 text-white"><Landmark size={11} /></span>
              <span className="grid h-5 w-5 place-items-center rounded-md bg-orange-500 text-white"><HardHat size={11} /></span>
            </div>
          )}
          <div>
            <p className="text-sm font-extrabold tracking-wide">{company?.name || "ERP"}</p>
            <p className="text-[11px] uppercase tracking-[0.18em] text-[var(--muted)]">Portal inmobiliario</p>
          </div>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-6">
          {NAV.map((item) => {
            if (!item.children) {
              const active = pathname === item.href;
              const Icon = item.icon;
              return (
                <Link key={item.href} href={item.href!} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[12px] font-semibold uppercase tracking-wide ${active ? "bg-teal-50 text-teal-800 dark:bg-teal-950 dark:text-teal-200" : "text-[var(--muted)] hover:bg-[var(--bg-soft)]"}`}>
                  <Icon size={16} />
                  {item.label}
                </Link>
              );
            }
            const expanded = open.includes(item.label);
            const Icon = item.icon;
            const childActive = item.children.some((c) => pathname === c.href);
            return (
              <div key={item.label}>
                <button
                  onClick={() => setOpen((prev) => prev.includes(item.label) ? prev.filter((x) => x !== item.label) : [...prev, item.label])}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[12px] font-semibold uppercase tracking-wide ${childActive ? "text-[var(--ink)]" : "text-[var(--muted)]"}`}
                >
                  <Icon size={16} />
                  <span className="flex-1 text-left">{item.label}</span>
                  <ChevronDown size={14} className={expanded ? "rotate-180" : ""} />
                </button>
                {expanded && (
                  <div className="ml-6 mb-2 space-y-1 border-l border-[var(--line)] pl-3">
                    {item.children.map((child) => (
                      <Link key={child.href} href={child.href} className={`block rounded-lg px-2 py-1.5 text-[13px] ${pathname === child.href ? "font-semibold text-teal-700" : "text-[var(--muted)] hover:text-[var(--ink)]"}`}>
                        {child.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
          <p className="px-3 pt-4 text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--muted)]">Próximas fases</p>
          {[
            { label: "Producción", icon: LayoutDashboard },
            { label: "Calidad", icon: FileText },
            { label: "Inventario", icon: Building2 },
            { label: "Control vehicular", icon: Landmark },
          ].map((item) => (
            <div key={item.label} className="flex items-center gap-3 rounded-xl px-3 py-2 text-[12px] uppercase tracking-wide text-slate-400">
              <item.icon size={16} />
              {item.label}
            </div>
          ))}
        </nav>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-[var(--line)] bg-[var(--bg-elev)] px-6 py-3">
          <p className="text-[12px] font-semibold tracking-[0.14em] text-[var(--muted)]">{crumb}</p>
          <div className="flex items-center gap-4">
            <button onClick={toggleTheme} className="rounded-full border border-[var(--line)] p-2" aria-label="Tema">
              {dark ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            <div className="flex items-center gap-3">
              <div className="text-right">
                <p className="text-sm font-semibold">{user.name}</p>
                <p className="text-[11px] uppercase tracking-wide text-[var(--muted)]">{user.title || user.role_label}</p>
              </div>
              <div className="grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-teal-500 to-sky-700 text-sm font-bold text-white">
                {user.name.slice(0, 1)}
              </div>
              <button onClick={logout} className="rounded-full p-2 text-[var(--muted)]" title="Salir">
                <LogOut size={16} />
              </button>
            </div>
          </div>
        </header>
        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
