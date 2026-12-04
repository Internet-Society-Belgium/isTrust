import net from "node:net";

// A client of Firefox's Remote Debugging Protocol, the one about:debugging
// uses. Playwright drives Firefox over WebDriver BiDi, which can't install a
// temporary add-on or run code in extension pages: this does both.
//
// Every packet is `<length>:<json>`. A request goes to an actor (`to`), and
// its reply comes back from that actor without a `type`. Packets with a
// `type` are events.

interface Packet {
  from: string;
  type?: string;
  error?: string;
  message?: string;
  [key: string]: unknown;
}

interface Waiter {
  from: string;
  match: (packet: Packet) => boolean;
  resolve: (packet: Packet) => void;
}

export class RemoteDebugger {
  readonly #socket: net.Socket;
  #buffer = Buffer.alloc(0);
  #waiters: Waiter[] = [];
  /** Packets no one waited for yet: an event can arrive before its wait. */
  #unclaimed: Packet[] = [];

  private constructor(socket: net.Socket) {
    this.#socket = socket;
    socket.on("data", (data) => {
      this.#receive(data);
    });
  }

  /** Connects once Firefox listens (`--start-debugger-server`). */
  static async connect(
    port: number,
    timeout = 10_000,
  ): Promise<RemoteDebugger> {
    const deadline = Date.now() + timeout;
    for (;;) {
      try {
        const socket = net.connect(port, "127.0.0.1");
        await new Promise<void>((resolve, reject) => {
          socket.once("connect", resolve);
          socket.once("error", reject);
        });
        const client = new RemoteDebugger(socket);
        await client.#wait("root", () => true);
        return client;
      } catch (error) {
        if (Date.now() > deadline) throw error;
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
    }
  }

  close(): void {
    this.#socket.destroy();
  }

  async request(
    to: string,
    type: string,
    parameters: Record<string, unknown> = {},
  ): Promise<Packet> {
    const reply = this.#wait(to, (packet) => packet.type === undefined);
    const json = JSON.stringify({ to, type, ...parameters });
    this.#socket.write(`${String(Buffer.byteLength(json))}:${json}`);
    const packet = await reply;
    if (packet.error !== undefined) {
      throw new Error(
        `${type} to ${to}: ${packet.error} ${packet.message ?? ""}`,
      );
    }
    return packet;
  }

  async event(
    from: string,
    type: string,
    match: (packet: Packet) => boolean = () => true,
  ): Promise<Packet> {
    return await this.#wait(
      from,
      (packet) => packet.type === type && match(packet),
    );
  }

  #wait(from: string, match: (packet: Packet) => boolean): Promise<Packet> {
    const index = this.#unclaimed.findIndex(
      (packet) => packet.from === from && match(packet),
    );
    if (index >= 0) {
      const [packet] = this.#unclaimed.splice(index, 1);
      return Promise.resolve(packet);
    }
    return new Promise((resolve) => {
      this.#waiters.push({ from, match, resolve });
    });
  }

  #receive(data: Buffer): void {
    this.#buffer = Buffer.concat([this.#buffer, data]);
    for (;;) {
      const colon = this.#buffer.indexOf(":");
      if (colon < 0) return;
      const length = Number(this.#buffer.subarray(0, colon).toString());
      const end = colon + 1 + length;
      if (this.#buffer.length < end) return;
      const packet = JSON.parse(
        this.#buffer.subarray(colon + 1, end).toString(),
      ) as Packet;
      this.#buffer = this.#buffer.subarray(end);

      const index = this.#waiters.findIndex(
        (waiter) => waiter.from === packet.from && waiter.match(packet),
      );
      if (index >= 0) this.#waiters.splice(index, 1)[0].resolve(packet);
      else this.#unclaimed.push(packet);
    }
  }
}

/** A temporary add-on, with its pages' consoles to run code in. */
export class Addon {
  readonly #client: RemoteDebugger;
  readonly #watcher: string;

  private constructor(client: RemoteDebugger, watcher: string) {
    this.#client = client;
    this.#watcher = watcher;
  }

  /** Installs the unpacked extension at `directory`, as about:debugging does. */
  static async install(
    client: RemoteDebugger,
    directory: string,
  ): Promise<Addon> {
    const root = await client.request("root", "getRoot");
    const { addon } = await client.request(
      root.addonsActor as string,
      "installTemporaryAddon",
      { addonPath: directory },
    );
    const { id } = addon as { id: string };

    const { addons } = await client.request("root", "listAddons");
    const descriptor = (addons as { id: string; actor: string }[]).find(
      (candidate) => candidate.id === id,
    );
    if (descriptor === undefined) throw new Error(`${id} isn't installed`);
    const watcher = await client.request(descriptor.actor, "getWatcher", {
      isServerTargetSwitchingEnabled: true,
    });
    await client.request(watcher.actor as string, "watchTargets", {
      targetType: "frame",
    });
    return new Addon(client, watcher.actor as string);
  }

  /**
   * The console of the next extension page whose URL contains `url_part`
   * (`_generated_background_page`, `popup.html`), once it loads.
   */
  async console(url_part: string, timeout = 10_000): Promise<Console> {
    const found = this.#client.event(
      this.#watcher,
      "target-available-form",
      (packet) =>
        (packet.target as { url?: string }).url?.includes(url_part) === true,
    );
    const packet = await Promise.race([
      found,
      new Promise<never>((_, reject) =>
        setTimeout(() => {
          reject(new Error(`No extension page matches ${url_part}`));
        }, timeout),
      ),
    ]);
    const { consoleActor } = packet.target as { consoleActor: string };
    return new Console(this.#client, consoleActor);
  }
}

export class Console {
  readonly #client: RemoteDebugger;
  readonly #actor: string;

  constructor(client: RemoteDebugger, actor: string) {
    this.#client = client;
    this.#actor = actor;
  }

  /** Runs `expression` in the page, and returns its value, through JSON. */
  async evaluate<T>(expression: string): Promise<T> {
    const { resultID } = await this.#client.request(
      this.#actor,
      "evaluateJSAsync",
      { text: `JSON.stringify(${expression})` },
    );
    const result = await this.#client.event(
      this.#actor,
      "evaluationResult",
      (packet) => packet.resultID === resultID,
    );
    if (result.exception !== undefined && result.exception !== null) {
      throw new Error(
        `${expression}: ${JSON.stringify(result.exceptionMessage)}`,
      );
    }
    return typeof result.result === "string"
      ? (JSON.parse(result.result) as T)
      : (undefined as T);
  }
}
