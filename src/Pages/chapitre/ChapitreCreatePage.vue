<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { RouterLink, useRouter } from 'vue-router';
import { ArrowLeft } from '@lucide/vue';
import { toast } from 'vue-sonner';
import { Button } from '@/components/ui/button';
import { emptyChapitreForm, type ChapitreFormData } from '@/schemas/chapitreSchema';
import { useCreateChapitre } from '@/api/chapitre/useCreateChapitre';
import { useGetChapitresByOeuvreId } from '@/api/chapitre/useGetChapitresByOeuvreId';
import { useChapitres } from '@/composables/useChapitres';
import { PLACEHOLDER_AUTEUR_ID, PLACEHOLDER_STATUS_ID } from '@/lib/placeholderRefs';
import ChapitreForm from '@/Pages/chapitre/ChapitreForm.vue';

// id = œuvre à laquelle le chapitre est rattaché.
const props = defineProps<{ id: string }>();

const router = useRouter();
const { upsertChapitre } = useChapitres(() => props.id);
const oeuvreRoute = computed(() => ({ name: 'oeuvre-detail', params: { id: props.id } }));

const prochainOrdre = ref(1);
const status = ref<'loading' | 'ready' | 'error'>('loading');

// Propose la position suivant le dernier chapitre ; échoue (404) si l'œuvre n'existe pas.
onMounted(async () => {
  try {
    const chapitres = await useGetChapitresByOeuvreId(props.id);
    prochainOrdre.value = Math.max(0, ...chapitres.map((c) => c.ordre)) + 1;
    status.value = 'ready';
  } catch {
    status.value = 'error';
  }
});

async function create(data: ChapitreFormData) {
  const created = await useCreateChapitre({
    ...data,
    idOeuvre: props.id,
    idAuteur: PLACEHOLDER_AUTEUR_ID,
    idStatut: PLACEHOLDER_STATUS_ID,
  });
  upsertChapitre(created);
  toast.success(`« ${created.titre} » a été créé`);
  await router.push(oeuvreRoute.value);
}
</script>

<template>
  <main class="mx-auto w-full max-w-3xl p-3 sm:p-4 md:p-6">
    <Button variant="ghost" size="sm" as-child class="mb-4">
      <RouterLink :to="oeuvreRoute">
        <ArrowLeft data-icon="inline-start" />
        Retour à l'œuvre
      </RouterLink>
    </Button>

    <p v-if="status === 'loading'" class="text-muted-foreground">Chargement…</p>

    <p v-else-if="status === 'error'" class="text-muted-foreground">
      Cette œuvre est introuvable ou n'a pas pu être chargée.
    </p>

    <ChapitreForm
      v-else
      :initial="emptyChapitreForm(prochainOrdre)"
      title="Nouveau chapitre"
      submit-label="Créer le chapitre"
      submitting-label="Création…"
      :cancel-to="oeuvreRoute"
      :submit="create"
    />
  </main>
</template>
