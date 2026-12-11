<script setup lang="ts">
import { computed, nextTick, ref } from "vue";
import { Coffee, Droplet, Scale } from "@lucide/vue";
import { formatPtBrNumber, type CalcMode } from "../domain/calculator";
import { COFFEE_PRESETS, isPresetValue, RATIO_PRESETS, WATER_PRESETS } from "../domain/presets";
import type { CalcField } from "../stores/appStore";

const props = defineProps<{
  calcMode: CalcMode;
  rawInputs: Record<CalcField, string>;
  customOpen: Record<CalcField, boolean>;
  resultLabel: string;
  resultDisplay: string;
}>();

const emit = defineEmits<{
  (e: "selectMode", mode: CalcMode): void;
  (e: "selectPreset", field: CalcField, value: string): void;
  (e: "updateCustom", field: CalcField, value: string): void;
}>();

const waterInputRef = ref<HTMLInputElement | null>(null);
const coffeeInputRef = ref<HTMLInputElement | null>(null);
const ratioInputRef = ref<HTMLInputElement | null>(null);

const waterSelectValue = computed(() => {
  if (props.customOpen.water) return "custom";
  const num = Number(props.rawInputs.water.replace(",", "."));
  return isPresetValue(WATER_PRESETS, num) ? String(num) : "custom";
});

const coffeeSelectValue = computed(() => {
  if (props.customOpen.coffee) return "custom";
  const num = Number(props.rawInputs.coffee.replace(",", "."));
  return isPresetValue(COFFEE_PRESETS, num) ? String(num) : "custom";
});

const ratioSelectValue = computed(() => {
  if (props.customOpen.ratio) return "custom";
  const num = Number(props.rawInputs.ratio.replace(",", "."));
  return isPresetValue(RATIO_PRESETS, num) ? String(num) : "custom";
});

async function handleSelectChange(field: CalcField, event: Event): Promise<void> {
  const value = (event.target as HTMLSelectElement).value;
  emit("selectPreset", field, value);
  if (value === "custom") {
    await nextTick();
    if (field === "water") waterInputRef.value?.focus();
    else if (field === "coffee") coffeeInputRef.value?.focus();
    else ratioInputRef.value?.focus();
  }
}
</script>

<template>
  <section class="panel-card" aria-label="Calculadora de preparo">
    <div id="modes" class="tabs" role="group" aria-label="Modo de cálculo">
      <button
        type="button"
        data-mode="coffee"
        :class="{ active: calcMode === 'coffee' }"
        :aria-pressed="calcMode === 'coffee'"
        @click="emit('selectMode', 'coffee')"
      >
        <Coffee class="icon" aria-hidden="true" />
        Café
      </button>
      <button
        type="button"
        data-mode="water"
        :class="{ active: calcMode === 'water' }"
        :aria-pressed="calcMode === 'water'"
        @click="emit('selectMode', 'water')"
      >
        <Droplet class="icon" aria-hidden="true" />
        Água
      </button>
      <button
        type="button"
        data-mode="ratio"
        :class="{ active: calcMode === 'ratio' }"
        :aria-pressed="calcMode === 'ratio'"
        @click="emit('selectMode', 'ratio')"
      >
        <Scale class="icon" aria-hidden="true" />
        Proporção
      </button>
    </div>

    <div class="calcfields">
      <div v-show="calcMode !== 'water'" id="waterBox">
        <label for="waterSelect">Água (ml)</label>
        <select
          id="waterSelect"
          :value="waterSelectValue"
          @change="handleSelectChange('water', $event)"
        >
          <option v-for="v in WATER_PRESETS" :key="v" :value="String(v)">
            {{ formatPtBrNumber(v, 0) }} ml
          </option>
          <option value="custom">Personalizado…</option>
        </select>
        <input
          v-show="customOpen.water"
          id="water"
          ref="waterInputRef"
          class="custom"
          type="text"
          inputmode="decimal"
          aria-label="Quantidade personalizada de água em ml"
          :value="rawInputs.water"
          @input="emit('updateCustom', 'water', ($event.target as HTMLInputElement).value)"
        />
      </div>

      <div v-show="calcMode !== 'coffee'" id="coffeeBox">
        <label for="coffeeSelect">Café (g)</label>
        <select
          id="coffeeSelect"
          :value="coffeeSelectValue"
          @change="handleSelectChange('coffee', $event)"
        >
          <option v-for="v in COFFEE_PRESETS" :key="v" :value="String(v)">
            {{ formatPtBrNumber(v, 0) }} g
          </option>
          <option value="custom">Personalizado…</option>
        </select>
        <input
          v-show="customOpen.coffee"
          id="coffee"
          ref="coffeeInputRef"
          class="custom"
          type="text"
          inputmode="decimal"
          aria-label="Quantidade personalizada de café em g"
          :value="rawInputs.coffee"
          @input="emit('updateCustom', 'coffee', ($event.target as HTMLInputElement).value)"
        />
      </div>

      <div v-show="calcMode !== 'ratio'" id="ratioBox">
        <label for="ratioSelect">Proporção</label>
        <select
          id="ratioSelect"
          :value="ratioSelectValue"
          @change="handleSelectChange('ratio', $event)"
        >
          <option v-for="v in RATIO_PRESETS" :key="v" :value="String(v)">
            1:{{ formatPtBrNumber(v, 1) }}
          </option>
          <option value="custom">Personalizado…</option>
        </select>
        <input
          v-show="customOpen.ratio"
          id="ratio"
          ref="ratioInputRef"
          class="custom"
          type="text"
          inputmode="decimal"
          aria-label="Quantidade de água por grama de café"
          :value="rawInputs.ratio"
          @input="emit('updateCustom', 'ratio', ($event.target as HTMLInputElement).value)"
        />
      </div>
    </div>

    <div class="result" aria-live="polite">
      <small id="resultLabel">{{ resultLabel }}</small>
      <strong id="result">{{ resultDisplay }}</strong>
    </div>
  </section>
</template>
