"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "./clientApi";
import { addDays, todayStr } from "./dates";
import type { Activity } from "./types";

// Loads the last `days` days of activity (with lifts). Single user, so this stays small.
export function useActivities(days: number) {
  const [acts, setActs] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      const today = todayStr();
      setActs(await api<Activity[]>(`/api/activities?from=${addDays(today, -days)}&to=${today}`));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't load.");
    } finally {
      setLoading(false);
    }
  }, [days]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { acts, loading, error, reload };
}
