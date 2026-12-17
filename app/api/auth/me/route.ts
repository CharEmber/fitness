import { NextResponse, type NextRequest } from "next/server";
import { authorizeRequest, errorResponse } from "@/lib/auth/request";

export async function GET(request: NextRequest) {
  try {
    const auth = await authorizeRequest(request);
    return NextResponse.json({ local: auth.local, email: auth.email ?? null });
  } catch (err) {
    return errorResponse(err, "Failed to load session");
  }
}
