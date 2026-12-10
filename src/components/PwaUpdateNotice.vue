<script setup lang="ts">
import { computed } from "vue";
import type { PwaUpdateManager } from "../services/pwaUpdateManager";

const props = defineProps<{ manager: PwaUpdateManager }>();
const { needRefresh, offlineReady, canApplyUpdate, isUpdating, updateError } = props.manager;
const isVisible = computed(() => needRefresh.value || offlineReady.value || updateError.value);

const message = computed(() => {
  if (updateError.value) {
    return "Não foi possível concluir a atualização. O aplicativo atual continuará funcionando.";
  }
  if (needRefresh.value && canApplyUpdate.value)
    return "Uma atualização está pronta para instalar.";
  if (needRefresh.value) {
    return "Atualização pronta. Ela aguardará o fim do timer, cronômetro e alarme.";
  }
  return "O aplicativo está pronto para uso offline neste dispositivo.";
});

function dismiss(): void {
  props.manager.dismiss();
}

function applyUpdate(): void {
  void props.manager.applyUpdate();
}
</script>

<template>
  <section
    v-if="isVisible"
    class="pwa-notice"
    role="status"
    aria-live="polite"
    aria-atomic="true"
  >
    <p>{{ message }}</p>
    <button
      v-if="needRefresh && canApplyUpdate"
      type="button"
      class="pwa-notice-primary"
      :disabled="isUpdating"
      @click="applyUpdate"
    >
      {{ isUpdating ? "Atualizando…" : "Atualizar agora" }}
    </button>
    <button v-else type="button" class="pwa-notice-secondary" @click="dismiss">
      {{ offlineReady && !needRefresh ? "Entendi" : "Fechar aviso" }}
    </button>
  </section>
</template>
