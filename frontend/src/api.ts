const BASE = "/api";

export interface Reporter {
  id: number;
  name: string;
  location: string;
  available: boolean;
  ratePerMinute: number;
  createdAt: string;
}

export interface Editor {
  id: number;
  name: string;
  flatFee: number;
  available: boolean;
  createdAt: string;
}

export interface Job {
  id: number;
  caseName: string;
  duration: number;
  location: "physical" | "remote";
  status: Status;
  reporterId: number | null;
  editorId: number | null;
  reporter: Reporter | null;
  editor: Editor | null;
  createdAt: string;
  payment: { reporter_pay: number; editor_pay: number; total: number; currency: string };
}

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(BASE + url, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? "Request failed");
  return data as T;
}

export const api = {
  jobs: {
    list: () => request<Job[]>("/jobs"),
    get: (id: number) => request<Job>(`/jobs/${id}`),
    create: (body: { case_name: string; duration: number; location: string }) =>
      request<Job>("/jobs", { method: "POST", body: JSON.stringify(body) }),
    updateStatus: (id: number, status: string) =>
      request<Job>(`/jobs/${id}/status`, { method: "PATCH", body: JSON.stringify({ status }) }),
    assignReporter: (id: number, reporter_id: number) =>
      request<Job>(`/jobs/${id}/assign-reporter`, { method: "POST", body: JSON.stringify({ reporter_id }) }),
    assignEditor: (id: number, editor_id: number) =>
      request<Job>(`/jobs/${id}/assign-editor`, { method: "POST", body: JSON.stringify({ editor_id }) }),
  },
  reporters: {
    list: () => request<Reporter[]>("/reporters"),
    create: (body: { name: string; location: string; rate_per_minute?: number }) =>
      request<Reporter>("/reporters", { method: "POST", body: JSON.stringify(body) }),
    update: (id: number, body: { available?: boolean }) =>
      request<Reporter>(`/reporters/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  },
  editors: {
    list: () => request<Editor[]>("/editors"),
    create: (body: { name: string; flat_fee?: number }) =>
      request<Editor>("/editors", { method: "POST", body: JSON.stringify(body) }),
    update: (id: number, body: { available?: boolean }) =>
      request<Editor>(`/editors/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  },
};

export function formatIDR(n: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(n);
}

export const STATUS_ORDER = ["NEW", "ASSIGNED", "TRANSCRIBED", "REVIEWED", "COMPLETED"] as const;
export type Status = (typeof STATUS_ORDER)[number];
