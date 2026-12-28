type Result = { data: { id: string } | null; error: { statusCode: number | null } | null };

// Use the same provider idempotency key for every attempt, including network timeouts.
export async function sendWithRetry(send: () => Promise<Result>, wait = (ms: number) =>
  new Promise<void>(resolve => setTimeout(resolve, ms))) {
  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt) await wait(attempt * 500);
    try {
      const { data, error } = await send();
      if (data?.id && !error) return true;
      const status = error?.statusCode;
      if (status && status < 500 && status !== 429 && status !== 408) return false;
    } catch {
      // A transport failure may occur after the provider has accepted the request.
    }
  }
  return false;
}
