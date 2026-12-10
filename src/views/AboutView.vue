<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref } from "vue";
import { ArrowLeft, Copy, ExternalLink, Share2 } from "@lucide/vue";
import { appConfig } from "../config/app";
import { author } from "../config/author";
import {
  copyText,
  isLocalAppUrl,
  resolveShareUrl,
  shareOrCopy,
} from "../services/shareService";
import {
  generatePixQrDataUrl,
  PIX_CITY,
  PIX_KEY,
  PIX_MERCHANT_NAME,
} from "../services/pixService";

const emit = defineEmits<{ back: [] }>();
const qrImage = ref("");
const qrError = ref(false);
const pixMessage = ref("");
const shareMessage = ref("");
const showManualLink = ref(false);
const pixKeyInput = ref<HTMLInputElement | null>(null);
const shareLinkInput = ref<HTMLInputElement | null>(null);
const localPreview = computed(() => isLocalAppUrl(window.location.href));
const shareUrl = computed(() => resolveShareUrl(window.location.href, appConfig.productionUrl));
const relatedProjects = [
  {
    name: "Hora de Lavar",
    tagline: "Seu tempo, bem organizado.",
    description: "Uma aplicação para planejar horários de ciclos de lavagem.",
    url: "https://hora-de-lavar.vercel.app",
    repository: null,
  },
  {
    name: "Julib",
    tagline: "Sua biblioteca, bem organizada.",
    description: "Uma aplicação para organizar bibliotecas pessoais e empréstimos.",
    url: "https://julib.vercel.app",
    repository: "https://github.com/marrcandre/julib",
  },
];
let statusTimer: ReturnType<typeof setTimeout> | null = null;

onMounted(async () => {
  try {
    qrImage.value = await generatePixQrDataUrl();
  } catch {
    qrError.value = true;
  }
});

onUnmounted(() => {
  if (statusTimer !== null) clearTimeout(statusTimer);
});

function getClipboard(): Clipboard | undefined {
  try {
    return navigator.clipboard;
  } catch {
    return undefined;
  }
}

function announce(message: string): void {
  pixMessage.value = message;
  if (statusTimer !== null) clearTimeout(statusTimer);
  statusTimer = setTimeout(() => {
    pixMessage.value = "";
    statusTimer = null;
  }, 4500);
}

async function copyPixKey(): Promise<void> {
  if (await copyText(getClipboard(), PIX_KEY)) {
    announce("Chave Pix copiada.");
    return;
  }
  pixKeyInput.value?.focus();
  pixKeyInput.value?.select();
  announce("Não foi possível copiar. A chave está selecionada para cópia manual.");
}

async function shareApp(): Promise<void> {
  const url = shareUrl.value;
  if (!url) return;
  shareMessage.value = "";
  const target = {
    get share() {
      try {
        return typeof navigator.share === "function"
          ? navigator.share.bind(navigator)
          : undefined;
      } catch {
        return undefined;
      }
    },
    get clipboard() {
      return getClipboard();
    },
  };
  const outcome = await shareOrCopy(target, {
    title: appConfig.name,
    text: appConfig.slogan,
    url,
  });

  if (outcome === "cancelled") return;
  if (outcome === "shared") {
    shareMessage.value = "Aplicativo compartilhado.";
    return;
  }
  if (outcome === "copied") {
    shareMessage.value = "Link copiado para a área de transferência.";
    return;
  }

  showManualLink.value = true;
  shareMessage.value =
    "Não foi possível compartilhar ou copiar. Selecione o endereço para copiá-lo.";
  await nextTick();
  shareLinkInput.value?.focus();
  shareLinkInput.value?.select();
}

async function copyShareLink(): Promise<void> {
  const url = shareUrl.value;
  if (!url) return;
  if (await copyText(getClipboard(), url)) {
    shareMessage.value = "Link copiado para a área de transferência.";
    return;
  }
  shareMessage.value =
    "Não foi possível copiar. Selecione o endereço para copiá-lo manualmente.";
  shareLinkInput.value?.focus();
  shareLinkInput.value?.select();
}
</script>

<template>
  <main id="aboutView" class="aux-shell about-shell">
    <header class="aux-header">
      <button id="backFromAbout" class="aux-back" type="button" @click="emit('back')">
        <ArrowLeft class="icon" aria-hidden="true" />
        Voltar
      </button>
      <span class="aux-version">v{{ appConfig.version }}</span>
    </header>

    <article class="aux-content about-article">
      <header class="aux-heading">
        <p class="eyebrow">SOBRE O PROJETO</p>
        <h1 id="aboutTitle" tabindex="-1">{{ appConfig.name }}</h1>
        <p class="about-lead">{{ appConfig.slogan }}</p>
      </header>

      <p>
        O Hora do Café reúne uma calculadora de proporções, um timer regressivo e um cronômetro
        independente para ajudar no preparo do café.
      </p>

      <h2>Privacidade</h2>
      <p>
        Não há conta, backend ou analytics. Preferências e estado recuperável das contagens
        ficam no armazenamento local deste navegador; esses dados não são enviados a um
        servidor. O navegador pode removê-los quando os dados do site forem apagados.
      </p>

      <h2>Contagens e alarmes</h2>
      <p>
        Alarmes, vibração e tela ligada dependem dos recursos e permissões do navegador.
        Sistemas móveis podem suspender uma aba, limitar a execução em segundo plano ou
        interromper o áudio; não há garantia de alarme com a aplicação fechada ou suspensa.
      </p>

      <h2>Tecnologias</h2>
      <div class="tag-list" aria-label="Tecnologias utilizadas">
        <span
          v-for="technology in [
            'Vue 3',
            'TypeScript',
            'Vite',
            'Pinia',
            'Lucide',
            'Vitest',
            'Playwright',
          ]"
          :key="technology"
          class="tag-pill"
        >
          {{ technology }}
        </span>
      </div>

      <h2>Autor</h2>
      <p>
        Desenvolvido e mantido por <strong>{{ author.name }}</strong>.
      </p>
      <div class="inline-links" role="group" aria-label="Contato do autor">
        <a :href="author.github" target="_blank" rel="noopener noreferrer">GitHub</a>
        <a :href="author.linkedin" target="_blank" rel="noopener noreferrer">LinkedIn</a>
        <a :href="`mailto:${author.email}`">E-mail</a>
      </div>

      <h2>Código aberto</h2>
      <p>Distribuído sob a licença MIT.</p>
      <div
        v-if="appConfig.repositoryUrl"
        class="inline-links"
        role="group"
        aria-label="Código e contribuições"
      >
        <a :href="appConfig.repositoryUrl" target="_blank" rel="noopener noreferrer"
          >Repositório</a
        >
        <a
          :href="`${appConfig.repositoryUrl}/releases`"
          target="_blank"
          rel="noopener noreferrer"
          >Versões</a
        >
        <a :href="`${appConfig.repositoryUrl}/issues`" target="_blank" rel="noopener noreferrer"
          >Relatar problema</a
        >
      </div>
      <p v-else class="field-hint">
        O repositório público ainda não está disponível. Links para código, versões e problemas
        serão acrescentados quando o endereço estiver confirmado.
      </p>

      <section class="aux-panel related-projects" aria-labelledby="relatedHeading">
        <h2 id="relatedHeading">Outros projetos</h2>
        <article v-for="project in relatedProjects" :key="project.name" class="project-entry">
          <h3>{{ project.name }}</h3>
          <p>
            <strong>{{ project.tagline }}</strong>
          </p>
          <p>{{ project.description }}</p>
          <div class="inline-links">
            <a :href="project.url" target="_blank" rel="noopener noreferrer">
              Conhecer {{ project.name }}
              <ExternalLink class="inline-icon" aria-hidden="true" />
            </a>
            <a
              v-if="project.repository"
              :href="project.repository"
              target="_blank"
              rel="noopener noreferrer"
              >Código-fonte</a
            >
          </div>
        </article>
      </section>

      <section class="aux-panel share-panel" aria-labelledby="shareHeading">
        <h2 id="shareHeading">Compartilhar</h2>
        <p>Envie o Hora do Café para outra pessoa.</p>
        <button
          v-if="shareUrl"
          id="shareApp"
          class="aux-button"
          type="button"
          @click="shareApp"
        >
          <Share2 class="icon" aria-hidden="true" />
          Compartilhar aplicativo
        </button>
        <p v-if="localPreview && appConfig.productionUrl" class="field-hint">
          Durante o desenvolvimento local, o link aponta para o endereço público confirmado.
        </p>
        <p v-else-if="localPreview" class="field-hint" role="status">
          O endereço público desta aplicação ainda não está confirmado. A prévia local não pode
          ser compartilhada como endereço público.
        </p>
        <div v-if="showManualLink && shareUrl" class="manual-link">
          <label for="shareLink">Endereço do aplicativo</label>
          <input id="shareLink" ref="shareLinkInput" :value="shareUrl" readonly />
          <button
            id="copyShareLink"
            class="aux-button secondary"
            type="button"
            @click="copyShareLink"
          >
            <Copy class="icon" aria-hidden="true" />
            Copiar link
          </button>
        </div>
        <p v-if="shareMessage" class="field-hint" role="status" aria-live="polite">
          {{ shareMessage }}
        </p>
      </section>

      <section id="support" class="aux-panel support-panel" aria-labelledby="supportHeading">
        <h2 id="supportHeading">Apoie este projeto</h2>
        <p>
          Se o Hora do Café é útil para você, uma contribuição voluntária ajuda a manter e
          desenvolver o projeto. O uso da aplicação continua gratuito.
        </p>
        <div class="pix-content">
          <img
            v-if="qrImage"
            class="pix-qr"
            :src="qrImage"
            width="220"
            height="220"
            alt="QR Code Pix para contribuição voluntária a Marco André Mendes"
          />
          <p v-else-if="qrError" class="field-hint" role="status">
            Não foi possível gerar o QR Code neste dispositivo. Você ainda pode copiar a chave
            Pix.
          </p>
          <div v-else class="qr-placeholder" role="status">Gerando QR Code Pix…</div>
          <div class="pix-details">
            <p class="field-hint">Chave Pix — {{ PIX_MERCHANT_NAME }}, {{ PIX_CITY }}.</p>
            <label class="sr-only" for="pixKey">Chave Pix</label>
            <input id="pixKey" ref="pixKeyInput" :value="PIX_KEY" readonly />
            <button
              id="copyPixKey"
              class="aux-button secondary"
              type="button"
              @click="copyPixKey"
            >
              <Copy class="icon" aria-hidden="true" />
              Copiar chave Pix
            </button>
            <p v-if="pixMessage" class="field-hint" role="status" aria-live="polite">
              {{ pixMessage }}
            </p>
          </div>
        </div>
      </section>

      <p class="version-note">Versão {{ appConfig.version }} · Licença MIT</p>
      <a
        v-if="appConfig.productionUrl"
        class="published-link"
        :href="appConfig.productionUrl"
        target="_blank"
        rel="noopener noreferrer"
      >
        Abrir versão publicada
      </a>
    </article>
  </main>
</template>
