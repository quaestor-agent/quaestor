import "server-only";

import { getCloudflareContext } from "@opennextjs/cloudflare";

declare global {
  interface CloudflareEnv {
    /** Stock in worker.mjs. */
    STOCK?: {
      idFromName(name: string): object;
      get(id: object): {
        read(name: string): Promise<{ value: unknown; made: number } | null>;
        write(name: string, value: { value: unknown; made: number }): Promise<void>;
      };
    };
    /** AskCounter in worker.mjs. */
    ASK_COUNTER?: {
      idFromName(name: string): object;
      get(id: object): { take(limit: number, windowMs: number): Promise<number> };
    };
  }
}

/** What Cloudflare passes along with this request, or null where the site runs on plain Node.js. */
export function host() {
  try {
    return getCloudflareContext();
  } catch {
    return null;
  }
}
