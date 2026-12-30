import { NextResponse } from "next/server";
import { google } from "@ai-sdk/google";
import { generateText } from "ai";
import { z } from "zod";
import { requireUserId } from "@/lib/auth";
import { HttpError, readBody, route } from "@/lib/http";
import { valuePortfolio } from "@/lib/portfolio";
import { prisma } from "@/lib/prisma";
import { enforceRateLimit, RATE_LIMITS } from "@/lib/rate-limit";

export const maxDuration = 30;

const DEFAULT_MODEL = "gemini-3.8-flash";

const schema = z.object({
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().trim().min(1).max(2000) }))
    .min(1, "Ask a question first")
    .max(20, "This conversation is too long"),
});

export const POST = route(async (request) => {
  const userId = requireUserId(request);
  enforceRateLimit(`chat:${userId}`, RATE_LIMITS.chat);
  const { messages } = await readBody(request, schema);

  // The page answers simple questions itself when it gets this status.
  if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) throw new HttpError(503, "The AI service is not set up");

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { virtualBalance: true, holdings: true },
  });
  if (!user) throw new HttpError(401, "Not authenticated");

  try {
    const { text } = await generateText({
      model: google(process.env.GEMINI_MODEL || DEFAULT_MODEL),
      instructions: `You are Dr. Finance, the study assistant in LearnVestX, a stock market simulator for beginners in India.
Answer in plain English, in at most four short sentences, and use rupees (₹).
Teach concepts. Never promise returns or tell the user to buy or sell a real security.
All money and prices here are simulated. This is the user's virtual portfolio:
${JSON.stringify(valuePortfolio(user.virtualBalance, user.holdings))}`,
      messages,
      maxRetries: 1,
      abortSignal: AbortSignal.timeout(20_000),
    });
    if (!text.trim()) throw new Error("The model returned no text");
    return NextResponse.json({ reply: text });
  } catch (error) {
    console.error("AI request failed:", error);
    throw new HttpError(503, "The AI service is unavailable right now");
  }
});
