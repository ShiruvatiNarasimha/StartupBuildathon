import { EventEmitter } from "node:events";
import type { StreamEventPayload } from "@ledgerline/core";

class TypedEventBus {
  private emitter = new EventEmitter();

  constructor() {
    this.emitter.setMaxListeners(100);
  }

  emit(payload: StreamEventPayload) {
    this.emitter.emit("event", payload);
  }

  subscribe(listener: (payload: StreamEventPayload) => void): () => void {
    this.emitter.on("event", listener);
    return () => {
      this.emitter.off("event", listener);
    };
  }
}

const globalForBus = globalThis as typeof globalThis & { __opusgenEventBus?: TypedEventBus };

export function getEventBus(): TypedEventBus {
  if (!globalForBus.__opusgenEventBus) {
    globalForBus.__opusgenEventBus = new TypedEventBus();
  }
  return globalForBus.__opusgenEventBus;
}
