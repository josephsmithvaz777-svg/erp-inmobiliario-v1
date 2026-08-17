export type Point = { x: number; y: number };

export type MapLot = {
  id: number;
  code: string;
  status: string;
  price: string | number;
  area_m2?: string | number | null;
  front_m?: string | number | null;
  depth_m?: string | number | null;
  polygon: Point[] | null;
  blockId: number;
  blockName: string;
  stageName: string;
};

export type ProjectTree = {
  id: number;
  name: string;
  city?: string | null;
  plan_url?: string | null;
  urbanizations: {
    id: number;
    name: string;
    stages: {
      id: number;
      name: string;
      blocks: {
        id: number;
        name: string;
        code?: string;
        lots: {
          id: number;
          code: string;
          status: string;
          price: string;
          area_m2?: string | null;
          front_m?: string | null;
          depth_m?: string | null;
          polygon?: Point[] | null;
        }[];
      }[];
    }[];
  }[];
};

export const PLAN_FILL: Record<string, string> = {
  available: "rgba(74, 222, 128, 0.48)",
  reserved: "rgba(251, 191, 36, 0.55)",
  sold: "rgba(239, 68, 68, 0.52)",
  in_process: "rgba(168, 85, 247, 0.48)",
  cancelled: "rgba(148, 163, 184, 0.4)",
};

export const PLAN_STROKE: Record<string, string> = {
  available: "#16a34a",
  reserved: "#d97706",
  sold: "#dc2626",
  in_process: "#7c3aed",
  cancelled: "#64748b",
};

export const STATUS_LABEL: Record<string, string> = {
  available: "Disponible",
  reserved: "Separado",
  sold: "Vendido",
  in_process: "En proceso",
  cancelled: "Anulado",
};

export function flattenBlocks(project: ProjectTree) {
  const rows: { id: number; name: string; code?: string; stageName: string; urbanizationName: string }[] = [];
  for (const urb of project.urbanizations ?? []) {
    for (const stage of urb.stages ?? []) {
      for (const block of stage.blocks ?? []) {
        rows.push({
          id: block.id,
          name: block.name,
          code: block.code,
          stageName: stage.name,
          urbanizationName: urb.name,
        });
      }
    }
  }
  return rows;
}

export function flattenLots(project: ProjectTree): MapLot[] {
  const rows: MapLot[] = [];
  for (const urb of project.urbanizations ?? []) {
    for (const stage of urb.stages ?? []) {
      for (const block of stage.blocks ?? []) {
        for (const lot of block.lots ?? []) {
          rows.push({
            id: lot.id,
            code: lot.code,
            status: lot.status,
            price: lot.price,
            area_m2: lot.area_m2,
            front_m: lot.front_m,
            depth_m: lot.depth_m,
            polygon: lot.polygon ?? null,
            blockId: block.id,
            blockName: block.name,
            stageName: stage.name,
          });
        }
      }
    }
  }
  return rows;
}

export function toSvgPoints(polygon: Point[]) {
  return polygon.map((p) => `${p.x},${p.y}`).join(" ");
}

export function centroid(polygon: Point[]): Point {
  const n = polygon.length || 1;
  return {
    x: polygon.reduce((s, p) => s + p.x, 0) / n,
    y: polygon.reduce((s, p) => s + p.y, 0) / n,
  };
}

export function isPdfUrl(url: string) {
  return /\.pdf($|\?)/i.test(url);
}

export function isSvgUrl(url: string) {
  return /\.svg($|\?)/i.test(url);
}

export function isPdfFile(file: File) {
  return file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
}

export function isSvgFile(file: File) {
  return file.type === "image/svg+xml" || file.name.toLowerCase().endsWith(".svg");
}

/** Renderiza la primera página de un PDF con buena resolución para planos arquitectónicos. */
export async function pdfUrlToDataUrl(url: string, targetWidth = 1600): Promise<string> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
  const pdf = await pdfjs.getDocument(url).promise;
  const page = await pdf.getPage(1);
  const base = page.getViewport({ scale: 1 });
  const dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 2;
  const scale = (targetWidth * dpr) / base.width;
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement("canvas");
  canvas.width = viewport.width;
  canvas.height = viewport.height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("No se pudo leer el PDF");
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  await page.render({ canvasContext: context, viewport }).promise;
  return canvas.toDataURL("image/png");
}

/** Comprime imágenes grandes antes de subirlas (máx. ~4 MB). */
export async function preparePlanUpload(file: File): Promise<File> {
  if (isPdfFile(file) || isSvgFile(file)) return file;
  if (file.size <= 4 * 1024 * 1024) return file;

  const bitmap = await createImageBitmap(file);
  const maxSide = 4096;
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) return file;
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((value) => (value ? resolve(value) : reject(new Error("No se pudo comprimir la imagen"))), "image/jpeg", 0.85);
  });
  const name = file.name.replace(/\.[^.]+$/, ".jpg");
  return new File([blob], name, { type: "image/jpeg" });
}

export async function fileToPlanImage(file: File): Promise<File> {
  const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
  if (!isPdf) return file;

  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
  const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
  const page = await pdf.getPage(1);
  const viewport = page.getViewport({ scale: 2.4 });
  const canvas = document.createElement("canvas");
  canvas.width = viewport.width;
  canvas.height = viewport.height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("No se pudo leer el PDF");
  await page.render({ canvasContext: context, viewport }).promise;
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((value) => (value ? resolve(value) : reject(new Error("No se pudo convertir el PDF"))), "image/png");
  });
  return new File([blob], file.name.replace(/\.pdf$/i, ".png"), { type: "image/png" });
}
