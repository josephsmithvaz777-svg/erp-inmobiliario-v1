"use client";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { Map, Pencil, Trash2 } from "lucide-react";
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
  const [editingLot, setEditingLot] = useState<Lot | null>(null);
  const [editLotCode, setEditLotCode] = useState("");
  const [editLotPrice, setEditLotPrice] = useState("");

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

  async function removeProject(id: number, name: string) {
    if (!confirm(`¿Eliminar el proyecto "${name}" y toda su estructura?`)) return;
    setError("");
    try {
      await api(`/projects/${id}`, { method: "DELETE" });
      if (structProjectId === id) setStructProjectId("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo eliminar el proyecto");
    }
  }

  async function addUrbanization() {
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

  async function removeUrbanization(id: number, name: string) {
    if (!confirm(`¿Eliminar urbanización "${name}" y todo su contenido?`)) return;
    try {
      await api(`/urbanizations/${id}`, { method: "DELETE" });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    }
  }

  async function addStage() {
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

  async function removeStage(id: number, name: string) {
    if (!confirm(`¿Eliminar etapa "${name}" y sus manzanas?`)) return;
    try {
      await api(`/stages/${id}`, { method: "DELETE" });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    }
  }

  async function addBlock() {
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

  async function removeBlock(id: number, name: string) {
    if (!confirm(`¿Eliminar manzana "${name}" y sus lotes?`)) return;
    try {
      await api(`/blocks/${id}`, { method: "DELETE" });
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

  function startEditLot(lot: Lot) {
    setEditingLot(lot);
    setEditLotCode(lot.code);
    setEditLotPrice(String(lot.price));
  }

  async function saveEditLot() {
    if (!editingLot) return;
    setError("");
    try {
      await api(`/lots/${editingLot.id}`, {
        method: "PUT",
        body: JSON.stringify({ code: editLotCode, price: Number(editLotPrice) }),
      });
      setEditingLot(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    }
  }

  async function removeLot(id: number, code: string) {
    if (!confirm(`¿Eliminar lote ${code}?`)) return;
    setError("");
    try {
      await api(`/lots/${id}`, { method: "DELETE" });
      if (editingLot?.id === id) setEditingLot(null);
      await load();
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

        <div className="card space-y-3 p-4 lg:col-span-2">
          <p className="font-semibold">2. Urbanización, etapa y manzana</p>
          <select
            className="w-full rounded-xl border border-[var(--line)] px-3 py-2"
            value={structProjectId}
            onChange={(e) => setStructProjectId(Number(e.target.value))}
          >
            {tree.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <div className="grid gap-2 md:grid-cols-[1fr_auto]">
            <input className="rounded-xl border border-[var(--line)] px-3 py-2" placeholder="Urbanización" value={urbName} onChange={(e) => setUrbName(e.target.value)} />
            <button type="button" onClick={addUrbanization} className="rounded-xl bg-teal-700 px-4 py-2 text-white">+ Urbanización</button>
          </div>
          <div className="grid gap-2 md:grid-cols-[1fr_1fr_auto]">
            <select className="rounded-xl border border-[var(--line)] px-3 py-2" value={urbId} onChange={(e) => setUrbId(Number(e.target.value))} disabled={urbanizations.length === 0}>
              <option value="">Urbanización</option>
              {urbanizations.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
            <input className="rounded-xl border border-[var(--line)] px-3 py-2" placeholder="Etapa" value={stageName} onChange={(e) => setStageName(e.target.value)} disabled={!urbId} />
            <button type="button" onClick={addStage} disabled={!urbId} className="rounded-xl bg-slate-700 px-4 py-2 text-white disabled:opacity-40">+ Etapa</button>
          </div>
          <div className="grid gap-2 md:grid-cols-[1fr_1fr_auto]">
            <select className="rounded-xl border border-[var(--line)] px-3 py-2" value={stageId} onChange={(e) => setStageId(Number(e.target.value))} disabled={stages.length === 0}>
              <option value="">Etapa</option>
              {stages.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <input className="rounded-xl border border-[var(--line)] px-3 py-2" placeholder="Manzana A" value={blockName} onChange={(e) => setBlockName(e.target.value)} disabled={!stageId} />
            <button type="button" onClick={addBlock} disabled={!stageId} className="rounded-xl bg-orange-500 px-4 py-2 text-white disabled:opacity-40">+ Manzana</button>
          </div>
          {structMsg && <p className="text-sm text-teal-700">{structMsg}</p>}

          {structProject && structProject.urbanizations.length > 0 && (
            <div className="mt-2 rounded-xl bg-slate-50 p-3 text-xs">
              <p className="mb-2 font-semibold text-slate-700">Estructura actual — puedes eliminar:</p>
              {structProject.urbanizations.map((urb) => (
                <div key={urb.id} className="mb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{urb.name}</span>
                    <button type="button" onClick={() => removeUrbanization(urb.id, urb.name)} className="text-red-600"><Trash2 size={12} /></button>
                  </div>
                  {urb.stages.map((stage) => (
                    <div key={stage.id} className="ml-3 mt-1">
                      <div className="flex items-center gap-2">
                        <span>{stage.name}</span>
                        <button type="button" onClick={() => removeStage(stage.id, stage.name)} className="text-red-600"><Trash2 size={12} /></button>
                      </div>
                      {stage.blocks.map((block) => (
                        <div key={block.id} className="ml-3 flex items-center gap-2">
                          <span className="text-[var(--muted)]">{block.name} ({block.lots.length} lotes)</span>
                          <button type="button" onClick={() => removeBlock(block.id, block.name)} className="text-red-600"><Trash2 size={12} /></button>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <form onSubmit={addLot} className="card p-4">
        <p className="mb-2 font-semibold">3. Nuevo lote (manual)</p>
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
      </form>

      {editingLot && (
        <div className="card flex flex-wrap items-end gap-2 p-4">
          <p className="w-full text-sm font-semibold">Editar lote {editingLot.code}</p>
          <input className="rounded-xl border border-[var(--line)] px-3 py-2" value={editLotCode} onChange={(e) => setEditLotCode(e.target.value)} />
          <input className="w-32 rounded-xl border border-[var(--line)] px-3 py-2" value={editLotPrice} onChange={(e) => setEditLotPrice(e.target.value)} />
          <button type="button" onClick={saveEditLot} className="rounded-xl bg-teal-700 px-4 py-2 text-white">Guardar</button>
          <button type="button" onClick={() => setEditingLot(null)} className="rounded-xl border px-4 py-2">Cancelar</button>
        </div>
      )}

      {error && <p className="rounded-xl bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p>}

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
              <div className="flex flex-wrap gap-2">
                <Link href={`/inventario/${project.id}/mapa`} className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white">
                  <Map size={16} /> {project.plan_url ? "Abrir mapa" : "Digitalizar plano"}
                </Link>
                <button
                  type="button"
                  onClick={() => removeProject(project.id, project.name)}
                  className="inline-flex items-center gap-1 rounded-full border border-red-200 px-4 py-2 text-sm font-semibold text-red-600"
                >
                  <Trash2 size={14} /> Eliminar proyecto
                </button>
              </div>
            </div>
            {!hasStructure && (
              <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">
                Este proyecto aún no tiene urbanización ni manzanas. Usa el paso <strong>2</strong> seleccionando <strong>{project.name}</strong>.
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
                  <p className="text-xs text-[var(--muted)]">Sin lotes. Agrégalos en el mapa o en el paso 3.</p>
                ) : (
                  <div className="grid grid-cols-2 gap-2 md:grid-cols-4 lg:grid-cols-6">
                    {block.lots.map((lot) => (
                      <div key={lot.id} className={`lot lot-${lot.status} relative`}>
                        <div className="absolute right-1 top-1 flex gap-0.5">
                          <button type="button" onClick={() => startEditLot(lot)} className="rounded bg-white/80 p-0.5"><Pencil size={11} /></button>
                          <button type="button" onClick={() => removeLot(lot.id, lot.code)} className="rounded bg-white/80 p-0.5 text-red-600"><Trash2 size={11} /></button>
                        </div>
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
