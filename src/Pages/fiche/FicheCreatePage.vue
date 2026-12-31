<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, useRouter, type RouteLocationRaw } from 'vue-router';
import { toast } from 'vue-sonner';
import {
  emptyFicheForm,
  TypeFicheSchema,
  type FicheCreateRequest,
} from '@/schemas/encyclopedieSchema';
import { useCreateFiche } from '@/api/fiche/useCreateFiche';
import { useEncyclopedie } from '@/composables/useEncyclopedie';
import FicheForm from '@/Pages/fiche/FicheForm.vue';

// ?type=LIEU : type présélectionné. ?univers=<id> : fiche créée depuis la page d'un univers,
// qui est coché d'office et où l'on revient ensuite.
const route = useRoute();
const router = useRouter();
const { upsertFiche } = useEncyclopedie();

const type = TypeFicheSchema.safeParse(route.query.type).data ?? 'PERSONNAGE';
const idUnivers = typeof route.query.univers === 'string' ? route.query.univers : null;

const retour = computed<RouteLocationRaw>(() =>
  idUnivers ? { name: 'univers-detail', params: { id: idUnivers } } : { name: 'encyclopedie' },
);

async function create(data: FicheCreateRequest) {
  const created = await useCreateFiche(data);
  upsertFiche(created);
  toast.success(`Fiche « ${created.nom} » créée`);
  await router.push(
    idUnivers ? retour.value : { name: 'fiche-detail', params: { id: created.id } },
  );
}
</script>

<template>
  <main class="mx-auto w-full max-w-3xl p-3 sm:p-4 md:p-6">
    <FicheForm :initial="emptyFicheForm(idUnivers ? [idUnivers] : [])"
               :initial-type="type"
               title="Nouvelle fiche"
               description="Seul le nom est obligatoire. Le type ne pourra plus être modifié ensuite."
               submit-label="Créer la fiche"
               :cancel-to="retour"
               :submit="create" />
  </main>
</template>
