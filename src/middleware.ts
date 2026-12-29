import { NextResponse } from "next/server";
import { guard } from "./lib/guard";

export async function middleware(request: Request) {
  const denied = await guard(request, process.env.LES_OS_PASSWORD || "",
    process.env.LES_OS_DEMO || "", process.env.NODE_ENV);
  return denied ?? NextResponse.next();
}
