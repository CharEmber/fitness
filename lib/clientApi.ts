export async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: init?.body ? { "Content-Type": "application/json", ...init.headers } : init?.headers,
  });
  const body = await res.json().catch(() => ({}));
  if (res.status === 401 && body?.login) {
    window.location.href = `/login?next=${encodeURIComponent(window.location.pathname)}`;
  }
  if (res.status === 409 && body?.who) window.location.href = "/who";
  if (!res.ok) throw new Error(body?.error ?? "Something went wrong.");
  return body as T;
}
