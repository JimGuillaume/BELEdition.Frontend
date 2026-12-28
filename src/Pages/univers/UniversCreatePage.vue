<script setup lang="ts">
import { useRouter } from 'vue-router';
import { toast } from 'vue-sonner';
import { emptyUniversForm, type UniversRequest } from '@/schemas/encyclopedieSchema';
import { useCreateUnivers } from '@/api/univers/useCreateUnivers';
import { useEncyclopedie } from '@/composables/useEncyclopedie';
import UniversForm from '@/Pages/univers/UniversForm.vue';

const router = useRouter();
const { upsertUnivers } = useEncyclopedie();

async function create(data: UniversRequest) {
  const created = await useCreateUnivers(data);
  upsertUnivers(created);
  toast.success(`Univers « ${created.nom} » créé`);
  await router.push({ name: 'univers-detail', params: { id: created.id } });
}
</script>

<template>
  <main class="mx-auto w-full max-w-3xl p-3 sm:p-4 md:p-6">
    <UniversForm :initial="emptyUniversForm()"
                 title="Nouvel univers"
                 description="Un univers regroupe des fiches de votre encyclopédie. Seul le nom est obligatoire."
                 submit-label="Créer l'univers"
                 :cancel-to="{ name: 'encyclopedie' }"
                 :submit="create" />
  </main>
</template>
