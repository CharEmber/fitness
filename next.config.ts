import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/((?!_next/static|_next/image).*)",
        headers: [
          { key: "Cache-Control", value: "no-store" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "no-referrer" },
        ],
      },
    ];
  },
};

export default nextConfig;

// Local D1 lives outside the project folder: the dev server watches the project, and the database file changes on
// every request, which would reload the page in a loop. Use `--persist-to ../Fitness-local-db/v3` with local wrangler.
import path from "node:path";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
initOpenNextCloudflareForDev({ persist: { path: path.resolve(process.cwd(), "..", "Fitness-local-db", "v3") } });
