import type { StorageAdapter } from "./storageService";
import { STORAGE_KEY } from "../domain/storageSchema";

export const ALARM_LEASE_KEY = "horaDoCafe:alarmLease";
export const SYNC_CHANNEL_NAME = "hora-do-cafe-sync";
export const ALARM_LEASE_TTL_MS = 4_000;

export type SyncMessage =
  | { type: "state-updated"; senderId: string }
  | { type: "alarm-stopped"; senderId: string }
  | { type: "lease-released"; senderId: string };

export interface AlarmLease {
  tabId: string;
  alarmStartedAtMs: number | null;
  expiresAtMs: number;
}

export interface TabSyncCallbacks {
  onRemoteStateChanged: () => void;
  onRemoteAlarmStopped: () => void;
  onLeaseReleased: () => void;
}

function generateTabId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `tab-${Math.random().toString(36).slice(2)}-${Date.now()}`;
}

function parseLease(raw: string | null): AlarmLease | null {
  if (!raw) {
    return null;
  }
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (
      typeof parsed === "object" &&
      parsed !== null &&
      "tabId" in parsed &&
      typeof parsed.tabId === "string" &&
      "expiresAtMs" in parsed &&
      typeof parsed.expiresAtMs === "number"
    ) {
      const alarmStartedAtMs =
        "alarmStartedAtMs" in parsed && typeof parsed.alarmStartedAtMs === "number"
          ? parsed.alarmStartedAtMs
          : null;
      return {
        tabId: parsed.tabId,
        alarmStartedAtMs,
        expiresAtMs: parsed.expiresAtMs,
      };
    }
  } catch {
    return null;
  }
  return null;
}

export class TabSyncService {
  readonly tabId: string;
  private channel: BroadcastChannel | null = null;
  private readonly storage: StorageAdapter | null;
  private readonly now: () => number;
  private callbacks: TabSyncCallbacks | null = null;
  private storageListener: ((event: StorageEvent) => void) | null = null;
  private unloadListener: (() => void) | null = null;

  constructor(options?: {
    tabId?: string;
    storage?: StorageAdapter | null;
    now?: () => number;
    channelFactory?: (name: string) => BroadcastChannel;
  }) {
    this.tabId = options?.tabId ?? generateTabId();
    this.now = options?.now ?? (() => Date.now());
    this.storage =
      options?.storage !== undefined
        ? options.storage
        : typeof window !== "undefined"
          ? window.localStorage
          : null;

    try {
      if (options?.channelFactory) {
        this.channel = options.channelFactory(SYNC_CHANNEL_NAME);
      } else if (typeof BroadcastChannel !== "undefined") {
        this.channel = new BroadcastChannel(SYNC_CHANNEL_NAME);
      }
    } catch {
      this.channel = null;
    }
  }

  start(callbacks: TabSyncCallbacks): void {
    this.callbacks = callbacks;

    if (this.channel) {
      this.channel.onmessage = (event: MessageEvent<SyncMessage>) => {
        const msg = event.data;
        if (!msg || msg.senderId === this.tabId) {
          return;
        }
        if (msg.type === "alarm-stopped") {
          this.callbacks?.onRemoteAlarmStopped();
        } else if (msg.type === "state-updated") {
          this.callbacks?.onRemoteStateChanged();
        } else if (msg.type === "lease-released") {
          this.callbacks?.onLeaseReleased();
        }
      };
    }

    if (typeof window !== "undefined") {
      this.storageListener = (event: StorageEvent) => {
        if (event.key === STORAGE_KEY) {
          this.callbacks?.onRemoteStateChanged();
        } else if (event.key === ALARM_LEASE_KEY && event.newValue === null) {
          this.callbacks?.onLeaseReleased();
        }
      };
      window.addEventListener("storage", this.storageListener);

      this.unloadListener = () => {
        this.releaseAlarmLease();
      };
      window.addEventListener("beforeunload", this.unloadListener);
    }
  }

  stop(): void {
    this.releaseAlarmLease();
    if (this.channel) {
      this.channel.onmessage = null;
      try {
        this.channel.close();
      } catch {
        // Ignore already closed channel.
      }
      this.channel = null;
    }

    if (typeof window !== "undefined") {
      if (this.storageListener) {
        window.removeEventListener("storage", this.storageListener);
        this.storageListener = null;
      }
      if (this.unloadListener) {
        window.removeEventListener("beforeunload", this.unloadListener);
        this.unloadListener = null;
      }
    }

    this.callbacks = null;
  }

  broadcastStateUpdated(): void {
    try {
      this.channel?.postMessage({
        type: "state-updated",
        senderId: this.tabId,
      } satisfies SyncMessage);
    } catch {
      // Ignore closed channel errors.
    }
  }

  broadcastAlarmStopped(): void {
    this.releaseAlarmLease();
    try {
      this.channel?.postMessage({
        type: "alarm-stopped",
        senderId: this.tabId,
      } satisfies SyncMessage);
    } catch {
      // Ignore closed channel errors.
    }
  }

  tryAcquireOrRenewAlarmLease(alarmStartedAtMs: number | null): boolean {
    if (!this.storage) {
      return true;
    }

    const nowMs = this.now();
    let existing: AlarmLease | null;
    try {
      existing = parseLease(this.storage.getItem(ALARM_LEASE_KEY));
    } catch {
      return true;
    }

    if (
      existing &&
      existing.tabId !== this.tabId &&
      existing.expiresAtMs > nowMs &&
      existing.alarmStartedAtMs === alarmStartedAtMs
    ) {
      return false;
    }

    const nextLease: AlarmLease = {
      tabId: this.tabId,
      alarmStartedAtMs,
      expiresAtMs: nowMs + ALARM_LEASE_TTL_MS,
    };
    try {
      this.storage.setItem(ALARM_LEASE_KEY, JSON.stringify(nextLease));
      return true;
    } catch {
      return true;
    }
  }

  releaseAlarmLease(): void {
    if (!this.storage) {
      return;
    }
    try {
      const existing = parseLease(this.storage.getItem(ALARM_LEASE_KEY));
      if (existing?.tabId === this.tabId) {
        this.storage.removeItem(ALARM_LEASE_KEY);
        this.channel?.postMessage({
          type: "lease-released",
          senderId: this.tabId,
        } satisfies SyncMessage);
      }
    } catch {
      // Ignore storage/channel errors during unload.
    }
  }
}
