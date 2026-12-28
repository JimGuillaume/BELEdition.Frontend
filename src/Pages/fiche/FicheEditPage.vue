<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { toast } from 'vue-sonner';
import {
  ficheToForm,
  type FicheCreateRequest,
  type FicheDetail,
} from '@/schemas/encyclopedieSchema';
import { useGetFicheById } from '@/api/fiche/useGetFicheById';
import { useUpdateFiche } from '@/api/fiche/useUpdateFiche';
import { TYPES_FICHE } from '@/lib/encyclopedie';
import { useEncyclopedie } from '@/composables/useEncyclopedie';
import FicheForm from '@/Pages/fiche/FicheForm.vue';

const props = defineProps<{ id: string }>();

const router = useRouter();
const { upsertFiche } = useEncyclopedie();

const detailRoute = computed(() => ({ name: 'fiche-detail', params: { id: props.id } }));

const fiche = ref<FicheDetail | null>(null);
const status = ref<'loading' | 'ready' | 'error'>('loading');

onMounted(async () => {
  try {
    fiche.value = await useGetFicheById(props.id);
    status.value = 'ready';
  } catch {
    status.value = 'error';
  }
});

// data contient aussi typeFiche, que le PUT ignore : le type n'est pas modifiable.
async function save(data: FicheCreateRequest) {
  upsertFiche(await useUpdateFiche(props.id, data));
  toast.success('Fiche enregistrée');
  await router.push(detailRoute.value);
}
</script>

<template>
  <main class="mx-auto w-full max-w-3xl p-3 sm:p-4 md:p-6">
    <p v-if="status === 'loading'" class="text-muted-foreground">Chargement…</p>

    <p v-else-if="status === 'error'" class="text-muted-foreground">
      Cette fiche est introuvable ou n'a pas pu être chargée.
    </p>

    <FicheForm v-else-if="fiche"
               :initial="ficheToForm(fiche)"
               :initial-type="fiche.typeFiche"
               title="Modifier la fiche"
               :description="`Type : ${TYPES_FICHE[fiche.typeFiche].label}`"
               submit-label="Enregistrer"
               :cancel-to="detailRoute"
               edition
               :submit="save" />
  </main>
</template>
