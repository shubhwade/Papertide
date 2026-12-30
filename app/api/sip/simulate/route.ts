import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUserId } from "@/lib/auth";
import { readBody, route } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { simulateSip, SIP_LIMITS } from "@/lib/sip";

const { maxAmount, maxMonths, maxReturn } = SIP_LIMITS;

const schema = z.object({
  fundName: z.string("Fund name is required").trim().min(1, "Fund name is required").max(100, "Fund name is too long"),
  sipAmount: z.number("Invalid amount").positive("Amount must be more than 0").max(maxAmount, "Amount is too large"),
  durationMonths: z
    .int("Duration must be a whole number of months")
    .min(1, "Duration must be at least 1 month")
    .max(maxMonths, `Duration can be at most ${maxMonths} months`),
  expectedReturn: z
    .number("Invalid return")
    .min(0, "Return cannot be negative")
    .max(maxReturn, `Return can be at most ${maxReturn}%`),
});

export const POST = route(async (request) => {
  const userId = requireUserId(request);
  const plan = await readBody(request, schema);
  const { series, ...totals } = simulateSip(plan.sipAmount, plan.durationMonths, plan.expectedReturn);

  const { id } = await prisma.sIPSimulation.create({ data: { userId, ...plan, simulatedResult: totals } });
  return NextResponse.json({ id, ...totals, series });
});
