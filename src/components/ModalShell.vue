<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { X } from 'lucide-vue-next'
defineProps<{ title: string }>()
const emit = defineEmits<{ close: [] }>()
const dialog = ref<HTMLDialogElement>()
onMounted(() => dialog.value?.showModal())
</script>

<template>
  <dialog ref="dialog" class="modal" aria-labelledby="modal-heading" @cancel.prevent="emit('close')" @click="($event.target === dialog) && emit('close')">
    <div class="modal-body">
      <header class="row modal-heading"><h2 id="modal-heading">{{ title }}</h2><button class="icon" aria-label="Закрыть" @click="emit('close')"><X /></button></header>
      <slot />
    </div>
  </dialog>
</template>
