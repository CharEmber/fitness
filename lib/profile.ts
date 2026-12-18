"use client";

import { PEOPLE, PERSON_COOKIE } from "./person";

export function currentPerson(): (typeof PEOPLE)[number] | null {
  const m = document.cookie.split("; ").find((c) => c.startsWith(PERSON_COOKIE + "="));
  const id = m?.split("=")[1];
  return PEOPLE.find((p) => p.id === id) ?? null;
}

export function setPerson(id: string) {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${PERSON_COOKIE}=${id}; path=/; max-age=${60 * 60 * 24 * 365}; SameSite=Lax${secure}`;
}
