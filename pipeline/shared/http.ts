/* Downloads, politely: a plain client name, a timeout, and a few tries with a pause when the
   server or the network fails. A client error (4xx) is not tried again. */

export const USER_AGENT = "orbit-data/0.2 (open data visualisation)";

export class HttpError extends Error {
  readonly status: number;

  constructor(status: number, url: string) {
    super(`HTTP ${status} from ${url}`);
    this.status = status;
  }
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function getBytes(
  url: string,
  {
    timeoutSeconds = 180,
    tries = 3,
    form,
  }: { timeoutSeconds?: number; tries?: number; form?: Record<string, string> } = {},
): Promise<Uint8Array> {
  for (let attempt = 1; ; attempt++) {
    try {
      // With a form, it is posted (as the TAP services want their queries).
      const response = await fetch(url, {
        method: form ? "POST" : "GET",
        body: form ? new URLSearchParams(form) : undefined,
        headers: { "User-Agent": USER_AGENT },
        signal: AbortSignal.timeout(timeoutSeconds * 1000),
      });
      if (!response.ok) throw new HttpError(response.status, url);
      return new Uint8Array(await response.arrayBuffer());
    } catch (error) {
      const clientError = error instanceof HttpError && error.status < 500;
      if (clientError || attempt >= tries) throw error;
      await sleep(5000 * attempt);
    }
  }
}

export async function getText(
  url: string,
  options?: { timeoutSeconds?: number; tries?: number; form?: Record<string, string> },
): Promise<string> {
  return new TextDecoder().decode(await getBytes(url, options));
}
