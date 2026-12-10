<script setup lang="ts">
import { computed, inject, nextTick, onMounted, onUnmounted, ref, toRef, watch } from "vue";
import { Coffee, Info, Monitor, Moon, MoreHorizontal, Settings, Sun } from "@lucide/vue";
import CalculatorCard from "./components/CalculatorCard.vue";
import ClockCard from "./components/ClockCard.vue";
import PwaUpdateNotice from "./components/PwaUpdateNotice.vue";
import { useTheme } from "./composables/useTheme";
import { appConfig } from "./config/app";
import { createInstallManager, type InstallTarget } from "./services/installService";
import { createPwaUpdateManager, PWA_REGISTER_KEY } from "./services/pwaUpdateManager";
import { useAppStore } from "./stores/appStore";
import AboutView from "./views/AboutView.vue";
import SettingsView from "./views/SettingsView.vue";

const store = useAppStore();
const { effectiveTheme } = useTheme(toRef(() => store.settings.theme));
const installManager = createInstallManager(window as unknown as InstallTarget);
const registerPwa = inject(PWA_REGISTER_KEY, () => async () => {});
const pwaUpdateManager = createPwaUpdateManager(registerPwa, () => ({
  timer: store.timer.status,
  stopwatch: store.stopwatch.status,
}));
const activeView = ref<"main" | "settings" | "about">("main");
const aboutReturnView = ref<"main" | "settings">("main");
const focusTargetAfterNavigation = ref<string | null>(null);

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

function openAbout(from: "main" | "settings"): void {
  aboutReturnView.value = from;
  focusTargetAfterNavigation.value = "aboutTitle";
  activeView.value = "about";
}

function openSettingsView(): void {
  focusTargetAfterNavigation.value = "settingsTitle";
  activeView.value = "settings";
}

function closeSettingsView(): void {
  focusTargetAfterNavigation.value = "appMenu";
  activeView.value = "main";
}

function closeAboutView(): void {
  focusTargetAfterNavigation.value =
    aboutReturnView.value === "settings" ? "settingsAbout" : "appMenu";
  activeView.value = aboutReturnView.value;
}

watch(activeView, async (view) => {
  const defaultTarget =
    view === "settings" ? "settingsTitle" : view === "about" ? "aboutTitle" : null;
  const targetId = focusTargetAfterNavigation.value ?? defaultTarget;
  focusTargetAfterNavigation.value = null;
  if (targetId === null) return;
  await nextTick();
  document.getElementById(targetId)?.focus();
});

onMounted(() => {
  store.start();
  installManager.start();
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
  installManager.stop();
  store.stop();
});
</script>

<template>
  <main v-if="activeView === 'main'" class="app-shell">
    <header class="app-header">
      <h1>
        <Coffee class="icon" aria-hidden="true" />
        {{ appConfig.name }}
      </h1>
      <div class="header-actions">
        <details class="app-navigation">
          <summary id="appMenu" aria-label="Abrir navegação" title="Navegação">
            <MoreHorizontal class="icon" aria-hidden="true" />
          </summary>
          <div class="app-navigation-panel" aria-label="Navegação da aplicação">
            <button id="openSettings" type="button" @click="openSettingsView">
              <Settings class="icon" aria-hidden="true" />
              Configurações
            </button>
            <button id="openAbout" type="button" @click="openAbout('main')">
              <Info class="icon" aria-hidden="true" />
              Sobre
            </button>
          </div>
        </details>
        <button
          id="theme"
          type="button"
          class="theme-toggle"
          :aria-label="themeLabel"
          :title="themeLabel"
          @click="store.toggleThemeQuick()"
        >
          <Moon v-if="store.settings.theme === 'light'" class="icon" aria-hidden="true" />
          <Monitor
            v-else-if="store.settings.theme === 'dark'"
            class="icon"
            aria-hidden="true"
          />
          <Sun v-else class="icon" aria-hidden="true" />
        </button>
      </div>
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

  <SettingsView
    v-else-if="activeView === 'settings'"
    :install-manager="installManager"
    @back="closeSettingsView"
    @open-about="openAbout('settings')"
  />
  <AboutView v-else @back="closeAboutView" />

  <PwaUpdateNotice :manager="pwaUpdateManager" />
</template>
