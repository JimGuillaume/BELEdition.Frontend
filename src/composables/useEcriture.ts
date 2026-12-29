import { computed, reactive, ref, watch } from 'vue';
import { useDebounceFn, useEventListener } from '@vueuse/core';
import { toast } from 'vue-sonner';
import type { Scene } from '@/schemas/sceneSchema';
import { useCreateScene } from '@/api/scene/useCreateScene';
import { useDeleteScene } from '@/api/scene/useDeleteScene';
import { useGetScenesByChapitreId } from '@/api/scene/useGetScenesByChapitreId';
import { useGetScenesLibres } from '@/api/scene/useGetScenesLibres';
import { useUpdateScene } from '@/api/scene/useUpdateScene';
import { publierScenes } from '@/composables/useScenes';
import { brouillonScene } from '@/lib/brouillonScene';
import { PLACEHOLDER_SCENE_STATUS_ID } from '@/lib/placeholderRefs';

export const TITRE_PAR_DEFAUT = 'Scène sans titre';

export type SceneEcriture = Scene & {
  // Identifiant stable côté client : l'id d'une nouvelle scène n'est connu qu'après sa création.
  cle: string;
  // Page blanche : la scène sera créée côté backend au premier enregistrement.
  locale: boolean;
};

type SceneModifiable = Pick<Scene, 'idChapitre' | 'titre' | 'contenu' | 'ordre' | 'nbMots'>;

// Identifie la version du serveur. Le backend ajoute un « Z » après une écriture, pas à la lecture.
const versionDe = (s: Scene) => (s.dateModification ?? s.dateCreation).replace(/Z$/, '');

const depuisBackend = (s: Scene): SceneEcriture => ({ ...s, cle: s.id, locale: false });

let prochaineCle = 1;

// Scènes en cours d'écriture, d'un chapitre ou libres (sans chapitre) : les modifications sont appliquées tout de suite
// en local, puis enregistrées automatiquement, une requête à la fois.
export function useEcriture(userId: string) {
  const scenes = ref<SceneEcriture[]>([]);
  // Incrémenté quand un brouillon remplace le texte affiché : l'éditeur doit être recréé.
  const revision = ref(0);

  // Clés des scènes modifiées depuis leur dernier envoi / en cours d'envoi.
  const modifiees = reactive(new Set<string>());
  const envoyees = reactive(new Set<string>());
  const echec = ref(false);
  let enCours: Promise<boolean> | null = null;

  const etat = computed(() => {
    if (envoyees.size) return 'enregistrement';
    if (echec.value && modifiees.size) return 'erreur';
    return modifiees.size ? 'modifie' : 'enregistre';
  });

  // Chapitre auquel appartient la liste ; null = scènes libres.
  const chapitreCharge = ref<string | null>(null);

  // La sidebar suit les créations, renommages, déplacements et suppressions.
  watch(
    () =>
      scenes.value.map(({ id, titre, nbMots }) => ({
        id,
        titre: titre.trim() || TITRE_PAR_DEFAUT,
        nbMots,
      })),
    (liste) => {
      if (chapitreCharge.value) publierScenes(chapitreCharge.value, liste);
    },
  );

  const trouver = (cle: string) => scenes.value.find((s) => s.cle === cle);

  // Le brouillon d'une page blanche est propre à l'utilisateur : le navigateur peut être partagé.
  const cleBrouillon = (s: SceneEcriture) => (s.locale ? `nouvelle-${userId}` : s.id);

  // Pause de 1,5 s dans la frappe, ou 10 s au plus en écrivant sans s'arrêter.
  const planifier = useDebounceFn(() => void enregistrer(), 1500, { maxWait: 10_000 });

  function modifier(cle: string, patch: Partial<SceneModifiable>) {
    const scene = trouver(cle);
    if (!scene) return;
    Object.assign(scene, patch);
    modifiees.add(cle);
    void planifier();
  }

  async function envoyerTout(): Promise<boolean> {
    const echecs = new Set<string>();
    for (;;) {
      const cle = [...modifiees].find((m) => !echecs.has(m));
      if (!cle) break;
      modifiees.delete(cle);
      const scene = trouver(cle);
      if (!scene) continue;

      const brouillon = cleBrouillon(scene);
      // Page blanche vidée avant d'avoir été enregistrée : rien à créer.
      if (scene.locale && !scene.titre.trim() && !scene.contenu) {
        brouillonScene.clear(brouillon);
        continue;
      }

      envoyees.add(cle);
      try {
        const request = {
          idChapitre: scene.idChapitre,
          idStatut: scene.idStatut,
          titre: scene.titre.trim() || TITRE_PAR_DEFAUT,
          resume: scene.resume,
          contenu: scene.contenu,
          ordre: scene.ordre,
        };
        const saved = scene.locale
          ? await useCreateScene(request)
          : await useUpdateScene(scene.id, request);
        // Le texte local n'est pas remplacé : il a pu changer pendant l'envoi.
        scene.id = saved.id;
        scene.dateCreation = saved.dateCreation;
        scene.dateModification = saved.dateModification;
        scene.locale = false;
        brouillonScene.clear(brouillon);
      } catch {
        // Erreur déjà signalée par un toast. La scène a pu être supprimée entre-temps.
        if (trouver(cle)) {
          modifiees.add(cle);
          echecs.add(cle);
        }
      } finally {
        envoyees.delete(cle);
      }
    }
    echec.value = echecs.size > 0;
    if (echec.value) garderBrouillons();
    return !echec.value;
  }

  // true si tout est enregistré. Les appels simultanés partagent le même envoi.
  function enregistrer(): Promise<boolean> {
    enCours ??= envoyerTout().finally(() => {
      enCours = null;
    });
    return enCours;
  }

  // Copie sur cet appareil ce qui n'est pas encore enregistré ; false si c'est impossible.
  function garderBrouillons(): boolean {
    return [...new Set([...modifiees, ...envoyees])].every((cle) => {
      const scene = trouver(cle);
      if (!scene) return true;
      const { titre, contenu } = scene;
      return brouillonScene.set(cleBrouillon(scene), { titre, contenu, base: versionDe(scene) });
    });
  }

  function recupererBrouillon(scene: SceneEcriture) {
    const brouillon = brouillonScene.get(scene.id);
    if (!brouillon) return;
    const { titre, contenu, base } = brouillon;
    if (titre === scene.titre && contenu === scene.contenu) {
      brouillonScene.clear(scene.id);
      return;
    }
    const restaurer = () => {
      modifier(scene.cle, { titre, contenu });
      revision.value++;
    };
    if (base === versionDe(scene)) {
      restaurer();
      toast.info(`Texte non enregistré récupéré dans « ${titre || TITRE_PAR_DEFAUT} »`);
      return;
    }
    // La scène a changé sur le serveur depuis : on laisse l'utilisateur choisir.
    toast.warning(`« ${scene.titre} » a un brouillon non enregistré sur cet appareil`, {
      id: `brouillon-${scene.id}`,
      description: 'La scène a été modifiée depuis. Le restaurer remplacera le texte actuel.',
      duration: Infinity,
      closeButton: true,
      action: { label: 'Restaurer', onClick: restaurer },
    });
  }

  // Ajoute une page blanche, sans chapitre, ou réutilise celle qui n'est pas encore créée.
  function pageBlanche(): SceneEcriture {
    const existante = scenes.value.find((s) => s.locale);
    if (existante) return existante;
    const scene: SceneEcriture = {
      id: '',
      cle: `nouvelle-${prochaineCle++}`,
      locale: true,
      idChapitre: null,
      idStatut: PLACEHOLDER_SCENE_STATUS_ID,
      titre: '',
      resume: null,
      contenu: '',
      ordre: 0,
      nbMots: 0,
      dateCreation: '',
      dateModification: null,
    };
    scenes.value.unshift(scene);
    return scene;
  }

  // Restaure une page blanche qui n'a pas pu être créée, sauf si elle l'a été malgré tout
  // (réponse du backend perdue, par exemple).
  function recupererPageBlanche() {
    const cle = `nouvelle-${userId}`;
    const brouillon = brouillonScene.get(cle);
    if (!brouillon) return;
    const { titre, contenu } = brouillon;
    const dejaCreee = scenes.value.some(
      (s) => s.contenu === contenu && s.titre === (titre.trim() || TITRE_PAR_DEFAUT),
    );
    if (dejaCreee) {
      brouillonScene.clear(cle);
      return;
    }
    modifier(pageBlanche().cle, { titre, contenu });
    toast.info('Texte non enregistré récupéré');
  }

  // chapitreId null = scènes libres. Rejette si le chapitre est introuvable.
  // `estActuel` ignore une réponse arrivée trop tard.
  async function charger(chapitreId: string | null, estActuel: () => boolean) {
    const loaded = chapitreId
      ? await useGetScenesByChapitreId(chapitreId)
      : await useGetScenesLibres();
    if (!estActuel()) return;
    modifiees.clear();
    echec.value = false;
    chapitreCharge.value = chapitreId;
    scenes.value = loaded.map(depuisBackend);
    [...scenes.value].forEach(recupererBrouillon);
    if (!chapitreId) recupererPageBlanche();
  }

  async function creer(chapitreId: string): Promise<SceneEcriture> {
    const ordre = Math.max(0, ...scenes.value.map((s) => s.ordre)) + 1;
    const created = await useCreateScene({
      idChapitre: chapitreId,
      idStatut: PLACEHOLDER_SCENE_STATUS_ID,
      titre: `Scène ${scenes.value.length + 1}`,
      resume: null,
      contenu: '',
      ordre,
    });
    const scene = depuisBackend(created);
    scenes.value.push(scene);
    return scene;
  }

  async function supprimer(id: string) {
    await enCours;
    await useDeleteScene(id);
    scenes.value = scenes.value.filter((s) => s.id !== id);
    for (const cle of modifiees) if (!trouver(cle)) modifiees.delete(cle);
    brouillonScene.clear(id);
  }

  // Ajoute une scène libre à la fin d'un chapitre. Rejette en cas d'échec : elle reste libre.
  async function rattacher(cle: string, chapitreId: string) {
    const scene = trouver(cle);
    if (!scene) return;
    const autres = await useGetScenesByChapitreId(chapitreId);
    const { idChapitre, ordre } = scene;
    modifier(cle, {
      idChapitre: chapitreId,
      ordre: Math.max(0, ...autres.map((s) => s.ordre)) + 1,
    });
    if (await enregistrer()) return;
    modifier(cle, { idChapitre, ordre });
    throw new Error('Scène non rattachée');
  }

  // Monte (-1) ou descend (+1) une scène, puis renumérote celles dont la position change.
  function deplacer(id: string, delta: -1 | 1) {
    const from = scenes.value.findIndex((s) => s.id === id);
    const to = from + delta;
    if (from < 0 || to < 0 || to >= scenes.value.length) return;
    const next = [...scenes.value];
    next.splice(to, 0, ...next.splice(from, 1));
    scenes.value = next;
    next.forEach((s, i) => {
      if (s.ordre !== i + 1) modifier(s.cle, { ordre: i + 1 });
    });
  }

  useEventListener(window, 'online', () => void enregistrer());
  // Pas d'envoi pendant la fermeture : une création dont la réponse est perdue ferait un doublon.
  let fermeture = false;
  useEventListener(document, 'visibilitychange', () => {
    if (document.visibilityState === 'hidden' && !fermeture) void enregistrer();
  });
  // Fermeture de l'onglet : le brouillon suffit ; on ne prévient que s'il n'a pas pu être écrit.
  useEventListener(window, 'beforeunload', (event: BeforeUnloadEvent) => {
    fermeture = true;
    // Si la page reste finalement ouverte (fermeture annulée), on reprend normalement.
    setTimeout(() => (fermeture = false), 1000);
    if (!garderBrouillons()) event.preventDefault();
  });

  return {
    scenes,
    revision,
    etat,
    charger,
    pageBlanche,
    modifier,
    enregistrer,
    garderBrouillons,
    creer,
    supprimer,
    rattacher,
    deplacer,
  };
}
