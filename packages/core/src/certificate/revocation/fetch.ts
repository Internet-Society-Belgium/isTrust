import { RevocationOptions } from "./type";

const DEFAULT_TIMEOUT = 10 * 1000;
// Large CAs publish CRLs above 10 MB (DigiCert Global G2: 10.5 MB).
export const DEFAULT_MAX_SIZE = 32 * 1024 * 1024;
// First allocation when Content-Length is missing.
const INITIAL_SIZE = 1024 * 1024;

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

    // The bytes are written in place into one buffer, sized from
    // Content-Length. It can be missing, wrong or the compressed size: count
    // the bytes as they arrive and grow the buffer when needed.
    let raw = allocate(length > 0 ? length : INITIAL_SIZE);
    if (raw === undefined) {
      await res.body.cancel();
      return;
    }
    const reader = res.body.getReader();
    let size = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      const end = size + value.byteLength;
      if (end > maxSize) {
        await reader.cancel();
        return;
      }
      if (end > raw.byteLength) {
        raw = allocate(
          Math.min(maxSize, Math.max(end, raw.byteLength * 2)),
          raw,
        );
        if (raw === undefined) {
          await reader.cancel();
          return;
        }
      }
      raw.set(value, size);
      size = end;
    }
    return raw.buffer.transfer(size);
  } catch (error) {
    console.error(error);
    return;
  } finally {
    clearTimeout(timer);
  }
}

// Whether the heap has room for `bytes`, plus as much again for parsing.
// Checked before the body is read, with the size from Content-Length.
// shortcut: only Chromium tells the heap limit (performance.memory), and only
// roughly: ArrayBuffers live outside the JS heap. Firefox and Safari have no
// such API: there, the allocation is the check, it throws a RangeError when
// memory is short. Upgrade if a standard memory API ships.
function enough_memory(bytes: number) {
  const { memory } = performance as Performance & {
    memory?: { jsHeapSizeLimit: number; usedJSHeapSize: number };
  };
  if (memory === undefined) return true;
  return memory.jsHeapSizeLimit - memory.usedJSHeapSize > 2 * bytes;
}

// A new buffer, or `from` moved into a larger one. Undefined when memory is
// short.
function allocate(bytes: number, from?: Uint8Array<ArrayBuffer>) {
  if (!enough_memory(bytes)) {
    console.error(`Not enough memory for a ${bytes.toString()} B download`);
    return;
  }
  try {
    return new Uint8Array(
      from?.buffer.transfer(bytes) ?? new ArrayBuffer(bytes),
    );
  } catch (error) {
    console.error(error);
    return;
  }
}
