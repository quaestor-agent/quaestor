import "server-only";

import { erc20Abi, formatUnits, isHex, verifyMessage } from "viem";
import { parseSiweMessage, validateSiweMessage } from "viem/siwe";
import { z } from "zod";

import { baseChain } from "./chain";
import { rpc } from "./data";
import { type Holder, levelOf, type Pass, PASS_DAYS, qua } from "./qua";
import { site } from "./site";

export const passSchema = z.object({
  message: z.string().max(1500),
  signature: z
    .string()
    .max(5000)
    .refine((value): value is `0x${string}` => isHex(value)),
});

/** A pass signed for another site is worth nothing here. */
const ownDomain = (domain = "") =>
  domain === new URL(site.url).host || (process.env.NODE_ENV === "development" && domain.startsWith("localhost:"));

/** The wallet that signed, or null when the pass is wrong, over, or meant for another site. */
export async function walletOf({ message, signature }: Pass): Promise<`0x${string}` | null> {
  const said = parseSiweMessage(message);
  const { address, chainId, domain, expirationTime } = said;
  if (!address || !expirationTime || chainId !== baseChain.id || !ownDomain(domain)) return null;
  if (!validateSiweMessage({ message: said })) return null;
  if (expirationTime.getTime() - Date.now() > (PASS_DAYS * 24 + 1) * 3_600_000) return null;
  const signed =
    (await verifyMessage({ address, message, signature }).catch(() => false)) ||
    // A wallet that is itself a contract signs in its own way, and only the chain can check that.
    (await rpc.verifyMessage({ address, message, signature }).catch(() => false));
  return signed ? address : null;
}

let decimals: number | undefined;

/** Throws when the chain did not answer, so "not read" is never taken for "holds none". */
export async function readHolder(owner: `0x${string}`): Promise<Holder> {
  const token = { address: qua.address!, abi: erc20Abi } as const;
  const [held, places] = await Promise.all([
    rpc.readContract({ ...token, functionName: "balanceOf", args: [owner] }),
    decimals ?? rpc.readContract({ ...token, functionName: "decimals" }),
  ]);
  decimals = places;
  const balance = Number(formatUnits(held, places));
  return { balance, level: levelOf(balance) };
}
