import Anthropic from "@anthropic-ai/sdk";
import { isAddress } from "viem";
import { z } from "zod";

import { passSchema, readHolder, walletOf } from "@/lib/pass";
import { questionWithReading, SYSTEM_PROMPT } from "@/lib/prompt";
import { FREE, type Holder, type Limits, MOST, type Pass, qua } from "@/lib/qua";
import { takeQuestion } from "@/lib/rate-limit";
import { takeReading } from "@/lib/reading";
import { site } from "@/lib/site";
import type { AskErrorCode, AskEvent } from "@/lib/types";

export const maxDuration = 120;

/**
 * The model is set on the server: AI_MODEL answers and AI_FALLBACK_MODEL steps in
 * when it is busy. Both are sent along for OpenRouter, so the SDK has no types for
 * them. Only Anthropic may serve the request: the Privacy page names everyone who
 * receives a question.
 */
function routing() {
  const fallback = process.env.AI_FALLBACK_MODEL;
  return {
    provider: { only: ["anthropic"] },
    ...(fallback ? { fallbacks: [{ model: fallback }] } : {}),
  };
}

const body = z.object({
  question: z.string().trim().min(1).max(1000),
  history: z
    .array(z.object({ question: z.string().max(1000), answer: z.string().max(8000) }))
    .max(MOST.remembers)
    .default([]),
  attached: z.array(z.string().regex(/^[A-Z.]{1,8}$/)).max(MOST.tokens).default([]),
  wallet: z
    .string()
    .refine((value): value is `0x${string}` => isAddress(value))
    .optional(),
  pass: passSchema.optional(),
});

export async function POST(request: Request) {
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return fail(400, "bad_request", "Ask a question of up to 1,000 characters.");
  }
  const { question, attached, wallet, pass } = parsed.data;

  // Cloudflare sets this one itself. A visitor can write anything into x-forwarded-for.
  const visitor = request.headers.get("cf-connecting-ip") || "local";
  const holder = process.env.QUA_ON && pass ? await holderOf(pass) : null;
  const level = holder?.held?.level ?? null;
  const limits: Limits = level === null ? FREE : qua.levels[level];
  if (attached.length > limits.tokens) {
    return fail(
      400,
      "bad_request",
      holder && !holder.held
        ? `Your ${site.ticker} could not be read just now. Try again in a moment, or ask about up to ${FREE.tokens} Tokenized Stocks.`
        : `Ask about up to ${limits.tokens} Tokenized Stocks at once.`,
    );
  }
  const history = parsed.data.history.slice(-limits.remembers);

  // Holders are counted by wallet, so one pass is worth one allowance however many people share it.
  const turn = await takeQuestion(holder && level !== null ? `holder ${holder.wallet.toLowerCase()}` : visitor, limits.questions);
  if (!turn.ok) {
    return fail(
      429,
      "rate_limited",
      `That is ${limits === FREE ? "ten" : limits.questions} questions in ten minutes. Try again in ${turn.retryInMinutes} min.`,
    );
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: AskEvent) => {
        if (!request.signal.aborted) {
          controller.enqueue(encoder.encode(JSON.stringify(event) + "\n"));
        }
      };
      try {
        const reading = await takeReading({
          question,
          previousQuestion: history.at(-1)?.question,
          attached,
          wallet,
          room: limits.tokens,
        });
        send({ type: "reading", reading });

        const key = process.env.OPENROUTER_API_KEY;
        const model = process.env.AI_MODEL;
        if (!key || !model) {
          send({ type: "error", ...notConnected });
          return;
        }
        const openrouter = new Anthropic({ baseURL: "https://openrouter.ai/api", authToken: key, apiKey: null });
        const answer = openrouter.messages.stream(
          {
            ...routing(),
            model,
            max_tokens: 16_000,
            output_config: { effort: "medium" },
            system: SYSTEM_PROMPT,
            messages: [
              ...history.flatMap(
                (turn): Anthropic.MessageParam[] =>
                  turn.answer
                    ? [
                        { role: "user", content: turn.question },
                        { role: "assistant", content: turn.answer },
                      ]
                    : [],
              ),
              { role: "user", content: questionWithReading(question, reading) },
            ],
          },
          { signal: request.signal },
        );
        answer.on("text", (text) => send({ type: "text", text }));

        const { stop_reason } = await answer.finalMessage();
        if (stop_reason === "refusal") {
          send({ type: "error", code: "declined", message: "The agent declined that question." });
        } else if (stop_reason === "max_tokens") {
          send({ type: "error", code: "cut_off", message: "The answer was too long and got cut off." });
        } else {
          send({ type: "done" });
        }
      } catch (error) {
        if (!request.signal.aborted) send({ type: "error", ...explain(error) });
      } finally {
        if (!request.signal.aborted) controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "content-type": "application/x-ndjson; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}

/** Null for a pass that is not valid. `held` is null when the balance could not be read. */
async function holderOf(pass: Pass): Promise<{ wallet: string; held: Holder | null } | null> {
  const wallet = await walletOf(pass);
  if (!wallet) return null;
  const held = await readHolder(wallet).catch((error: Error) => {
    console.error("$QUA not read", error.message);
    return null;
  });
  return { wallet, held };
}

const notConnected: { code: AskErrorCode; message: string } = {
  code: "not_connected",
  message: "The figures were read, but no working AI key is set on this server, so nothing can explain them yet.",
};

function fail(status: number, code: AskErrorCode, message: string) {
  return Response.json({ type: "error", code, message } satisfies AskEvent, { status });
}

function explain(error: unknown): { code: AskErrorCode; message: string } {
  console.error("ask failed", error);
  const status = error instanceof Anthropic.APIError ? error.status : undefined;
  if (status === 401) return notConnected;
  // Out of credit, or the key reached its own spending limit.
  if (status === 402 || status === 403) {
    return { code: "failed", message: "The agent is paused right now. The figures above are still live." };
  }
  if (status === 429 || status === 503 || status === 529) {
    return { code: "busy", message: "The agent is busy right now. Try again in a moment." };
  }
  return { code: "failed", message: "The answer did not arrive. Try asking again." };
}
