import type { NextRequest } from "next/server";
import { AuthError } from "@/lib/auth/request";

export const PEOPLE = [
  { id: "charlotte", name: "Charlotte" },
  { id: "travis", name: "Travis" },
] as const;
export type Person = (typeof PEOPLE)[number]["id"];
export const PERSON_COOKIE = "fitness_person";

// Which profile is open on this device. It's a convenience, not a security boundary:
// both people are signed in through the same login.
export function personOf(request: NextRequest): Person {
  const v = request.cookies.get(PERSON_COOKIE)?.value;
  const found = PEOPLE.find((p) => p.id === v);
  if (!found) throw new AuthError(409, "Pick who you are first.");
  return found.id;
}
