<script setup lang="ts">
import { ref } from 'vue'
import { Trash2 } from 'lucide-vue-next'
import { parseMoney, inputMoney, type Person } from '../model'
const props = defineProps<{ person?: Person }>()
const emit = defineEmits<{ save: [name: string, budget: number], remove: [] }>()
const name = ref(props.person?.name ?? '')
const budget = ref(props.person ? inputMoney(props.person.budget) : '')
const error = ref('')
function submit() {
  const cents = parseMoney(budget.value)
  if (!name.value.trim()) { error.value = 'Введите имя человека.'; return }
  if (cents === null) { error.value = 'Введите бюджет в рублях с точностью до копейки.'; return }
  emit('save', name.value.trim(), cents)
}
</script>
<template>
  <form @submit.prevent="submit">
    <label>Имя<input v-model="name" autofocus required placeholder="Как зовут человека?"></label>
    <label>Бюджет, ₽<input v-model="budget" inputmode="decimal" required placeholder="0"></label>
    <p v-if="error" role="alert">{{ error }}</p>
    <footer class="form-actions"><button v-if="person" type="button" class="danger-link" @click="emit('remove')"><Trash2 /> Удалить</button><button class="primary">Сохранить</button></footer>
  </form>
</template>
