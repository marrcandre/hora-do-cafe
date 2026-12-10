import { createPinia } from "pinia";
import { createApp } from "vue";
import { registerSW } from "virtual:pwa-register";
import "./assets/main.css";
import App from "./App.vue";
import { PWA_REGISTER_KEY } from "./services/pwaUpdateManager";

const app = createApp(App);
app.use(createPinia());
app.provide(PWA_REGISTER_KEY, registerSW);
app.mount("#app");
