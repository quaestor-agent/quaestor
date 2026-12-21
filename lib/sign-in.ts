import { getAddress, stringToHex } from "viem";
import { createSiweMessage, generateSiweNonce } from "viem/siwe";

import { baseChain } from "./chain";
import { type Pass, PASS_DAYS } from "./qua";
import { site } from "./site";

type Request = (args: { method: string; params?: unknown[] }) => Promise<unknown>;

/** The one thing this site ever asks a wallet to sign: text that says whose wallet it is. It can move nothing. */
export async function signIn(request: Request, account: `0x${string}`): Promise<Pass> {
  const issuedAt = new Date();
  const message = createSiweMessage({
    address: getAddress(account),
    chainId: baseChain.id,
    domain: window.location.host,
    uri: window.location.origin,
    version: "1",
    nonce: generateSiweNonce(),
    issuedAt,
    expirationTime: new Date(issuedAt.getTime() + PASS_DAYS * 24 * 3_600_000),
    statement: `Show ${site.name} that this wallet is yours, to use what your ${site.ticker} opens up. This costs nothing and moves nothing.`,
  });
  const signature = (await request({ method: "personal_sign", params: [stringToHex(message), account] })) as `0x${string}`;
  return { message, signature };
}
