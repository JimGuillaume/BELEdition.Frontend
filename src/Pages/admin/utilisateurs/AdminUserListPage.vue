<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { RouterLink, useRouter } from 'vue-router';
import { toast } from 'vue-sonner';
import {
    AlertDialog,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/composables/useAuth';
import { Roles } from '@/lib/permissions';
import { useGetUsers } from '@/api/admin/useGetUsers';
import { useDeleteUsers } from '@/api/admin/useDeleteUsers';
import type { AdminUser } from '@/schemas/userSchema';
import { formatDate, parseUtc, userStatus } from '@/Pages/admin/utilisateurs/adminUserFormat';
import { ListFilter, Search, Trash, X } from '@lucide/vue';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

const router = useRouter();
const { user: currentUser } = useAuth();

const users = ref<AdminUser[]>([]);
const status = ref<'loading' | 'ready' | 'error'>('loading');

// --- Filtres ---
const STATUTS = ['Actif', 'Suspendu', 'Verrouillé', 'Inactif', 'Supprimé'] as const;
const SANS_ROLE = '__aucun';
const roleOptions = Object.values(Roles);

const search = ref('');
const includeDeleted = ref(false);
const statutFilter = ref(''); // '' = tous
const roleFilter = ref(''); // '' = tous, SANS_ROLE = sans rôle
const dateFrom = ref(''); // 'YYYY-MM-DD' (input date)
const dateTo = ref('');

// Nombre de filtres actifs dans le menu (la recherche reste à part) : affiché sur le bouton.
const activeFilterCount = computed(
  () =>
    [statutFilter.value, roleFilter.value, dateFrom.value || dateTo.value, includeDeleted.value]
      .filter(Boolean).length,
);

function resetFilters() {
  statutFilter.value = '';
  roleFilter.value = '';
  dateFrom.value = '';
  dateTo.value = '';
  includeDeleted.value = false;
}

// Même look que le composant Input (pas de Select shadcn installé).
const selectClass =
    'border-input dark:bg-input/30 h-9 rounded-md border bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';

// --- Chargement ---
async function load() {
    status.value = 'loading';
    try {
      users.value = await useGetUsers(includeDeleted.value);
      selected.value.clear();
      status.value = 'ready';
    } catch {
      status.value = 'error';
    }
}

onMounted(load);
watch(includeDeleted, load);
// Les comptes supprimés ne sont chargés que sur demande : filtrer sur « Supprimé » les charge.
watch(statutFilter, (v) => {
    if (v === 'Supprimé') includeDeleted.value = true;
});

const filtered = computed(() => {
    const q = search.value.trim().toLowerCase();
    // Bornes en heure locale : « du » dès 00:00, « au » jusqu'à 23:59:59 inclus.
    const from = dateFrom.value ? new Date(`${dateFrom.value}T00:00:00`) : null;
    const to = dateTo.value ? new Date(`${dateTo.value}T23:59:59.999`) : null;

    return users.value
      .filter((u) => {
        if (q && !`${u.prenom} ${u.nom} ${u.email}`.toLowerCase().includes(q)) return false;
        if (statutFilter.value && userStatus(u).label !== statutFilter.value) return false;

        if (roleFilter.value === SANS_ROLE) {
          if (u.role) return false;
        } else if (roleFilter.value && u.role !== roleFilter.value) {
          return false;
        }

        const created = parseUtc(u.dateCreation);
        if (from && (!created || created < from)) return false;
        if (to && (!created || created > to)) return false;
        return true;
      })
      .sort((a, b) => a.nom.localeCompare(b.nom, 'fr') || a.prenom.localeCompare(b.prenom, 'fr'));
});

// --- Sélection multiple ---
const selected = ref(new Set<string>());

// Ni les comptes déjà supprimés, ni son propre compte.
const isSelectable = (u: AdminUser) => !u.dateSuppression && u.id !== currentUser.value?.id;

const selectableVisible = computed(() => filtered.value.filter(isSelectable));
// Seules les lignes visibles comptent : une ligne masquée par un filtre n'est pas supprimée.
const selectedVisible = computed(() =>
    selectableVisible.value.filter((u) => selected.value.has(u.id)),
);
const allSelected = computed(
    () =>
      selectableVisible.value.length > 0 &&
      selectedVisible.value.length === selectableVisible.value.length,
);
const someSelected = computed(() => selectedVisible.value.length > 0 && !allSelected.value);

function toggle(u: AdminUser) {
    if (selected.value.has(u.id)) selected.value.delete(u.id);
    else selected.value.add(u.id);
}

function toggleAll() {
    const select = !allSelected.value;
    for (const u of selectableVisible.value) {
      if (select) selected.value.add(u.id);
      else selected.value.delete(u.id);
    }
}

function clearSelection() {
    selected.value.clear();
}

// --- Suppression multiple ---
const deleteOpen = ref(false);
const deleting = ref(false);

function onDeleteOpenChange(value: boolean) {
    if (deleting.value) return;
    deleteOpen.value = value;
}

async function confirmBulkDelete() {
    const ids = selectedVisible.value.map((u) => u.id);
    if (!ids.length) return;

    deleting.value = true;
    try {
      const result = await useDeleteUsers(ids);
      const n = result.supprimes.length;
      toast.success(n > 1 ? `${n} comptes supprimés` : `${n} compte supprimé`);
      if (result.ignores.length) {
        toast.warning(`${result.ignores.length} ignoré(s)`, {
          description: 'Comptes déjà supprimés, introuvables ou votre propre compte.',
        });
      }
      deleteOpen.value = false;
      await load();
    } catch {
      // Erreur déjà signalée par un toast ; la boîte reste ouverte pour réessayer.
    } finally {
      deleting.value = false;
    }
}

const ficheLink = (u: AdminUser) => ({ name: 'admin-utilisateur', params: { id: u.id } });
</script>

<template>
  <main class="mx-auto grid w-full max-w-6xl gap-4 p-3 sm:p-4 md:gap-6 md:p-6">
    <div>
      <h1 class="text-2xl font-semibold">Utilisateurs</h1>
      <p class="text-muted-foreground text-sm">Consultez et gérez les comptes.</p>
    </div>

    <!-- Recherche + menu des filtres -->
    <div class="flex items-center gap-2">
      <div class="relative w-full sm:max-w-xs">
        <Search class="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
        <Input v-model="search" type="search" placeholder="Nom, prénom ou e-mail" class="pl-8"
               aria-label="Rechercher un utilisateur" />
      </div>

      <Popover>
        <PopoverTrigger as-child>
          <Button variant="outline" class="shrink-0">
            <ListFilter data-icon="inline-start" />
            Filtres
            <span v-if="activeFilterCount"
                  class="bg-primary text-primary-foreground ml-1 rounded-full px-1.5 text-xs">
              {{ activeFilterCount }}
            </span>
          </Button>
        </PopoverTrigger>

        <PopoverContent align="start" class="grid w-80 gap-4">
          <div class="grid gap-1.5">
            <Label for="filtre-statut" class="text-xs">Statut</Label>
            <select id="filtre-statut" v-model="statutFilter" :class="selectClass">
              <option value="">Tous</option>
              <option v-for="s in STATUTS" :key="s" :value="s">{{ s }}</option>
            </select>
          </div>

          <div class="grid gap-1.5">
            <Label for="filtre-role" class="text-xs">Rôle</Label>
            <select id="filtre-role" v-model="roleFilter" :class="selectClass">
              <option value="">Tous</option>
              <option v-for="r in roleOptions" :key="r" :value="r">{{ r }}</option>
              <option :value="SANS_ROLE">Sans rôle</option>
            </select>
          </div>

          <div class="grid gap-1.5">
            <span class="text-xs font-medium">Date de création</span>
            <div class="grid grid-cols-2 gap-2">
              <div class="grid gap-1">
                <Label for="filtre-du" class="text-muted-foreground text-xs font-normal">Du</Label>
                <Input id="filtre-du" v-model="dateFrom" type="date" :max="dateTo || undefined" />
              </div>
              <div class="grid gap-1">
                <Label for="filtre-au" class="text-muted-foreground text-xs font-normal">Au</Label>
                <Input id="filtre-au" v-model="dateTo" type="date" :min="dateFrom || undefined" />
              </div>
            </div>
          </div>

          <Label class="flex items-center gap-2 font-normal">
            <input v-model="includeDeleted" type="checkbox" class="accent-primary size-4" />
            Inclure les comptes supprimés
          </Label>

          <Button v-if="activeFilterCount" variant="ghost" size="sm" class="justify-self-end"
                  @click="resetFilters">
            <X data-icon="inline-start" />
            Réinitialiser
          </Button>
        </PopoverContent>
      </Popover>
    </div>

    <!-- Barre d'actions de la sélection -->
    <div v-if="selectedVisible.length"
         class="bg-muted flex flex-wrap items-center gap-3 rounded-lg px-4 py-2 text-sm">
      <span class="font-medium">
        {{ selectedVisible.length }}
        {{ selectedVisible.length > 1 ? 'utilisateurs sélectionnés' : 'utilisateur sélectionné' }}
      </span>
      <Button variant="ghost" size="sm" @click="clearSelection">Désélectionner</Button>
      <Button variant="destructive" size="sm" class="ml-auto" @click="deleteOpen = true">
        <Trash data-icon="inline-start" />
        Supprimer
      </Button>
    </div>

    <template v-if="status === 'loading'">
      <Skeleton v-for="n in 5" :key="n" class="h-12 w-full rounded-lg" />
    </template>

    <p v-else-if="status === 'error'" class="text-muted-foreground">
      La liste des utilisateurs n'a pas pu être chargée.
    </p>

    <p v-else-if="!filtered.length" class="text-muted-foreground py-8 text-center text-sm">
      Aucun utilisateur ne correspond aux filtres.
    </p>

    <template v-else>
      <p class="text-muted-foreground -mb-2 text-xs md:-mb-4">
        {{ filtered.length }} {{ filtered.length > 1 ? 'utilisateurs' : 'utilisateur' }}
      </p>

      <!-- PC / tablette : tableau (colonnes secondaires masquées sous lg) -->
      <Card class="py-0 max-md:hidden">
        <CardContent class="px-0">
          <table class="w-full text-sm">
            <thead class="text-muted-foreground border-b text-left">
              <tr>
                <th class="w-10 px-4 py-3">
                  <input type="checkbox" class="accent-primary size-4"
                         :checked="allSelected" :indeterminate="someSelected"
                         :disabled="!selectableVisible.length"
                         aria-label="Tout sélectionner" @change="toggleAll" />
                </th>
                <th class="px-4 py-3 font-medium">Nom</th>
                <th class="px-4 py-3 font-medium">E-mail</th>
                <th class="px-4 py-3 font-medium">Rôle</th>
                <th class="px-4 py-3 font-medium max-lg:hidden">Connexion</th>
                <th class="px-4 py-3 font-medium">Statut</th>
                <th class="px-4 py-3 font-medium max-lg:hidden">Créé le</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="u in filtered" :key="u.id"
                  class="hover:bg-muted/50 cursor-pointer border-b last:border-0"
                  :class="{ 'bg-muted/40': selected.has(u.id) }"
                  @click="router.push(ficheLink(u))">
                <!-- @click.stop : cocher ne doit pas ouvrir la fiche -->
                <td class="px-4 py-3" @click.stop>
                  <input type="checkbox" class="accent-primary size-4"
                         :checked="selected.has(u.id)" :disabled="!isSelectable(u)"
                         :aria-label="`Sélectionner ${u.prenom} ${u.nom}`"
                         @change="toggle(u)" />
                </td>
                <td class="px-4 py-3 font-medium">
                  <RouterLink :to="ficheLink(u)" class="hover:underline" @click.stop>
                    {{ u.prenom }} {{ u.nom }}
                  </RouterLink>
                </td>
                <td class="text-muted-foreground px-4 py-3">{{ u.email }}</td>
                <td class="text-muted-foreground px-4 py-3">{{ u.role ?? '—' }}</td>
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

      <!-- Smartphone : liste de cartes, case à cocher hors du lien -->
      <div class="grid gap-3 md:hidden">
        <Label class="flex items-center gap-2 font-normal">
          <input type="checkbox" class="accent-primary size-4"
                 :checked="allSelected" :indeterminate="someSelected"
                 :disabled="!selectableVisible.length" @change="toggleAll" />
          Tout sélectionner
        </Label>

        <div v-for="u in filtered" :key="u.id" class="flex items-center gap-3">
          <input type="checkbox" class="accent-primary size-4 shrink-0"
                 :checked="selected.has(u.id)" :disabled="!isSelectable(u)"
                 :aria-label="`Sélectionner ${u.prenom} ${u.nom}`" @change="toggle(u)" />
          <RouterLink :to="ficheLink(u)" class="min-w-0 flex-1">
            <Card class="hover:ring-primary py-4 transition-shadow hover:ring-2">
              <CardContent class="flex items-center justify-between gap-3">
                <div class="min-w-0">
                  <p class="truncate font-medium">{{ u.prenom }} {{ u.nom }}</p>
                  <p class="text-muted-foreground truncate text-sm">{{ u.email }}</p>
                  <p class="text-muted-foreground text-xs">
                    {{ u.role ?? 'Sans rôle' }} · {{ formatDate(u.dateCreation) }}
                  </p>
                </div>
                <span class="shrink-0 rounded-full px-2 py-0.5 text-xs font-medium" :class="userStatus(u).class">
                  {{ userStatus(u).label }}
                </span>
              </CardContent>
            </Card>
          </RouterLink>
        </div>
      </div>
    </template>

    <!-- Confirmation de la suppression multiple -->
    <AlertDialog :open="deleteOpen" @update:open="onDeleteOpenChange">
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            Supprimer {{ selectedVisible.length }}
            {{ selectedVisible.length > 1 ? 'comptes' : 'compte' }} ?
          </AlertDialogTitle>
          <AlertDialogDescription>
            Les données personnelles seront anonymisées et ces utilisateurs ne pourront plus se
            connecter. Cette action est irréversible.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <ul class="grid max-h-48 gap-1 overflow-y-auto text-sm">
          <li v-for="u in selectedVisible" :key="u.id" class="truncate">
            <span class="font-medium">{{ u.prenom }} {{ u.nom }}</span>
            <span class="text-muted-foreground"> · {{ u.email }}</span>
          </li>
        </ul>

        <AlertDialogFooter>
          <AlertDialogCancel :disabled="deleting">Annuler</AlertDialogCancel>
          <Button variant="destructive" :disabled="deleting" @click="confirmBulkDelete">
            {{ deleting ? 'Suppression…' : 'Supprimer' }}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </main>
</template>
