<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { RouterLink, useRouter } from 'vue-router';
import { ArrowLeft } from '@lucide/vue';
import { toast } from 'vue-sonner';
import { Button } from '@/components/ui/button';
import { chapitreToForm, type Chapitre, type ChapitreFormData } from '@/schemas/chapitreSchema';
import { useGetChapitreById } from '@/api/chapitre/useGetChapitreById';
import { useUpdateChapitre } from '@/api/chapitre/useUpdateChapitre';
import ChapitreForm from '@/Pages/chapitre/ChapitreForm.vue';

// id = œuvre depuis laquelle le chapitre est ouvert.
const props = defineProps<{ id: string; chapitreId: string }>();

const router = useRouter();
const oeuvreRoute = computed(() => ({ name: 'oeuvre-detail', params: { id: props.id } }));

const chapitre = ref<Chapitre | null>(null);
const status = ref<'loading' | 'ready' | 'error'>('loading');

onMounted(async () => {
  try {
    chapitre.value = await useGetChapitreById(props.chapitreId);
    status.value = 'ready';
  } catch {
    status.value = 'error';
  }
});

async function save(data: ChapitreFormData) {
  if (!chapitre.value) return;
  // Le PUT remplace tout : on renvoie l'œuvre et le statut actuels, non éditables ici.
  await useUpdateChapitre(props.chapitreId, {
    ...data,
    idOeuvre: chapitre.value.idOeuvre,
    idStatut: chapitre.value.idStatut,
  });
  toast.success('Chapitre enregistré');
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
      Ce chapitre est introuvable ou n'a pas pu être chargé.
    </p>

    <ChapitreForm
      v-else-if="chapitre"
      :initial="chapitreToForm(chapitre)"
      title="Modifier le chapitre"
      submit-label="Enregistrer"
      submitting-label="Enregistrement…"
      :cancel-to="oeuvreRoute"
      require-changes
      :submit="save"
    />
  </main>
</template>
