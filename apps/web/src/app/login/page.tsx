"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { api, setSession } from "@/lib/api";
import { HardHat, Home, Landmark, Settings } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("admin@erp.test");
  const [password, setPassword] = useState("password");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await api<{ token: string }>("/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      setSession(res.token);
      router.replace("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo iniciar sesión");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-screen place-items-center bg-[radial-gradient(circle_at_top,_#dbeafe,_#eef2f6_45%)] p-6">
      <form onSubmit={onSubmit} className="card w-full max-w-md p-8">
        <div className="mb-6 flex items-center gap-3">
          <div className="grid grid-cols-2 gap-1">
            <span className="grid h-6 w-6 place-items-center rounded-md bg-slate-700 text-white"><Settings size={12} /></span>
            <span className="grid h-6 w-6 place-items-center rounded-md bg-teal-600 text-white"><Home size={12} /></span>
            <span className="grid h-6 w-6 place-items-center rounded-md bg-amber-500 text-white"><Landmark size={12} /></span>
            <span className="grid h-6 w-6 place-items-center rounded-md bg-orange-500 text-white"><HardHat size={12} /></span>
          </div>
          <div>
            <p className="text-lg font-extrabold">ERP Inmobiliario</p>
            <p className="text-xs uppercase tracking-[0.18em] text-[var(--muted)]">Acceso corporativo</p>
          </div>
        </div>
        <label className="mb-3 block text-sm">
          Correo
          <input className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg-soft)] px-3 py-2" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="mb-4 block text-sm">
          Contraseña
          <input type="password" className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg-soft)] px-3 py-2" value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        {error && <p className="mb-3 text-sm text-red-600">{error}</p>}
        <button disabled={loading} className="w-full rounded-xl bg-teal-700 py-2.5 font-semibold text-white disabled:opacity-60">
          {loading ? "Ingresando…" : "Ingresar"}
        </button>
        <p className="mt-4 text-center text-xs text-[var(--muted)]">Demo: admin@erp.test / password</p>
      </form>
    </div>
  );
}
