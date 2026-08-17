"use client";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { Map } from "lucide-react";
import { api, money } from "@/lib/api";

type Lot = { id: number; code: string; price: string; area_m2: string; status: string; polygon?: unknown };
type Block = { id: number; name: string; lots: Lot[] };
type Stage = { id: number; name: string; blocks: Block[] };
type Urb = { id: number; name: string; stages: Stage[] };
type Project = { id: number; name: string; city?: string; plan_url?: string | null; urbanizations: Urb[] };

const STATUS: Record<string, string> = {
  available: "Disponible",
  reserved: "Separado",
  sold: "Vendido",
  in_process: "En proceso",
  cancelled: "Anulado",
};

export default function InventoryPage() {
  const [tree, setTree] = useState<Project[]>([]);
  const [projectName, setProjectName] = useState("");
  const [lotCode, setLotCode] = useState("");
  const [lotPrice, setLotPrice] = useState("35000");
  const [blockId, setBlockId] = useState<number | "">("");
  const [error, setError] = useState("");

  const [structProjectId, setStructProjectId] = useState<number | "">("");
  const [urbName, setUrbName] = useState("");
  const [urbId, setUrbId] = useState<number | "">("");
  const [stageName, setStageName] = useState("");
  const [stageId, setStageId] = useState<number | "">("");
  const [blockName, setBlockName] = useState("");
  const [structMsg, setStructMsg] = useState("");

  const structProject = useMemo(
    () => tree.find((p) => p.id === structProjectId) ?? null,
    [tree, structProjectId],
  );
  const urbanizations = structProject?.urbanizations ?? [];
  const stages = urbanizations.find((u) => u.id === urbId)?.stages ?? [];

  async function load() {
    const res = await api<{ data: Project[] }>("/inventory");
    setTree(res.data);
    const firstBlock = res.data[0]?.urbanizations[0]?.stages[0]?.blocks[0];
    if (firstBlock) setBlockId(firstBlock.id);
    if (!structProjectId && res.data[0]) setStructProjectId(res.data[0].id);
  }

  useEffect(() => { load().catch(console.error); }, []);

  useEffect(() => {
    if (!structProject) return;
    const firstUrb = structProject.urbanizations[0];
    setUrbId(firstUrb?.id ?? "");
    setStageId(firstUrb?.stages[0]?.id ?? "");
  }, [structProjectId, structProject]);

  useEffect(() => {
    const firstStage = stages[0];
    if (firstStage) setStageId(firstStage.id);
    else setStageId("");
  }, [urbId, stages]);

  async function addProject(e: FormEvent) {
    e.preventDefault();
    await api("/projects", { method: "POST", body: JSON.stringify({ name: projectName, city: "Tarapoto" }) });
    setProjectName("");
    load();
  }

  async function addUrbanization(e: FormEvent) {
    e.preventDefault();
    if (!structProjectId || !urbName.trim()) return;
    setStructMsg("");
    setError("");
    try {
      await api(`/projects/${structProjectId}/urbanizations`, {
        method: "POST",
        body: JSON.stringify({ name: urbName.trim() }),
      });
      setUrbName("");
      setStructMsg("Urbanización creada.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    }
  }

  async function addStage(e: FormEvent) {
    e.preventDefault();
    if (!urbId || !stageName.trim()) return;
    setStructMsg("");
    setError("");
    try {
      await api(`/urbanizations/${urbId}/stages`, {
        method: "POST",
        body: JSON.stringify({ name: stageName.trim() }),
      });
      setStageName("");
      setStructMsg("Etapa creada.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    }
  }

  async function addBlock(e: FormEvent) {
    e.preventDefault();
    if (!stageId || !blockName.trim()) return;
    setStructMsg("");
    setError("");
    try {
      await api(`/stages/${stageId}/blocks`, {
        method: "POST",
        body: JSON.stringify({ name: blockName.trim() }),
      });
      setBlockName("");
      setStructMsg("Manzana creada.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    }
  }

  async function addLot(e: FormEvent) {
    e.preventDefault();
    if (!blockId) return;
    setError("");
    try {
      await api(`/blocks/${blockId}/lots`, {
        method: "POST",
        body: JSON.stringify({ code: lotCode, price: Number(lotPrice), area_m2: 120 }),
      });
      setLotCode("");
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    }
  }

  const allBlocks = tree.flatMap((p) =>
    p.urbanizations.flatMap((u) =>
      u.stages.flatMap((s) =>
        s.blocks.map((b) => ({ ...b, label: `${p.name} · ${u.name} · ${s.name} · ${b.name}` })),
      ),
    ),
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold">Obras e inventario de lotes</h1>
        <p className="text-sm text-[var(--muted)]">Sube el plano PDF o SVG y digitaliza cada lote sobre el mapa, con colores de disponibilidad.</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <form onSubmit={addProject} className="card p-4">
          <p className="mb-2 font-semibold">1. Nuevo proyecto</p>
          <div className="flex gap-2">
            <input className="flex-1 rounded-xl border border-[var(--line)] px-3 py-2" placeholder="Nombre" value={projectName} onChange={(e) => setProjectName(e.target.value)} />
            <button className="rounded-xl bg-teal-700 px-4 py-2 text-white">Crear</button>
          </div>
        </form>

        <form className="card space-y-3 p-4 lg:col-span-2">
          <p className="font-semibold">2. Urbanización, etapa y manzana</p>
          <p className="text-xs text-[var(--muted)]">Antes de crear lotes o digitalizar el plano, define la estructura del proyecto.</p>
          <select
            className="w-full rounded-xl border border-[var(--line)] px-3 py-2"
            value={structProjectId}
            onChange={(e) => setStructProjectId(Number(e.target.value))}
          >
            {tree.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <div className="grid gap-2 md:grid-cols-[1fr_auto]">
            <input className="rounded-xl border border-[var(--line)] px-3 py-2" placeholder="Urbanización (ej. Bosques del Sol)" value={urbName} onChange={(e) => setUrbName(e.target.value)} />
            <button type="button" onClick={addUrbanization} className="rounded-xl bg-teal-700 px-4 py-2 text-white">+ Urbanización</button>
          </div>
          <div className="grid gap-2 md:grid-cols-[1fr_1fr_auto]">
            <select className="rounded-xl border border-[var(--line)] px-3 py-2" value={urbId} onChange={(e) => setUrbId(Number(e.target.value))} disabled={urbanizations.length === 0}>
              <option value="">{urbanizations.length ? "Urbanización" : "Crea una urbanización primero"}</option>
              {urbanizations.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
            <input className="rounded-xl border border-[var(--line)] px-3 py-2" placeholder="Etapa (ej. Etapa 1)" value={stageName} onChange={(e) => setStageName(e.target.value)} disabled={!urbId} />
            <button type="button" onClick={addStage} disabled={!urbId} className="rounded-xl bg-slate-700 px-4 py-2 text-white disabled:opacity-40">+ Etapa</button>
          </div>
          <div className="grid gap-2 md:grid-cols-[1fr_1fr_auto]">
            <select className="rounded-xl border border-[var(--line)] px-3 py-2" value={stageId} onChange={(e) => setStageId(Number(e.target.value))} disabled={stages.length === 0}>
              <option value="">{stages.length ? "Etapa" : "Crea una etapa primero"}</option>
              {stages.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <input className="rounded-xl border border-[var(--line)] px-3 py-2" placeholder="Manzana (ej. Manzana A)" value={blockName} onChange={(e) => setBlockName(e.target.value)} disabled={!stageId} />
            <button type="button" onClick={addBlock} disabled={!stageId} className="rounded-xl bg-orange-500 px-4 py-2 text-white disabled:opacity-40">+ Manzana</button>
          </div>
          {structMsg && <p className="text-sm text-teal-700">{structMsg}</p>}
        </form>
      </div>

      <form onSubmit={addLot} className="card p-4">
        <p className="mb-2 font-semibold">3. Nuevo lote</p>
        {allBlocks.length === 0 ? (
          <p className="text-sm text-amber-800">Primero crea al menos una manzana en el paso 2.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            <select className="min-w-[240px] flex-1 rounded-xl border border-[var(--line)] px-3 py-2" value={blockId} onChange={(e) => setBlockId(Number(e.target.value))}>
              {allBlocks.map((b) => <option key={b.id} value={b.id}>{b.label}</option>)}
            </select>
            <input className="w-28 rounded-xl border border-[var(--line)] px-3 py-2" placeholder="LT-09" value={lotCode} onChange={(e) => setLotCode(e.target.value)} />
            <input className="w-28 rounded-xl border border-[var(--line)] px-3 py-2" value={lotPrice} onChange={(e) => setLotPrice(e.target.value)} />
            <button className="rounded-xl bg-slate-800 px-4 py-2 text-white">Agregar</button>
          </div>
        )}
        {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      </form>

      {tree.map((project) => {
        const mapped = project.urbanizations.flatMap((u) => u.stages.flatMap((s) => s.blocks.flatMap((b) => b.lots))).filter((l) => l.polygon).length;
        const hasStructure = project.urbanizations.some((u) => u.stages.some((s) => s.blocks.length > 0));
        return (
          <section key={project.id} className="card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold">{project.name}</h2>
                <p className="text-sm text-[var(--muted)]">{project.city} · {mapped} lotes digitalizados</p>
              </div>
              <Link href={`/inventario/${project.id}/mapa`} className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white">
                <Map size={16} /> {project.plan_url ? "Abrir mapa" : "Digitalizar plano"}
              </Link>
            </div>
            {!hasStructure && (
              <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">
                Este proyecto aún no tiene urbanización ni manzanas. Usa el paso <strong>2</strong> arriba seleccionando <strong>{project.name}</strong>.
              </p>
            )}
            {project.plan_url && (
              <Link href={`/inventario/${project.id}/mapa`} className="mt-4 block overflow-hidden rounded-2xl border border-[var(--line)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={project.plan_url} alt="" className="h-40 w-full object-cover object-top" />
              </Link>
            )}
            {project.urbanizations.map((urb) => urb.stages.map((stage) => stage.blocks.map((block) => (
              <div key={block.id} className="mt-4">
                <p className="mb-2 text-sm font-semibold">{urb.name} · {stage.name} · {block.name}</p>
                {block.lots.length === 0 ? (
                  <p className="text-xs text-[var(--muted)]">Sin lotes. Agrégalos en el paso 3 o digitalízalos en el mapa.</p>
                ) : (
                  <div className="grid grid-cols-2 gap-2 md:grid-cols-4 lg:grid-cols-6">
                    {block.lots.map((lot) => (
                      <div key={lot.id} className={`lot lot-${lot.status}`}>
                        <p>{lot.code}</p>
                        <p>{STATUS[lot.status]}</p>
                        <p>{money(lot.price)}</p>
                        <p>{lot.area_m2} m²</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))))}
          </section>
        );
      })}
    </div>
  );
}
