import { computed, onMounted, onUnmounted, ref, watch, type Ref } from "vue";
import type { ThemePreference } from "../domain/settings";

export function resolveEffectiveTheme(
  preference: ThemePreference,
  systemPrefersDark: boolean,
): "light" | "dark" {
  if (preference === "dark") return "dark";
  if (preference === "light") return "light";
  return systemPrefersDark ? "dark" : "light";
}

export function applyDocumentTheme(effective: "light" | "dark"): void {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.theme = effective;
  document.documentElement.style.colorScheme = effective;
}

export function useTheme(preference: Ref<ThemePreference>) {
  const systemDark = ref(false);
  const effectiveTheme = computed(() =>
    resolveEffectiveTheme(preference.value, systemDark.value),
  );

  let media: MediaQueryList | undefined;
  const handleChange = () => {
    systemDark.value = media?.matches ?? false;
    applyDocumentTheme(effectiveTheme.value);
  };

  watch(
    effectiveTheme,
    (next) => {
      applyDocumentTheme(next);
    },
    { immediate: true },
  );

  onMounted(() => {
    if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
      media = window.matchMedia("(prefers-color-scheme: dark)");
      systemDark.value = media.matches;
      applyDocumentTheme(effectiveTheme.value);
      media.addEventListener("change", handleChange);
    }
  });

  onUnmounted(() => {
    media?.removeEventListener("change", handleChange);
  });

  return { effectiveTheme };
}
