"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Box,
  Eye,
  MapPin,
  MousePointer2,
  RotateCcw,
  Square,
  Trash2,
  Upload,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { api, apiUpload, money } from "@/lib/api";
import {
  centroid,
  isPdfUrl,
  pdfUrlToDataUrl,
  preparePlanUpload,
  flattenLots,
  flattenBlocks,
  PLAN_FILL,
  PLAN_STROKE,
  STATUS_LABEL,
  toSvgPoints,
  type Point,
  type ProjectTree,
} from "@/lib/plan";

type Mode = "view" | "rect" | "poly";
type Pan = { x: number; y: number };

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 4;

export function LotMap({ projectId }: { projectId: number }) {
  const [project, setProject] = useState<ProjectTree | null>(null);
  const [mode, setMode] = useState<Mode>("view");
  const [tilt, setTilt] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<Pan>({ x: 0, y: 0 });
  const [spacePan, setSpacePan] = useState(false);
  const viewportRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const panSession = useRef<{ active: boolean; moved: boolean; startX: number; startY: number; panX: number; panY: number; button: number } | null>(null);
  const [statusFilter, setStatusFilter] = useState("all");
  const [maxPrice, setMaxPrice] = useState(500000);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [draft, setDraft] = useState<Point[]>([]);
  const [activeLotId, setActiveLotId] = useState<number | "new">("new");
  const [newCode, setNewCode] = useState("");
  const [newPrice, setNewPrice] = useState("35000");
  const [blockId, setBlockId] = useState<number | "">("");
  const [editCode, setEditCode] = useState("");
  const [editPrice, setEditPrice] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [planSrc, setPlanSrc] = useState<string | null>(null);
  const [planLoading, setPlanLoading] = useState(false);

  const lots = useMemo(() => (project ? flattenLots(project) : []), [project]);
  const blocks = useMemo(() => (project ? flattenBlocks(project) : []), [project]);
  const visible = lots.filter((lot) => {
    if (statusFilter !== "all" && lot.status !== statusFilter) return false;
    return Number(lot.price) <= maxPrice;
  });
  const selected = lots.find((lot) => lot.id === selectedId) ?? null;

  const load = useCallback(async () => {
    const data = await api<ProjectTree>(`/projects/${projectId}`);
    setProject(data);
    const firstBlock = data.urbanizations[0]?.stages[0]?.blocks[0];
    if (firstBlock) setBlockId(firstBlock.id);
    else setBlockId("");
  }, [projectId]);

  useEffect(() => { load().catch((err) => setError(err.message)); }, [load]);

  useEffect(() => {
    if (!project?.plan_url) {
      setPlanSrc(null);
      return;
    }
    let cancelled = false;
    if (isPdfUrl(project.plan_url)) {
      setPlanLoading(true);
      pdfUrlToDataUrl(project.plan_url)
        .then((src) => { if (!cancelled) setPlanSrc(src); })
        .catch((err) => { if (!cancelled) setError(err instanceof Error ? err.message : "No se pudo mostrar el PDF"); })
        .finally(() => { if (!cancelled) setPlanLoading(false); });
    } else {
      setPlanSrc(project.plan_url);
    }
    return () => { cancelled = true; };
  }, [project?.plan_url]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.code === "Space") {
        e.preventDefault();
        setSpacePan(true);
      }
    }
    function onKeyUp(e: KeyboardEvent) {
      if (e.code === "Space") setSpacePan(false);
    }
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, []);

  function clampZoom(value: number) {
    return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, value));
  }

  function zoomAt(factor: number, originX?: number, originY?: number) {
    const viewport = viewportRef.current;
    if (!viewport) {
      setZoom((z) => clampZoom(z * factor));
      return;
    }
    const rect = viewport.getBoundingClientRect();
    const mx = originX ?? rect.width / 2;
    const my = originY ?? rect.height / 2;
    setZoom((z) => {
      const next = clampZoom(z * factor);
      const ratio = next / z;
      setPan((p) => ({
        x: mx - (mx - p.x) * ratio,
        y: my - (my - p.y) * ratio,
      }));
      return next;
    });
  }

  function resetView() {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setTilt(false);
  }

  function canPan(e: React.MouseEvent) {
    if (e.button === 1 || e.button === 2) return true;
    if (spacePan) return true;
    if (mode === "view" && e.button === 0) return true;
    return false;
  }

  function onViewportMouseDown(e: React.MouseEvent) {
    if (!canPan(e)) return;
    e.preventDefault();
    panSession.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      panX: pan.x,
      panY: pan.y,
      button: e.button,
    };
  }

  function onViewportMouseMove(e: React.MouseEvent) {
    const session = panSession.current;
    if (!session?.active) return;
    const dx = e.clientX - session.startX;
    const dy = e.clientY - session.startY;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) session.moved = true;
    setPan({ x: session.panX + dx, y: session.panY + dy });
  }

  function endPanSession() {
    panSession.current = null;
  }

  function onViewportWheel(e: React.WheelEvent) {
    e.preventDefault();
    const rect = viewportRef.current?.getBoundingClientRect();
    if (!rect) return;
    const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
    zoomAt(factor, e.clientX - rect.left, e.clientY - rect.top);
  }

  function pointFromEvent(e: React.MouseEvent) {
    const el = stageRef.current;
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * 100,
      y: ((e.clientY - r.top) / r.height) * 100,
    };
  }

  useEffect(() => {
    if (!selected) return;
    setEditCode(selected.code.replace(/^LT-/i, ""));
    setEditPrice(String(selected.price ?? ""));
  }, [selected]);

  async function savePolygon(lotId: number | "new", polygon: Point[]) {
    if (lotId === "new") {
      const code = newCode.trim();
      if (!blockId || !code) {
        setError("Elige manzana, número de lote y precio.");
        return;
      }
      const lotCode = /^LT-/i.test(code) ? code.toUpperCase() : `LT-${code.padStart(2, "0")}`;
      await api(`/blocks/${blockId}/lots`, {
        method: "POST",
        body: JSON.stringify({ code: lotCode, price: Number(newPrice) || 0, polygon }),
      });
      setNewCode("");
    } else {
      await api(`/lots/${lotId}`, { method: "PUT", body: JSON.stringify({ polygon }) });
    }
    setDraft([]);
    await load();
  }

  async function saveLotEdits() {
    if (!selected) return;
    const code = editCode.trim();
    if (!code) {
      setError("Escribe el número de lote.");
      return;
    }
    const lotCode = /^LT-/i.test(code) ? code.toUpperCase() : `LT-${code.padStart(2, "0")}`;
    await api(`/lots/${selected.id}`, {
      method: "PUT",
      body: JSON.stringify({ code: lotCode, price: Number(editPrice) || 0 }),
    });
    setError("");
    await load();
  }

  async function deleteLot(id: number) {
    if (!confirm("¿Eliminar este lote del inventario?")) return;
    try {
      await api(`/lots/${id}`, { method: "DELETE" });
      if (selectedId === id) setSelectedId(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo eliminar");
    }
  }

  async function onStageClick(e: React.MouseEvent) {
    if (panSession.current?.moved) return;
    if (mode === "view") return;
    const point = pointFromEvent(e);
    if (!point) return;
    setError("");
    if (mode === "rect") {
      if (draft.length === 0) {
        setDraft([point]);
        return;
      }
      const a = draft[0];
      const polygon = [
        { x: a.x, y: a.y },
        { x: point.x, y: a.y },
        { x: point.x, y: point.y },
        { x: a.x, y: point.y },
      ];
      await savePolygon(activeLotId, polygon);
      return;
    }
    setDraft((prev) => [...prev, point]);
  }

  async function closePolygon() {
    if (draft.length < 3) return;
    await savePolygon(activeLotId, draft);
  }

  async function uploadPlan(file: File) {
    setBusy("Subiendo plano…");
    setError("");
    try {
      const upload = await preparePlanUpload(file);
      const body = new FormData();
      body.append("plan", upload);
      await apiUpload(`/projects/${projectId}/plan`, { method: "POST", body });
      await load();
    } catch (err) {
      const message = err instanceof Error ? err.message : "No se pudo subir el plano";
      if (message === "Failed to fetch") {
        setError("No se pudo conectar con la API. Verifica que Laravel esté en http://localhost:8000");
      } else {
        setError(message);
      }
    } finally {
      setBusy("");
    }
  }

  async function clearPolygon(id: number) {
    await api(`/lots/${id}`, { method: "PUT", body: JSON.stringify({ polygon: null }) });
    if (selectedId === id) setSelectedId(null);
    load();
  }

  const draftPreview = mode === "rect" && draft.length === 1
    ? draft
    : draft;

  return (
    <div className="relative min-h-[calc(100vh-8rem)] overflow-hidden rounded-3xl border border-[var(--line)] plan-stage">
      <div className="absolute left-4 top-4 z-20 flex flex-wrap items-center gap-2">
        <Link href="/inventario" className="rounded-full bg-white/90 px-3 py-1.5 text-sm shadow">← Obras</Link>
        <span className="rounded-full bg-white/90 px-3 py-1.5 text-sm font-semibold shadow">{project?.name ?? "Mapa de lotes"}</span>
        <label className="flex cursor-pointer items-center gap-2 rounded-full bg-orange-500 px-3 py-1.5 text-sm font-semibold text-white shadow">
          <Upload size={14} /> {busy || "Subir plano (PDF/SVG)"}
          <input type="file" accept="image/*,.pdf,application/pdf,.svg,image/svg+xml" className="hidden" onChange={(e) => e.target.files?.[0] && uploadPlan(e.target.files[0])} />
        </label>
      </div>

      <div className="absolute right-4 top-4 z-20 flex gap-1 rounded-full bg-white/90 p-1 shadow">
        {([["view", "Explorar", Eye], ["rect", "Rectángulo", Square], ["poly", "Polígono", MousePointer2]] as const).map(([key, label, Icon]) => (
          <button key={key} onClick={() => { setMode(key); setDraft([]); }} className={`flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold ${mode === key ? "bg-slate-900 text-white" : "text-slate-600"}`}>
            <Icon size={13} /> {label}
          </button>
        ))}
      </div>

      {mode !== "view" && (
        <div className="absolute left-4 top-16 z-20 w-80 rounded-2xl bg-white/95 p-3 text-sm shadow-lg">
          <p className="font-semibold">Digitalizar lote</p>
          <p className="mt-1 text-xs text-[var(--muted)]">
            {mode === "rect" ? "Haz clic en dos esquinas opuestas del lote sobre el plano." : "Marca las esquinas y pulsa Cerrar polígono."}
            {" "}Mantén <kbd className="rounded bg-slate-100 px-1">Espacio</kbd> + arrastra para mover el mapa.
          </p>
          <label className="mt-2 block text-[10px] font-semibold uppercase tracking-wide text-[var(--muted)]">Acción</label>
          <select className="mt-1 w-full rounded-lg border border-[var(--line)] px-2 py-1.5" value={String(activeLotId)} onChange={(e) => setActiveLotId(e.target.value === "new" ? "new" : Number(e.target.value))}>
            <option value="new">Crear lote nuevo</option>
            {lots.map((lot) => <option key={lot.id} value={lot.id}>{lot.blockName} · {lot.code}{lot.polygon ? " (trazado)" : ""}</option>)}
          </select>
          {activeLotId === "new" && (
            <>
              <label className="mt-2 block text-[10px] font-semibold uppercase tracking-wide text-[var(--muted)]">Manzana</label>
              {blocks.length === 0 ? (
                <p className="mt-1 rounded-lg bg-amber-50 px-2 py-2 text-xs text-amber-900">
                  No hay manzanas en este proyecto. Créalas en{" "}
                  <Link href="/inventario" className="font-semibold underline">Inventario → Obras</Link>{" "}
                  (urbanización → etapa → manzana).
                </p>
              ) : (
                <select className="mt-1 w-full rounded-lg border border-[var(--line)] px-2 py-1.5" value={blockId} onChange={(e) => setBlockId(Number(e.target.value))}>
                  {blocks.map((block) => (
                    <option key={block.id} value={block.id}>
                      {block.name}{block.stageName ? ` · ${block.stageName}` : ""}
                    </option>
                  ))}
                </select>
              )}
              <label className="mt-2 block text-[10px] font-semibold uppercase tracking-wide text-[var(--muted)]">Número de lote</label>
              <input className="mt-1 w-full rounded-lg border border-[var(--line)] px-2 py-1.5" placeholder="Ej. 01, 02, 15…" value={newCode} onChange={(e) => setNewCode(e.target.value)} />
              <label className="mt-2 block text-[10px] font-semibold uppercase tracking-wide text-[var(--muted)]">Precio (S/)</label>
              <input type="number" min={0} className="mt-1 w-full rounded-lg border border-[var(--line)] px-2 py-1.5" placeholder="35000" value={newPrice} onChange={(e) => setNewPrice(e.target.value)} />
              <p className="mt-1 text-[10px] text-[var(--muted)]">Se guardará como LT-01, LT-02, etc.</p>
            </>
          )}
          {mode === "poly" && (
            <button onClick={closePolygon} className="mt-2 w-full rounded-lg bg-teal-700 py-1.5 text-white">Cerrar polígono ({draft.length})</button>
          )}
          {draft.length > 0 && <button onClick={() => setDraft([])} className="mt-1 w-full text-xs text-slate-500">Cancelar trazo</button>}
        </div>
      )}

      <div
        ref={viewportRef}
        className={`relative h-[calc(100vh-8rem)] overflow-hidden pt-20 ${spacePan || mode === "view" ? "cursor-grab active:cursor-grabbing" : ""}`}
        onMouseDown={onViewportMouseDown}
        onMouseMove={onViewportMouseMove}
        onMouseUp={endPanSession}
        onMouseLeave={endPanSession}
        onWheel={onViewportWheel}
        onContextMenu={(e) => e.preventDefault()}
      >
        <div
          className="inline-block p-10"
          style={{
            transform: `${tilt ? "perspective(1400px) rotateX(28deg) " : ""}translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: "0 0",
            willChange: "transform",
          }}
        >
          {planSrc ? (
            <div
              ref={stageRef}
              onClick={onStageClick}
              className={`relative inline-block max-w-[min(1600px,94vw)] shadow-2xl ${mode === "view" ? "" : "cursor-crosshair"}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={planSrc} alt="Plano del proyecto" className="block h-auto w-full select-none" draggable={false} />
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full [&_*]:pointer-events-auto">
                {visible.map((lot) => lot.polygon && lot.polygon.length >= 3 && (
                  <polygon
                    key={lot.id}
                    points={toSvgPoints(lot.polygon)}
                    fill={selectedId === lot.id ? "rgba(168, 85, 247, 0.45)" : PLAN_FILL[lot.status]}
                    stroke={selectedId === lot.id ? "#7c3aed" : PLAN_STROKE[lot.status]}
                    strokeWidth={0.18}
                    vectorEffect="non-scaling-stroke"
                    strokeLinejoin="round"
                    className="cursor-pointer"
                    onMouseDown={(e) => e.stopPropagation()}
                    onClick={(e) => { e.stopPropagation(); setSelectedId(lot.id); }}
                  />
                ))}
                {draftPreview.length >= 2 && (
                  <polyline
                    points={toSvgPoints(draftPreview)}
                    fill="none"
                    stroke="#ea580c"
                    strokeWidth={0.22}
                    vectorEffect="non-scaling-stroke"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                )}
                {mode === "poly" && draft.length >= 3 && (
                  <line
                    x1={draft[0].x}
                    y1={draft[0].y}
                    x2={draft[draft.length - 1].x}
                    y2={draft[draft.length - 1].y}
                    stroke="#ea580c"
                    strokeWidth={0.18}
                    strokeDasharray="0.6 0.6"
                    vectorEffect="non-scaling-stroke"
                  />
                )}
                {draft.map((p, i) => (
                  <circle key={i} cx={p.x} cy={p.y} r={0.55} fill="#fff" stroke="#ea580c" strokeWidth={0.12} vectorEffect="non-scaling-stroke" />
                ))}
              </svg>
              {visible.map((lot) => lot.polygon && lot.polygon.length >= 3 && (
                <button
                  key={`label-${lot.id}`}
                  type="button"
                  onClick={(e) => { e.stopPropagation(); setSelectedId(lot.id); }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/80 px-1.5 py-0.5 text-[10px] font-bold shadow-sm"
                  style={{ left: `${centroid(lot.polygon).x}%`, top: `${centroid(lot.polygon).y}%` }}
                >
                  {lot.code.replace(/^LT-/, "")}
                </button>
              ))}
            </div>
          ) : planLoading ? (
            <div className="rounded-3xl bg-white/80 p-10 text-center shadow">
              <p className="text-lg font-bold">Cargando plano…</p>
            </div>
          ) : (
            <div className="rounded-3xl bg-white/80 p-10 text-center shadow">
              <p className="text-lg font-bold">Sube el plano del proyecto (PDF o SVG)</p>
              <p className="mt-2 max-w-md text-sm text-[var(--muted)]">Luego traza cada lote como en un mapa comercial: verde disponible, rojo vendido, ámbar separado.</p>
            </div>
          )}
        </div>
      </div>

      {selected && (
        <div className="plan-popup absolute left-1/2 top-28 z-30 w-80 -translate-x-1/2 overflow-hidden rounded-2xl bg-white shadow-2xl">
          <div className="h-24 bg-gradient-to-r from-emerald-400 to-lime-300" />
          <div className="p-4">
            <p className="text-xs uppercase tracking-wide text-[var(--muted)]">{selected.blockName} · {selected.stageName}</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] font-semibold uppercase text-[var(--muted)]">Lote</label>
                <input className="mt-0.5 w-full rounded-lg border border-[var(--line)] px-2 py-1.5 text-sm" value={editCode} onChange={(e) => setEditCode(e.target.value)} />
              </div>
              <div>
                <label className="text-[10px] font-semibold uppercase text-[var(--muted)]">Precio S/</label>
                <input type="number" min={0} className="mt-0.5 w-full rounded-lg border border-[var(--line)] px-2 py-1.5 text-sm" value={editPrice} onChange={(e) => setEditPrice(e.target.value)} />
              </div>
            </div>
            <p className="mt-2 text-sm font-semibold" style={{ color: PLAN_STROKE[selected.status] }}>{STATUS_LABEL[selected.status]}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" onClick={saveLotEdits} className="flex-1 rounded-xl bg-teal-700 py-2 text-sm font-semibold text-white">Guardar</button>
              <Link href="/ventas/separaciones" className="rounded-xl bg-orange-500 px-3 py-2 text-sm font-semibold text-white">Ventas</Link>
              {selected.polygon && (
                <button type="button" onClick={() => clearPolygon(selected.id)} className="rounded-xl border border-[var(--line)] px-3 py-2 text-xs" title="Quitar trazo del plano">Quitar trazo</button>
              )}
              <button type="button" onClick={() => deleteLot(selected.id)} className="rounded-xl border border-red-200 px-3 py-2 text-red-600" title="Eliminar lote"><Trash2 size={16} /></button>
            </div>
          </div>
        </div>
      )}

      <div className="absolute bottom-4 left-4 z-20 flex flex-col gap-2">
        <div className="flex flex-wrap gap-1 rounded-2xl bg-white/90 p-1 shadow">
          <button type="button" onClick={() => zoomAt(1.15)} className="rounded-xl p-2" title="Acercar"><ZoomIn size={16} /></button>
          <button type="button" onClick={() => zoomAt(1 / 1.15)} className="rounded-xl p-2" title="Alejar"><ZoomOut size={16} /></button>
          <button type="button" onClick={resetView} className="rounded-xl p-2" title="Restablecer vista"><RotateCcw size={16} /></button>
          <button type="button" onClick={() => setTilt((v) => !v)} className={`rounded-xl p-2 ${tilt ? "bg-slate-900 text-white" : ""}`} title="Vista 3D">
            <Box size={16} />
          </button>
        </div>
        <p className="rounded-xl bg-white/90 px-3 py-1.5 text-center text-[10px] font-semibold text-slate-600 shadow">
          {Math.round(zoom * 100)}% · arrastra para mover · rueda del mouse para zoom
        </p>
        <div className="rounded-2xl bg-white/90 p-3 text-xs shadow">
          <p className="mb-1 font-bold uppercase tracking-wide">Leyenda</p>
          <p><span className="mr-2 inline-block h-2.5 w-2.5 rounded-sm bg-emerald-400" /> Disponible</p>
          <p><span className="mr-2 inline-block h-2.5 w-2.5 rounded-sm bg-amber-400" /> Separado</p>
          <p><span className="mr-2 inline-block h-2.5 w-2.5 rounded-sm bg-red-500" /> Vendido</p>
          <p><span className="mr-2 inline-block h-2.5 w-2.5 rounded-sm bg-violet-500" /> Seleccionado</p>
        </div>
      </div>

      <div className="absolute bottom-4 right-4 z-20 w-64 rounded-2xl bg-slate-900/92 p-4 text-white shadow-2xl">
        <p className="mb-3 text-sm font-bold">Filtros</p>
        <label className="block text-[10px] uppercase tracking-wide text-white/60">Estado</label>
        <select className="mt-1 w-full rounded-lg bg-white/10 px-2 py-2 text-sm" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="all">Todos</option>
          <option value="available">Disponible</option>
          <option value="reserved">Separado</option>
          <option value="sold">Vendido</option>
        </select>
        <label className="mt-3 block text-[10px] uppercase tracking-wide text-white/60">Precio máximo</label>
        <input type="range" min={0} max={500000} step={5000} value={maxPrice} onChange={(e) => setMaxPrice(Number(e.target.value))} className="mt-2 w-full" />
        <p className="text-right text-xs text-white/70">{money(maxPrice)}</p>
        <p className="mt-2 flex items-center gap-1 text-xs text-white/70"><MapPin size={12} /> {visible.filter((l) => l.polygon).length} lotes en el plano</p>
      </div>

      {error && <p className="absolute bottom-4 left-1/2 z-30 -translate-x-1/2 rounded-full bg-red-600 px-4 py-2 text-sm text-white">{error}</p>}
    </div>
  );
}
