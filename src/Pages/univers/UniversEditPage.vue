<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { toast } from 'vue-sonner';
import {
  universToForm,
  type UniversDetail,
  type UniversRequest,
} from '@/schemas/encyclopedieSchema';
import { useGetUniversById } from '@/api/univers/useGetUniversById';
import { useUpdateUnivers } from '@/api/univers/useUpdateUnivers';
import { useEncyclopedie } from '@/composables/useEncyclopedie';
import UniversForm from '@/Pages/univers/UniversForm.vue';

const props = defineProps<{ id: string }>();

const router = useRouter();
const { upsertUnivers } = useEncyclopedie();

const detailRoute = computed(() => ({ name: 'univers-detail', params: { id: props.id } }));

const univers = ref<UniversDetail | null>(null);
const status = ref<'loading' | 'ready' | 'error'>('loading');

onMounted(async () => {
  try {
    univers.value = await useGetUniversById(props.id);
    status.value = 'ready';
  } catch {
    status.value = 'error';
  }
});

async function save(data: UniversRequest) {
  upsertUnivers(await useUpdateUnivers(props.id, data));
  toast.success('Univers enregistré');
  await router.push(detailRoute.value);
}
</script>

<template>
  <main class="mx-auto w-full max-w-3xl p-3 sm:p-4 md:p-6">
    <p v-if="status === 'loading'" class="text-muted-foreground">Chargement…</p>

    <p v-else-if="status === 'error'" class="text-muted-foreground">
      Cet univers est introuvable ou n'a pas pu être chargé.
    </p>

    <UniversForm v-else-if="univers"
                 :initial="universToForm(univers)"
                 title="Modifier l'univers"
                 submit-label="Enregistrer"
                 :cancel-to="detailRoute"
                 require-changes
                 :submit="save" />
  </main>
</template>
