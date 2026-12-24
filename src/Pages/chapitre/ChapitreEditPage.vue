<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { RouterLink, useRouter } from 'vue-router';
import { ArrowLeft } from '@lucide/vue';
import { toast } from 'vue-sonner';
import { Button } from '@/components/ui/button';
import { chapitreToForm, type Chapitre, type ChapitreFormData } from '@/schemas/chapitreSchema';
import { useGetChapitreById } from '@/api/chapitre/useGetChapitreById';
import { useUpdateChapitre } from '@/api/chapitre/useUpdateChapitre';
import { useChapitres } from '@/composables/useChapitres';
import ChapitreForm from '@/Pages/chapitre/ChapitreForm.vue';
import SceneListe from '@/Pages/scene/SceneListe.vue';

// id = œuvre depuis laquelle le chapitre est ouvert.
const props = defineProps<{ id: string; chapitreId: string }>();

const router = useRouter();
const { upsertChapitre } = useChapitres(() => props.id);
const oeuvreRoute = computed(() => ({ name: 'oeuvre-detail', params: { id: props.id } }));

const chapitre = ref<Chapitre | null>(null);
const status = ref<'loading' | 'ready' | 'error'>('loading');

// watch plutôt qu'onMounted : la page est réutilisée quand on change de chapitre dans la sidebar.
watch(
  () => props.chapitreId,
  async (id) => {
    status.value = 'loading';
    try {
      const loaded = await useGetChapitreById(id);
      // Un autre chapitre a été ouvert entre-temps : on ignore cette réponse.
      if (id !== props.chapitreId) return;
      chapitre.value = loaded;
      status.value = 'ready';
    } catch {
      if (id === props.chapitreId) status.value = 'error';
    }
  },
  { immediate: true },
);

async function save(data: ChapitreFormData) {
  if (!chapitre.value) return;
  // Le PUT remplace tout : on renvoie l'œuvre et le statut actuels, non éditables ici.
  const { id } = chapitre.value;
  const updated = await useUpdateChapitre(id, {
    ...data,
    idOeuvre: chapitre.value.idOeuvre,
    idStatut: chapitre.value.idStatut,
  });
  upsertChapitre(updated);
  toast.success('Chapitre enregistré');
  // Un autre chapitre a été ouvert pendant l'enregistrement : on y reste.
  if (id !== props.chapitreId) return;
  await router.push(oeuvreRoute.value);
}
</script>

<template>
  <main class="mx-auto w-full max-w-3xl p-3 xl:max-w-6xl sm:p-4 md:p-6">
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

    <!-- Scènes à côté du formulaire sur grand écran, en dessous sinon. -->
    <div
      v-else-if="chapitre"
      class="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]"
    >
      <ChapitreForm
        :initial="chapitreToForm(chapitre)"
        title="Modifier le chapitre"
        submit-label="Enregistrer"
        submitting-label="Enregistrement…"
        :cancel-to="oeuvreRoute"
        require-changes
        :submit="save"
      />
      <SceneListe :key="chapitre.id" :oeuvre-id="id" :chapitre-id="chapitre.id" />
    </div>
  </main>
</template>
