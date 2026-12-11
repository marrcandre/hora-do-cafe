import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { appConfig } from "../../../src/config/app";
import AboutView from "../../../src/views/AboutView.vue";

describe("AboutView", () => {
  const originalProductionUrl = appConfig.productionUrl;
  afterEach(() => {
    Object.defineProperty(appConfig, "productionUrl", {
      configurable: true,
      value: originalProductionUrl,
    });
    vi.unstubAllGlobals();
  });

  it("generates the Pix QR locally and shows confirmed app and repository links", async () => {
    const wrapper = mount(AboutView);
    await vi.waitFor(() => expect(wrapper.find("img.pix-qr").exists()).toBe(true));

    expect(wrapper.find("img.pix-qr").attributes("src")).toMatch(/^data:image\/png;base64,/);
    expect((wrapper.find("#pixKey").element as HTMLInputElement).value).toBe(
      "marcoandre@gmail.com",
    );
    expect(wrapper.text()).not.toContain("O repositório público ainda não está disponível");
    expect(wrapper.text()).not.toContain(
      "O endereço público desta aplicação ainda não está confirmado",
    );
    expect(wrapper.find('a[href="https://github.com/marrcandre/hora-do-cafe"]').exists()).toBe(
      true,
    );
    expect(
      wrapper.find('a[href="https://github.com/marrcandre/hora-do-cafe/releases"]').exists(),
    ).toBe(true);
    expect(
      wrapper.find('a[href="https://github.com/marrcandre/hora-do-cafe/issues"]').exists(),
    ).toBe(true);
    expect(wrapper.find('a[href="https://github.com/marrcandre/hora-de-lavar"]').exists()).toBe(
      false,
    );
    expect(wrapper.find('a[href="https://julib.vercel.app"]').exists()).toBe(true);
    expect(wrapper.find("#shareApp").exists()).toBe(true);
    expect(wrapper.find(".published-link").attributes("href")).toBe(
      "https://hora-do-cafe-app.vercel.app",
    );
    wrapper.unmount();
  });

  it("shares the public app URL from localhost and reports native sharing", async () => {
    Object.defineProperty(appConfig, "productionUrl", {
      configurable: true,
      value: "https://app.example",
    });
    const share = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { share });
    const wrapper = mount(AboutView);

    await wrapper.find("#shareApp").trigger("click");
    expect(share).toHaveBeenCalledWith(
      expect.objectContaining({ url: "https://app.example/" }),
    );
    expect(wrapper.text()).toContain("Aplicativo compartilhado.");
    wrapper.unmount();
  });

  it("copies the confirmed Pix key and selects it for manual copying when blocked", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    const wrapper = mount(AboutView);
    await wrapper.find("#copyPixKey").trigger("click");
    expect(writeText).toHaveBeenCalledWith("marcoandre@gmail.com");
    expect(wrapper.text()).toContain("Chave Pix copiada.");
    wrapper.unmount();

    vi.unstubAllGlobals();
    vi.stubGlobal("navigator", {
      clipboard: { writeText: vi.fn().mockRejectedValue(new Error("denied")) },
    });
    const focus = vi.spyOn(HTMLInputElement.prototype, "focus");
    const select = vi.spyOn(HTMLInputElement.prototype, "select");
    const blockedWrapper = mount(AboutView);
    await blockedWrapper.find("#copyPixKey").trigger("click");
    await vi.waitFor(() => expect(focus).toHaveBeenCalled());
    expect(select).toHaveBeenCalled();
    expect(blockedWrapper.text()).toContain("selecionada para cópia manual");
    blockedWrapper.unmount();
  });

  it("shows a selectable link when sharing and clipboard access both fail", async () => {
    Object.defineProperty(appConfig, "productionUrl", {
      configurable: true,
      value: "https://app.example",
    });
    const writeText = vi.fn().mockRejectedValue(new Error("denied"));
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    const wrapper = mount(AboutView);

    await wrapper.find("#shareApp").trigger("click");
    await vi.waitFor(() => expect(wrapper.find("#shareLink").exists()).toBe(true));
    expect(wrapper.find("#shareLink").exists()).toBe(true);
    expect((wrapper.find("#shareLink").element as HTMLInputElement).value).toBe(
      "https://app.example/",
    );
    expect(wrapper.text()).toContain("Selecione o endereço para copiá-lo");
    wrapper.unmount();
  });
});
