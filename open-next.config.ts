import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// Public pages are static; session endpoints are explicitly uncached.
// No ISR, on-demand revalidation or additional cache services are needed.
export default defineCloudflareConfig();
