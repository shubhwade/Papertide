import { NextResponse } from "next/server";
import { requireUserId } from "@/lib/auth";
import { route } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export const GET = route(async (request) => {
  const certificates = await prisma.certificate.findMany({
    where: { userId: requireUserId(request) },
    orderBy: { dateIssued: "desc" },
    select: { id: true, certificateId: true, name: true, dateIssued: true },
  });
  return NextResponse.json(certificates);
});
