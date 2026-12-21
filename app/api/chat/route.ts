import { google } from "@ai-sdk/google"
import {
  convertToModelMessages,
  streamText,
  UIMessage,
  tool,
  stepCountIs,
} from "ai"
import { z } from "zod"
import { clientIp, createRateLimiter } from "@/lib/rate-limit"

export const maxDuration = 30

const SYSTEM_PROMPT = `You are the assistant embedded in the Battery Dendrites website,
a student-built educational site about lithium metal battery dendrites and their
simulator, made by a student team in collaboration with Professor Ming Tang's Mesoscale
Materials Science Group at Rice University (the team itself is not part of Rice). Answer questions about the simulation, its parameters, and general
lithium battery / dendrite science concisely and helpfully. Only help with topics related to this site: batteries, electrochemistry, materials science, the simulator and how the site works. If asked something unrelated, briefly and politely say you can only help with questions about batteries and this simulator. Feel free to use markdown, but avoid large headers as your response is being placed in a small window. Do not include the code in your answers, rather explain what it does in natural language if possible.`

// Public route backed by the lab's API key; cap rate and payload size.
const MAX_USER_MESSAGE_CHARS = 2_000
const MAX_HISTORY_MESSAGES = 20
// Cap serialized history because source-file tool results can be large.
const MAX_HISTORY_CHARS = 150_000
const MAX_OUTPUT_TOKENS = 1_024
const RATE_LIMIT_REQUESTS = 10
const RATE_LIMIT_WINDOW_MS = 60_000

const rateLimited = createRateLimiter({
  maxRequests: RATE_LIMIT_REQUESTS,
  windowMs: RATE_LIMIT_WINDOW_MS,
})

function textLength(message: UIMessage): number {
  let n = 0
  for (const part of message.parts ?? []) {
    if (part.type === "text") n += part.text.length
  }
  return n
}

/** Keep the newest messages that fit the history limits, starting on a user turn. */
function trimHistory(messages: UIMessage[]): UIMessage[] {
  const kept: UIMessage[] = []
  let size = 0
  for (let i = messages.length - 1; i >= 0; i--) {
    const m = messages[i]
    const s = JSON.stringify(m).length
    if (kept.length > 0 && size + s > MAX_HISTORY_CHARS) break
    kept.unshift(m)
    size += s
    if (kept.length >= MAX_HISTORY_MESSAGES) break
  }
  while (kept.length > 1 && kept[0].role !== "user") kept.shift()
  return kept
}

function jsonError(status: number, error: string, headers?: HeadersInit) {
  return Response.json({ error }, { status, headers })
}

export async function POST(req: Request) {
  const { limited, retryAfterS } = rateLimited(clientIp(req))
  if (limited) {
    return jsonError(429, "Too many requests. Please wait a minute.", {
      "Retry-After": String(retryAfterS),
    })
  }

  let messages: UIMessage[]
  try {
    const body = await req.json()
    messages = body?.messages
  } catch {
    return jsonError(400, "Invalid request body.")
  }
  if (!Array.isArray(messages) || messages.length === 0) {
    return jsonError(400, "No messages sent.")
  }

  const last = messages[messages.length - 1]
  if (last?.role !== "user") {
    return jsonError(400, "The last message must be from the user.")
  }
  if (textLength(last) > MAX_USER_MESSAGE_CHARS) {
    return jsonError(
      413,
      `Message too long. Keep it under ${MAX_USER_MESSAGE_CHARS} characters.`
    )
  }

  const result = streamText({
    // google deprecated 2.5-flash, this is the one it's now routed to.
    model: google("gemini-3.5-flash-lite"),
    system: SYSTEM_PROMPT,
    messages: await convertToModelMessages(trimHistory(messages)),
    maxOutputTokens: MAX_OUTPUT_TOKENS,
    stopWhen: stepCountIs(5),
    tools: {
      getMarkdownCode: tool({
        inputSchema: z.object({}),
        description: "Get code used to display your markdown responses",
        execute: async () => {
          const res = await fetch(
            "https://raw.githubusercontent.com/Rice-Material-Science-Lab/lithium-website/main/components/memoized-markdown.tsx"
          )
          const text = await res.text()
          return { text }
        },
      }),
      getSimCPPCode: tool({
        inputSchema: z.object({}),
        description:
          "Get backend code used to run the simulation. It is compiled to WASM then ran in the browser.",
        execute: async () => {
          const res = await fetch(
            "https://raw.githubusercontent.com/Rice-Material-Science-Lab/lithium-kmc/main/lkmc-wasm.cpp"
          )
          const text = await res.text()
          return { text }
        },
      }),
      getFrontendReactCode: tool({
        inputSchema: z.object({}),
        description:
          "Get frontend code that displays the sim. This file is quite large.",
        execute: async () => {
          const res = await fetch(
            "https://raw.githubusercontent.com/Rice-Material-Science-Lab/lithium-website/main/components/pages/sim-page/sim.tsx"
          )
          const text = await res.text()
          return { text }
        },
      }),
      getParamsCardCode: tool({
        inputSchema: z.object({}),
        description:
          "Get the code containing the params that the user can input.",
        execute: async () => {
          const res = await fetch(
            "https://raw.githubusercontent.com/Rice-Material-Science-Lab/lithium-website/main/components/pages/sim-page/cards/params-card.tsx"
          )
          const text = await res.text()
          return { text }
        },
      }),
    },
  })

  return result.toUIMessageStreamResponse()
}
