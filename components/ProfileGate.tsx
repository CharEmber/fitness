"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { currentPerson } from "@/lib/profile";

// Sends you to the "who's working out?" page if this device hasn't picked a profile yet.
export default function ProfileGate() {
  const path = usePathname();
  useEffect(() => {
    if (path !== "/who" && path !== "/login" && !currentPerson()) window.location.replace("/who");
  }, [path]);
  return null;
}
