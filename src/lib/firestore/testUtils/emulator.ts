/**
 * Test-only helper for wiping a Firestore emulator project's data.
 *
 * Each Firestore-backed test suite gets its own emulator project id (set via
 * NEXT_PUBLIC_FIREBASE_PROJECT_ID before the suite's first getFirestoreClient()
 * call) so parallel jest workers never share documents. This clears that
 * project's data before the suite runs, so re-running `npx jest` against a
 * long-lived emulator doesn't leak state from a previous run.
 */
export async function resetEmulatorProject(projectId: string, host = "localhost:8080"): Promise<void> {
  const url = `http://${host}/emulator/v1/projects/${projectId}/databases/(default)/documents`;
  const response = await fetch(url, { method: "DELETE" });
  if (!response.ok) {
    throw new Error(`Failed to reset Firestore emulator project "${projectId}": ${response.status} ${response.statusText}`);
  }
}
