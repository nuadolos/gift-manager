<script setup lang="ts">
import { ref } from 'vue'
import { Trash2 } from 'lucide-vue-next'
import { parseMoney, inputMoney, webLink, statuses, type Gift, type Status } from '../model'
const props = defineProps<{ gift?: Gift }>()
const emit = defineEmits<{ save: [fields: Pick<Gift, 'name' | 'price' | 'urls' | 'status'>], remove: [] }>()
const name = ref(props.gift?.name ?? '')
const price = ref(props.gift ? inputMoney(props.gift.price) : '')
const links = ref(props.gift?.urls.join('\n') ?? '')
const status = ref<Status>(props.gift?.status ?? statuses[0])
const error = ref('')
function submit() {
  const cents = parseMoney(price.value)
  const urls = links.value.split(/\n/).map(s => s.trim()).filter(Boolean)
  if (!name.value.trim()) { error.value = 'Введите название идеи.'; return }
  if (cents === null) { error.value = 'Введите цену в рублях с точностью до копейки.'; return }
  if (!urls.every(webLink)) { error.value = 'Каждая ссылка должна начинаться с http:// или https:// и вести на сайт.'; return }
  emit('save', { name: name.value.trim(), price: cents, urls: [...new Set(urls)], status: status.value })
}
</script>
<template>
  <form @submit.prevent="submit">
    <label>Название<input v-model="name" required autofocus placeholder="Что подарить?"></label>
    <label>Цена, ₽<input v-model="price" inputmode="decimal" required placeholder="0"></label>
    <label>Ссылки<textarea v-model="links" rows="2" placeholder="По одной ссылке на строку" /></label>
    <label>Статус<select v-model="status"><option v-for="s in statuses" :key="s">{{ s }}</option></select></label>
    <p v-if="error" role="alert">{{ error }}</p>
    <footer class="form-actions"><button v-if="gift" type="button" class="danger-link" @click="emit('remove')"><Trash2 /> Удалить</button><button class="primary">Сохранить</button></footer>
  </form>
</template>
