import { computed, ref, shallowRef, type ComputedRef, type Ref } from "vue";

interface InstallChoice {
  outcome: "accepted" | "dismissed";
  platform: string;
}

interface InstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<InstallChoice>;
}

export interface InstallNavigator extends Navigator {
  standalone?: boolean;
}

export interface InstallTarget extends EventTarget {
  navigator: InstallNavigator;
  matchMedia?: (query: string) => MediaQueryList;
}

export interface InstallManager {
  canInstall: ComputedRef<boolean>;
  isInstalled: Ref<boolean>;
  installGuidance: ComputedRef<string>;
  start(): void;
  stop(): void;
  install(): Promise<InstallChoice["outcome"] | "unavailable">;
}

function isInstallPromptEvent(event: Event): event is InstallPromptEvent {
  const candidate = event as Partial<InstallPromptEvent>;
  return (
    typeof candidate.prompt === "function" && typeof candidate.userChoice?.then === "function"
  );
}

function getDisplayMode(target: InstallTarget): MediaQueryList | null {
  try {
    return target.matchMedia?.("(display-mode: standalone)") ?? null;
  } catch {
    return null;
  }
}

function isStandalone(target: InstallTarget, displayMode: MediaQueryList | null): boolean {
  return displayMode?.matches === true || target.navigator.standalone === true;
}

function getInstallGuidance(target: InstallTarget): string {
  const { userAgent, platform, maxTouchPoints } = target.navigator;
  const isIOS =
    /iPhone|iPad|iPod/i.test(userAgent) || (platform === "MacIntel" && maxTouchPoints > 1);
  if (isIOS) {
    return "No Safari, toque em Compartilhar e escolha Adicionar à Tela de Início. A instalação depende dos recursos PWA e das regras do navegador.";
  }
  return "Use o menu do navegador para instalar ou adicionar à tela inicial quando essa opção estiver disponível.";
}

export function createInstallManager(target: InstallTarget): InstallManager {
  const pendingPrompt = shallowRef<InstallPromptEvent | null>(null);
  const displayMode = getDisplayMode(target);
  const isInstalled = ref(isStandalone(target, displayMode));
  const canInstall = computed(() => pendingPrompt.value !== null && !isInstalled.value);
  const installGuidance = computed(() => getInstallGuidance(target));
  let started = false;

  function captureInstallPrompt(event: Event): void {
    if (!isInstallPromptEvent(event) || isInstalled.value) return;
    event.preventDefault();
    pendingPrompt.value = event;
  }

  function markInstalled(): void {
    isInstalled.value = true;
    pendingPrompt.value = null;
  }

  function handleDisplayModeChange(event: MediaQueryListEvent): void {
    if (event.matches) markInstalled();
    else isInstalled.value = target.navigator.standalone === true;
  }

  function start(): void {
    if (started) return;
    started = true;
    isInstalled.value = isStandalone(target, displayMode);
    target.addEventListener("beforeinstallprompt", captureInstallPrompt);
    target.addEventListener("appinstalled", markInstalled);
    if (displayMode?.addEventListener) {
      displayMode.addEventListener("change", handleDisplayModeChange);
    } else {
      displayMode?.addListener?.(handleDisplayModeChange);
    }
  }

  function stop(): void {
    if (!started) return;
    started = false;
    target.removeEventListener("beforeinstallprompt", captureInstallPrompt);
    target.removeEventListener("appinstalled", markInstalled);
    if (displayMode?.removeEventListener) {
      displayMode.removeEventListener("change", handleDisplayModeChange);
    } else {
      displayMode?.removeListener?.(handleDisplayModeChange);
    }
  }

  async function install(): Promise<InstallChoice["outcome"] | "unavailable"> {
    const prompt = pendingPrompt.value;
    if (!prompt || isInstalled.value) return "unavailable";
    pendingPrompt.value = null;
    await prompt.prompt();
    return (await prompt.userChoice).outcome;
  }

  return { canInstall, isInstalled, installGuidance, start, stop, install };
}
