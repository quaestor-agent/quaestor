import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

// Pages are prerendered at build time and never revalidated, so the files of the build are the whole cache.
export default defineCloudflareConfig({ incrementalCache: staticAssetsIncrementalCache });
