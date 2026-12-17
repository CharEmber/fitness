import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// No incremental cache needed: every page is client-rendered and all data comes from the API.
export default defineCloudflareConfig({});
