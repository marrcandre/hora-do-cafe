<script setup lang="ts">
import { computed } from "vue";
import {
  BellOff,
  ChevronDown,
  Clock,
  Pause,
  Play,
  RotateCcw,
  Timer,
  Volume2,
} from "@lucide/vue";
import { TIMER_PRESETS } from "../domain/presets";
import type { TimeTab, TimerSelectionState } from "../domain/settings";
import type { TimerStatus } from "../domain/timer";

const props = defineProps<{
  activeTimeTab: TimeTab;
  timerStatus: TimerStatus;
  timerDisplay: string;
  timerSelection: TimerSelectionState;
  timerButtonLabel: string;
  isTimerDurationLocked: boolean;
  effectiveDurationMs: number;
  stopwatchDisplay: string;
  stopwatchButtonLabel: string;
  stopwatchRunning: boolean;
  audioBlocked: boolean;
}>();

const emit = defineEmits<{
  (e: "selectTimeTab", tab: TimeTab): void;
  (e: "selectTimerPreset", value: string): void;
  (e: "updateCustomTimer", minutes: string, seconds: string): void;
  (e: "toggleTimer"): void;
  (e: "resetTimer"): void;
  (e: "stopAlarm"): void;
  (e: "retryAlarmAudio"): void;
  (e: "toggleStopwatch"): void;
  (e: "resetStopwatch"): void;
}>();

const presetSelectValue = computed(() =>
  props.timerSelection.mode === "custom"
    ? "custom"
    : String(props.timerSelection.presetSeconds),
);

const isAlarm = computed(() => props.timerStatus === "alarm");
const timerStartDisabled = computed(() => isAlarm.value || props.effectiveDurationMs <= 0);
</script>

<template>
  <section class="panel-card" aria-label="Timer e Cronômetro">
    <div id="timeTabs" class="tabs" role="group" aria-label="Modo de tempo">
      <button
        type="button"
        data-time="timer"
        :class="{ active: activeTimeTab === 'timer' }"
        :aria-pressed="activeTimeTab === 'timer'"
        @click="emit('selectTimeTab', 'timer')"
      >
        <Timer class="icon" aria-hidden="true" />
        Timer
      </button>
      <button
        type="button"
        data-time="chrono"
        :class="{ active: activeTimeTab === 'chrono' }"
        :aria-pressed="activeTimeTab === 'chrono'"
        @click="emit('selectTimeTab', 'chrono')"
      >
        <Clock class="icon" aria-hidden="true" />
        Cronômetro
      </button>
    </div>

    <div v-show="activeTimeTab === 'chrono'" id="chronoPanel">
      <div class="timecontrols">
        <button
          id="chronoReset"
          type="button"
          aria-label="Reiniciar cronômetro"
          title="Reiniciar"
          @click="emit('resetStopwatch')"
        >
          <RotateCcw class="icon" aria-hidden="true" />
        </button>
        <div id="chrono" class="clock">{{ stopwatchDisplay }}</div>
        <button
          id="chronoStart"
          type="button"
          class="active"
          :aria-label="stopwatchButtonLabel"
          :title="stopwatchButtonLabel"
          @click="emit('toggleStopwatch')"
        >
          <Pause v-if="stopwatchRunning" class="icon" aria-hidden="true" />
          <Play v-else class="icon" aria-hidden="true" />
        </button>
      </div>
    </div>

    <div v-show="activeTimeTab === 'timer'" id="timerPanel">
      <div v-show="timerSelection.mode === 'custom'" id="customTime">
        <div class="timefields">
          <div>
            <label for="mins">Minutos</label>
            <input
              id="mins"
              type="number"
              min="0"
              max="999"
              :disabled="isTimerDurationLocked"
              :value="timerSelection.customMinutes"
              @input="
                emit(
                  'updateCustomTimer',
                  ($event.target as HTMLInputElement).value,
                  String(timerSelection.customSeconds),
                )
              "
            />
          </div>
          <div>
            <label for="secs">Segundos</label>
            <input
              id="secs"
              type="number"
              min="0"
              max="59"
              :disabled="isTimerDurationLocked"
              :value="timerSelection.customSeconds"
              @input="
                emit(
                  'updateCustomTimer',
                  String(timerSelection.customMinutes),
                  ($event.target as HTMLInputElement).value,
                )
              "
            />
          </div>
        </div>
      </div>

      <div class="timecontrols">
        <button
          id="timerReset"
          type="button"
          aria-label="Reiniciar timer"
          title="Reiniciar"
          :disabled="isAlarm"
          @click="emit('resetTimer')"
        >
          <RotateCcw class="icon" aria-hidden="true" />
        </button>

        <div class="clock timer-display" :class="{ locked: isTimerDurationLocked }">
          <span id="countdown">{{ timerDisplay }}</span>
          <ChevronDown class="timer-chevron" aria-hidden="true" />
          <select
            id="preset"
            aria-label="Tempo de preparo"
            :disabled="isTimerDurationLocked"
            :value="presetSelectValue"
            @change="emit('selectTimerPreset', ($event.target as HTMLSelectElement).value)"
          >
            <option
              v-for="preset in TIMER_PRESETS"
              :key="preset.seconds"
              :value="String(preset.seconds)"
            >
              {{ preset.label }}
            </option>
            <option value="custom">Personalizado…</option>
          </select>
        </div>

        <button
          id="timerStart"
          type="button"
          class="active"
          :aria-label="timerButtonLabel"
          :title="timerButtonLabel"
          :disabled="timerStartDisabled"
          @click="emit('toggleTimer')"
        >
          <Pause v-if="timerStatus === 'running'" class="icon" aria-hidden="true" />
          <Play v-else class="icon" aria-hidden="true" />
        </button>
      </div>
    </div>

    <div v-if="isAlarm" id="alarmBar" class="alarmbar">
      <p class="sr-only" role="alert">Tempo concluído! Alarme ativo.</p>
      <button id="stopAlarm" type="button" class="alarm" @click="emit('stopAlarm')">
        <BellOff class="icon" aria-hidden="true" />
        Parar alarme
      </button>
      <button
        v-if="audioBlocked"
        type="button"
        class="alarm-audio-btn"
        @click="emit('retryAlarmAudio')"
      >
        <Volume2 class="icon" aria-hidden="true" />
        Ativar som bloqueado pelo navegador
      </button>
    </div>
  </section>
</template>
