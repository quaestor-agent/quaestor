import { base } from "viem/chains";

/** Network details: https://docs.base.org/base-chain/quickstart/connecting-to-base */
export const baseChain = base;

export const explorerToken = (address: string) => `${baseChain.blockExplorers.default.url}/token/${address}`;
