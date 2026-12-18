"use client";

import { PEOPLE } from "@/lib/person";
import { setPerson } from "@/lib/profile";

export default function WhoPage() {
  function pick(id: string) {
    setPerson(id);
    window.location.href = "/";
  }
  return (
    <div className="max-w-sm mx-auto mt-16 flex flex-col gap-4">
      <h1 className="text-2xl font-bold text-center">Who&apos;s working out?</h1>
      <div className="flex flex-col gap-3">
        {PEOPLE.map((p) => (
          <button
            key={p.id}
            onClick={() => pick(p.id)}
            className="rounded-2xl bg-[var(--accent)] hover:brightness-90 active:brightness-75 text-white text-xl font-semibold py-6 shadow-sm"
          >
            {p.name}
          </button>
        ))}
      </div>
      <p className="text-xs text-zinc-500 text-center">Each of you has your own workouts, plan and goals. You can switch any time from the top of the screen.</p>
    </div>
  );
}
