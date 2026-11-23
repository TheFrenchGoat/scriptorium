// src/main/store.ts
// Stockage persistant (remplace l'ancien localStorage) : les données sont
// écrites dans un vrai fichier JSON sur disque (dossier userData de l'appli),
// avec des valeurs par défaut sûres. Le schéma est typé une bonne fois pour
// toutes ici, donc `store.get('projects')` renvoie un ProjectsMap et non `any`.

import Store from 'electron-store';
import path from 'node:path';
import { app } from 'electron';
import type {
  EditorPrefs,
  GrammarPrefs,
  LanguageCode,
  ProjectsMap,
  ThemeName,
  UiState,
  WritingStats
} from '../shared/types';

export interface StoreSchema {
  projects: ProjectsMap;
  uiState: UiState;
  theme: ThemeName;
  currentProject: string | null;
  language: LanguageCode;

  /**
   * Préférences de l'éditeur et de l'interface.
   *
   * Elles contiennent également les échelles utilisées pour noter la
   * concentration et l'énergie à la fin d'une session d'écriture.
   */
  editorPrefs: EditorPrefs;

  /**
   * Ancien historique du nombre de mots écrits, par projet et par jour.
   *
   * Il reste conservé pour assurer la compatibilité avec les données des
   * versions précédentes. Les nouvelles sessions détaillées sont stockées
   * directement dans ProjectData.writingSessions.
   */
  writingStats: WritingStats;

  /**
   * Correcteur de grammaire hors ligne.
   *
   * `languageToolPath` pointe vers le dossier choisi par l'utilisateur ou
   * installé automatiquement.
   *
   * `picky` active la correction exigeante (remarques de style). Une valeur
   * absente, comme dans les préférences enregistrées par les versions
   * précédentes, est considérée comme `true`.
   */
  grammarPrefs: GrammarPrefs;

  /**
   * Correcteur orthographique natif Chromium.
   *
   * webPreferences.spellcheck reste à true ; cette préférence active ou
   * désactive réellement le correcteur via
   * session.setSpellCheckerEnabled(), sans redémarrage.
   */
  nativeSpellcheckEnabled: boolean;

  /**
   * Rangement des projets (version 1.5.4) : vrai quand les projets de
   * config.json ont été transférés dans le dossier projets, un fichier
   * par projet (voir project-files.ts). config.json ne garde alors que les
   * réglages.
   */
  projectFilesMigrated: boolean;

  /** Ordre des projets rangés dans le dossier projets. */
  projectOrder: string[];
}

// Tests automatiques (Playwright) : la variable SCRIPTORIUM_USER_DATA place
// toutes les donnees (projets, reglages, sauvegardes, stockage de l'interface)
// dans un dossier temporaire. Ignoree dans la version installee : aucun effet
// pour l'utilisateur. Doit s'executer avant la creation du store ci-dessous.
const TEST_USER_DATA = process.env.SCRIPTORIUM_USER_DATA;
if (TEST_USER_DATA && !app.isPackaged && path.isAbsolute(TEST_USER_DATA)) {
  app.setPath('userData', TEST_USER_DATA);
}

export const store = new Store<StoreSchema>({
  defaults: {
    projects: {},
    uiState: {},
    theme: 'dark',
    currentProject: null,
    language: 'fr',

    editorPrefs: {
      width: 800,
      fontFamily: "'Roboto', sans-serif",
      lineHeight: 1.6,

      uiFontSize: 14,
      uiFontFamily: "'Roboto', sans-serif",

      timerSoundEnabled: true,
      timerVolume: 0.5,
      timerSoundId: 'chime',

      marginLeft: 80,
      marginRight: 80,
      firstLineIndent: 0,

      /**
       * Échelles par défaut utilisées dans le formulaire de ressenti affiché
       * à la fin d'une session.
       *
       * L'utilisateur pourra choisir 5, 10 ou 20 dans les paramètres.
       */
      sessionConcentrationScale: 10,
      sessionEnergyScale: 10
    },

    /**
     * Format historique conservé pour les statistiques quotidiennes
     * existantes.
     */
    writingStats: {
      projects: {}
    },

    grammarPrefs: {
      enabled: false,
      languageToolPath: null,
      port: 8081,

      /**
       * Correction exigeante activée par défaut.
       */
      picky: true
    },

    nativeSpellcheckEnabled: true,

    /** Rangement des projets en fichiers (version 1.5.4), voir project-files.ts. */
    projectFilesMigrated: false,
    projectOrder: []
  }
});
