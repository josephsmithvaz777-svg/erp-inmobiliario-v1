"use client";

import { FormEvent, useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { api, money } from "@/lib/api";

type Installment = { id: number; number: number; type: string; due_date: string; amount: string; paid_amount: string; status: string };
type Plan = { id: number; total_amount: string; client?: { person: { first_name: string; last_name: string } }; lot?: { code: string }; installments: Installment[] };
type Payment = { id: number; amount: string; method: string; paid_at: string; client?: { person: { first_name: string } } };
type Client = { id: number; person: { first_name: string; last_name: string } };
type Lot = { id: number; code: string };

export default function PagosPage() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [lots, setLots] = useState<Lot[]>([]);
  const [planForm, setPlanForm] = useState({ client_id: "", lot_id: "", total_amount: "35000", down_payment: "5000", installment_count: "10" });
  const [payForm, setPayForm] = useState({ installment_id: "", amount: "", method: "yape" });
  const [error, setError] = useState("");

  async function load() {
    setPlans((await api<{ data: Plan[] }>("/payment-plans")).data);
    setPayments((await api<{ data: Payment[] }>("/payments")).data);
    setClients((await api<{ data: Client[] }>("/clients")).data);
    const inventory = await api<{ data: { urbanizations: { stages: { blocks: { lots: Lot[] }[] }[] }[] }[] }>("/inventory");
    setLots(inventory.data.flatMap((p) => p.urbanizations.flatMap((u) => u.stages.flatMap((s) => s.blocks.flatMap((b) => b.lots)))));
  }
  useEffect(() => { load(); }, []);

  async function createPlan(e: FormEvent) {
    e.preventDefault();
    await api("/payment-plans", { method: "POST", body: JSON.stringify({ ...planForm, client_id: Number(planForm.client_id), lot_id: Number(planForm.lot_id), total_amount: Number(planForm.total_amount), down_payment: Number(planForm.down_payment), installment_count: Number(planForm.installment_count) }) });
    load();
  }

  async function removePlan(id: number, label: string) {
    if (!confirm(`¿Eliminar el plan de pagos de ${label}? Se borrarán cuotas y pagos registrados.`)) return;
    setError("");
    try {
      await api(`/payment-plans/${id}`, { method: "DELETE" });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo eliminar");
    }
  }

  async function pay(e: FormEvent) {
    e.preventDefault();
    await api("/payments", { method: "POST", body: JSON.stringify({ installment_id: Number(payForm.installment_id), amount: Number(payForm.amount), method: payForm.method }) });
    setPayForm({ ...payForm, amount: "" });
    load();
  }

  const installments = plans.flatMap((p) => p.installments.map((i) => ({ ...i, label: `${p.client?.person.first_name} · cuota ${i.number}` })));

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold">Tesorería · cuotas y pagos</h1>
      {error && <p className="rounded-xl bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p>}
      <form onSubmit={createPlan} className="card grid gap-2 p-4 md:grid-cols-5">
        <select className="rounded-xl border border-[var(--line)] px-3 py-2" value={planForm.client_id} onChange={(e) => setPlanForm({ ...planForm, client_id: e.target.value })}>
          <option value="">Cliente</option>
          {clients.map((c) => <option key={c.id} value={c.id}>{c.person.first_name} {c.person.last_name}</option>)}
        </select>
        <select className="rounded-xl border border-[var(--line)] px-3 py-2" value={planForm.lot_id} onChange={(e) => setPlanForm({ ...planForm, lot_id: e.target.value })}>
          <option value="">Lote</option>
          {lots.map((l) => <option key={l.id} value={l.id}>{l.code}</option>)}
        </select>
        <input className="rounded-xl border border-[var(--line)] px-3 py-2" value={planForm.total_amount} onChange={(e) => setPlanForm({ ...planForm, total_amount: e.target.value })} />
        <input className="rounded-xl border border-[var(--line)] px-3 py-2" value={planForm.installment_count} onChange={(e) => setPlanForm({ ...planForm, installment_count: e.target.value })} />
        <button className="rounded-xl bg-slate-800 px-4 py-2 text-white">Generar cuotas</button>
      </form>
      <form onSubmit={pay} className="card grid gap-2 p-4 md:grid-cols-4">
        <select className="rounded-xl border border-[var(--line)] px-3 py-2" value={payForm.installment_id} onChange={(e) => setPayForm({ ...payForm, installment_id: e.target.value })}>
          <option value="">Cuota</option>
          {installments.filter((i) => i.status !== "paid").map((i) => <option key={i.id} value={i.id}>{i.label} · {money(i.amount)}</option>)}
        </select>
        <input className="rounded-xl border border-[var(--line)] px-3 py-2" placeholder="Monto" value={payForm.amount} onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })} />
        <select className="rounded-xl border border-[var(--line)] px-3 py-2" value={payForm.method} onChange={(e) => setPayForm({ ...payForm, method: e.target.value })}>
          <option value="cash">Efectivo</option>
          <option value="yape">Yape</option>
          <option value="plin">Plin</option>
          <option value="transfer">Transferencia</option>
        </select>
        <button className="rounded-xl bg-teal-700 px-4 py-2 text-white">Registrar pago</button>
      </form>
      {plans.map((plan) => (
        <div key={plan.id} className="card p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-semibold">{plan.client?.person.first_name} {plan.client?.person.last_name} · {plan.lot?.code} · {money(plan.total_amount)}</p>
            <button
              type="button"
              onClick={() => removePlan(plan.id, `${plan.client?.person.first_name} ${plan.lot?.code}`)}
              className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-1.5 text-sm text-red-600"
            >
              <Trash2 size={14} /> Eliminar plan
            </button>
          </div>
          <div className="mt-3 grid gap-2 md:grid-cols-4">
            {plan.installments.map((i) => (
              <div key={i.id} className={`lot lot-${i.status === "overdue" ? "reserved" : i.status === "paid" ? "available" : "sold"}`}>
                <p>{i.type === "down_payment" ? "Inicial" : `Cuota ${i.number}`}</p>
                <p>{money(i.amount)} / pagado {money(i.paid_amount)}</p>
                <p>{i.due_date} · {i.status}</p>
              </div>
            ))}
          </div>
        </div>
      ))}
      <div className="card p-4">
        <h2 className="mb-2 font-bold">Historial de pagos</h2>
        {payments.map((p) => (
          <p key={p.id} className="border-t border-[var(--line)] py-2 text-sm">{p.paid_at} · {p.client?.person.first_name} · {money(p.amount)} · {p.method}</p>
        ))}
      </div>
    </div>
  );
}
