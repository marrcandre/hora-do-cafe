import { mount } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import { describe, expect, it } from "vitest";
import App from "../../../src/App.vue";

describe("App main view integration", () => {
  it("renders prototype defaults and updates calculator modes and custom inputs", async () => {
    localStorage.clear();
    setActivePinia(createPinia());

    const wrapper = mount(App);
    expect(wrapper.find("h1").text()).toContain("Hora do Café");
    expect(wrapper.find("#resultLabel").text()).toBe("Café");
    expect(wrapper.find("#result").text()).toBe("33 g");
    expect(wrapper.find("#countdown").text()).toBe("04:00");
    expect(wrapper.find("footer").text()).toBe("Hora do Café v0.1.0");

    // Switch to Water mode
    await wrapper.find('[data-mode="water"]').trigger("click");
    expect(wrapper.find("#resultLabel").text()).toBe("Água");
    expect(wrapper.find("#result").text()).toBe("495 ml");

    // Custom ratio with pt-BR comma
    await wrapper.find("#ratioSelect").setValue("custom");
    await wrapper.find("#ratio").setValue("16,5");
    expect(wrapper.find("#result").text()).toBe("545 ml");

    // Toggle theme
    await wrapper.find("#theme").trigger("click");
    expect(document.documentElement.dataset.theme).toBe("dark");

    wrapper.unmount();
  });

  it("runs timer and stopwatch independently and locks duration selector while active", async () => {
    localStorage.clear();
    setActivePinia(createPinia());

    const wrapper = mount(App);
    await wrapper.find("#preset").setValue("30");
    expect(wrapper.find("#countdown").text()).toBe("00:30");

    await wrapper.find("#timerStart").trigger("click");
    expect((wrapper.find("#preset").element as HTMLSelectElement).disabled).toBe(true);

    // Switch to Stopwatch tab and start it without stopping timer
    await wrapper.find('[data-time="chrono"]').trigger("click");
    await wrapper.find("#chronoStart").trigger("click");
    expect(wrapper.find("#chronoStart").attributes("aria-label")).toBe("Pausar");

    wrapper.unmount();
  });
});
