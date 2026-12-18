"use client";

import { useEffect, useState } from "react";
import { api } from "./clientApi";
import type { LookupCategory } from "./types";

export function useLookups() {
  const [lookups, setLookups] = useState<LookupCategory[]>([]);
  useEffect(() => {
    api<LookupCategory[]>("/api/lookups").then(setLookups).catch(() => {});
  }, []);
  return lookups;
}
