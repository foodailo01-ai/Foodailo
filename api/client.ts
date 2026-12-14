import type { Role, User } from "@/lib/types";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function apiFetch<T = unknown>(path: string, init?: RequestInit): Promise<T> {
  const isForm = typeof FormData !== "undefined" && init?.body instanceof FormData;
  const res = await fetch(`/api/${path}`, {
    ...init,
    headers: { ...(isForm ? {} : { "Content-Type": "application/json" }), ...(init?.headers ?? {}) },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError((body as { error?: string }).error ?? "Request failed", res.status);
  }
  return (body as { data: T }).data;
}

export async function demoLogin(role: Role) {
  return apiFetch<{ user: User }>("auth/login", { method: "POST", body: JSON.stringify({ role }) });
}

export async function passwordLogin(identifier: string, password: string) {
  return apiFetch<{ user: User }>("auth/login", { method: "POST", body: JSON.stringify({ identifier, password }) });
}

export async function logout() {
  return apiFetch("auth/logout", { method: "POST" });
}

export async function getMe(): Promise<User | null> {
  const data = await apiFetch<{ user: User | null }>("auth/me");
  return data.user;
}

export const ROLE_HOME: Record<Role, string> = {
  CUSTOMER: "/dashboard/customer",
  RESTAURANT_OWNER: "/dashboard/restaurant",
  RESTAURANT_MANAGER: "/dashboard/restaurant",
  RESTAURANT_STAFF: "/dashboard/staff",
  RIDER: "/dashboard/rider",
  CORPORATE_ADMIN: "/dashboard/corporate",
  CORPORATE_EMPLOYEE: "/dashboard/corporate",
  FOODAILO_ADMIN: "/dashboard/admin",
  SUPER_ADMIN: "/dashboard/admin",
};

// Local demo session mirror used by client components (cookie stays httpOnly server-side).
const SESSION_KEY = "fa_client_session";

export function storeClientSession(user: User) {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    } catch {
      /* noop */
    }
  }
}

export function clearClientSession() {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(SESSION_KEY);
    } catch {
      /* noop */
    }
  }
}

export function readClientSession(): User | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
}