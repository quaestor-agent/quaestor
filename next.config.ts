import type { NextConfig } from "next";

import { qua } from "./lib/qua";

/*
 * Published in two parts (scripts/deploy.sh): the pages as plain files, which Cloudflare hands out without
 * limit, and the API, which runs on the server. Pages are .tsx and API routes .ts, so the file ending tells
 * them apart. `next dev` runs both together.
 */
const part = process.env.BUILD_PART;

const nextConfig: NextConfig = {
  ...(part === "pages" && { output: "export", pageExtensions: ["tsx"] }),
  ...(part === "api" && { pageExtensions: ["ts"] }),
  // Written into the code while it is built: what belongs to $QUA is left out of it until that is on.
  // Once it is, the pages show the address too.
  env: { QUA_ON: qua.on && qua.address ? "yes" : "", QUA_ADDRESS: (qua.on && qua.address) || "" },
  // Each part sees only half of the routes. `npx tsc --noEmit` checks the whole.
  typescript: { ignoreBuildErrors: part !== undefined },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
