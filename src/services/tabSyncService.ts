import type { StorageAdapter } from "./storageService";
import { STORAGE_KEY } from "../domain/storageSchema";
import type { SessionSnapshot } from "../domain/settings";

export const ALARM_LEASE_KEY = "horaDoCafe:alarmLease";
export const SYNC_CHANNEL_NAME = "hora-do-cafe-sync";
export const ALARM_LEASE_TTL_MS = 4_000;
export const ALARM_LOCK_NAME = "hora-do-cafe-alarm";

interface WebLockManagerLike {
  request(
    name: string,
    options: { mode: "exclusive"; ifAvailable: boolean },
    callback: (lock: object | null) => void | Promise<void>,
  ): Promise<void>;
}

export type SyncMessage =
  | { type: "state-updated"; senderId: string; revision: number; snapshot?: SessionSnapshot }
  | { type: "alarm-stopped"; senderId: string; alarmStartedAtMs: number | null }
  | { type: "lease-released"; senderId: string }
  | {
      type: "alarm-claim";
      senderId: string;
      alarmStartedAtMs: number | null;
      expiresAtMs: number;
      isLeader: boolean;
    }
  | {
      type: "alarm-release";
      senderId: string;
      alarmStartedAtMs: number | null;
    };

export interface AlarmLease {
  tabId: string;
  alarmStartedAtMs: number | null;
  expiresAtMs: number;
  isLeader?: boolean;
}

export interface TabSyncCallbacks {
  onRemoteStateChanged: (snapshot?: SessionSnapshot) => void;
  onRemoteAlarmStopped: (alarmStartedAtMs: number | null) => void;
  onLeaseReleased: () => void;
}

function getDefaultStorageAdapter(): StorageAdapter | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}

function getDefaultLockManager(): WebLockManagerLike | null {
  try {
    if (typeof navigator === "undefined" || !navigator.locks) {
      return null;
    }
    return navigator.locks as unknown as WebLockManagerLike;
  } catch {
    return null;
  }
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
  private readonly lockManager: WebLockManagerLike | null;
  private pendingLock: {
    alarmStartedAtMs: number | null;
    promise: Promise<boolean | null>;
  } | null = null;
  private cancelPendingLock = false;
  private heldAlarmStartedAtMs: number | null | undefined;
  private releaseHeldLock: (() => void) | null = null;
  private callbacks: TabSyncCallbacks | null = null;
  private readonly broadcastClaims = new Map<string, AlarmLease>();
  private stateRevision = 0;
  private latestStateRevision = -1;
  private latestStateSenderId = "";
  private pendingBroadcastLease: {
    alarmStartedAtMs: number | null;
    promise: Promise<boolean | null>;
  } | null = null;
  private storageListener: ((event: StorageEvent) => void) | null = null;
  private unloadListener: (() => void) | null = null;

  constructor(options?: {
    tabId?: string;
    storage?: StorageAdapter | null;
    now?: () => number;
    channelFactory?: (name: string) => BroadcastChannel;
    lockManager?: WebLockManagerLike | null;
  }) {
    this.tabId = options?.tabId ?? generateTabId();
    this.now = options?.now ?? (() => Date.now());
    this.storage =
      options?.storage !== undefined ? options.storage : getDefaultStorageAdapter();
    this.lockManager =
      options?.lockManager !== undefined ? options.lockManager : getDefaultLockManager();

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
          this.callbacks?.onRemoteAlarmStopped(msg.alarmStartedAtMs);
        } else if (msg.type === "state-updated") {
          const isNewerState =
            Number.isFinite(msg.revision) &&
            (msg.revision > this.latestStateRevision ||
              (msg.revision === this.latestStateRevision &&
                msg.senderId > this.latestStateSenderId));
          if (!isNewerState) return;
          this.latestStateRevision = msg.revision;
          this.latestStateSenderId = msg.senderId;
          this.stateRevision = Math.max(this.stateRevision, msg.revision);
          this.callbacks?.onRemoteStateChanged(msg.snapshot);
        } else if (msg.type === "lease-released") {
          this.callbacks?.onLeaseReleased();
        } else if (msg.type === "alarm-claim") {
          this.broadcastClaims.set(msg.senderId, {
            tabId: msg.senderId,
            alarmStartedAtMs: msg.alarmStartedAtMs,
            expiresAtMs: msg.expiresAtMs,
            isLeader: msg.isLeader,
          });
        } else if (msg.type === "alarm-release") {
          const existing = this.broadcastClaims.get(msg.senderId);
          if (existing?.alarmStartedAtMs === msg.alarmStartedAtMs) {
            this.broadcastClaims.delete(msg.senderId);
          }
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

  broadcastStateUpdated(snapshot?: SessionSnapshot): void {
    const revision = this.stateRevision + 1;
    this.stateRevision = revision;
    this.latestStateRevision = revision;
    this.latestStateSenderId = this.tabId;
    try {
      this.channel?.postMessage({
        type: "state-updated",
        senderId: this.tabId,
        revision,
        ...(snapshot ? { snapshot } : {}),
      } satisfies SyncMessage);
    } catch {
      // Ignore closed channel errors.
    }
  }

  broadcastAlarmStopped(alarmStartedAtMs: number | null = null): void {
    this.releaseAlarmLease();
    try {
      this.channel?.postMessage({
        type: "alarm-stopped",
        senderId: this.tabId,
        alarmStartedAtMs,
      } satisfies SyncMessage);
    } catch {
      // Ignore closed channel errors.
    }
  }

  async tryAcquireOrRenewAlarmLease(alarmStartedAtMs: number | null): Promise<boolean> {
    if (this.lockManager) {
      if (this.releaseHeldLock && this.heldAlarmStartedAtMs !== alarmStartedAtMs) {
        this.releaseAlarmLease();
      }
      const lockResult = await this.tryAcquireWebLock(alarmStartedAtMs);
      if (lockResult !== null) {
        return lockResult;
      }
    }

    if (this.channel) {
      const broadcastResult = await this.tryAcquireBroadcastLease(alarmStartedAtMs);
      if (broadcastResult !== null) {
        return broadcastResult;
      }
    }

    const storageResult = this.tryAcquireStorageLease(alarmStartedAtMs);
    if (storageResult !== null) {
      return storageResult;
    }
    // No available coordination primitive: keep this tab usable without claiming exclusion.
    return true;
  }

  private async tryAcquireWebLock(alarmStartedAtMs: number | null): Promise<boolean | null> {
    if (this.releaseHeldLock && this.heldAlarmStartedAtMs === alarmStartedAtMs) {
      return true;
    }
    if (this.pendingLock?.alarmStartedAtMs === alarmStartedAtMs) {
      return this.pendingLock.promise;
    }
    if (this.pendingLock) {
      return false;
    }

    let resolveAcquisition: (value: boolean | null) => void = () => undefined;
    const promise = new Promise<boolean | null>((resolve) => {
      resolveAcquisition = resolve;
    });
    const pending = { alarmStartedAtMs, promise };
    this.pendingLock = pending;
    this.cancelPendingLock = false;

    try {
      void this.lockManager!.request(
        ALARM_LOCK_NAME,
        { mode: "exclusive", ifAvailable: true },
        async (lock) => {
          if (this.pendingLock === pending) {
            this.pendingLock = null;
          }
          if (!lock) {
            resolveAcquisition(false);
            return;
          }
          if (this.cancelPendingLock) {
            this.cancelPendingLock = false;
            resolveAcquisition(false);
            return;
          }

          let release!: () => void;
          const held = new Promise<void>((resolve) => {
            release = resolve;
          });
          this.heldAlarmStartedAtMs = alarmStartedAtMs;
          this.releaseHeldLock = release;
          resolveAcquisition(true);
          await held;
          if (this.releaseHeldLock === release) {
            this.releaseHeldLock = null;
            this.heldAlarmStartedAtMs = undefined;
          }
        },
      ).catch(() => {
        if (this.pendingLock === pending) {
          this.pendingLock = null;
        }
        resolveAcquisition(null);
      });
    } catch {
      if (this.pendingLock === pending) {
        this.pendingLock = null;
      }
      resolveAcquisition(null);
    }

    return promise;
  }

  private tryAcquireStorageLease(alarmStartedAtMs: number | null): boolean | null {
    if (!this.storage) {
      return null;
    }

    const nowMs = this.now();
    let existing: AlarmLease | null;
    try {
      existing = parseLease(this.storage.getItem(ALARM_LEASE_KEY));
    } catch {
      return null;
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
      return null;
    }
  }

  private tryAcquireBroadcastLease(alarmStartedAtMs: number | null): Promise<boolean | null> {
    if (!this.channel) {
      return Promise.resolve(null);
    }
    if (this.pendingBroadcastLease?.alarmStartedAtMs === alarmStartedAtMs) {
      return this.pendingBroadcastLease.promise;
    }

    const promise = new Promise<boolean | null>((resolve) => {
      const nowMs = this.now();
      this.pruneBroadcastClaims(nowMs);
      const activeLeader = [...this.broadcastClaims.values()].find(
        (entry) =>
          entry.tabId !== this.tabId &&
          entry.isLeader === true &&
          entry.alarmStartedAtMs === alarmStartedAtMs &&
          entry.expiresAtMs > nowMs,
      );
      if (activeLeader) {
        resolve(false);
        return;
      }
      const previousOwnClaim = this.broadcastClaims.get(this.tabId);
      const alreadyLeader =
        previousOwnClaim?.isLeader === true &&
        previousOwnClaim.alarmStartedAtMs === alarmStartedAtMs &&
        previousOwnClaim.expiresAtMs > nowMs;
      const claim: AlarmLease = {
        tabId: this.tabId,
        alarmStartedAtMs,
        expiresAtMs: nowMs + ALARM_LEASE_TTL_MS,
        isLeader: alreadyLeader,
      };
      this.broadcastClaims.set(this.tabId, claim);
      try {
        this.channel?.postMessage({
          type: "alarm-claim",
          senderId: this.tabId,
          alarmStartedAtMs,
          expiresAtMs: claim.expiresAtMs,
          isLeader: alreadyLeader,
        } satisfies SyncMessage);
      } catch {
        this.broadcastClaims.delete(this.tabId);
        resolve(null);
        return;
      }

      // Allow same-origin tabs to exchange claims before choosing a deterministic leader.
      setTimeout(() => {
        const settledAtMs = this.now();
        this.pruneBroadcastClaims(settledAtMs);
        const claims = [...this.broadcastClaims.values()].filter(
          (entry) =>
            entry.alarmStartedAtMs === alarmStartedAtMs && entry.expiresAtMs > settledAtMs,
        );
        const activeLeaderAtSettle = claims.find((entry) => entry.isLeader === true);
        const winner =
          activeLeaderAtSettle?.tabId ?? claims.map((entry) => entry.tabId).sort()[0];
        const isLeader = winner === this.tabId;
        if (isLeader) {
          const leaderClaim = { ...claim, isLeader: true };
          this.broadcastClaims.set(this.tabId, leaderClaim);
          try {
            this.channel?.postMessage({
              type: "alarm-claim",
              senderId: this.tabId,
              alarmStartedAtMs,
              expiresAtMs: leaderClaim.expiresAtMs,
              isLeader: true,
            } satisfies SyncMessage);
          } catch {
            this.broadcastClaims.delete(this.tabId);
            resolve(null);
            return;
          }
        } else {
          this.broadcastClaims.delete(this.tabId);
          this.broadcastAlarmRelease(alarmStartedAtMs);
        }
        resolve(isLeader);
      }, 30);
    });
    const pending = { alarmStartedAtMs, promise };
    this.pendingBroadcastLease = pending;
    void promise.finally(() => {
      if (this.pendingBroadcastLease === pending) {
        this.pendingBroadcastLease = null;
      }
    });
    return promise;
  }

  private pruneBroadcastClaims(nowMs: number): void {
    for (const [tabId, claim] of this.broadcastClaims) {
      if (claim.expiresAtMs <= nowMs) {
        this.broadcastClaims.delete(tabId);
      }
    }
  }

  private broadcastAlarmRelease(alarmStartedAtMs: number | null): void {
    try {
      this.channel?.postMessage({
        type: "alarm-release",
        senderId: this.tabId,
        alarmStartedAtMs,
      } satisfies SyncMessage);
    } catch {
      // Ignore closed channel errors.
    }
  }

  releaseAlarmLease(): void {
    let released = false;
    if (this.pendingLock) {
      this.cancelPendingLock = true;
    }
    const release = this.releaseHeldLock;
    if (release) {
      this.releaseHeldLock = null;
      this.heldAlarmStartedAtMs = undefined;
      release();
      released = true;
    }

    if (!this.storage) {
      if (this.broadcastClaims.has(this.tabId)) {
        const claim = this.broadcastClaims.get(this.tabId);
        this.broadcastClaims.delete(this.tabId);
        this.broadcastAlarmRelease(claim?.alarmStartedAtMs ?? null);
        released = true;
      }
      if (released) {
        this.notifyLeaseReleased();
      }
      return;
    }
    try {
      const existing = parseLease(this.storage.getItem(ALARM_LEASE_KEY));
      if (existing?.tabId === this.tabId) {
        this.storage.removeItem(ALARM_LEASE_KEY);
        released = true;
      }
    } catch {
      // Ignore storage/channel errors during unload.
    }
    if (this.broadcastClaims.has(this.tabId)) {
      const claim = this.broadcastClaims.get(this.tabId);
      this.broadcastClaims.delete(this.tabId);
      this.broadcastAlarmRelease(claim?.alarmStartedAtMs ?? null);
      released = true;
    }
    if (released) {
      this.notifyLeaseReleased();
    }
  }

  private notifyLeaseReleased(): void {
    try {
      this.channel?.postMessage({
        type: "lease-released",
        senderId: this.tabId,
      } satisfies SyncMessage);
    } catch {
      // Ignore closed channel errors.
    }
  }
}
