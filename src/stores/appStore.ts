import { computed, ref } from "vue";
import { defineStore } from "pinia";
import {
  formatCalculatorResult,
  isPositiveFinite,
  parseDecimalInput,
  type CalcInputs,
  type CalcMode,
} from "../domain/calculator";
import { COFFEE_PRESETS, isPresetValue, RATIO_PRESETS, WATER_PRESETS } from "../domain/presets";
import {
  buildTimerSelectionFromDuration,
  DEFAULT_SETTINGS,
  isThemePreference,
  resolveDurationFromSelection,
  type AppSettings,
  type CustomInputsState,
  type SessionSnapshot,
  type ThemePreference,
  type TimeTab,
  type TimerSelectionState,
} from "../domain/settings";
import {
  getStopwatchElapsedMs,
  pauseStopwatch,
  reconcileStopwatch,
  resetStopwatch,
  startOrResumeStopwatch,
  type StopwatchState,
} from "../domain/stopwatch";
import {
  computeCustomDurationMs,
  createInitialTimerState,
  formatClockText,
  isTimerActive,
  pauseTimer,
  reconcileTimer,
  resetTimer,
  setTimerDuration,
  startOrResumeTimer,
  stopTimerAlarm,
  type TimerState,
} from "../domain/timer";
import { AudioService } from "../services/audioService";
import {
  loadSessionSnapshot,
  saveSessionSnapshot,
  type StorageAdapter,
} from "../services/storageService";
import { TabSyncService } from "../services/tabSyncService";
import { VibrationService } from "../services/vibrationService";
import { WakeLockService } from "../services/wakeLockService";

export type CalcField = keyof CalcInputs;

export interface AppDependencies {
  now?: () => number;
  storage?: StorageAdapter | null;
  audioService?: AudioService;
  vibrationService?: VibrationService;
  wakeLockService?: WakeLockService;
  tabSyncService?: TabSyncService;
}

const PRESET_LISTS: Record<CalcField, readonly number[]> = {
  water: WATER_PRESETS,
  coffee: COFFEE_PRESETS,
  ratio: RATIO_PRESETS,
};

export function createAppStore(deps: AppDependencies = {}) {
  return defineStore("app", () => {
    const now = deps.now ?? (() => Date.now());
    const storage = deps.storage;
    const audioService = deps.audioService ?? new AudioService();
    const vibrationService = deps.vibrationService ?? new VibrationService();
    const wakeLockService = deps.wakeLockService ?? new WakeLockService();
    const tabSyncService = deps.tabSyncService ?? new TabSyncService({ storage, now });

    const initialLoad = loadSessionSnapshot(storage);
    const settings = ref<AppSettings>({ ...initialLoad.snapshot.settings });
    const calcMode = ref<CalcMode>(initialLoad.snapshot.calcMode);
    const calcInputs = ref<CalcInputs>({ ...initialLoad.snapshot.calcInputs });
    const customInputs = ref<CustomInputsState>({ ...initialLoad.snapshot.customInputs });
    const rawInputs = ref<Record<CalcField, string>>({
      water: String(initialLoad.snapshot.calcInputs.water),
      coffee: String(initialLoad.snapshot.calcInputs.coffee),
      ratio: String(initialLoad.snapshot.calcInputs.ratio),
    });
    const customOpen = ref<Record<CalcField, boolean>>({
      water: !isPresetValue(WATER_PRESETS, initialLoad.snapshot.calcInputs.water),
      coffee: !isPresetValue(COFFEE_PRESETS, initialLoad.snapshot.calcInputs.coffee),
      ratio: !isPresetValue(RATIO_PRESETS, initialLoad.snapshot.calcInputs.ratio),
    });

    const timerSelection = ref<TimerSelectionState>({ ...initialLoad.snapshot.timerSelection });
    const timer = ref<TimerState>({ ...initialLoad.snapshot.timer });
    const stopwatch = ref<StopwatchState>({ ...initialLoad.snapshot.stopwatch });
    const activeTimeTab = ref<TimeTab>(initialLoad.snapshot.activeTimeTab);

    const clockTickNowMs = ref<number>(now());
    const storageAvailable = ref<boolean>(initialLoad.storageAvailable);
    const migratedFromLegacy = ref<boolean>(initialLoad.migratedFromLegacy);
    const audioBlocked = ref<boolean>(false);
    const isAlarmLeader = ref<boolean>(false);
    let lastLeaseRenewalMs = 0;
    let lastStoppedAlarmStartedAtMs: number | null | undefined;
    let alarmOutputGeneration = 0;
    let started = false;

    function buildSnapshot(): SessionSnapshot {
      return {
        settings: { ...settings.value },
        calcMode: calcMode.value,
        calcInputs: { ...calcInputs.value },
        customInputs: { ...customInputs.value },
        timerSelection: { ...timerSelection.value },
        timer: { ...timer.value },
        stopwatch: { ...stopwatch.value },
        activeTimeTab: activeTimeTab.value,
      };
    }

    function persistAndNotify(): void {
      const ok = saveSessionSnapshot(buildSnapshot(), storage);
      storageAvailable.value = ok;
      tabSyncService.broadcastStateUpdated(buildSnapshot());
    }

    const liveCalcInputs = computed<CalcInputs>(() => ({
      water: parseDecimalInput(rawInputs.value.water) ?? 0,
      coffee: parseDecimalInput(rawInputs.value.coffee) ?? 0,
      ratio: parseDecimalInput(rawInputs.value.ratio) ?? 0,
    }));

    const calculatorResult = computed(() =>
      formatCalculatorResult(calcMode.value, liveCalcInputs.value),
    );

    const effectiveDurationMs = computed(() =>
      resolveDurationFromSelection(timerSelection.value),
    );

    const timerDisplay = computed(() => formatClockText(timer.value.remainingMs, false));
    const stopwatchElapsedMs = computed(() =>
      getStopwatchElapsedMs(stopwatch.value, clockTickNowMs.value),
    );
    const stopwatchDisplay = computed(() => formatClockText(stopwatchElapsedMs.value, true));

    const timerButtonLabel = computed(() => {
      if (timer.value.status === "running") return "Pausar";
      if (timer.value.status === "completed" || timer.value.status === "alarm") {
        return "Iniciar novamente";
      }
      if (timer.value.status === "paused" || timer.value.remainingMs < timer.value.durationMs) {
        return "Continuar";
      }
      return "Iniciar";
    });

    const stopwatchButtonLabel = computed(() => {
      if (stopwatch.value.status === "running") return "Pausar";
      if (stopwatch.value.status === "paused" || stopwatch.value.accumulatedMs > 0) {
        return "Continuar";
      }
      return "Iniciar";
    });

    const isTimerDurationLocked = computed(
      () =>
        timer.value.status === "running" ||
        timer.value.status === "paused" ||
        timer.value.status === "alarm",
    );

    const shouldKeepAwake = computed(
      () =>
        settings.value.keepScreenAwake &&
        (timer.value.status === "running" ||
          timer.value.status === "alarm" ||
          stopwatch.value.status === "running"),
    );

    async function syncAlarmOutputs(): Promise<void> {
      const generation = ++alarmOutputGeneration;
      if (timer.value.status !== "alarm") {
        isAlarmLeader.value = false;
        audioBlocked.value = false;
        audioService.stopAlarm();
        vibrationService.stopVibration();
        tabSyncService.releaseAlarmLease();
        return;
      }

      const alarmStartedAtMs = timer.value.alarmStartedAtMs;
      const leader = await tabSyncService.tryAcquireOrRenewAlarmLease(alarmStartedAtMs);
      if (
        !started ||
        timer.value.status !== "alarm" ||
        timer.value.alarmStartedAtMs !== alarmStartedAtMs
      ) {
        isAlarmLeader.value = false;
        audioBlocked.value = false;
        audioService.stopAlarm();
        vibrationService.stopVibration();
        tabSyncService.releaseAlarmLease();
        return;
      }
      if (generation !== alarmOutputGeneration) return;
      isAlarmLeader.value = leader;
      lastLeaseRenewalMs = now();

      if (!leader) {
        audioService.stopAlarm();
        vibrationService.stopVibration();
        return;
      }

      if (settings.value.soundEnabled) {
        const res = await audioService.startAlarm();
        if (
          !started ||
          timer.value.status !== "alarm" ||
          timer.value.alarmStartedAtMs !== alarmStartedAtMs ||
          (generation !== alarmOutputGeneration && !settings.value.soundEnabled)
        ) {
          audioService.stopAlarm();
          vibrationService.stopVibration();
          audioBlocked.value = false;
          isAlarmLeader.value = false;
          if (!started || timer.value.status !== "alarm") {
            tabSyncService.releaseAlarmLease();
          }
          return;
        }
        if (generation !== alarmOutputGeneration) return;
        audioBlocked.value = res.blocked;
      } else {
        audioService.stopAlarm();
        audioBlocked.value = false;
      }

      if (generation !== alarmOutputGeneration) return;

      if (settings.value.vibrationEnabled) {
        vibrationService.startAlarmVibration();
      } else {
        vibrationService.stopVibration();
      }
    }

    function syncWakeLock(): void {
      void wakeLockService.sync(shouldKeepAwake.value);
    }

    function reconcileNow(): void {
      const currentMs = now();
      clockTickNowMs.value = currentMs;

      const prevTimerStatus = timer.value.status;
      let nextTimer = reconcileTimer(timer.value, currentMs);
      if (
        nextTimer.status === "alarm" &&
        lastStoppedAlarmStartedAtMs !== undefined &&
        (lastStoppedAlarmStartedAtMs === null ||
          lastStoppedAlarmStartedAtMs === nextTimer.alarmStartedAtMs)
      ) {
        nextTimer = stopTimerAlarm(nextTimer);
      }
      timer.value = nextTimer;

      if (stopwatch.value.status === "running") {
        stopwatch.value = reconcileStopwatch(stopwatch.value, currentMs);
      }

      if (prevTimerStatus !== nextTimer.status && nextTimer.status === "alarm") {
        void syncAlarmOutputs();
        persistAndNotify();
      } else if (nextTimer.status === "alarm" && currentMs - lastLeaseRenewalMs >= 1_500) {
        void syncAlarmOutputs();
      }

      syncWakeLock();
    }

    function reloadFromStorage(peerSnapshot?: SessionSnapshot): void {
      const loaded = loadSessionSnapshot(storage);
      const snapshot =
        loaded.storageAvailable || !peerSnapshot ? loaded.snapshot : peerSnapshot;
      storageAvailable.value = loaded.storageAvailable;
      migratedFromLegacy.value = loaded.migratedFromLegacy;
      settings.value = { ...snapshot.settings };
      calcMode.value = snapshot.calcMode;
      calcInputs.value = { ...snapshot.calcInputs };
      customInputs.value = { ...snapshot.customInputs };
      rawInputs.value = {
        water: String(snapshot.calcInputs.water),
        coffee: String(snapshot.calcInputs.coffee),
        ratio: String(snapshot.calcInputs.ratio),
      };
      customOpen.value = {
        water: !isPresetValue(WATER_PRESETS, snapshot.calcInputs.water),
        coffee: !isPresetValue(COFFEE_PRESETS, snapshot.calcInputs.coffee),
        ratio: !isPresetValue(RATIO_PRESETS, snapshot.calcInputs.ratio),
      };
      timerSelection.value = { ...snapshot.timerSelection };
      timer.value = { ...snapshot.timer };
      stopwatch.value = { ...snapshot.stopwatch };
      activeTimeTab.value = snapshot.activeTimeTab;
      reconcileNow();
      void syncAlarmOutputs();
    }

    function start(): void {
      if (started) return;
      started = true;
      tabSyncService.start({
        onRemoteStateChanged: reloadFromStorage,
        onRemoteAlarmStopped: (alarmStartedAtMs) => {
          alarmOutputGeneration += 1;
          audioService.stopAlarm();
          vibrationService.stopVibration();
          audioBlocked.value = false;
          isAlarmLeader.value = false;
          const localAlarmId =
            timer.value.status === "alarm"
              ? timer.value.alarmStartedAtMs
              : timer.value.status === "running"
                ? timer.value.deadlineMs
                : null;
          if (alarmStartedAtMs === null || localAlarmId === alarmStartedAtMs) {
            lastStoppedAlarmStartedAtMs = alarmStartedAtMs;
            if (timer.value.status === "alarm") {
              timer.value = stopTimerAlarm(timer.value);
            }
            if (!storageAvailable.value) {
              tabSyncService.releaseAlarmLease();
            }
          }
          if (storageAvailable.value) {
            reloadFromStorage();
          } else {
            syncWakeLock();
          }
        },
        onLeaseReleased: () => {
          if (timer.value.status === "alarm") {
            void syncAlarmOutputs();
          }
        },
      });
      reconcileNow();
      if (timer.value.status === "alarm") {
        void syncAlarmOutputs();
      }
    }

    function stop(): void {
      if (!started) return;
      started = false;
      alarmOutputGeneration += 1;
      tabSyncService.stop();
      audioService.stopAlarm();
      vibrationService.stopVibration();
      void wakeLockService.release();
    }

    // Calculator actions
    function setCalcMode(mode: CalcMode): void {
      calcMode.value = mode;
      persistAndNotify();
    }

    function selectCalcPreset(field: CalcField, value: string): void {
      if (value === "custom") {
        customOpen.value[field] = true;
        rawInputs.value[field] = String(customInputs.value[field]);
        calcInputs.value[field] = customInputs.value[field];
        persistAndNotify();
        return;
      }

      const num = parseDecimalInput(value);
      if (num === null) return;
      customOpen.value[field] = !isPresetValue(PRESET_LISTS[field], num);
      rawInputs.value[field] = String(num);
      calcInputs.value[field] = num;
      persistAndNotify();
    }

    function setCustomCalcInput(field: CalcField, rawValue: string): void {
      rawInputs.value[field] = rawValue;
      const parsed = parseDecimalInput(rawValue);
      if (parsed !== null && isPositiveFinite(parsed)) {
        calcInputs.value[field] = parsed;
        customInputs.value[field] = parsed;
        persistAndNotify();
      }
    }

    // Time tab & Timer actions
    function setActiveTimeTab(tab: TimeTab): void {
      activeTimeTab.value = tab;
      persistAndNotify();
    }

    function selectTimerPreset(value: string): void {
      if (isTimerDurationLocked.value) return;

      if (value === "custom") {
        timerSelection.value = {
          ...timerSelection.value,
          mode: "custom",
        };
      } else {
        const seconds = Number(value);
        if (!Number.isInteger(seconds) || seconds <= 0) return;
        timerSelection.value = {
          ...timerSelection.value,
          mode: "preset",
          presetSeconds: seconds,
        };
      }

      const nextDuration = resolveDurationFromSelection(timerSelection.value);
      timer.value = setTimerDuration(timer.value, nextDuration);
      persistAndNotify();
    }

    function setCustomTimerFields(
      minutesRaw: string | number,
      secondsRaw: string | number,
    ): void {
      if (isTimerDurationLocked.value) return;

      const parseIntField = (raw: string | number): number => {
        if (typeof raw === "number") return raw;
        if (raw.trim() === "") return Number.NaN;
        return Number(raw);
      };

      const minutes = parseIntField(minutesRaw);
      const seconds = parseIntField(secondsRaw);

      if (Number.isInteger(minutes) && minutes >= 0 && minutes <= 999) {
        timerSelection.value.customMinutes = minutes;
      }
      if (Number.isInteger(seconds) && seconds >= 0 && seconds <= 59) {
        timerSelection.value.customSeconds = seconds;
      }

      const durationMs =
        timerSelection.value.mode === "custom"
          ? computeCustomDurationMs(minutes, seconds)
          : resolveDurationFromSelection(timerSelection.value);

      timer.value = setTimerDuration(timer.value, durationMs);
      persistAndNotify();
    }

    async function toggleTimer(): Promise<void> {
      if (timer.value.status === "alarm") return;

      const currentMs = now();
      if (timer.value.status === "running") {
        timer.value = pauseTimer(timer.value, currentMs);
      } else {
        // Some browsers may keep AudioContext.resume() pending; timing must not wait for audio.
        void audioService.unlock().catch(() => false);
        timer.value = startOrResumeTimer(timer.value, currentMs);
      }

      persistAndNotify();
      syncWakeLock();
      if (timer.value.status === "alarm") {
        await syncAlarmOutputs();
      }
    }

    function resetCurrentTimer(): void {
      if (timer.value.status === "alarm") return;
      lastStoppedAlarmStartedAtMs = undefined;
      timer.value = resetTimer(timer.value);
      persistAndNotify();
      syncWakeLock();
    }

    function stopAlarm(): void {
      if (timer.value.status !== "alarm") return;
      alarmOutputGeneration += 1;
      const alarmStartedAtMs = timer.value.alarmStartedAtMs;
      lastStoppedAlarmStartedAtMs = alarmStartedAtMs;
      timer.value = stopTimerAlarm(timer.value);
      audioService.stopAlarm();
      vibrationService.stopVibration();
      audioBlocked.value = false;
      isAlarmLeader.value = false;
      storageAvailable.value = saveSessionSnapshot(buildSnapshot(), storage);
      tabSyncService.broadcastAlarmStopped(alarmStartedAtMs);
      syncWakeLock();
    }

    async function retryAlarmAudio(): Promise<void> {
      if (timer.value.status !== "alarm" || !settings.value.soundEnabled) return;
      await audioService.unlock();
      await syncAlarmOutputs();
    }

    // Stopwatch actions
    function toggleStopwatch(): void {
      const currentMs = now();
      clockTickNowMs.value = currentMs;

      if (stopwatch.value.status === "running") {
        stopwatch.value = pauseStopwatch(stopwatch.value, currentMs);
      } else {
        stopwatch.value = startOrResumeStopwatch(stopwatch.value, currentMs);
      }
      persistAndNotify();
      syncWakeLock();
    }

    function resetCurrentStopwatch(): void {
      stopwatch.value = resetStopwatch();
      persistAndNotify();
      syncWakeLock();
    }

    // Settings actions
    function toggleThemeQuick(): void {
      const current = settings.value.theme;
      const next: ThemePreference =
        current === "light" ? "dark" : current === "dark" ? "system" : "light";
      settings.value.theme = next;
      persistAndNotify();
    }

    function updateSettings(partial: Partial<AppSettings>): void {
      const next: AppSettings = { ...settings.value, ...partial };
      if (!isThemePreference(partial.theme)) next.theme = settings.value.theme;
      if (partial.defaultRatio === undefined || !isPositiveFinite(partial.defaultRatio)) {
        next.defaultRatio = settings.value.defaultRatio;
      }
      const requestedDurationMs = partial.defaultTimerDurationMs;
      if (
        requestedDurationMs === undefined ||
        !Number.isFinite(requestedDurationMs) ||
        requestedDurationMs <= 0
      ) {
        next.defaultTimerDurationMs = settings.value.defaultTimerDurationMs;
      } else {
        next.defaultTimerDurationMs = Math.round(requestedDurationMs);
      }
      if (typeof partial.restoreLastValues !== "boolean") {
        next.restoreLastValues = settings.value.restoreLastValues;
      }
      if (typeof partial.soundEnabled !== "boolean")
        next.soundEnabled = settings.value.soundEnabled;
      if (typeof partial.vibrationEnabled !== "boolean") {
        next.vibrationEnabled = settings.value.vibrationEnabled;
      }
      if (typeof partial.keepScreenAwake !== "boolean") {
        next.keepScreenAwake = settings.value.keepScreenAwake;
      }
      settings.value = next;
      persistAndNotify();
      syncWakeLock();
      if (timer.value.status === "alarm") {
        void syncAlarmOutputs();
      }
    }

    function restoreDefaultSettings(): void {
      settings.value = { ...DEFAULT_SETTINGS };
      if (!isTimerActive(timer.value)) {
        timerSelection.value = buildTimerSelectionFromDuration(
          DEFAULT_SETTINGS.defaultTimerDurationMs,
        );
        timer.value = createInitialTimerState(DEFAULT_SETTINGS.defaultTimerDurationMs);
      }
      persistAndNotify();
      syncWakeLock();
      if (timer.value.status === "alarm") {
        void syncAlarmOutputs();
      }
    }

    async function testSound(): Promise<boolean> {
      await audioService.unlock();
      return audioService.playTestTone();
    }

    return {
      settings,
      calcMode,
      calcInputs,
      customInputs,
      rawInputs,
      customOpen,
      timerSelection,
      timer,
      stopwatch,
      activeTimeTab,
      storageAvailable,
      migratedFromLegacy,
      audioBlocked,
      isAlarmLeader,
      calculatorResult,
      effectiveDurationMs,
      timerDisplay,
      stopwatchElapsedMs,
      stopwatchDisplay,
      timerButtonLabel,
      stopwatchButtonLabel,
      isTimerDurationLocked,
      shouldKeepAwake,
      start,
      stop,
      reconcileNow,
      setCalcMode,
      selectCalcPreset,
      setCustomCalcInput,
      setActiveTimeTab,
      selectTimerPreset,
      setCustomTimerFields,
      toggleTimer,
      resetCurrentTimer,
      stopAlarm,
      retryAlarmAudio,
      toggleStopwatch,
      resetCurrentStopwatch,
      toggleThemeQuick,
      updateSettings,
      restoreDefaultSettings,
      testSound,
    };
  });
}

export const useAppStore = createAppStore();
