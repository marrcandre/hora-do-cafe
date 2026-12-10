<script setup lang="ts">
import { appConfig } from "./config/app";
</script>

<template>
  <main>
    <h1>{{ appConfig.name }}</h1>
    <p>{{ appConfig.slogan }}</p>
  </main>
</template>
