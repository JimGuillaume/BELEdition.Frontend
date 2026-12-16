<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { RouterLink, useRouter } from 'vue-router';
import { Search } from '@lucide/vue';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { useGetUsers } from '@/api/admin/useGetUsers';
import type { AdminUser } from '@/schemas/userSchema';
import { formatDate, userStatus } from '@/Pages/admin/utilisateurs/adminUserFormat';

// F-ADM-01 : tableau cliquable + filtres (PC), cartes (smartphone).
const router = useRouter();

const users = ref<AdminUser[]>([]);
const status = ref<'loading' | 'ready' | 'error'>('loading');
const search = ref('');
const includeDeleted = ref(false);

async function load() {
  status.value = 'loading';
  try {
    users.value = await useGetUsers(includeDeleted.value);
    status.value = 'ready';
  } catch {
    status.value = 'error';
  }
}

onMounted(load);
watch(includeDeleted, load);

const filtered = computed(() => {
  const q = search.value.trim().toLowerCase();
  const list = q
    ? users.value.filter((u) => `${u.prenom} ${u.nom} ${u.email}`.toLowerCase().includes(q))
    : users.value;
  return [...list].sort(
    (a, b) => a.nom.localeCompare(b.nom, 'fr') || a.prenom.localeCompare(b.prenom, 'fr'),
  );
});

const ficheLink = (u: AdminUser) => ({ name: 'admin-utilisateur', params: { id: u.id } });
</script>

<template>
  <main class="mx-auto grid w-full max-w-6xl gap-4 p-3 sm:p-4 md:gap-6 md:p-6">
    <div>
      <h1 class="text-2xl font-semibold">Utilisateurs</h1>
      <p class="text-muted-foreground text-sm">Consultez et gérez les comptes.</p>
    </div>

    <!-- Filtres -->
    <div class="flex flex-wrap items-center gap-3">
      <div class="relative w-full sm:max-w-xs">
        <Search class="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
        <Input v-model="search" type="search" placeholder="Nom, prénom ou e-mail" class="pl-8"
               aria-label="Rechercher un utilisateur" />
      </div>
      <Label class="flex items-center gap-2 font-normal">
        <input v-model="includeDeleted" type="checkbox" class="accent-primary size-4" />
        Inclure les comptes supprimés
      </Label>
    </div>

    <template v-if="status === 'loading'">
      <Skeleton v-for="n in 5" :key="n" class="h-12 w-full rounded-lg" />
    </template>

    <p v-else-if="status === 'error'" class="text-muted-foreground">
      La liste des utilisateurs n'a pas pu être chargée.
    </p>

    <p v-else-if="!filtered.length" class="text-muted-foreground py-8 text-center text-sm">
      Aucun utilisateur ne correspond à la recherche.
    </p>

    <template v-else>
      <!-- PC / tablette : tableau (colonnes secondaires masquées sous lg) -->
      <Card class="py-0 max-md:hidden">
        <CardContent class="px-0">
          <table class="w-full text-sm">
            <thead class="text-muted-foreground border-b text-left">
              <tr>
                <th class="px-4 py-3 font-medium">Nom</th>
                <th class="px-4 py-3 font-medium">E-mail</th>
                <th class="px-4 py-3 font-medium max-lg:hidden">Connexion</th>
                <th class="px-4 py-3 font-medium">Statut</th>
                <th class="px-4 py-3 font-medium max-lg:hidden">Créé le</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="u in filtered" :key="u.id"
                  class="hover:bg-muted/50 cursor-pointer border-b last:border-0"
                  @click="router.push(ficheLink(u))">
                <td class="px-4 py-3 font-medium">
                  <!-- Lien pour le clavier ; le clic sur la ligne fait la même chose -->
                  <RouterLink :to="ficheLink(u)" class="hover:underline" @click.stop>
                    {{ u.prenom }} {{ u.nom }}
                  </RouterLink>
                </td>
                <td class="text-muted-foreground px-4 py-3">{{ u.email }}</td>
                <td class="text-muted-foreground px-4 py-3 max-lg:hidden">
                  {{ u.aMotDePasse ? 'Mot de passe' : 'itsme' }}
                </td>
                <td class="px-4 py-3">
                  <span class="rounded-full px-2 py-0.5 text-xs font-medium" :class="userStatus(u).class">
                    {{ userStatus(u).label }}
                  </span>
                </td>
                <td class="text-muted-foreground px-4 py-3 max-lg:hidden">
                  {{ formatDate(u.dateCreation) }}
                </td>
              </tr>
            </tbody>
          </table>
        </CardContent>
      </Card>

      <!-- Smartphone : liste de cartes -->
      <div class="grid gap-3 md:hidden">
        <RouterLink v-for="u in filtered" :key="u.id" :to="ficheLink(u)">
          <Card class="hover:ring-primary py-4 transition-shadow hover:ring-2">
            <CardContent class="flex items-center justify-between gap-3">
              <div class="min-w-0">
                <p class="truncate font-medium">{{ u.prenom }} {{ u.nom }}</p>
                <p class="text-muted-foreground truncate text-sm">{{ u.email }}</p>
              </div>
              <span class="shrink-0 rounded-full px-2 py-0.5 text-xs font-medium" :class="userStatus(u).class">
                {{ userStatus(u).label }}
              </span>
            </CardContent>
          </Card>
        </RouterLink>
      </div>
    </template>
  </main>
</template>
