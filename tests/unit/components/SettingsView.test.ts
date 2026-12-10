import { computed, ref } from "vue";
import { mount } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import { describe, expect, it, vi } from "vitest";
import type { InstallManager } from "../../../src/services/installService";
import { useAppStore } from "../../../src/stores/appStore";
import SettingsView from "../../../src/views/SettingsView.vue";

function createInstallManager(
  canInstall = false,
  install = vi.fn().mockResolvedValue("unavailable"),
): InstallManager {
  return {
    canInstall: computed(() => canInstall),
    isInstalled: ref(false),
    installGuidance: computed(() => "Instalação indisponível."),
    start: vi.fn(),
    stop: vi.fn(),
    install,
  };
}

describe("SettingsView", () => {
  it("requires confirmation and preserves an active timer when restoring defaults", async () => {
    localStorage.clear();
    setActivePinia(createPinia());
    const store = useAppStore();
    store.updateSettings({ theme: "dark" });
    store.selectTimerPreset("60");
    await store.toggleTimer();
    const wrapper = mount(SettingsView, { props: { installManager: createInstallManager() } });
    expect(wrapper.text()).toContain(
      "só é usada em uma nova sessão quando restaurar os últimos valores estiver desativado",
    );

    await wrapper.find("#restoreDefaults").trigger("click");
    expect(wrapper.find("#confirmRestoreDefaults").exists()).toBe(true);
    expect(store.settings.theme).toBe("dark");
    await wrapper.find("#cancelRestoreDefaults").trigger("click");
    expect(store.settings.theme).toBe("dark");

    await wrapper.find("#restoreDefaults").trigger("click");
    await wrapper.find("#confirmRestoreDefaults").trigger("click");
    expect(store.settings.theme).toBe("light");
    expect(store.timer.status).toBe("running");
    expect(store.timer.durationMs).toBe(60_000);
    expect(wrapper.text()).toContain("contagens e o alarme em andamento foram mantidos");
    wrapper.unmount();
    store.stop();
  });

  it("saves custom defaults without changing an in-progress timer and rejects invalid ratio", async () => {
    localStorage.clear();
    setActivePinia(createPinia());
    const store = useAppStore();
    store.selectTimerPreset("60");
    await store.toggleTimer();
    const wrapper = mount(SettingsView, { props: { installManager: createInstallManager() } });

    await wrapper.find("#defaultRatio").setValue("16.5");
    await wrapper.find("#defaultTimerMinutes").setValue("2");
    await wrapper.find("#defaultTimerMinutes").trigger("change");
    expect(store.settings.defaultRatio).toBe(16.5);
    expect(store.settings.defaultTimerDurationMs).toBe(120_000);
    expect(store.timer.durationMs).toBe(60_000);

    await wrapper.find("#defaultRatio").setValue("0");
    expect(store.settings.defaultRatio).toBe(16.5);
    expect(wrapper.find("#ratioError").text()).toContain("maior que zero");
    wrapper.unmount();
    store.stop();
  });

  it("shows installation only when the browser provides a prompt and reports cancellation", async () => {
    setActivePinia(createPinia());
    const install = vi.fn().mockResolvedValue("dismissed");
    const wrapper = mount(SettingsView, {
      props: { installManager: createInstallManager(true, install) },
    });

    await wrapper.find("#installApp").trigger("click");
    expect(install).toHaveBeenCalledOnce();
    expect(wrapper.text()).toContain("Instalação cancelada.");
    wrapper.unmount();
  });
});
