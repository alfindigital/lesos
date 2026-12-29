export const DEFAULT_TUTOR_ID = "tut_test_01";

export async function getCurrentTutorId(_req?: Request): Promise<string> {
  return DEFAULT_TUTOR_ID;
}
