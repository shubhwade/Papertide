import { NextResponse } from "next/server";
import { requireUserId } from "@/lib/auth";
import { route } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export const GET = route(async (request) => {
  const simulations = await prisma.sIPSimulation.findMany({
    where: { userId: requireUserId(request) },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: { id: true, fundName: true, sipAmount: true, durationMonths: true, expectedReturn: true },
  });
  return NextResponse.json(
    simulations.map((simulation) => ({
      ...simulation,
      sipAmount: Number(simulation.sipAmount),
      expectedReturn: Number(simulation.expectedReturn),
    }))
  );
});
