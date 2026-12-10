<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { ArrowLeft, Info, RotateCcw, Volume2 } from "@lucide/vue";
import {
  buildTimerSelectionFromDuration,
  type AppSettings,
  type ThemePreference,
} from "../domain/settings";
import { MAX_CUSTOM_MINUTES } from "../domain/timer";
import { appConfig } from "../config/app";
import type { InstallManager } from "../services/installService";
import { useAppStore } from "../stores/appStore";

const props = defineProps<{ installManager: InstallManager }>();
const emit = defineEmits<{
  back: [];
  openAbout: [];
}>();

const store = useAppStore();
const restoreConfirmationOpen = ref(false);
const restoreMessage = ref("");
const settingsMessage = ref("");
const ratioError = ref("");
const durationError = ref("");
const testSoundMessage = ref("");
const installMessage = ref("");
const durationParts = computed(() =>
  buildTimerSelectionFromDuration(store.settings.defaultTimerDurationMs),
);
const timerMinutes = ref(durationParts.value.customMinutes);
const timerSeconds = ref(durationParts.value.customSeconds);

watch(
  () => store.settings.defaultTimerDurationMs,
  () => {
    timerMinutes.value = durationParts.value.customMinutes;
    timerSeconds.value = durationParts.value.customSeconds;
  },
);

function changeTheme(event: Event): void {
  const theme = (event.currentTarget as HTMLSelectElement).value as ThemePreference;
  store.updateSettings({ theme });
  settingsMessage.value = "Aparência atualizada.";
}

function changeDefaultRatio(event: Event): void {
  const input = event.currentTarget as HTMLInputElement;
  const value = input.valueAsNumber;
  if (!Number.isFinite(value) || value <= 0) {
    ratioError.value = "Informe uma proporção maior que zero.";
    input.value = String(store.settings.defaultRatio);
    return;
  }
  ratioError.value = "";
  store.updateSettings({ defaultRatio: value });
  settingsMessage.value = "Proporção padrão salva.";
}

function changeDefaultDuration(field: "minutes" | "seconds", event: Event): void {
  const input = event.currentTarget as HTMLInputElement;
  const value = input.value === "" ? Number.NaN : input.valueAsNumber;
  const minutes = field === "minutes" ? value : timerMinutes.value;
  const seconds = field === "seconds" ? value : timerSeconds.value;
  const valid =
    Number.isInteger(minutes) &&
    minutes >= 0 &&
    minutes <= MAX_CUSTOM_MINUTES &&
    Number.isInteger(seconds) &&
    seconds >= 0 &&
    seconds < 60 &&
    minutes * 60 + seconds > 0;

  if (!valid) {
    durationError.value = `Informe um tempo entre 1 segundo e ${MAX_CUSTOM_MINUTES}:59.`;
    timerMinutes.value = durationParts.value.customMinutes;
    timerSeconds.value = durationParts.value.customSeconds;
    return;
  }

  durationError.value = "";
  store.updateSettings({ defaultTimerDurationMs: (minutes * 60 + seconds) * 1000 });
  settingsMessage.value = "Duração padrão salva. Contagens em andamento foram preservadas.";
}

function changeBooleanSetting(
  key: "restoreLastValues" | "soundEnabled" | "vibrationEnabled" | "keepScreenAwake",
  event: Event,
): void {
  const value = (event.currentTarget as HTMLInputElement).checked;
  const change: Partial<AppSettings> = { [key]: value };
  store.updateSettings(change);
  settingsMessage.value = "Preferência salva.";
}

async function testSound(): Promise<void> {
  try {
    testSoundMessage.value = (await store.testSound())
      ? "Som de teste reproduzido."
      : "O navegador bloqueou a reprodução do som.";
  } catch {
    testSoundMessage.value = "Não foi possível reproduzir o som neste navegador.";
  }
}

async function installApp(): Promise<void> {
  try {
    const outcome = await props.installManager.install();
    installMessage.value =
      outcome === "accepted"
        ? "Solicitação de instalação aceita."
        : outcome === "dismissed"
          ? "Instalação cancelada."
          : "A instalação não está disponível neste navegador.";
  } catch {
    installMessage.value = "O navegador não conseguiu iniciar a instalação agora.";
  }
}

function restoreDefaults(): void {
  const countWasActive =
    store.timer.status === "running" ||
    store.timer.status === "paused" ||
    store.timer.status === "alarm" ||
    store.stopwatch.status === "running" ||
    store.stopwatch.status === "paused";

  store.restoreDefaultSettings();
  restoreConfirmationOpen.value = false;
  restoreMessage.value = countWasActive
    ? "Preferências restauradas. As contagens e o alarme em andamento foram mantidos."
    : "Preferências restauradas.";
  settingsMessage.value = "";
}
</script>

<template>
  <main id="settingsView" class="aux-shell">
    <header class="aux-header">
      <button id="backToApp" class="aux-back" type="button" @click="emit('back')">
        <ArrowLeft class="icon" aria-hidden="true" />
        Voltar
      </button>
      <span class="aux-version">v{{ appConfig.version }}</span>
    </header>

    <div class="aux-content">
      <div class="aux-heading">
        <p class="eyebrow">PREFERÊNCIAS</p>
        <h1 id="settingsTitle" tabindex="-1">Configurações</h1>
        <p>Personalize esta aplicação neste dispositivo.</p>
      </div>

      <p v-if="!store.storageAvailable" class="notice warning" role="status">
        O navegador bloqueou o armazenamento local. As preferências podem não permanecer após
        fechar ou recarregar esta página.
      </p>

      <section class="aux-panel" aria-labelledby="appearanceHeading">
        <h2 id="appearanceHeading">Aparência</h2>
        <label for="themeChoice">Tema</label>
        <select id="themeChoice" :value="store.settings.theme" @change="changeTheme">
          <option value="system">Sistema</option>
          <option value="light">Claro</option>
          <option value="dark">Escuro</option>
        </select>
        <p class="field-hint">Sistema acompanha a preferência de aparência do dispositivo.</p>
      </section>

      <section class="aux-panel" aria-labelledby="defaultsHeading">
        <h2 id="defaultsHeading">Valores padrão</h2>
        <label for="defaultRatio">Proporção café/água</label>
        <input
          id="defaultRatio"
          type="number"
          step="any"
          inputmode="decimal"
          :value="store.settings.defaultRatio"
          :aria-invalid="ratioError ? 'true' : 'false'"
          :aria-describedby="ratioError ? 'ratioHelp ratioError' : 'ratioHelp'"
          @change="changeDefaultRatio"
        />
        <p id="ratioHelp" class="field-hint">
          Exemplo: 15 significa 1 g de café para 15 ml de água.
        </p>
        <p v-if="ratioError" id="ratioError" class="field-error" role="alert">
          {{ ratioError }}
        </p>

        <label for="defaultTimerMinutes">Duração padrão do timer</label>
        <div class="duration-inputs">
          <div>
            <input
              id="defaultTimerMinutes"
              type="number"
              min="0"
              :max="MAX_CUSTOM_MINUTES"
              step="1"
              inputmode="numeric"
              :value="timerMinutes"
              aria-label="Minutos da duração padrão"
              :aria-describedby="durationError ? 'durationError' : undefined"
              :aria-invalid="durationError ? 'true' : 'false'"
              @change="changeDefaultDuration('minutes', $event)"
            />
            <span>min</span>
          </div>
          <span aria-hidden="true">:</span>
          <div>
            <input
              id="defaultTimerSeconds"
              type="number"
              min="0"
              max="59"
              step="1"
              inputmode="numeric"
              :value="timerSeconds"
              aria-label="Segundos da duração padrão"
              :aria-describedby="durationError ? 'durationError' : undefined"
              :aria-invalid="durationError ? 'true' : 'false'"
              @change="changeDefaultDuration('seconds', $event)"
            />
            <span>seg</span>
          </div>
        </div>
        <p class="field-hint">
          Esta duração só é usada em uma nova sessão quando restaurar os últimos valores estiver
          desativado. Com essa opção ativada, a duração escolhida anteriormente será restaurada;
          um timer ativo não muda.
        </p>
        <p v-if="durationError" id="durationError" class="field-error" role="alert">
          {{ durationError }}
        </p>

        <label class="check-row">
          <input
            type="checkbox"
            :checked="store.settings.restoreLastValues"
            @change="changeBooleanSetting('restoreLastValues', $event)"
          />
          <span>Restaurar os últimos valores usados ao abrir</span>
        </label>
      </section>

      <section class="aux-panel" aria-labelledby="alarmSettingsHeading">
        <h2 id="alarmSettingsHeading">Contagens e alarme</h2>
        <label class="check-row">
          <input
            type="checkbox"
            :checked="store.settings.soundEnabled"
            @change="changeBooleanSetting('soundEnabled', $event)"
          />
          <span>Som do alarme</span>
        </label>
        <button class="aux-button secondary" type="button" @click="testSound">
          <Volume2 class="icon" aria-hidden="true" />
          Testar som
        </button>
        <p v-if="testSoundMessage" class="field-hint" role="status" aria-live="polite">
          {{ testSoundMessage }}
        </p>
        <label class="check-row">
          <input
            type="checkbox"
            :checked="store.settings.vibrationEnabled"
            @change="changeBooleanSetting('vibrationEnabled', $event)"
          />
          <span>Vibração do alarme, quando suportada</span>
        </label>
        <label class="check-row">
          <input
            type="checkbox"
            :checked="store.settings.keepScreenAwake"
            @change="changeBooleanSetting('keepScreenAwake', $event)"
          />
          <span>Manter a tela ligada durante as contagens, quando suportado</span>
        </label>
        <p class="field-hint">
          O navegador e o sistema operacional podem suspender a página ou limitar som, vibração
          e tela ligada em segundo plano.
        </p>
      </section>

      <section class="aux-panel" aria-labelledby="installHeading">
        <h2 id="installHeading">Aplicativo</h2>
        <p v-if="installManager.isInstalled.value" class="field-hint" role="status">
          O Hora do Café está instalado neste dispositivo.
        </p>
        <button
          v-else-if="installManager.canInstall.value"
          id="installApp"
          class="aux-button"
          type="button"
          @click="installApp"
        >
          Instalar Hora do Café
        </button>
        <p v-else class="field-hint">{{ installManager.installGuidance.value }}</p>
        <p v-if="installMessage" class="field-hint" role="status" aria-live="polite">
          {{ installMessage }}
        </p>
      </section>

      <section class="aux-panel aux-actions" aria-label="Outras opções">
        <button
          id="settingsAbout"
          class="aux-button secondary"
          type="button"
          @click="emit('openAbout')"
        >
          <Info class="icon" aria-hidden="true" />
          Sobre o Hora do Café
        </button>
        <button
          v-if="!restoreConfirmationOpen"
          id="restoreDefaults"
          class="aux-button danger"
          type="button"
          @click="
            restoreConfirmationOpen = true;
            restoreMessage = '';
          "
        >
          <RotateCcw class="icon" aria-hidden="true" />
          Restaurar configurações padrão
        </button>
        <div v-else class="confirmation-panel" aria-labelledby="restoreQuestion">
          <p id="restoreQuestion">Restaurar todas as preferências para os valores iniciais?</p>
          <p>Contagens em andamento e alarmes serão preservados.</p>
          <div class="button-row">
            <button
              id="confirmRestoreDefaults"
              class="aux-button danger"
              type="button"
              @click="restoreDefaults"
            >
              Confirmar restauração
            </button>
            <button
              id="cancelRestoreDefaults"
              class="aux-button secondary"
              type="button"
              @click="restoreConfirmationOpen = false"
            >
              Cancelar
            </button>
          </div>
        </div>
        <p v-if="restoreMessage" class="field-hint" role="status" aria-live="polite">
          {{ restoreMessage }}
        </p>
      </section>

      <p v-if="settingsMessage" class="sr-only" role="status" aria-live="polite">
        {{ settingsMessage }}
      </p>
    </div>
  </main>
</template>
