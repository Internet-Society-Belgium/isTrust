import { RevocationOptions } from "./type";

const DEFAULT_TIMEOUT = 10 * 1000;
// Large CAs publish CRLs above 10 MB (DigiCert Global G2: 10.5 MB).
const DEFAULT_MAX_SIZE = 32 * 1024 * 1024;

// Downloads a CRL or an issuer certificate and parses it. Any failure, from
// the network or the parser, gives undefined.
export async function fetch_parsed<T>(
  url: string,
  options: RevocationOptions,
  parse: (raw: ArrayBuffer) => T,
) {
  const raw = await fetch_bounded(url, options);
  if (raw === undefined) return;

  try {
    return parse(raw);
  } catch (error) {
    console.error(error);
    return;
  }
}

// CRL and issuer URLs are plain http:// in practice. Some CAs serve the same
// path over https://, so try it first and fall back to the original URL.
// Both attempts share one timeout: https:// gets half, http:// the rest.
async function fetch_bounded(url: string, options: RevocationOptions) {
  const attempts = url.startsWith("http://")
    ? [`https://${url.slice("http://".length)}`, url]
    : [url];
  const deadline = Date.now() + (options.timeout ?? DEFAULT_TIMEOUT);

  for (const [i, attempt] of attempts.entries()) {
    const remaining = deadline - Date.now();
    const timeout = i < attempts.length - 1 ? remaining / 2 : remaining;
    const raw = await fetch_once(attempt, timeout, options);
    if (raw !== undefined) return raw;
  }
}

async function fetch_once(
  url: string,
  timeout: number,
  options: RevocationOptions,
) {
  const maxSize = options.maxSize ?? DEFAULT_MAX_SIZE;

  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort();
  }, timeout);

  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok || res.body === null) return;

    const length = Number(res.headers.get("content-length"));
    if (length > maxSize) {
      await res.body.cancel();
      return;
    }

    // Content-Length can be missing or wrong: count the bytes as they arrive.
    const reader = res.body.getReader();
    const chunks: Uint8Array[] = [];
    let size = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxSize) {
        await reader.cancel();
        return;
      }
      chunks.push(value);
    }

    const raw = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) {
      raw.set(chunk, offset);
      offset += chunk.byteLength;
    }
    return raw.buffer;
  } catch (error) {
    console.error(error);
    return;
  } finally {
    clearTimeout(timer);
  }
}
