<script setup lang="ts">
const initialLoading = ref(true)
let loadingTimer: ReturnType<typeof setTimeout> | undefined
onMounted(() => {
  loadingTimer = setTimeout(() => { initialLoading.value = false }, 900)
})
onUnmounted(() => { clearTimeout(loadingTimer) })
</script>

<template>
  <div>
    <Transition name="initial-loading">
      <div v-if="initialLoading" class="initial-loading-screen" role="status" aria-live="polite">
        <div class="initial-loading-content">
          <img src="/images/Logo_remove.png" alt="MediFinder" class="initial-loading-logo" width="240" height="80">
          <span class="initial-loading-line" aria-hidden="true"><span /></span>
          <p>Menyiapkan MediFinder...</p>
        </div>
      </div>
    </Transition>
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </div>
</template>

<style>
.initial-loading-screen {
  position: fixed;
  inset: 0;
  z-index: 9999;
  display: grid;
  place-items: center;
  background: #f5fbf8;
  color: #49645d;
}
.dark .initial-loading-screen { background: #080f20; color: #a9b9c9; }
.initial-loading-content { display: grid; justify-items: center; gap: 20px; padding: 24px; }
.initial-loading-logo { width: min(240px, 65vw); height: auto; }
.initial-loading-content p { margin: 0; font-size: 13px; font-weight: 500; }
.initial-loading-line { width: 120px; height: 4px; overflow: hidden; border-radius: 999px; background: #d8eae4; }
.dark .initial-loading-line { background: #24394a; }
.initial-loading-line span { display: block; width: 45%; height: 100%; border-radius: inherit; background: linear-gradient(90deg, #009b81, #f4cf27); animation: loading-slide 1.2s ease-in-out infinite alternate; }
.initial-loading-leave-active { transition: opacity .25s ease; }
.initial-loading-leave-to { opacity: 0; }
@keyframes loading-slide { from { transform: translateX(0); } to { transform: translateX(122%); } }
@media (prefers-reduced-motion: reduce) {
  .initial-loading-line span { animation: none; width: 100%; }
  .initial-loading-leave-active { transition: none; }
}
</style>
