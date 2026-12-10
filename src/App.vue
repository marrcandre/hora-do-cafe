<script setup lang="ts">
import { computed, onMounted, onUnmounted, toRef } from "vue";
import { Coffee, Monitor, Moon, Sun } from "@lucide/vue";
import CalculatorCard from "./components/CalculatorCard.vue";
import ClockCard from "./components/ClockCard.vue";
import { useTheme } from "./composables/useTheme";
import { appConfig } from "./config/app";
import { useAppStore } from "./stores/appStore";

const store = useAppStore();
const { effectiveTheme } = useTheme(toRef(() => store.settings.theme));

const themeLabel = computed(() => {
  const preference = store.settings.theme;
  if (preference === "light") return "Usar tema escuro";
  if (preference === "dark") return "Usar tema do sistema";
  return `Usar tema claro (tema do sistema ${effectiveTheme.value})`;
});

let tickTimerId: ReturnType<typeof setInterval> | null = null;

function handleVisibilityOrFocus(): void {
  store.reconcileNow();
}

onMounted(() => {
  store.start();
  tickTimerId = setInterval(() => {
    store.reconcileNow();
  }, 150);

  document.addEventListener("visibilitychange", handleVisibilityOrFocus);
  window.addEventListener("focus", handleVisibilityOrFocus);
  window.addEventListener("pageshow", handleVisibilityOrFocus);
});

onUnmounted(() => {
  if (tickTimerId !== null) {
    clearInterval(tickTimerId);
    tickTimerId = null;
  }
  document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
  window.removeEventListener("focus", handleVisibilityOrFocus);
  window.removeEventListener("pageshow", handleVisibilityOrFocus);
  store.stop();
});
</script>

<template>
  <main class="app-shell">
    <header class="app-header">
      <h1>
        <Coffee class="icon" aria-hidden="true" />
        {{ appConfig.name }}
      </h1>
      <button
        id="theme"
        type="button"
        class="theme-toggle"
        :aria-label="themeLabel"
        :title="themeLabel"
        @click="store.toggleThemeQuick()"
      >
        <Moon v-if="store.settings.theme === 'light'" class="icon" aria-hidden="true" />
        <Monitor v-else-if="store.settings.theme === 'dark'" class="icon" aria-hidden="true" />
        <Sun v-else class="icon" aria-hidden="true" />
      </button>
    </header>

    <CalculatorCard
      :calc-mode="store.calcMode"
      :raw-inputs="store.rawInputs"
      :custom-open="store.customOpen"
      :result-label="store.calculatorResult.label"
      :result-display="store.calculatorResult.display"
      @select-mode="store.setCalcMode"
      @select-preset="store.selectCalcPreset"
      @update-custom="store.setCustomCalcInput"
    />

    <ClockCard
      :active-time-tab="store.activeTimeTab"
      :timer-status="store.timer.status"
      :timer-display="store.timerDisplay"
      :timer-selection="store.timerSelection"
      :timer-button-label="store.timerButtonLabel"
      :is-timer-duration-locked="store.isTimerDurationLocked"
      :effective-duration-ms="store.effectiveDurationMs"
      :stopwatch-display="store.stopwatchDisplay"
      :stopwatch-button-label="store.stopwatchButtonLabel"
      :stopwatch-running="store.stopwatch.status === 'running'"
      :audio-blocked="store.audioBlocked"
      @select-time-tab="store.setActiveTimeTab"
      @select-timer-preset="store.selectTimerPreset"
      @update-custom-timer="store.setCustomTimerFields"
      @toggle-timer="store.toggleTimer"
      @reset-timer="store.resetCurrentTimer"
      @stop-alarm="store.stopAlarm"
      @retry-alarm-audio="store.retryAlarmAudio"
      @toggle-stopwatch="store.toggleStopwatch"
      @reset-stopwatch="store.resetCurrentStopwatch"
    />

    <footer class="app-footer">{{ appConfig.name }} v{{ appConfig.version }}</footer>
  </main>
</template>
