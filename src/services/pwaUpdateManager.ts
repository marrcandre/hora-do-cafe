import { computed, ref, watch, type ComputedRef, type InjectionKey, type Ref } from "vue";
import type { TimerStatus } from "../domain/timer";
import type { StopwatchStatus } from "../domain/stopwatch";
import { canApplyUpdate } from "../domain/updatePolicy";

export interface PwaRegistrationOptions {
  immediate: boolean;
  onNeedRefresh(): void;
  onOfflineReady(): void;
  onRegisterError(error: unknown): void;
}

export type PwaRegistration = (
  options: PwaRegistrationOptions,
) => (reloadPage: boolean) => Promise<void>;

export interface PwaSessionStatus {
  timer: TimerStatus;
  stopwatch: StopwatchStatus;
}

export interface PwaUpdateManager {
  needRefresh: Ref<boolean>;
  offlineReady: Ref<boolean>;
  isVisible: ComputedRef<boolean>;
  canApplyUpdate: ComputedRef<boolean>;
  isUpdating: Ref<boolean>;
  updateError: Ref<boolean>;
  applyUpdate(): Promise<boolean>;
  dismiss(): void;
}

export const PWA_REGISTER_KEY: InjectionKey<PwaRegistration> = Symbol("pwa-register");

export function createPwaUpdateManager(
  register: PwaRegistration,
  getStatus: () => PwaSessionStatus,
): PwaUpdateManager {
  const needRefresh = ref(false);
  const offlineReady = ref(false);
  const dismissed = ref(false);
  const isUpdating = ref(false);
  const updateError = ref(false);
  const isVisible = computed(
    () => !dismissed.value && (needRefresh.value || offlineReady.value || updateError.value),
  );
  const canApply = computed(() => {
    const status = getStatus();
    return (
      needRefresh.value && canApplyUpdate(status.timer, status.stopwatch) && !isUpdating.value
    );
  });
  watch(
    canApply,
    (available) => {
      if (available) dismissed.value = false;
    },
    { flush: "sync" },
  );

  let updateServiceWorker: (reloadPage: boolean) => Promise<void> = async () => {};
  try {
    updateServiceWorker = register({
      immediate: true,
      onNeedRefresh() {
        needRefresh.value = true;
        offlineReady.value = false;
        dismissed.value = false;
      },
      onOfflineReady() {
        offlineReady.value = true;
        dismissed.value = false;
      },
      onRegisterError() {
        updateError.value = true;
        dismissed.value = false;
      },
    });
  } catch {
    updateError.value = true;
  }

  async function applyUpdate(): Promise<boolean> {
    if (!canApply.value) return false;
    updateError.value = false;
    isUpdating.value = true;
    try {
      await updateServiceWorker(true);
      return true;
    } catch {
      updateError.value = true;
      return false;
    } finally {
      isUpdating.value = false;
    }
  }

  function dismiss(): void {
    dismissed.value = true;
    offlineReady.value = false;
    updateError.value = false;
  }

  return {
    needRefresh,
    offlineReady,
    isVisible,
    canApplyUpdate: canApply,
    isUpdating,
    updateError,
    applyUpdate,
    dismiss,
  };
}
