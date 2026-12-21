import { cookies, headers } from "next/headers";

export const DEFAULT_TUTOR_ID = "tut_test_01";

/**
 * Resolves current tutor ID from:
 * 1. Request header 'x-tutor-id' (if passed explicitly)
 * 2. Next.js headers()
 * 3. Next.js cookies() 'tutor_id'
 * 4. Fallback to DEFAULT_TUTOR_ID (for single-tutor local mode)
 */
export async function getCurrentTutorId(req?: Request): Promise<string> {
  // 1. Check Request header
  if (req) {
    const headerTutorId = req.headers.get("x-tutor-id");
    if (headerTutorId && headerTutorId.trim()) {
      return headerTutorId.trim();
    }
  }

  // 2. Check Next.js headers()
  try {
    const headerList = await headers();
    const hId = headerList.get("x-tutor-id");
    if (hId && hId.trim()) {
      return hId.trim();
    }
  } catch {
    // Ignored outside Next.js request context
  }

  // 3. Check cookies()
  try {
    const cookieStore = await cookies();
    const cId = cookieStore.get("tutor_id")?.value;
    if (cId && cId.trim()) {
      return cId.trim();
    }
  } catch {
    // Ignored outside Next.js request context
  }

  // 4. Default fallback for solo tutor
  return DEFAULT_TUTOR_ID;
}
