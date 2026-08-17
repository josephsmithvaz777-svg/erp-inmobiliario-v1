const API = process.env.NEXT_PUBLIC_API_URL ?? "/api";
const UPLOAD_API = process.env.NEXT_PUBLIC_API_DIRECT_URL ?? "http://localhost:8000/api";

export function getToken() {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("erp_token");
}

export function setSession(token: string) {
  localStorage.setItem("erp_token", token);
}

export function clearSession() {
  localStorage.removeItem("erp_token");
  localStorage.removeItem("erp_user");
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  return request<T>(API, path, init);
}

/** Subidas multipart van directo a Laravel (evita límite de 10 MB del proxy de Next.js). */
export async function apiUpload<T>(path: string, init: RequestInit = {}): Promise<T> {
  return request<T>(UPLOAD_API, path, init);
}

async function request<T>(base: string, path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  if (!(init.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  const token = getToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const res = await fetch(`${base}${path}`, { ...init, headers });
  if (res.status === 401) {
    clearSession();
    if (typeof window !== "undefined" && !window.location.pathname.startsWith("/login")) {
      window.location.href = "/login";
    }
    throw new Error("No autorizado");
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const message = body.message || Object.values(body.errors ?? {})[0] || `Error ${res.status}`;
    throw new Error(Array.isArray(message) ? message[0] : message);
  }
  if (res.status === 204) return {} as T;
  return res.json();
}

export function money(value?: number | string | null) {
  const n = Number(value ?? 0);
  return new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN" }).format(n);
}
