// src/renderer/i18n/dict.ts
// Dictionnaire de traduction. Le français fait autorité : `TranslationKey`
// est dérivé de ses clés. Le dictionnaire anglais doit donc obligatoirement
// contenir exactement les mêmes entrées.

export const fr = {
  // -------------------------------------------------------------------------
  // COMMUN
  // -------------------------------------------------------------------------

  cancel: 'Annuler',
  create: 'Créer',
  rename: 'Renommer',
  close: 'Fermer',
  launch: 'Lancer',
  save: 'Enregistrer',
  delete: 'Supprimer',
  edit: 'Modifier',
  confirmModalOk: 'Confirmer',
  confirmModalTitle: 'Confirmer',
  alreadyExists: 'Ce nom existe déjà',
  wbConfirmDeleteMany: 'Supprimer ces {count} éléments ?',
  wbTypeChangeHidden: 'Le type « {type} » n’a pas ces rubriques : {list}. Leur texte ne sera plus affiché, mais il est gardé : il reviendra si vous remettez l’ancien type. Continuer ?',
  nameRequired: 'Le nom est obligatoire',
  renameWbMentionsWarning:
    'Renommer "{oldName}" en "{newName}" remplacera aussi ce nom partout où il apparaît dans le texte de {count} chapitre(s). Continuer ?',
  renameWbMentionsWarningScenes:
    'Renommer "{oldName}" en "{newName}" remplacera aussi ce nom partout où il apparaît dans le texte de {count} scène(s). Continuer ?',

  // -------------------------------------------------------------------------
  // PAGE PROJETS
  // -------------------------------------------------------------------------

  importProject: 'Importer',
  newProject: 'Nouveau Projet',
  noProjects: 'Aucun projet pour le moment. Créez-en un !',
  noProjectsHint:
    'Commencez à écrire votre prochaine histoire dès maintenant.',
  projectCountSubtitle: '{count} projet(s)',
  projectNamePlaceholder: 'Nom du projet',
  renameProjectHint: 'Double-cliquer pour renommer le projet',
  renameProjectModalTitle: 'Renommer le projet',
  newNamePlaceholder: 'Nouveau nom',
  optionRename: 'Renommer',
  optionExport: 'Exporter (.scriptorium)',
  optionDelete: 'Supprimer le projet',
  projectOptionsTitle: 'Personnaliser',
  projectStats: '{chapters} chapitres • {words} mots',
  projectGoalNoDeadline: 'sans échéance',
  projectGoalDueToday: 'échéance aujourd’hui',
  projectGoalDaysRemaining: '{days} j restant(s)',
  projectGoalDaysOverdue: '{days} j de retard',
  confirmDeleteProject:
    'Voulez-vous vraiment supprimer définitivement le projet "{name}" ?',
  exportSuccess: 'Projet exporté avec succès !',
  exportError: "Erreur lors de l'export : ",
  importSuccess: 'Projet "{name}" importé avec succès !',
  defaultProjectName: 'Projet',
  projectTypeNovel: 'Roman',
  projectTypeScreenplay: 'Scénario',
  projectStatsScreenplay: '{scenes} scènes • {words} mots',

  // -------------------------------------------------------------------------
  // EN-TÊTE ÉDITEUR
  // -------------------------------------------------------------------------

  exportMenuBtn: 'Exporter ▾',
  exportTxtItem: 'Texte (.txt)',
  exportMdItem: 'Markdown (.md)',
  exportPdfItem: 'PDF (.pdf)',
  exportDocxItem: 'Word (.docx)',
  exportOdtItem: 'OpenDocument (.odt)',
  exportProjectItem: 'Projet complet (.scriptorium)',
  backToProjects: 'Retour aux projets',

  // -------------------------------------------------------------------------
  // MINUTEUR ET SESSIONS
  // -------------------------------------------------------------------------


  sessionBtn: 'Session',
  sessionBtnTitle: 'Session d’écriture et statistiques',
  sessionBtnRunning: '⏱ {time} · {words}',
  sessionBtnPaused: '⏸ {time} · {words}',
  sessionPanelTitle: 'Session d’écriture',
  sessionPanelIdle: 'Aucune session en cours',
  sessionStateRunning: 'En cours',
  sessionStatePaused: 'En pause',
  sessionStateTimeUp: 'Temps écoulé',
  sessionTimerLabel: 'Minuteur (facultatif)',
  sessionTimerNone: 'Aucun',
  sessionRemainingLabel: 'Restant',
  sessionStartBtn: 'Démarrer',
  sessionPauseBtn: 'Pause',
  sessionResumeBtn: 'Reprendre',
  sessionFinishBtn: 'Terminer',
  sessionContinueBtn: 'Continuer',
  sessionSaveFeedback: 'Enregistrer la session',
  sessionDurationLabel: 'Durée',
  sessionWordsLabel: 'Mots écrits',
  sessionNoDocument: 'Aucun chapitre ouvert',
  sessionConcentrationLabel: 'Concentration',
  sessionEnergyLabel: 'Énergie',
  sessionNoteLabel: 'Note personnelle',
  sessionNotePlaceholder:
    'Comment s’est passée cette session ? Facultatif.',
  sessionMoodVeryGood: 'Très bonne session',
  sessionMoodGood: 'Bonne session',
  sessionMoodNeutral: 'Session normale',
  sessionMoodDifficult: 'Session difficile',
  sessionMoodVeryDifficult: 'Très mauvaise session',

  // -------------------------------------------------------------------------
  // THÈMES ET PARAMÈTRES
  // -------------------------------------------------------------------------

  themeDark: 'Sombre',
  themeLight: 'Clair',
  themeSepia: 'Sépia',
  themeMidnight: 'Nuit bleutée',
  themeForest: 'Forêt',
  themeContrast: 'Contraste élevé',
  themeRose: 'Rosé',
  themeLavender: 'Lavande',
  themeOcean: 'Océan',
  themeChristmas: 'Noël',
  christmasSnowLabel: 'Neige',
  christmasSnowTitle: 'Neige légère qui tombe (thème Noël)',
  christmasAnnounceTitle: 'Nouveau : le thème Noël',
  christmasAnnounceText: 'Un thème de fête est disponible : vert sapin, rouge et doré sur une page crème, avec une neige légère en option. Vous pouvez le choisir à tout moment dans les Paramètres.',
  christmasAnnounceTry: 'Essayer le thème',

  timerSoundChime: 'Carillon',
  timerSoundBell: 'Cloche',
  timerSoundSoft: 'Douce',
  timerSoundAlarm: 'Alarme',

  langFr: 'Français',
  langEn: 'English',

  settingsToggle: 'Paramètres',
  themeSubmenuLabel: 'Thème',
  langSubmenuLabel: 'Langue',
  settingsModalTitle: 'Paramètres',
  settingsSectionAppearance: 'Apparence',
  settingsSectionWriting: 'Écriture',
  settingsSectionCorrection: 'Correction',
  settingsSectionUpdates: 'Mises à jour',
  settingsSectionBackups: 'Sauvegardes',
  settingsSectionHelp: 'Aide',
  settingsSectionCredits: 'Cr\u00e9dits',
  updateInstalledVersion: 'Version installée :',
  updateChecking: 'Vérification en cours…',
  updateCheckError: 'Impossible de vérifier les mises à jour.',
  updateStatusUpToDate: 'Vous utilisez la dernière version.',
  updateStatusAvailable: 'La version {version} est disponible.',
  updateStatusDownloading: 'Téléchargement en cours… {percent} %',
  updateStatusDownloaded: 'La version {version} est téléchargée : elle sera installée au redémarrage.',
  updateDownloadFailed: 'Le téléchargement de la mise à jour a échoué.',
  updateDownloadErrorMessage: 'Le téléchargement de la mise à jour a échoué : {error}',
  updateDownloadingToast: 'Téléchargement de la mise à jour… {percent} %',
  updateRetryBtn: 'Réessayer',
  settingsSectionTimer: 'Minuteur',
  settingsSectionSessionsTimer: 'Sessions et minuteur',
  statsHeaderBtn: 'Statistiques',
    readingBtn: 'Lecture',
    readingBtnHint: 'Relire le roman comme un livre, en plein écran',
    readingScriptHint: 'Relire le scénario page par page, en plein écran',
  showMusicPlayerLabel: 'Afficher le lecteur de musique (barre du bas)',
  planBtnNovel: 'Plan du livre',
  planBtnScenes: 'Plan des scènes',
  exportGroupQuick: 'Export rapide',
  exportGroupBackup: 'Copie de secours',
  settingsSectionSessions: 'Sessions d’écriture',

  timerSoundEnabledLabel:
    'Son de fin de minuteur',
  timerSoundChoiceLabel: 'Sonnerie',
  timerVolumeLabel: 'Volume',
  timerVolumeTestBtn: 'Tester',

  sessionScaleDescription:
    'Choisissez l’échelle utilisée pour noter votre concentration et votre énergie à la fin d’une session.',
  sessionConcentrationScaleLabel:
    'Échelle de concentration',
  sessionEnergyScaleLabel:
    'Échelle d’énergie',

  // -------------------------------------------------------------------------
  // AIDE
  // -------------------------------------------------------------------------

  helpModalTitle: 'Raccourcis clavier',
  shortcutSave: 'Enregistrer',
  shortcutUndo: 'Annuler',
  shortcutRedo: 'Rétablir',
  shortcutBold: 'Gras',
  shortcutItalic: 'Italique',
  shortcutUnderline: 'Souligné',
  shortcutZoom: 'Zoom de la page',
  shortcutWbOpen:
    'Ouvrir une fiche World Building',
  shortcutAlign:
    'Aligner (gauche/centre/droite/justifié)',
  shortcutAccents:
    'Accents (façon Word) : `/\'/^/¨ + voyelle, , + c',
  shortcutReplace: 'Rechercher / Remplacer',
  shortcutGlobalSearch: 'Recherche globale',
  shortcutSwitchTab:
    'Onglet suivant / précédent',
  shortcutZoomKeys:
    'Zoom avant / arrière / réinitialiser',
  shortcutCloseTab: "Fermer l'onglet actif",
  shortcutMiddleClose: 'Fermer un onglet',
  shortcutNavigate: 'Naviguer sans souris',
  shortcutActivate:
    'Activer un élément survolé au clavier',
  shortcutCloseModal: 'Fermer une fenêtre',

  // -------------------------------------------------------------------------
  // BARRE D’OUTILS
  // -------------------------------------------------------------------------

  undoTitle: 'Annuler (Ctrl+Z)',
  redoTitle: 'Rétablir (Ctrl+Y)',
  boldTitle: 'Gras',
  italicTitle: 'Italique',
  underlineTitle: 'Souligné',
  superscriptTitle: 'Exposant',
  sizeDropdown: 'Taille ▾',
  specialCharsBtn: 'Caractères ▾',
  specialCharsBtnTitle:
    'Insérer un caractère spécial (accents majuscules, guillemets français...)',
  alignLeftTitle: 'Aligner à gauche',
  alignCenterTitle: 'Centrer',
  alignRightTitle: 'Aligner à droite',
  alignJustifyTitle: 'Justifier',
  globalSearchBtnTitle:
    'Rechercher dans tout le projet',
  replaceBtnTitle:
    'Rechercher / Remplacer dans le chapitre actuel',
  editorPlaceholder: 'Écrivez votre histoire...',

  // -------------------------------------------------------------------------
  // SIDEBAR
  // -------------------------------------------------------------------------

  chaptersHeader: 'Chapitres',
  newChapterTitle: 'Nouveau chapitre',
  worldBuildingHeader: 'World Building',
  addWBTitle: 'Ajouter élément',
  renameItemTitle: 'Renommer',
  deleteItemTitle: 'Supprimer',
  closeTabTitle: 'Fermer',
  ariaChapter: 'Chapitre',
  ariaSheet: 'Fiche',
  ariaTab: 'Onglet {name}',


  wbLabel_character: 'Personnage',
  wbLabel_place: 'Lieu',
  wbLabel_object: 'Objet',
  wbLabel_animal: 'Animal',
  wbLabel_other: 'Autre',

  wbNewCustomTypeBtn: 'Nouveau type…',
  customTypeModalTitle:
    'Nouveau type de fiche',
  customTypeNameLabel: 'Nom du type',
  customTypeNamePlaceholder:
    'ex : Faction, Créature, Artefact…',
  customTypeIconLabel: 'Icône',
  customTypeColorLabel: 'Couleur par défaut',
  customTypeFieldsLabel:
    'Champs de la fiche',
  customTypeAddFieldBtn:
    'Ajouter un champ',
  customTypeFieldLabelPlaceholder:
    'Nom du champ',
  customTypeFieldTypeText: 'Ligne simple',
  customTypeFieldTypeTextarea: 'Texte long',
  customTypeFieldTypeNumber: 'Nombre',
  customTypeFieldTypeSelect: 'Liste de choix',
  customTypeFieldTypeReference:
    'Référence à une fiche',
  customTypeRemoveFieldTitle:
    'Retirer ce champ',
  customTypeDefaultFieldLabel: 'Description',
  customTypeNameRequired:
    'Donnez un nom à ce type de fiche.',
  customTypeFieldsRequired:
    'Ajoutez au moins un champ avec un nom.',
  customTypeFieldsHint:
    'Chaque champ est une information de la fiche (comme "Prénom" ou "Âge" pour un Personnage). Ajoutez-en autant que nécessaire ; le bouton en croix retire un champ que vous ne voulez plus.',
  customTypeDuplicateField:
    'Le champ "{label}" est utilisé plusieurs fois : donnez un nom différent à chacun.',
  customTypeEditTitle: 'Modifier ce type',
  customTypeDeleteTitle: 'Supprimer ce type',
  customTypeEditModalTitle:
    'Modifier le type de fiche',
  customTypeDeleteBlocked:
    'Impossible de supprimer "{label}" : {count} fiche(s) utilisent encore ce type. Supprimez-les ou changez leur type d\'abord.',
  customTypeConfirmDelete:
    'Supprimer définitivement le type "{label}" ? Cette action est irréversible.',
  customTypeOptionsLabel:
    'Choix proposés (un par ligne)',
  customTypeOptionsPlaceholder:
    'ex :\nAllié\nNeutre\nEnnemi',
  customTypeOptionsRequired:
    'La liste de choix "{label}" doit proposer au moins un choix.',
  customTypeReferenceLabel: 'Fiches proposées',
  customTypeReferenceAll: 'Toutes les fiches',
  customTypeFieldTypeDate: "Date",
  customTypeFieldTypeCheckbox: "Case " + String.fromCharCode(224) + " cocher",
  customTypeFieldTypeReferences: "Plusieurs fiches",
  wbFieldSearchPh: "Rechercher" + String.fromCharCode(8230),
  wbFieldNoMatch: "Aucun r" + String.fromCharCode(233) + "sultat",
  wbFieldYes: "Oui",
  wbFieldNo: "Non",
  wbFieldRefsAdd: "Ajouter une fiche" + String.fromCharCode(8230),
  wbFieldRefsRemove: "Retirer cette fiche",
  wbFieldRefsNone: "Aucune fiche pour le moment.",
  wbFieldRawValue: "Valeur actuelle : {value}",

  wbIconInputTitle:
    'Icône de la fiche (change dans la sidebar et les onglets)',
  wbIconCustomPlaceholder: 'Autre…',
  wbIconCustomApply: 'OK',
  wbIconPhotoChoose: 'Choisir une photo…',
  wbIconPhotoRemove: 'Retirer la photo',
  wbColorLabel:
    'Couleur de surlignage dans le texte',
  wbMentionedInLabel: 'Mentionné dans',
  wbMentionedInNone:
    'Pas encore mentionné dans un chapitre.',
  wbMentionedInNoneScenes:
    'Pas encore mentionné dans une scène.',
  wbMentionsStatTotal: "mention(s)",
  wbMentionsStatFirst: "Premi" + String.fromCharCode(232) + "re apparition",
  wbMentionsStatLast: "Derni" + String.fromCharCode(232) + "re apparition",
  wbMentionsCountTitle: 'Nombre de mentions dans ce chapitre ou cette scène',
  wbMentionsGoTitle: 'Ouvrir le chapitre à la première mention',
  wbReadModeTitle:
    'Basculer en mode lecture (fige la fiche contre les modifications accidentelles)',
  wbReadModeLabel: 'Mode lecture',
  wbSheetFold: "Replier la section",
  wbSheetUnfold: "D" + String.fromCharCode(233) + "plier la section",
  wbSheetFieldsLabel: "Champs",
  wbPortraitLabel: "Portrait",
  wbPortraitNone: "Aucun portrait pour le moment.",
  wbPortraitChoose: "Choisir un portrait" + String.fromCharCode(8230),
  wbPortraitChange: "Changer le portrait" + String.fromCharCode(8230),
  wbPortraitRemove: "Retirer le portrait",
  wbPortraitError: "Image illisible : choisissez un fichier PNG, JPEG, WebP ou GIF.",
  wbHistItemPortrait: "portrait modifi" + String.fromCharCode(233),

  wbAliasesLabel: 'Alias',
  wbAliasesPlaceholder:
    'ex : Jeannot, le Vieux Jean',
  wbAliasesHint:
    'Autres noms sous lesquels cette fiche apparaît dans le texte, séparés par des virgules. Ils sont surlignés comme le nom.',
  wbTagsLabel: String.fromCharCode(201) + 'tiquettes',
  wbTagsPlaceholder: 'Ajouter une ' + String.fromCharCode(233) + 'tiquette (Entr' + String.fromCharCode(233) + 'e)' + String.fromCharCode(8230),
  wbTagRemove: 'Retirer l' + String.fromCharCode(8217) + String.fromCharCode(233) + 'tiquette : {tag}',
  wbCardsTagLabel: String.fromCharCode(201) + 'tiquette',
  wbCardsTagAll: 'Toutes les ' + String.fromCharCode(233) + 'tiquettes',
  wbDuplicateTitle: "Dupliquer la fiche",
  wbCopyName: "{name} (copie)",
    exportBibleTagsTitle: String.fromCharCode(201) + "tiquettes",
    exportBibleStatesTitle: "\u00c9volution",
  wbHistItemTags: String.fromCharCode(233) + 'tiquettes modifi' + String.fromCharCode(233) + 'es',
  wbSheetRelLabel: 'Relations',
  wbSheetRelNone: 'Aucune relation pour le moment.',
  wbSheetRelAdd: 'Ajouter',
  wbSheetRelRemove: 'Retirer cette relation',
  wbSheetRelOpen: "Ajouter une relation",
  wbSearchSelectFilter: "Rechercher" + String.fromCharCode(8230),
  wbSearchSelectNone: "Aucun r" + String.fromCharCode(233) + "sultat",
  wbAliasConflict:
    'L’alias "{alias}" est déjà utilisé par la fiche "{name}". Choisissez-en un autre.',

  wbSelectEmpty: '—',
  wbSelectRemovedOption:
    '{value} (choix retiré)',
  wbReferenceNone: '— Aucune —',
  wbReferenceMissing: 'Fiche introuvable',
  wbReferenceOpenTitle:
    'Ouvrir la fiche liée (Ctrl+clic : dans un onglet)',

  // -------------------------------------------------------------------------
  // CHAMPS WORLD BUILDING
  // -------------------------------------------------------------------------

  wbField_firstname: 'Prénom',
  wbField_lastname: 'Nom',
  wbField_age: 'Âge',
  wbField_home: 'Habitation',
  wbField_family: 'Famille',
  wbField_physical: 'Apparence générale',
  wbField_moral: 'Moral / Psychologie',
  wbField_background: 'Histoire / Background',
  wbField_notes: 'Notes libres',
  wbField_type: 'Type',
  wbField_location: 'Localisation',
  wbField_description: 'Description',
  wbField_atmosphere: 'Atmosphère / Ambiance',
  wbField_history: 'Histoire',
  wbField_inhabitants: 'Habitants / Faune',
  wbField_owner: 'Propriétaire',
  wbField_power: 'Pouvoir / Utilité',

  // -------------------------------------------------------------------------
  // PANNEAU DES FICHES
  // -------------------------------------------------------------------------

    wbNameTaken: "Une fiche porte d\u00e9j\u00e0 ce nom.",
    wbNameEmpty: "Donnez un nom \u00e0 la fiche.",
    wbFolderNew: "Nouveau dossier",
  wbFolderRename: "Renommer le dossier",
  wbFolderDelete: "Supprimer le dossier",
  wbFolderDeleteText: "Les fiches de ce dossier sont gard\u00e9es et reviennent dans la liste.",
  wbFolderName: "Nom du dossier",
wbFolderExists: "Ce nom de dossier existe d\u00e9j\u00e0.",
  wbFolderMove: "Ranger dans un dossier",
  wbFolderNone: "Aucun dossier",
  wbHistFolderCreate: "Cr\u00e9ation d\u2019un dossier",
  wbHistFolderRename: "Renommage d\u2019un dossier",
  wbHistFolderDelete: "Suppression d\u2019un dossier",
  wbHistFolderMove: "Rangement d\u2019une fiche",
  wbPanelTitle: 'Fiches',
  wbPanelEmpty:
    'Cliquez sur un nom surligné dans le texte pour afficher sa fiche ici. Ctrl+clic l’ouvre dans un onglet.',
  wbPanelOpenInTab: 'Ouvrir en onglet',
  wbSheetTabProfile: "Profil",
  wbSheetTabHistory: "Au fil de l\u2019histoire",
  wbSheetTabRelations: "Relations",
wbSheetTabAll: "Tout",
  wbField_birthdate: "Date de naissance",
  wbField_deathdate: "Date de d" + String.fromCharCode(233) + "c" + String.fromCharCode(232) + "s",
  wbField_founded: "Date de fondation",
  wbField_created: "Date de cr" + String.fromCharCode(233) + "ation",
  wbPanelBackToList: 'Toutes les fiches',
  wbPanelSearchPlaceholder:
    'Rechercher une fiche (nom ou alias)…',
  wbPanelFilterAll: 'Tous les types',
  wbPanelNoResults:
    'Aucune fiche ne correspond à la recherche.',
  wbPanelNoSheets:
    'Aucune fiche pour le moment.',

  // -------------------------------------------------------------------------
  // VUE EN CARTES
  // -------------------------------------------------------------------------

  wbCardsTitle: 'Toutes les fiches',
  wbCardsSearchPlaceholder:
    'Rechercher (nom, alias ou contenu des fiches)…',
  wbCardsFilterAll: 'Tous les types',
  wbCardsFilterLabel: 'Type',
  wbCardsSortLabel: 'Trier par',
  wbCardsSortName: 'Nom',
  wbCardsSortType: 'Type',
  wbCardsSortDate: 'Date',
  wbCardsSortReverseTitle: 'Inverser l’ordre',
  wbCardsGroupByType: 'Grouper par type',
  wbCardsSizeLabel: 'Taille des cartes',
  wbCardsSizeSmall: 'Petites',
  wbCardsSizeMedium: 'Moyennes',
  wbCardsSizeLarge: 'Grandes',
  wbCardsCount: '{count} fiche(s)',
  wbCardsCountFiltered: '{shown} sur {total} fiche(s)',
  wbCardsEmpty:
    'Aucune fiche pour le moment. Créez-en une avec le bouton + de la section World Building.',
  wbCardsNoResults:
    'Aucune fiche ne correspond à la recherche ou au filtre.',
  wbCardsResetFilters: 'Effacer la recherche et les filtres',
  wbCardsFilled: '{filled}/{total} champs',
  wbCardsFilledTitle:
    'Nombre de champs remplis dans cette fiche',
  wbCardsNoContent: 'Fiche encore vide.',
  wbCardsCardTitle:
    'Clic : ouvrir à gauche • Ctrl+clic : ouvrir dans un onglet',
  wbCardsGroupCount: '{count} fiche(s)',

  // -------------------------------------------------------------------------
  // VUE RELATIONS
  // -------------------------------------------------------------------------

  wbRelTitle: 'Relations',
  wbRelTabGraph: 'Graphe',
  wbRelTabTree: 'Arbre généalogique',
  wbRelAdd: 'Relation',
  wbRelAddTitle: 'Créer une relation entre deux fiches',
  wbRelModalAddTitle: 'Nouvelle relation',
  wbRelModalEditTitle: 'Modifier la relation',
  wbRelSourceLabel: 'Fiche de départ',
  wbRelTypeLabel: 'Type de relation',
  wbRelTargetLabel: 'Fiche liée',
  wbRelNoteLabel: 'Note (facultative)',
  wbRelNotePlaceholder:
    'ex : se sont rencontrés pendant la guerre',
  wbRelSwap: 'Inverser',
  wbRelSwapTitle:
    'Échanger la fiche de départ et la fiche liée',
  wbRelPreview: '« {source} » → {label} → « {target} »',
  wbRelSelectItem: '— Choisir une fiche —',
  wbRelSelectRequired:
    'Choisissez les deux fiches à relier.',
  wbRelSameItem:
    'Une fiche ne peut pas être reliée à elle-même.',
  wbRelDuplicate:
    'Cette relation existe déjà entre ces deux fiches.',
  wbRelEdit: 'Modifier',
  wbRelDelete: 'Supprimer',
  wbRelConfirmDelete:
    'Supprimer la relation entre "{source}" et "{target}" ?',
  wbRelEmpty:
    'Aucune relation pour le moment. Cliquez sur « + Relation » pour relier deux fiches.',
  wbRelNoSheets:
    'Il faut au moins deux fiches pour créer une relation.',
  wbRelNoMatch:
    'Aucune relation ne correspond aux filtres.',
  wbRelFilterTypeLabel: 'Fiches',
  wbRelFilterKindLabel: 'Relations',
  wbRelFilterAll: 'Toutes',
  wbRelShowIsolated:
    'Afficher les fiches sans relation',
  wbRelResetLayout: 'Réorganiser',
  wbRelResetLayoutTitle:
    'Recalculer la disposition (oublie les positions déplacées à la main)',
  wbRelZoomIn: 'Zoom avant',
  wbRelZoomOut: 'Zoom arrière',
  wbRelFit: 'Tout afficher',
  wbRelGraphHint:
    'Clic : ouvrir la fiche • Ctrl+clic : onglet • Clic droit sur un lien : modifier • Molette : zoom • Glisser le fond : se déplacer',
  wbRelTreeRootLabel: 'Personne de départ',
  wbRelTreeEmpty:
    'Choisissez une personne pour afficher son arbre.',
  wbRelTreeNoFamily:
    'Aucun lien familial (parent, conjoint, frère ou sœur) pour le moment.',
  wbRelTreeHint:
    'Clic : ouvrir la fiche • Double-clic : centrer l’arbre sur cette personne',
  wbRelCount: '{count} relation(s)',
  wbRelEdgeTitle:
    'Clic droit : modifier ou supprimer',

  // -------------------------------------------------------------------------
  // ESPACE ATELIER
  // -------------------------------------------------------------------------

  wbWsBtn: 'Atelier',
  wbWsBtnTitle:
    'Ouvrir l’atelier World Building (cartes, relations, frise)',
  wbWsTitle: 'Atelier',
  wbWsClose: 'Fermer l’atelier (Échap)',
  wbWsTabsLabel: 'Vues de l’atelier',
  wbWsTabCards: "Fiches",
  wbWsTabRelations: 'Relations',
  wbWsTabTimeline: 'Frise',
  wbWsTabMap: "Carte",
  wbWsTabPlan: 'Plan',
  wbHistMapImage: "Image de la carte",
  wbTlAdd: 'Nouvel événement',
  wbTlEmpty: 'Aucun événement pour l’instant. Créez le premier pour commencer la frise.',
  wbTlFilterLabel: 'Filtrer par fiche',
  wbTlFilterAll: 'Toutes les fiches',
  wbTlNoMatch: 'Aucun événement pour cette fiche.',
  wbTlUntitled: 'Événement sans titre',
  wbTlNoDate: 'Date non précisée',
  wbTlEdit: 'Modifier',
  wbTlDelete: 'Supprimer',
  wbTlDeleteConfirm: 'Supprimer cet événement ? Cette action est définitive.',
  wbTlMoveEarlier: 'Placer plus tôt',
  wbTlMoveLater: 'Placer plus tard',
  wbTlModalNew: 'Nouvel événement',
  wbTlModalEdit: 'Modifier l’événement',
  wbTlFieldTitle: 'Titre',
  wbTlFieldDate: 'Date (texte libre)',
  wbTlFieldDatePh: 'Ex. : An 342, printemps',
wbTlFieldDescription: 'Description',
  wbTlFieldItems: 'Fiches concernées',
  wbTlFieldItemsSearch: 'Rechercher une fiche…',
  wbTlFieldChapters: 'Chapitres où il est raconté',
  wbTlFieldColor: 'Couleur',
  wbTlColorNone: 'Aucune',
  wbTlSave: 'Enregistrer',
  wbTlCancel: 'Annuler',
  wbTlFieldScenes: "Sc" + String.fromCharCode(232) + "nes o" + String.fromCharCode(249) + " il est racont" + String.fromCharCode(233),
  wbTlItemsNone: "Aucune fiche pour cet " + String.fromCharCode(233) + "v" + String.fromCharCode(233) + "nement.",
  wbTlItemsAdd: "Ajouter une fiche" + String.fromCharCode(8230),
  wbTlNoItemMatch: "Aucune fiche trouv" + String.fromCharCode(233) + "e.",
  wbTlAll: "Tout",
  wbTlNone: "Aucun",
  wbTlChaptersSearch: "Filtrer" + String.fromCharCode(8230),
  wbTlChaptersEmpty: "Aucun r" + String.fromCharCode(233) + "sultat.",
  wbSheetTlLabel: "Frise",
  wbSheetTlNone: "Aucun " + String.fromCharCode(233) + "v" + String.fromCharCode(233) + "nement de la frise pour cette fiche.",
  wbSheetTlOpen: "Ouvrir la frise",
  // Atelier : annuler / rétablir (Ctrl+Z / Ctrl+Y)
  wbHistUndone: 'Annulé : {action}',
  wbHistRedone: 'Rétabli : {action}',
  wbHistNothingUndo: 'Rien à annuler',
  wbHistNothingRedo: 'Rien à rétablir',
  wbHistTlCreate: 'nouvel événement',
  wbHistTlEdit: 'événement modifié',
  wbHistTlDelete: 'événement supprimé',
  wbHistTlMove: 'événement déplacé',
  wbHistRelCreate: 'nouvelle relation',
  wbHistRelEdit: 'relation modifiée',
  wbHistRelDelete: 'relation supprimée',
  wbHistRelMoveNode: 'fiche déplacée',
  wbHistRelLayout: 'réorganisation du graphe',
  wbHistItemCreate: 'fiche créée',
  wbHistItemDelete: 'fiche supprimée',
  wbHistItemRename: 'fiche renommée',
  wbHistItemEdit: 'fiche modifiée',
  wbHistItemIcon: 'icône modifiée',
  wbHistItemColor: 'couleur modifiée',
  wbHistItemAliases: 'alias modifiés',
  wbHistItemReorder: 'fiches réordonnées',
  wbHistCategoryCreate: 'catégorie créée',
  wbHistCategoryEdit: 'catégorie modifiée',
  wbHistCategoryDelete: 'catégorie supprimée',

  // Actions sur les chapitres : message Annuler / Rétablir (Ctrl+Z / Ctrl+Y)
  phUndo: 'Annuler',
  phRedo: 'Rétablir',
  phChapterDeleted: 'Chapitre « {name} » supprimé',
  phChapterCreated: 'Chapitre « {name} » créé',
  phChapterRenamed: 'Chapitre « {previous} » renommé en « {name} »',
  phChaptersReordered: 'Chapitres réordonnés',
  phChapterDeleteUndone: 'Suppression du chapitre « {name} » annulée',
  phChapterCreateUndone: 'Création du chapitre « {name} » annulée',
  phChapterRenameUndone: 'Renommage annulé : le chapitre s’appelle de nouveau « {previous} »',
  phChaptersReorderUndone: 'Réorganisation des chapitres annulée',
  phConfirmUndoCreate: 'Ce chapitre contient du texte. Annuler sa création le supprimera. Continuer ?',
  phConfirmRedo: 'Ce chapitre contient du texte. Rétablir cette action le supprimera. Continuer ?',
  phUndoFailed: 'Impossible d’annuler : {reason} L’historique des chapitres a été vidé.',
  phRedoFailed: 'Impossible de rétablir : {reason} L’historique des chapitres a été vidé.',
  phReasonNotEmpty: 'le chapitre contient du texte.',
  phReasonNameExists: 'un chapitre porte déjà ce nom.',
  phReasonMissing: 'le chapitre est introuvable.',
  phReasonChanged: 'les chapitres ont changé entre-temps.',
  phReasonUnavailable: 'action indisponible dans ce projet.',
  phReasonError: 'une erreur inattendue est survenue.',
  phTypoFixed: 'Typographie corrigée : {count} correction(s) dans {chapters} chapitre(s)',
  phTypoUndone: 'Corrections typographiques annulées dans {chapters} chapitre(s)',
  phTypoFixedScenes: 'Typographie corrigée : {count} correction(s) dans {scenes} scène(s)',
  phTypoUndoneScenes: 'Corrections typographiques annulées dans {scenes} scène(s)',
  phSceneCommentDeleted: 'Commentaire supprim\u00e9',
  phSceneCommentDeleteUndone: 'Suppression du commentaire annul\u00e9e',
  phCommentDeleted: 'Commentaire supprimé (chapitre « {name} »)',
  phCommentDeleteUndone: 'Suppression du commentaire annulée (chapitre « {name} »)',
  typoTab: 'Typographie',
  typoLanguageLabel: 'Langue du texte',
  typoLanguageAuto: 'Auto',
  typoLanguageAutoHint: 'Langue de l’interface',
  typoLanguageFr: 'Français',
  typoLanguageEn: 'Anglais',
  typoSpacingLabel: 'Espaces de ponctuation',
  typoSpacingStandard: 'Insécables',
  typoSpacingStandardHint: 'Espace insécable devant le deux-points et dans les guillemets, espace fine insécable devant ; ! ?',
  typoSpacingThin: 'Fines',
  typoSpacingThinHint: 'Espace fine insécable partout : deux-points, guillemets et ; ! ?',
  typoSpacingQuebec: 'Québec',
  typoSpacingQuebecHint: 'Usage québécois : espace insécable devant le deux-points et dans les guillemets, aucune devant ; ! ?',
  typoDialogueLabel: 'Dialogues',
  typoDialogueAny: 'Libre',
  typoDialogueQuotes: 'Guillemets',
  typoDialogueDash: 'Tirets',
  typoDialogueHint: 'Style attendu pour les dialogues : les écarts sont signalés, jamais corrigés automatiquement',
  typoScopeGroup: 'Portée de l’analyse',
  typoAnalyze: 'Analyser',
  typoCategoriesLabel: 'Règles vérifiées',
  typoCatApostrophes: 'Apostrophes',
  typoCatQuotes: 'Guillemets',
  typoCatPunctuation: 'Ponctuation',
  typoCatSpaces: 'Espaces',
  typoCatEllipsis: 'Points de suspension',
  typoCatDashes: 'Tirets',
  typoCatNumbers: 'Nombres',
  typoCatDigits: 'Chiffres',
  typoCatDialogue: 'Dialogues',
  typoReportOnlyHint: 'Cas à vérifier : signalés, jamais corrigés automatiquement',
  typoHint: 'Choisissez la portée et les règles, puis cliquez sur Analyser.',
  typoNone: 'Aucun problème typographique trouvé.',
  typoSummaryChapter: '{count} cas trouvé(s) dans ce chapitre',
  typoSummaryProject: '{count} cas trouvé(s) dans {chapters} chapitre(s)',
  typoTruncated: '(seuls les {count} premiers sont listés)',
  typoNoChapter: 'Ouvrez un chapitre pour l’analyser, ou choisissez Tout le projet.',
  typoUnavailable: 'La typographie s’applique aux chapitres : elle n’est pas disponible pour un scénario.',
  typoError: 'Une erreur inattendue est survenue.',
  typoCaseChanged: 'Ce passage a changé depuis l’analyse : la liste a été mise à jour.',
  typoGoTo: 'Aller à',
  typoGoToHint: 'Ouvrir le chapitre et sélectionner le passage',
  typoFix: 'Corriger',
  typoIgnore: 'Ignorer',
  typoIgnoreHint: 'Ne plus signaler ce cas',
  typoToCheck: 'À vérifier',
  typoNothing: 'suppression',
  typoSpaceNormal: 'espace',
  typoSpaceNbsp: 'insécable',
  typoSpaceThin: 'fine',
  typoShowMore: 'Afficher plus ({count} restant(s))',
  typoFixAll: 'Tout corriger',
  typoFixAllHint: 'Corrige tous les cas de la portée choisie, sauf ceux à vérifier. Annulable.',
  typoFixedAll: '{count} correction(s) dans {chapters} chapitre(s).',
  typoFixedAllScenes: '{count} correction(s) dans {scenes} scène(s).',
  typoNoScene: 'Ouvrez une scène pour l’analyser, ou choisissez Tout le scénario.',
  typoSummaryScene: '{count} cas trouvé(s) dans cette scène',
  typoSummaryScreenplay: '{count} cas trouvé(s) dans {scenes} scène(s)',
  typoGoToSceneHint: 'Ouvrir la scène et sélectionner le passage',
  typoNothingFixed: 'Rien à corriger automatiquement.',
  typoRestore: 'Restaurer les cas ignorés ({count})',
  typoRestoreConfirm: 'Confirmer la restauration ?',
  typoRestoreHint: 'Les cas ignorés seront de nouveau signalés.',
  typoRestored: '{count} cas ignoré(s) restauré(s).',
  exportFixTypography: 'Corriger la typographie (dans le fichier exporté seulement)',
    dropCaps: 'Lettrine au début des chapitres',
    dropCapStyle: 'Style de lettrine',
    dropCapClassic: 'Classique (3 lignes)',
    dropCapSmall: 'Discrète (2 lignes)',
    dropCapLarge: 'Grande (4 lignes)',
    dropCapBold: 'Grasse',
    dropCapItalic: 'Italique',
    dropCapColor: 'Bordeaux',
    dropCapFramed: 'Encadrée',
    dropCapFilled: 'Blanche sur fond noir',
    dropCapsHint: 'Agrandit la première lettre de chaque chapitre, ici et dans les fichiers exportés. Le texte n’est pas modifié.',
  importPreviewTypo: 'Corriger la typographie du texte importé',
  importPreviewTypoHint: 'Apostrophes, guillemets, espaces, points de suspension : corrigés dans l’aperçu et dans le projet. Les dialogues et les chiffres ne sont jamais modifiés.',
  importPreviewTypoCount: '{count} correction(s) typographique(s) dans les chapitres cochés.',
  typoTypingLabel: 'Pendant la frappe',
  typoTyping: 'Corriger en tapant',
  typoTypingHint: 'Apostrophes, guillemets et points de suspension sont corrigés pendant la frappe, ainsi que les espaces tapées devant : ; ! ? en français. Ctrl+Z juste après remet ce qui a été tapé.',
  sceneSepLabel: 'Séparateurs de scène',
  sceneSepHint: 'Repère les lignes faites uniquement de symboles (***, * * *, #, ~ ~ ~…) et les remplace toutes par le modèle choisi. La mise en forme du paragraphe est conservée ; Ctrl+Z annule.',
  sceneSepStyleLabel: 'Modèle de séparateur',
  sceneSepFind: 'Repérer',
  sceneSepUnify: 'Uniformiser',
  sceneSepNone: 'Aucun séparateur de scène trouvé.',
  sceneSepSummary: '{count} séparateur(s), {variants} forme(s) différente(s).',
  sceneSepUniform: 'Tous les séparateurs ont déjà la forme choisie.',
  sceneSepUnified: '{count} séparateur(s) remplacé(s) dans {chapters} chapitre(s).',
  sceneSepScopeChanged: 'La portée a changé : cliquez de nouveau sur Repérer.',
  phSceneDeleted: 'Scène supprimée : « {name} »',
  phSceneCreated: 'Scène créée : « {name} »',
  phSceneRenamed: 'Scène renommée : « {previous} » devient « {name} »',
  phSceneTitleChanged: 'Titre de travail de la scène modifié',
  phScenesReordered: 'Scènes réordonnées',
  phSceneDeleteUndone: 'Suppression annulée : « {name} » est de retour',
  phSceneCreateUndone: 'Création annulée : « {name} » a été retirée',
  phSceneRenameUndone: 'Renommage annulé : la scène s’appelle de nouveau « {previous} »',
  phSceneTitleUndone: 'Modification du titre de travail annulée',
  phScenesReorderUndone: 'Réorganisation des scènes annulée',
  phSceneConfirmUndoCreate: 'Cette scène a été modifiée depuis sa création. Annuler sa création la supprimera. Continuer ?',
  phSceneConfirmRedo: 'Cette scène a été modifiée. Rétablir cette action la supprimera. Continuer ?',
  phSceneUndoFailed: 'Impossible d’annuler : {reason} L’historique des scènes a été vidé.',
  phSceneRedoFailed: 'Impossible de rétablir : {reason} L’historique des scènes a été vidé.',
  phSceneReasonNotEmpty: 'la scène a été modifiée.',
  phSceneReasonNameExists: 'la scène existe déjà.',
  phSceneReasonMissing: 'la scène est introuvable.',
  phSceneReasonChanged: 'les scènes ont changé entre-temps.',

  // -------------------------------------------------------------------------
  // BARRE DE STATUT
  // -------------------------------------------------------------------------

  loadMusicTitle: 'Charger des musiques',
  noTrack: 'Aucune musique',
  prevTrackTitle: 'Piste précédente',
  playPauseTitle: 'Lecture / Pause',
  nextTrackTitle: 'Piste suivante',

  statsNormal:
    '{words} mots | {chars} car. | Total: {total} m',
  statsSelected:
    '{words} mots sél. | {chars} car. sél. | Total: {total} m',
  statsSheetMode: 'Mode Fiche',

  saveStatusPending:
    '● Modifications non enregistrées',
  saveStatusSavedAt: '✓ Enregistré à {time}',
  saveStatusSaved: '✓ Enregistré',
  saveStatusError: '⚠ Échec de la sauvegarde',
  closeTabUnsavedWarning:
    'La dernière sauvegarde de "{name}" a échoué : fermer cet onglet risque de perdre les modifications non enregistrées. Fermer quand même ?',

  // -------------------------------------------------------------------------
  // MODALES GÉNÉRALES
  // -------------------------------------------------------------------------

  newChapterModalTitle: 'Nouveau Chapitre',
  chapterNamePlaceholder: 'Nom du chapitre',
  newWBModalTitle: 'Nouveau {type}',
  wbNamePlaceholder: "Nom de l'élément",
  renameModalTitle: 'Renommer',

  timer5: '5 minutes',
  timer15: '15 minutes',
  timer25: '25 minutes (Pomodoro)',
  timer60: '1 heure',
  timerCustomLabel:
    'Ou durée personnalisée (minutes)',
  timerCustomPlaceholder: 'ex : 45',

  replaceModalTitle: 'Rechercher / Remplacer',
  findPlaceholder: 'Rechercher...',
  replacePlaceholder: 'Remplacer par...',
  replaceAllBtn: 'Tout remplacer',

  globalSearchModalTitle:
    'Recherche dans tout le projet',
  globalSearchPlaceholder:
    'Rechercher un mot, un nom, une phrase...',
  globalSearchHint:
    'Tapez au moins un caractère pour lancer la recherche.',
  globalSearchNoResults: 'Aucun résultat.',
  occurrences: '{count} occurrence(s)',

  prefWidthLabel: 'Largeur de page',
  prefWidthNarrow:
    'Étroite (confort de lecture)',
  prefWidthNormal: 'Normale',
  prefWidthLarge: 'Large',
  prefWidthXLarge: 'Très large',
  prefFontLabel: 'Police de lecture',
  prefLineHeightLabel: 'Interligne',
  settingsPreviewLabel: 'Aperçu',
  settingsPreviewSample: 'Il était une fois, au bord d’une mer grise, une petite ville où personne ne fermait jamais sa porte. Les soirs d’hiver, on s’y racontait des histoires jusqu’à ce que la dernière bougie s’éteigne.',
  prefLineCompact: 'Compact (1.4)',
  prefLineNormal: 'Normal (1.6)',
  prefLineAiry: 'Aéré (1.8)',
  prefLineVeryAiry: 'Très aéré (2.2)',
  prefUiFontSizeLabel:
    "Taille du texte de l'interface",
  prefUiFontLabel: "Police de l'interface",
  prefUiSizeSmall: 'Petite',
  prefUiSizeNormal: 'Normale',
  prefUiSizeLarge: 'Grande',
  prefUiSizeXLarge: 'Très grande',
  infoModalTitle: 'Information',
  defaultChapterName: 'Chapitre',

  // -------------------------------------------------------------------------
  // STATISTIQUES
  // -------------------------------------------------------------------------

  statsModalTitle:
    "Statistiques et journal d'écriture",

  statsTabOverview: 'Vue d’ensemble',
  statsTabSessions: 'Historique',
  statsTabGoals: 'Objectifs',


  statsWordsUnit: 'mots',

  statsRangeLabel: 'Période',
  statsRangeToday: 'Aujourd’hui',
  statsRangeWeek: 'Cette semaine',
  statsRangeMonth: 'Ce mois',
  statsRangeYear: 'Cette année',
  statsRangeCustom: 'Période personnalisée',
  statsCustomStart: 'Date de début',
  statsCustomEnd: 'Date de fin',

  statsSessionsCount: 'Sessions',
  statsWritingTime: 'Temps d’écriture',
  statsWrittenWords: 'Mots écrits',
  statsAverageSession: 'Moyenne par session',
  statsAverageConcentration:
    'Concentration moyenne',
  statsAverageEnergy: 'Énergie moyenne',

  statsStreakTitle: 'Séries d’écriture',
  statsCurrentStreak: 'Série actuelle',
  statsLongestStreak: 'Meilleure série',
  statsActiveDays: 'Jours actifs',
  statsStreakDays:
    '{count} jour(s) d’écriture consécutif(s)',

  statsWritingCalendar:
    'Calendrier d’écriture',
  statsCalendarWords: 'Mots',
  statsCalendarDuration: 'Durée',
  statsCalendarPreviousMonth:
    'Mois précédent',
  statsCalendarNextMonth: 'Mois suivant',
  statsCalendarToday: 'Aujourd’hui',

  statsActivityByDay: 'Activité par jour',
  statsActivityByHour:
    'Activité selon l’heure',
  statsProductivityByWeekday:
    'Productivité selon le jour',
  statsConcentrationByHour:
    'Concentration selon l’heure',
  statsMoodProductivity:
    'Humeur et productivité',

  statsSessionHistory:
    'Historique des sessions',
  statsSessionProject: 'Projet',
  statsSessionDocument: 'Documents',
  statsSessionDuration: 'Durée',
  statsSessionWords: 'Mots',
  statsSessionConcentration: 'Concentration',
  statsSessionEnergy: 'Énergie',
  statsSessionMood: 'Humeur',
  statsSessionPomodoro: 'Pomodoro',
  statsSessionManual: 'Session libre',
  statsSessionStartedAt: 'Début',
  statsSessionEndedAt: 'Fin',
  statsSessionNote: 'Note',
  statsSessionDetails:
    'Détails de la session',
  statsDeleteSession:
    'Supprimer cette session',
  statsConfirmDeleteSession:
    'Supprimer définitivement cette session de l’historique ?',
  statsNoSessions:
    'Aucune session d’écriture pour cette période.',


  statsNoData:
    "Pas encore de données d'écriture.",

  // -------------------------------------------------------------------------
  // OBJECTIFS DE PROJET
  // -------------------------------------------------------------------------

  goalsTitle: 'Objectifs du projet',
  goalNew: 'Nouvel objectif',
  goalEdit: 'Modifier l’objectif',
  goalName: 'Nom de l’objectif',
  goalNamePlaceholder: 'ex : Premier jet',
  goalDeadline: 'Date limite',
  goalNoDeadline: 'Aucune date limite',
  goalProgressMode:
    'Calcul de la progression',
  goalModeWords: 'Nombre de mots',
  goalModeManual: 'Progression manuelle',
  goalModeTime: "Temps d\u2019\u00e9criture",
  goalTargetHours: "Nombre d\u2019heures \u00e0 atteindre",
  goalTargetHoursPlaceholder: "ex : 20",
  goalTimePeriod: "P\u00e9riode",
  goalPeriodTotal: "Au total",
  goalPeriodDay: "Par jour",
  goalPeriodWeek: "Par semaine",
  goalPeriodMonth: "Par mois",
  goalTargetMinutes: "Nombre de minutes \u00e0 atteindre",
  goalTargetMinutesPlaceholder: "ex : 30",
  goalProgressDay: "{current} / {target} aujourd\u2019hui",
  goalProgressWeek: "{current} / {target} cette semaine",
  goalProgressMonth: "{current} / {target} ce mois-ci",
  goalTimeProgress: "{current} / {target} depuis la cr\u00e9ation de l\u2019objectif",
  goalTargetWords: 'Objectif de mots',
  goalTargetWordsPlaceholder: 'ex : 80000',
  goalManualProgress: 'Progression actuelle',
  goalManualProgressLabel: '{progress} %',
  goalSave: 'Enregistrer l’objectif',
  goalDelete: 'Supprimer l’objectif',
  goalConfirmDelete:
    'Supprimer définitivement l’objectif "{name}" ?',
  goalsNone:
    'Aucun objectif pour ce projet. Ajoutez une échéance ou un objectif de mots pour suivre votre progression.',
  goalDaysRemaining:
    '{days} jour(s) restant(s)',
  goalDueToday: 'Échéance aujourd’hui',
  goalOverdue:
    'En retard de {days} jour(s)',
  goalCompleted: 'Objectif terminé',
  goalWordsProgress:
    '{current} / {target} mots',

  // -------------------------------------------------------------------------
  // MISES À JOUR
  // -------------------------------------------------------------------------

  checkUpdatesMenuBtn:
    'Rechercher les mises à jour…',
  updateAvailableTitle:
    'Mise à jour disponible',
  updateAvailableMessage:
    'La version {version} de Scriptorium est disponible. Voulez-vous la télécharger et l’installer ?',
  updateDownloadBtn:
    'Télécharger et installer',
  updateLaterBtn: 'Plus tard',
  updateReadyTitle: 'Mise à jour prête',
  updateReadyMessage:
    'La version {version} a été téléchargée. Elle sera installée au prochain démarrage. Redémarrer maintenant ?',
  updateRestartNowBtn:
    'Redémarrer maintenant',
  updateUpToDateTitle: 'Mises à jour',
  updateUpToDateMessage:
    'Vous utilisez déjà la dernière version.',
  updateErrorTitle: 'Mises à jour',
  updateErrorMessage:
    'Impossible de vérifier les mises à jour : {error}',

  // -------------------------------------------------------------------------
  // SAUVEGARDES
  // -------------------------------------------------------------------------

  backupsModalTitle:
    'Sauvegardes automatiques',
  backupsDescription:
    "Une sauvegarde horodatée est créée automatiquement pendant que vous travaillez. Restaurer une version antérieure remplace le contenu actuel du projet (une sauvegarde de l'état actuel est créée avant, par sécurité).",
  backupNoneYet:
    'Aucune sauvegarde pour le moment. Elles se créent automatiquement pendant que vous écrivez.',
  backupRestoreBtn: 'Restaurer',
  backupConfirmRestore:
    "Restaurer la sauvegarde du {date} ?\n\nLe contenu actuel du projet sera remplacé (une sauvegarde de l'état actuel sera créée juste avant, par sécurité).",
  backupRestoreSuccess:
    'Sauvegarde restaurée avec succès.',
  backupRestoreError:
    'Erreur lors de la restauration : ',
  unknownDate: 'Date inconnue',
  backupVersionsTitle: 'Mes versions',
  backupVersionsDescription:
    'Créez une version pour garder une copie du projet à un moment important (par exemple avant une réécriture). Les versions ne sont jamais supprimées automatiquement.',
  backupVersionPlaceholder: 'Nom de la version, ex. : Avant réécriture du chapitre 3',
  backupCreateVersionBtn: 'Créer une version',
  backupVersionNameRequired: 'Donnez un nom à la version.',
  backupVersionCreated: 'Version « {name} » créée.',
  backupVersionCreateError: 'Erreur lors de la création de la version : ',
  backupNoVersionYet: 'Aucune version pour le moment.',
  backupUnnamedVersion: 'Version sans nom',
  backupDeleteVersionBtn: 'Supprimer',
  backupConfirmDeleteVersion: 'Supprimer définitivement la version « {name} » ?',
  backupDeleteVersionError: 'Erreur lors de la suppression : ',
  backupConfirmRestoreVersion:
    "Restaurer la version « {name} » ({date}) ?\n\nLe contenu actuel du projet sera remplacé (une sauvegarde de l'état actuel sera créée juste avant, par sécurité).",
  backupPreviewBtn: 'Aperçu',
  backupPreviewBack: '\u2190 Retour',
  backupPreviewReadBack: '\u2190 Retour à l’aperçu',
  backupPreviewLoading: 'Lecture de la sauvegarde…',
  backupPreviewError: 'Impossible de lire cette sauvegarde : ',
  backupPreviewTotal: '{words} mots dans cette sauvegarde, {current} aujourd’hui ({diff}).',
  backupPreviewWorld: 'Fiches du World Building : {count} (aujourd’hui : {current}).',
  backupPreviewScenes: 'Scènes : {count} (aujourd’hui : {current}).',
  backupPreviewScreenplayHint:
    'Pour un scénario, l’aperçu indique seulement les chiffres. La récupération d’une scène viendra plus tard.',
  backupPreviewChaptersTitle: 'Chapitres de cette sauvegarde',
  backupPreviewAddedTitle: 'Chapitres ajoutés depuis',
  backupPreviewNoChapter: 'Aucun chapitre dans cette sauvegarde.',
  backupPreviewWords: '{count} mots',
  backupDiffIdentical: 'inchangé aujourd’hui',
  backupDiffModified: 'modifié depuis ({diff} mots)',
  backupDiffRemoved: 'supprimé depuis',
  backupPreviewReadBtn: 'Lire',
  backupPreviewRecoverBtn: 'Récupérer',
  backupPreviewRecoverHint:
    '« Récupérer » ajoute une copie du chapitre au projet : le chapitre actuel n’est pas modifié.',
  backupPreviewRecovered: 'Chapitre récupéré sous le nom « {name} ».',
  backupPreviewRecoverError: 'Impossible de récupérer ce chapitre.',
  backupPreviewRestoreAll: 'Restaurer tout le projet',
  backupPreviewEmptyChapter: '(chapitre vide)',
  backupCopySuffixDate: 'version du {date}',
  backupCompareBtn: 'Comparer',
  backupCompareHint:
    'Texte de la sauvegarde comparé à celui d’aujourd’hui : les mots supprimés depuis sont barrés en rouge, les mots ajoutés sont soulignés en vert.',
  backupCompareSummary: '{added} mot(s) ajouté(s), {removed} mot(s) supprimé(s).',
  backupCompareApprox: '(Chapitre très long : les paragraphes sont comparés un par un.)',

  // -------------------------------------------------------------------------
  // CORRECTEUR DE GRAMMAIRE
  // -------------------------------------------------------------------------

  nativeSpellcheckLabel:
    'Correcteur orthographique natif',
  grammarToggleLabel:
    'Correction grammaticale',
  grammarConfigureBtn: 'Configurer…',
  grammarPickyLabel: 'Correction exigeante (style, typographie, répétitions)',
  grammarInstallFromEditor:
    "L'installation de LanguageTool se fait depuis l'éditeur.",
  grammarModalTitle:
    'Correcteur de grammaire (LanguageTool)',
  grammarModalIntro:
    "Scriptorium peut utiliser LanguageTool en local, entièrement hors ligne, pour détecter les fautes de grammaire, d'accord et de conjugaison (en plus du correcteur d'orthographe déjà intégré).",
  grammarJavaLabel: 'Java :',
  grammarJavaOk: '✅ détecté',
  grammarJavaMissing: '❌ introuvable',
  grammarJavaOutdated:
    '⚠️ version {version} trop ancienne (17+ requis)',
  grammarJavaMissingHint:
    'LanguageTool nécessite Java 17 ou supérieur. Installez-le depuis java.com, puis relancez la vérification.',
  grammarJavaOutdatedHint:
    'LanguageTool nécessite Java 17 ou supérieur ; la version installée est trop ancienne et ne peut pas le faire fonctionner. Installez un Java 17+ (par ex. Eclipse Temurin), puis relancez la vérification.',
  grammarFolderLabel:
    'Dossier LanguageTool :',
  grammarFolderNotSet: 'non configuré',
  grammarSelectFolderBtn:
    'Choisir le dossier LanguageTool…',
  grammarAutoInstallBtn:
    'Installer LanguageTool automatiquement (~200 Mo)',
  grammarOrManualLabel: 'ou manuellement',
  grammarOpenJavaBtn:
    'Ouvrir java.com pour installer Java',
  grammarInstallDownloading:
    'Téléchargement de LanguageTool… {percent}%',
  grammarInstallExtracting:
    "Extraction de l'archive…",
  grammarInstallError:
    "❌ Échec de l'installation automatique : {error}",
  grammarDownloadHint:
    'Téléchargez LanguageTool Desktop/Server (languagetool-server.jar) depuis languagetool.org/download, dézippez-le où vous voulez, puis sélectionnez ce dossier ici.',
  grammarInvalidFolder:
    'Ce dossier ne contient pas de fichier languagetool-server.jar valide.',
  grammarRecheckBtn: 'Revérifier',
  grammarStatusChecking:
    'Vérification en cours…',
  grammarStatusStarting:
    'Démarrage du serveur LanguageTool local…',
  grammarStatusReady:
    '✅ Serveur LanguageTool actif (hors ligne, port {port}).',
  grammarStatusError:
    '❌ Impossible de démarrer LanguageTool : {error}',
  grammarStatusDisabled:
    'Correction grammaticale désactivée.',
  grammarCheckFailedAlert:
    'La vérification grammaticale a échoué et a été désactivée : {error}\n\nCorrigez le problème puis cliquez sur "Revérifier" dans les Paramètres.',
  grammarIgnoreBtn: 'Ignorer',
  grammarNoSuggestions: 'Aucune suggestion',
  grammarStatusBarReady: 'Grammaire ✓',
  grammarStatusBarReadyTitle:
    'Correction grammaticale active (cliquer pour configurer)',
  grammarStatusBarStarting: 'Grammaire…',
  grammarStatusBarStartingTitle:
    'Démarrage du serveur LanguageTool…',
  grammarStatusBarError: 'Grammaire ⚠',
  grammarStatusBarErrorTitle:
    'Correction grammaticale activée mais indisponible (cliquer pour diagnostiquer)',

  // -------------------------------------------------------------------------
  // ALERTES ET ERREURS
  // -------------------------------------------------------------------------

  nothingToExport: 'Rien à exporter.',
  exportTxtSuccess: 'Export TXT réussi !',
  exportTxtError:
    "Erreur lors de l'export TXT : ",
  exportMdSuccess: 'Export Markdown réussi !',
  exportMdError:
    "Erreur lors de l'export Markdown : ",
  exportTableOfContents: 'Table des matières',
  exportDocumentItem: 'Exporter le document…',
  exportModalTitle: 'Exporter le document',
  exportSectionDocument: 'Document',
  exportFormatLabel: 'Format de fichier',
  exportFormatPdf: 'PDF (.pdf)',
  exportFormatDocx: 'Word (.docx)',
  exportFormatTxt: 'Texte brut (.txt)',
  exportFormatMd: 'Markdown (.md)',
  exportTemplateLabel: 'Modèle',
  exportTemplateManuscript: 'Manuscrit standard',
  exportTemplateNovel: 'Roman (mise en page de livre)',
    exportTemplatePocket: 'Livre de poche (11 × 18 cm)',
    exportTemplateLarge: 'Grand format (15,5 × 24 cm)',
  exportTemplateHint: 'Changer de modèle remplace les réglages de mise en page.',
  exportSectionTitlePage: 'Page de titre',
  exportTitlePageEnabled: 'Ajouter une page de titre',
  exportTitleLabel: 'Titre',
  exportSubtitleLabel: 'Sous-titre',
  exportShowAuthor: "Afficher l'auteur",
  exportAuthorLabel: 'Auteur',
  exportAuthorPlaceholder: 'Votre nom ou pseudonyme',
  exportSectionContent: 'Contenu',
  exportChaptersLabel: 'Chapitres à exporter ({count}/{total})',
  exportCheckAll: 'Tout cocher',
  exportUncheckAll: 'Tout décocher',
  exportNoChapters: 'Ce projet ne contient aucun chapitre.',
  exportTocOption: 'Table des matières',
  exportChapterNewPage: 'Chaque chapitre commence sur une nouvelle page',
  exportSceneSeparators: 'Remplacer les séparateurs de scène (***, #…) par',
  exportSeparatorBlank: 'Ligne vide',
  exportIgnoreEmptyLines: 'Ignorer les lignes vides entre les paragraphes',
  exportKeepFormatting: "Garder les polices, tailles et couleurs de l'éditeur",
  exportSectionLayout: 'Mise en page',
  exportLayoutTextHint: "La mise en page ne s'applique qu'aux formats PDF et Word.",
  exportPageSize: 'Format de page',
  exportPageA4: 'A4',
  exportPageA5: 'A5',
  exportPageLetter: 'Lettre US',
    exportPagePocket: 'Poche (11 × 18 cm)',
    exportPageLarge: 'Grand format (15,5 × 24 cm)',
  exportFontFamily: 'Police',
  exportFontSize: 'Taille du texte (pt)',
  exportLineHeight: 'Interligne',
  exportLineSingle: 'Simple (1)',
  exportLine115: '1,15',
  exportLine15: '1,5',
  exportLineDouble: 'Double (2)',
  exportLineCustom: 'Autre valeur…',
  exportLineCustomValue: "Valeur d'interligne",
  exportMargins: 'Marges (cm)',
  exportIndent: 'Retrait de première ligne (cm)',
  exportJustify: 'Texte justifié',
  exportPageNumbers: 'Numéros de page',
  exportRunningHeader: 'Auteur et titre en haut des pages',
  exportCancelBtn: 'Annuler',
  exportConfirmBtn: 'Exporter',
  exportPreviewTitle: 'Aperçu',
  exportPreviewHint: "Aperçu approximatif : le texte n'est pas découpé en pages, et les numéros de page et l'en-tête n'apparaissent que dans le fichier final.",
  exportPreviewTruncated: 'Seul le début du document est affiché.',
  exportPreviewNoLayout: "Pas d'aperçu pour le texte brut et le Markdown : ces formats n'ont pas de mise en page.",
  exportPreviewError: "L'aperçu n'a pas pu être affiché. L'export reste possible.",
  exportFormatOdt: 'OpenDocument (.odt)',
  exportOdtSuccess: 'Export ODT réussi !',
  exportOdtError:
    "Erreur lors de l'export ODT : ",
  exportSectionBible: 'Bible de l’univers',
  exportBibleMode: 'Inclure la bible',
  exportBibleModeNone: 'Non',
  exportBibleModeAppendix: 'En annexe, après le roman',
  exportBibleModeOnly: 'Seule (sans les chapitres)',
  exportBibleCategories: 'Catégories à inclure :',
  exportBiblePortraits: 'Portraits (aperçu, PDF, Word et ODT)',
  exportBibleRelations: 'Relations entre les fiches',
  exportBibleTimeline: 'Événements de la chronologie',
  exportBibleTitle: 'Bible de l’univers',
  exportBibleRelationsTitle: 'Relations',
  exportBibleTimelineTitle: 'Chronologie',
  exportBibleEmpty: 'Aucune fiche dans la bible de l’univers.',
  exportInProgress: 'Export en cours…',
  exportAlreadyRunning: 'Un export est déjà en cours. Patientez jusqu’à la fin.',
  whatsNewTitle: 'Quoi de neuf ?',
  whatsNewIntro: 'Scriptorium a été mis à jour. Voici les nouveautés :',
  chapterStatusMenuTitle: 'État du chapitre',
  chapterStatusTodo: 'À écrire',
  chapterStatusDraft: 'Brouillon',
  chapterStatusRevision: 'En révision',
  chapterStatusDone: 'Terminé',
  chapterColorLabel: 'Couleur',
  chapterColorReset: 'Revenir à la couleur de l’état',
  chapterTargetLabel: 'Objectif de mots',
  chapterTargetPlaceholder: 'Aucun',
  chapterTargetUnit: 'mots',
  chapterTargetProgress: '{words} / {target} mots ({percent} %)',
  prefWbLinksLabel: 'Liens de la bible dans le texte',
  prefWbLinksHint:
    'Les noms des fiches sont colorés et cliquables, avec un aperçu au survol. Désactivé, le texte reste neutre, mais la liste « Mentionné dans » de chaque fiche continue de fonctionner.',
  sessionNewTitle: 'Nouvelle session',
  sessionPanelStatsLink: 'Statistiques et objectifs \u2192',
  sessionCurrentDocument: 'Chapitre : {name}',
  sessionReviewTitle: 'Bilan de la session',
  sessionMoodQuestion: 'Comment s’est passée cette session ?',
  sessionSkipShort: 'Passer',
  sessionReviewHint: 'La session est déjà enregistrée. Ces détails sont facultatifs.',
  focusModeBtn: 'Concentration',
  focusModeBtnTitle: 'Mode concentration : masque tout sauf la page (F11)',
  focusModeExit: 'Quitter',
  focusModeExitTitle: 'Quitter le mode concentration (F11 ou Échap)',
  prefFocusDimLabel: 'Mode concentration : estomper les autres paragraphes',
  wbTlChipRemove: 'Retirer',
  autoRepTabSearch: 'Rechercher / Remplacer',
  autoRepTabAuto: 'Remplacements automatiques',
  autoRepEnabled: 'Activer les remplacements automatiques dans ce livre',
  autoRepHint: 'Quand vous terminez un mot de la liste (espace, ponctuation ou Entrée), il est remplacé. Ctrl+Z annule le remplacement. Chaque livre a sa propre liste.',
  autoRepFrom: 'Mot tapé',
  autoRepTo: 'Remplacé par',
  autoRepFromPlaceholder: 'ex : tjrs',
  autoRepToPlaceholder: 'ex : toujours',
  autoRepAdd: 'Ajouter',
  autoRepDelete: 'Supprimer',
  autoRepEmpty: 'Aucun remplacement pour le moment.',
  autoRepWarnWord: 'Un seul mot, sans espace ni ponctuation : sinon il ne sera jamais remplacé.',
  autoRepWarnDuplicate: 'Ce mot est déjà dans la liste : seule la première ligne compte.',
  autoRepWarnEmpty: 'Le texte de remplacement est vide : cette ligne est ignorée.',
  notesBtn: 'Notes',
  notesBtnTitle: 'Notes du chapitre : ouvrir ou fermer le panneau',
  notesPanelTitle: 'Notes',
  notesPanelClose: 'Fermer le panneau',
  notesChapterLabel: 'Note du chapitre',
  notesChapterPlaceholder: 'Idées, rappels, choses à corriger…',
  notesChapterHint: 'Enregistrée automatiquement. Jamais exportée.',
  notesPanelEmpty: 'Ouvrez un chapitre pour voir sa note.',
  commentsLabel: 'Commentaires',
  commentAddBtn: 'Commenter la sélection',
  commentAddTitle: 'Sélectionnez un passage du chapitre, puis cliquez ici (ou Ctrl+Alt+M)',
  commentHideResolved: 'Masquer les résolus',
  commentPlaceholder: 'Votre commentaire… (Ctrl+Entrée pour enregistrer)',
  commentSave: 'Enregistrer',
  commentCancel: 'Annuler',
  commentEdit: 'Modifier',
  commentResolve: '\u2713 Résolu',
  commentReopen: 'Rouvrir',
  commentDelete: 'Supprimer le commentaire (le texte ne change pas)',
  commentDeleteConfirm: 'Supprimer ?',
  commentMissing: 'passage supprimé',
  commentEdited: 'modifié',
  commentGoTitle: 'Aller au passage',
  commentEmpty: 'Aucun commentaire. Sélectionnez un passage du texte, puis faites Ctrl+Alt+M.',
  commentErrNoSelection: 'Sélectionnez d’abord un passage du chapitre.',
  commentErrOverlap: 'Ce passage touche un passage déjà commenté. Choisissez un autre passage.',
  commentErrLost: 'Le texte a changé entre-temps : sélectionnez de nouveau le passage.',
  commentBubbleLabel: 'Commentaire',
  commentBubbleShow: 'Voir dans le panneau',
  replaceWholeWord: 'Mot entier',
  replaceMatchCase: 'Majuscules',
  replaceCountNone: 'Aucune occurrence.',
  replaceCountChapter: '{count} occurrence(s) dans ce chapitre.',
  replaceCountScene: '{count} occurrence(s) dans cette sc\u00E8ne.',
  replaceCountChapters: '{count} occurrence(s) dans {places} chapitre(s).',
  replaceCountScenes: '{count} occurrence(s) dans {places} sc\u00E8ne(s).',
  replaceFindLabel: 'Rechercher',
  replaceWithLabel: 'Remplacer par',
  replaceScopeGroup: 'Portée du remplacement',
  replaceScopeChapter: 'Ce chapitre',
  replaceScopeProject: 'Tout le projet',
  replaceScopeScene: 'Cette scène',
  replaceScopeScreenplay: 'Tout le scénario',
  replaceWholeWordHint: 'Mot entier : « chat » ne trouve pas « chaton »',
  replaceMatchCaseHint: 'Respecte les majuscules : « Paris » ne trouve pas « paris »',
  importPreviewTitle: 'Aperçu avant import',
  importPreviewProjectName: 'Nom du projet',
  importPreviewNameTaken: 'Un projet porte déjà ce nom : celui-ci sera nommé « {name} ».',
  importPreviewSummary: 'Format : {format}, {count} chapitre(s) sur {total}, {words} mots',
  importPreviewFormatTxt: 'Texte brut (.txt)',
  importPreviewRejoin: 'Recoller les lignes coupées',
  importPreviewRejoinSuggested: '(conseillé pour ce fichier)',
  importPreviewRejoinHint: 'Pour un texte coupé à largeur fixe : les lignes d’un même paragraphe sont réunies.',
  importPreviewBlankLines: 'Lignes vides entre les paragraphes',
  importPreviewBlankAuto: 'Automatique (recommandé)',
  importPreviewBlankRemove: 'Tout supprimer',
  importPreviewBlankKeep: 'Tout garder',
  importPreviewBlankFound: '{count} ligne(s) vide(s) dans le document.',
  importPreviewBlankHintAuto: 'Les lignes vides qui séparent simplement les paragraphes sont retirées ; les blancs plus grands (changements de scène) sont gardés, une seule fois.',
  importPreviewBlankHintRemove: 'Toutes les lignes vides sont retirées.',
  importPreviewBlankHintKeep: 'Les lignes vides sont gardées telles quelles.',
  importPreviewBlankMark: 'Ligne vide',
  importPreviewReloading: 'Analyse du fichier…',
  importPreviewChapters: 'Chapitres',
  importPreviewInclude: 'Importer ce chapitre',
  importPreviewWords: '{count} mots',
  importPreviewMerge: 'Fusionner',
  importPreviewMergeHint: 'Fusionner avec le chapitre précédent (qui garde son nom)',
  importPreviewDefaultChapter: 'Chapitre {n}',
  importPreviewSelect: 'Sélectionnez un chapitre pour voir son texte.',
  importPreviewEmptyChapter: 'Ce chapitre est vide.',
  importPreviewTruncated: 'Aperçu limité au début du chapitre : le texte complet sera importé.',
  importPreviewReset: 'Réinitialiser',
  importPreviewImport: 'Importer',
  importPreviewNoneSelected: 'Cochez au moins un chapitre à importer.',
  exportFountainItem: 'Fountain (.fountain)',
  exportFountainSuccess: 'Export Fountain réussi !',
  exportFountainError:
    "Erreur lors de l'export Fountain : ",
  screenplayImportSummary: 'Scénario Fountain : {scenes} scène(s), {characters} personnage(s), {words} mots',
  screenplayImportLanguageFr: 'Conventions françaises détectées (JOUR, NUIT…).',
  screenplayImportLanguageEn: 'Conventions anglaises détectées (DAY, NIGHT…).',
  screenplayImportScenes: 'Scènes',
  screenplayImportNoHeading: '(sans en-tête)',
  screenplayImportSelect: 'Sélectionnez une scène pour voir son contenu.',
  screenplayImportEmptyScene: 'Cette scène est vide.',
  screenplayImportTruncated: 'Aperçu limité au début de la scène : la scène complète sera importée.',
  exportFormatEpub: 'Livre numérique ePub (.epub)',
  exportEpubSuccess: 'Export ePub réussi !',
  exportEpubSuccessNoCover: 'Export ePub réussi, mais sans couverture : l’image choisie est introuvable ou n’est pas une image JPG ou PNG.',
  exportEpubError: 'Erreur lors de l’export ePub : ',
  exportEpubLayoutHint: 'Dans un livre numérique, la police, la taille du texte et les marges sont choisies par le lecteur sur sa liseuse.',
  exportEpubCover: 'Couverture',
  exportEpubNoCover: 'Aucune image',
  exportEpubChooseCover: 'Choisir une image…',
  exportEpubRemoveCover: 'Retirer',
  exportEpubCoverHint: 'Image JPG ou PNG, de préférence en hauteur (par exemple 1600 x 2560 pixels). Sans image, le livre s’ouvre sur la page de titre.',
  exportEpubCoverThumbAlt: 'Aperçu de la couverture',
  exportEpubCoverMissing: 'Image introuvable, ou ce n’est pas une image JPG ou PNG : le livre sera exporté sans couverture.',
  exportEpubCoverSmall: 'Image petite (moins de 1000 pixels de haut) : elle risque d’être floue sur une liseuse.',
  exportPdfSuccess: 'Export PDF réussi !',
  exportPdfError:
    "Erreur lors de l'export PDF : ",
  exportDocxSuccess: 'Export DOCX réussi !',
  exportDocxError:
    "Erreur lors de l'export DOCX : ",
  exportProjectError:
    "Erreur lors de l'export du projet : ",
  confirmDeleteItem:
    'Voulez-vous vraiment supprimer "{name}" ?',
  replaceNoChapterOpen:
    "Ouvrez d'abord un chapitre, ou cochez « tout le projet ».",
  replaceNoneInChapter:
    'Aucune occurrence trouvée dans ce chapitre.',
  replaceNoneInProject:
    'Aucune occurrence trouvée dans le projet.',
  replaceDoneInChapter:
    '{count} occurrence(s) remplacée(s).',
  replaceDoneInProject:
    '{count} occurrence(s) remplacée(s) dans {chapters} chapitre(s).',
  loadingBackups: 'Chargement...',
  itemNotFound:
    'Élément introuvable (supprimé ?)',
  initErrorSuffix:
    '\n\nOuvrez la console (Ctrl+Shift+I) pour plus de détails.',
  menuInitErrorPrefix:
    'Une erreur est survenue au chargement de la liste des projets :\n\n',

  // -------------------------------------------------------------------------
  // INTERFACE : TEXTES AUPARAVANT ÉCRITS EN DUR (1.5.1)
  // -------------------------------------------------------------------------
  exportDialogTxt: 'Exporter en TXT',
  exportDialogMd: 'Exporter en Markdown',
  exportDialogPdf: 'Exporter en PDF',
  exportDialogDocx: 'Exporter en DOCX',
  exportDialogOdt: 'Exporter en ODT',
  exportDialogEpub: 'Exporter en ePub',
  exportDialogProject: 'Exporter le projet complet',
  exportFilterText: 'Fichier Texte',
  exportFilterProject: 'Projet Scriptorium',
  exportFullSuffix: ' - Complet',
  kbdAccents: 'Ctrl+` Ctrl+\' Ctrl+Maj+^ Ctrl+Maj+: Ctrl+,',
  kbdGlobalSearch: 'Ctrl+Maj+F',
  kbdSwitchTab: 'Ctrl+Tab / Ctrl+Maj+Tab',
  kbdZoomWheel: 'Ctrl+Molette',
  kbdCtrlClick: 'Ctrl+Clic',
  kbdDelete: 'Suppr',
  kbdMiddleClick: 'Clic molette',
  kbdActivate: 'Entrée / Espace',
  kbdEscape: 'Échap',
  kbdRedo: 'Ctrl+Y / Ctrl+Maj+Z',
  fontSizeDecrease: 'Réduire la taille',
  fontSizeIncrease: 'Augmenter la taille',
  grammarSuggDelete: '(supprimer)',
  grammarSuggSpace: '(espace)',
  grammarSuggDeleteTitle: 'Supprimer ce passage',
  grammarSuggSpaceTitle: 'Remplacer par une espace',
  grammarSuggReplaceWith: 'Remplacer par \u00AB\u00A0{value}\u00A0\u00BB',
  grammarSuggPossibleError: 'Faute possible.',
  screenplayDataMissingTitle: 'Données du scénario indisponibles',
  screenplayDataMissingText:
    'Le projet est identifié comme un scénario, mais ses données de scénario sont absentes.'
};

export type TranslationKey = keyof typeof fr;

export const en: Record<TranslationKey, string> = {
  // -------------------------------------------------------------------------
  // COMMON
  // -------------------------------------------------------------------------

  cancel: 'Cancel',
  create: 'Create',
  rename: 'Rename',
  close: 'Close',
  launch: 'Start',
  save: 'Save',
  delete: 'Delete',
  edit: 'Edit',
  confirmModalOk: 'Confirm',
  confirmModalTitle: 'Confirm',
  alreadyExists: 'This name already exists',
  wbConfirmDeleteMany: 'Delete these {count} items?',
  wbTypeChangeHidden: 'The type “{type}” does not have these fields: {list}. Their text will no longer be shown, but it is kept: it comes back if you restore the previous type. Continue?',
  nameRequired: 'Name is required',
  renameWbMentionsWarning:
    'Renaming "{oldName}" to "{newName}" will also replace this name everywhere it appears in the text of {count} chapter(s). Continue?',
  renameWbMentionsWarningScenes:
    'Renaming "{oldName}" to "{newName}" will also replace this name everywhere it appears in the text of {count} scene(s). Continue?',

  // -------------------------------------------------------------------------
  // PROJECTS PAGE
  // -------------------------------------------------------------------------

  importProject: 'Import',
  newProject: 'New Project',
  noProjects: 'No projects yet. Create one!',
  noProjectsHint:
    'Start writing your next story right now.',
  projectCountSubtitle: '{count} project(s)',
  projectNamePlaceholder: 'Project name',
  renameProjectHint: 'Double-click to rename the project',
  renameProjectModalTitle: 'Rename project',
  newNamePlaceholder: 'New name',
  optionRename: 'Rename',
  optionExport: 'Export (.scriptorium)',
  optionDelete: 'Delete project',
  projectOptionsTitle: 'Customize',
  projectStats:
    '{chapters} chapters • {words} words',
  projectGoalNoDeadline: 'no deadline',
  projectGoalDueToday: 'due today',
  projectGoalDaysRemaining:
    '{days} day(s) remaining',
  projectGoalDaysOverdue:
    '{days} day(s) overdue',
  confirmDeleteProject:
    'Do you really want to permanently delete the project "{name}"?',
  exportSuccess:
    'Project exported successfully!',
  exportError: 'Error during export: ',
  importSuccess:
    'Project "{name}" imported successfully!',
  defaultProjectName: 'Project',
  projectTypeNovel: 'Novel',
  projectTypeScreenplay: 'Screenplay',
  projectStatsScreenplay: '{scenes} scenes • {words} words',

  // -------------------------------------------------------------------------
  // EDITOR HEADER
  // -------------------------------------------------------------------------

  exportMenuBtn: 'Export ▾',
  exportTxtItem: 'Text (.txt)',
  exportMdItem: 'Markdown (.md)',
  exportPdfItem: 'PDF (.pdf)',
  exportDocxItem: 'Word (.docx)',
  exportOdtItem: 'OpenDocument (.odt)',
  exportProjectItem:
    'Full project (.scriptorium)',
  backToProjects: 'Back to projects',

  // -------------------------------------------------------------------------
  // TIMER AND WRITING SESSIONS
  // -------------------------------------------------------------------------


  sessionBtn: 'Session',
  sessionBtnTitle: 'Writing session and statistics',
  sessionBtnRunning: '⏱ {time} · {words}',
  sessionBtnPaused: '⏸ {time} · {words}',
  sessionPanelTitle: 'Writing session',
  sessionPanelIdle: 'No session in progress',
  sessionStateRunning: 'In progress',
  sessionStatePaused: 'Paused',
  sessionStateTimeUp: 'Time is up',
  sessionTimerLabel: 'Timer (optional)',
  sessionTimerNone: 'None',
  sessionRemainingLabel: 'Remaining',
  sessionStartBtn: 'Start',
  sessionPauseBtn: 'Pause',
  sessionResumeBtn: 'Resume',
  sessionFinishBtn: 'Finish',
  sessionContinueBtn: 'Keep going',
  sessionSaveFeedback: 'Save session',
  sessionDurationLabel: 'Duration',
  sessionWordsLabel: 'Words written',
  sessionNoDocument: 'No chapter open',
  sessionConcentrationLabel: 'Concentration',
  sessionEnergyLabel: 'Energy',
  sessionNoteLabel: 'Personal note',
  sessionNotePlaceholder:
    'How did this session go? Optional.',
  sessionMoodVeryGood: 'Very good session',
  sessionMoodGood: 'Good session',
  sessionMoodNeutral: 'Normal session',
  sessionMoodDifficult: 'Difficult session',
  sessionMoodVeryDifficult:
    'Very difficult session',

  // -------------------------------------------------------------------------
  // THEMES AND SETTINGS
  // -------------------------------------------------------------------------

  themeDark: 'Dark',
  themeLight: 'Light',
  themeSepia: 'Sepia',
  themeMidnight: 'Midnight',
  themeForest: 'Forest',
  themeContrast: 'High contrast',
  themeRose: 'Rose',
  themeLavender: 'Lavender',
  themeOcean: 'Ocean',
  themeChristmas: 'Christmas',
  christmasSnowLabel: 'Snow',
  christmasSnowTitle: 'Light falling snow (Christmas theme)',
  christmasAnnounceTitle: 'New: the Christmas theme',
  christmasAnnounceText: 'A festive theme is now available: fir green, red and gold on a cream page, with optional light snow. You can choose it at any time in the Settings.',
  christmasAnnounceTry: 'Try the theme',

  timerSoundChime: 'Chime',
  timerSoundBell: 'Bell',
  timerSoundSoft: 'Soft',
  timerSoundAlarm: 'Alarm',

  langFr: 'Français',
  langEn: 'English',

  settingsToggle: 'Settings',
  themeSubmenuLabel: 'Theme',
  langSubmenuLabel: 'Language',
  settingsModalTitle: 'Settings',
  settingsSectionAppearance: 'Appearance',
  settingsSectionWriting: 'Writing',
  settingsSectionCorrection: 'Proofing',
  settingsSectionUpdates: 'Updates',
  settingsSectionBackups: 'Backups',
  settingsSectionHelp: 'Help',
  settingsSectionCredits: 'Credits',
  updateInstalledVersion: 'Installed version:',
  updateChecking: 'Checking…',
  updateCheckError: 'Unable to check for updates.',
  updateStatusUpToDate: 'You are using the latest version.',
  updateStatusAvailable: 'Version {version} is available.',
  updateStatusDownloading: 'Downloading… {percent}%',
  updateStatusDownloaded: 'Version {version} has been downloaded and will be installed on restart.',
  updateDownloadFailed: 'The update download failed.',
  updateDownloadErrorMessage: 'The update download failed: {error}',
  updateDownloadingToast: 'Downloading update… {percent}%',
  updateRetryBtn: 'Retry',
  settingsSectionTimer: 'Timer',
  settingsSectionSessionsTimer: 'Sessions and timer',
  statsHeaderBtn: 'Statistics',
    readingBtn: 'Read',
    readingBtnHint: 'Read the novel like a book, in full screen',
    readingScriptHint: 'Read the screenplay page by page, in full screen',
  showMusicPlayerLabel: 'Show the music player (bottom bar)',
  planBtnNovel: 'Book outline',
  planBtnScenes: 'Scene board',
  exportGroupQuick: 'Quick export',
  exportGroupBackup: 'Backup copy',
  settingsSectionSessions:
    'Writing sessions',

  timerSoundEnabledLabel:
    'Timer end sound',
  timerSoundChoiceLabel: 'Ringtone',
  timerVolumeLabel: 'Volume',
  timerVolumeTestBtn: 'Test',

  sessionScaleDescription:
    'Choose the scale used to rate your concentration and energy at the end of a session.',
  sessionConcentrationScaleLabel:
    'Concentration scale',
  sessionEnergyScaleLabel: 'Energy scale',

  // -------------------------------------------------------------------------
  // HELP
  // -------------------------------------------------------------------------

  helpModalTitle: 'Keyboard shortcuts',
  shortcutSave: 'Save',
  shortcutUndo: 'Undo',
  shortcutRedo: 'Redo',
  shortcutBold: 'Bold',
  shortcutItalic: 'Italic',
  shortcutUnderline: 'Underline',
  shortcutZoom: 'Zoom the page',
  shortcutWbOpen:
    'Open a World Building sheet',
  shortcutAlign:
    'Align (left/center/right/justify)',
  shortcutAccents:
    'Accents (Word-style): `/\'/^/¨ + vowel, , + c',
  shortcutReplace: 'Find / Replace',
  shortcutGlobalSearch: 'Global search',
  shortcutSwitchTab: 'Next / previous tab',
  shortcutZoomKeys:
    'Zoom in / out / reset',
  shortcutCloseTab: 'Close the active tab',
  shortcutMiddleClose: 'Close a tab',
  shortcutNavigate:
    'Navigate without a mouse',
  shortcutActivate:
    'Activate a focused element',
  shortcutCloseModal: 'Close a window',

  // -------------------------------------------------------------------------
  // TOOLBAR
  // -------------------------------------------------------------------------

  undoTitle: 'Undo (Ctrl+Z)',
  redoTitle: 'Redo (Ctrl+Y)',
  boldTitle: 'Bold',
  italicTitle: 'Italic',
  underlineTitle: 'Underline',
  superscriptTitle: 'Superscript',
  sizeDropdown: 'Size ▾',
  specialCharsBtn: 'Characters ▾',
  specialCharsBtnTitle:
    'Insert a special character (accented capitals, French quotation marks...)',
  alignLeftTitle: 'Align left',
  alignCenterTitle: 'Center',
  alignRightTitle: 'Align right',
  alignJustifyTitle: 'Justify',
  globalSearchBtnTitle:
    'Search across the whole project',
  replaceBtnTitle:
    'Find / Replace in the current chapter',
  editorPlaceholder: 'Write your story...',

  // -------------------------------------------------------------------------
  // SIDEBAR
  // -------------------------------------------------------------------------

  chaptersHeader: 'Chapters',
  newChapterTitle: 'New chapter',
  worldBuildingHeader: 'World Building',
  addWBTitle: 'Add item',
  renameItemTitle: 'Rename',
  deleteItemTitle: 'Delete',
  closeTabTitle: 'Close',
  ariaChapter: 'Chapter',
  ariaSheet: 'Sheet',
  ariaTab: 'Tab {name}',


  wbLabel_character: 'Character',
  wbLabel_place: 'Place',
  wbLabel_object: 'Object',
  wbLabel_animal: 'Animal',
  wbLabel_other: 'Other',

  wbNewCustomTypeBtn: 'New type…',
  customTypeModalTitle: 'New sheet type',
  customTypeNameLabel: 'Type name',
  customTypeNamePlaceholder:
    'e.g. Faction, Creature, Artifact…',
  customTypeIconLabel: 'Icon',
  customTypeColorLabel: 'Default color',
  customTypeFieldsLabel: 'Sheet fields',
  customTypeAddFieldBtn: 'Add a field',
  customTypeFieldLabelPlaceholder:
    'Field name',
  customTypeFieldTypeText: 'Single line',
  customTypeFieldTypeTextarea: 'Long text',
  customTypeFieldTypeNumber: 'Number',
  customTypeFieldTypeSelect: 'Choice list',
  customTypeFieldTypeReference:
    'Link to a sheet',
  customTypeRemoveFieldTitle:
    'Remove this field',
  customTypeDefaultFieldLabel: 'Description',
  customTypeNameRequired:
    'Give this sheet type a name.',
  customTypeFieldsRequired:
    'Add at least one field with a name.',
  customTypeFieldsHint:
    'Each field is a piece of information on the sheet (like "First name" or "Age" for a Character). Add as many as you need; the cross button removes a field you no longer want.',
  customTypeDuplicateField:
    'The field "{label}" is used more than once: give each one a different name.',
  customTypeEditTitle: 'Edit this type',
  customTypeDeleteTitle: 'Delete this type',
  customTypeEditModalTitle:
    'Edit sheet type',
  customTypeDeleteBlocked:
    'Cannot delete "{label}": {count} sheet(s) still use this type. Delete them or change their type first.',
  customTypeConfirmDelete:
    'Permanently delete the "{label}" type? This cannot be undone.',
  customTypeOptionsLabel:
    'Choices (one per line)',
  customTypeOptionsPlaceholder:
    'e.g.\nAlly\nNeutral\nEnemy',
  customTypeOptionsRequired:
    'The choice list "{label}" must offer at least one choice.',
  customTypeReferenceLabel: 'Available sheets',
  customTypeReferenceAll: 'All sheets',
  customTypeFieldTypeDate: "Date",
  customTypeFieldTypeCheckbox: "Checkbox",
  customTypeFieldTypeReferences: "Several sheets",
  wbFieldSearchPh: "Search" + String.fromCharCode(8230),
  wbFieldNoMatch: "No results",
  wbFieldYes: "Yes",
  wbFieldNo: "No",
  wbFieldRefsAdd: "Add a sheet" + String.fromCharCode(8230),
  wbFieldRefsRemove: "Remove this sheet",
  wbFieldRefsNone: "No sheets yet.",
  wbFieldRawValue: "Current value: {value}",

  wbIconInputTitle:
    'Sheet icon (updates in the sidebar and tabs)',
  wbIconCustomPlaceholder: 'Other…',
  wbIconCustomApply: 'OK',
  wbIconPhotoChoose: 'Choose a photo…',
  wbIconPhotoRemove: 'Remove photo',
  wbColorLabel:
    'Highlight color in the text',
  wbMentionedInLabel: 'Mentioned in',
  wbMentionedInNone:
    'Not mentioned in any chapter yet.',
  wbMentionedInNoneScenes:
    'Not mentioned in any scene yet.',
  wbMentionsStatTotal: "mention(s)",
  wbMentionsStatFirst: "First appearance",
  wbMentionsStatLast: "Last appearance",
  wbMentionsCountTitle: 'Number of mentions in this chapter or scene',
  wbMentionsGoTitle: 'Open the chapter at the first mention',
  wbReadModeTitle:
    'Switch to read mode (locks the sheet against accidental edits)',
  wbReadModeLabel: 'Read mode',
  wbSheetFold: "Collapse section",
  wbSheetUnfold: "Expand section",
  wbSheetFieldsLabel: "Fields",
  wbPortraitLabel: "Portrait",
  wbPortraitNone: "No portrait yet.",
  wbPortraitChoose: "Choose a portrait" + String.fromCharCode(8230),
  wbPortraitChange: "Change portrait" + String.fromCharCode(8230),
  wbPortraitRemove: "Remove portrait",
  wbPortraitError: "Unreadable image: choose a PNG, JPEG, WebP or GIF file.",
  wbHistItemPortrait: "portrait changed",

  wbAliasesLabel: 'Aliases',
  wbAliasesPlaceholder:
    'e.g. Johnny, Old John',
  wbAliasesHint:
    'Other names this sheet goes by in the text, separated by commas. They are highlighted just like the name.',
  wbTagsLabel: 'Tags',
  wbTagsPlaceholder: 'Add a tag (Enter)' + String.fromCharCode(8230),
  wbTagRemove: 'Remove tag: {tag}',
  wbCardsTagLabel: 'Tag',
  wbCardsTagAll: 'All tags',
  wbDuplicateTitle: "Duplicate sheet",
  wbCopyName: "{name} (copy)",
    exportBibleTagsTitle: "Tags",
    exportBibleStatesTitle: "Changes",
  wbHistItemTags: 'tags changed',
  wbSheetRelLabel: 'Relationships',
  wbSheetRelNone: 'No relationships yet.',
  wbSheetRelAdd: 'Add',
  wbSheetRelRemove: 'Remove this relationship',
  wbSheetRelOpen: "Add a relationship",
  wbSearchSelectFilter: "Search" + String.fromCharCode(8230),
  wbSearchSelectNone: "No results",
  wbAliasConflict:
    'The alias "{alias}" is already used by the sheet "{name}". Please choose another one.',

  wbSelectEmpty: '—',
  wbSelectRemovedOption:
    '{value} (removed choice)',
  wbReferenceNone: '— None —',
  wbReferenceMissing: 'Sheet not found',
  wbReferenceOpenTitle:
    'Open linked sheet (Ctrl+click: in a tab)',

  // -------------------------------------------------------------------------
  // WORLD BUILDING FIELDS
  // -------------------------------------------------------------------------

  wbField_firstname: 'First name',
  wbField_lastname: 'Last name',
  wbField_age: 'Age',
  wbField_home: 'Home',
  wbField_family: 'Family',
  wbField_physical: 'General appearance',
  wbField_moral: 'Personality / Psychology',
  wbField_background: 'Backstory',
  wbField_notes: 'Free notes',
  wbField_type: 'Type',
  wbField_location: 'Location',
  wbField_description: 'Description',
  wbField_atmosphere: 'Atmosphere / Mood',
  wbField_history: 'History',
  wbField_inhabitants:
    'Inhabitants / Wildlife',
  wbField_owner: 'Owner',
  wbField_power: 'Power / Purpose',

  // -------------------------------------------------------------------------
  // SHEETS PANEL
  // -------------------------------------------------------------------------

    wbNameTaken: "Another sheet already has this name.",
    wbNameEmpty: "Give the sheet a name.",
    wbFolderNew: "New folder",
  wbFolderRename: "Rename folder",
  wbFolderDelete: "Delete folder",
  wbFolderDeleteText: "The sheets in this folder are kept and go back to the list.",
  wbFolderName: "Folder name",
wbFolderExists: "This folder name already exists.",
  wbFolderMove: "Move to a folder",
  wbFolderNone: "No folder",
  wbHistFolderCreate: "Folder created",
  wbHistFolderRename: "Folder renamed",
  wbHistFolderDelete: "Folder deleted",
  wbHistFolderMove: "Sheet moved",
  wbPanelTitle: 'Sheets',
  wbPanelEmpty:
    'Click a highlighted name in the text to show its sheet here. Ctrl+click opens it in a tab.',
  wbPanelOpenInTab: 'Open in a tab',
  wbSheetTabProfile: "Profile",
  wbSheetTabHistory: "Through the story",
  wbSheetTabRelations: "Relations",
wbSheetTabAll: "All",
  wbField_birthdate: "Date of birth",
  wbField_deathdate: "Date of death",
  wbField_founded: "Founded",
  wbField_created: "Created",
  wbPanelBackToList: 'All sheets',
  wbPanelSearchPlaceholder:
    'Search a sheet (name or alias)…',
  wbPanelFilterAll: 'All types',
  wbPanelNoResults:
    'No sheet matches your search.',
  wbPanelNoSheets: 'No sheets yet.',

  // -------------------------------------------------------------------------
  // CARDS VIEW
  // -------------------------------------------------------------------------

  wbCardsTitle: 'All sheets',
  wbCardsSearchPlaceholder:
    'Search (name, alias or sheet content)…',
  wbCardsFilterAll: 'All types',
  wbCardsFilterLabel: 'Type',
  wbCardsSortLabel: 'Sort by',
  wbCardsSortName: 'Name',
  wbCardsSortType: 'Type',
  wbCardsSortDate: 'Date',
  wbCardsSortReverseTitle: 'Reverse order',
  wbCardsGroupByType: 'Group by type',
  wbCardsSizeLabel: 'Card size',
  wbCardsSizeSmall: 'Small',
  wbCardsSizeMedium: 'Medium',
  wbCardsSizeLarge: 'Large',
  wbCardsCount: '{count} sheet(s)',
  wbCardsCountFiltered: '{shown} of {total} sheet(s)',
  wbCardsEmpty:
    'No sheets yet. Create one with the + button in the World Building section.',
  wbCardsNoResults:
    'No sheet matches your search or filter.',
  wbCardsResetFilters: 'Clear search and filters',
  wbCardsFilled: '{filled}/{total} fields',
  wbCardsFilledTitle:
    'Number of filled fields in this sheet',
  wbCardsNoContent: 'This sheet is still empty.',
  wbCardsCardTitle:
    'Click: open on the left • Ctrl+click: open in a tab',
  wbCardsGroupCount: '{count} sheet(s)',

  // -------------------------------------------------------------------------
  // RELATIONS VIEW
  // -------------------------------------------------------------------------

  wbRelTitle: 'Relationships',
  wbRelTabGraph: 'Graph',
  wbRelTabTree: 'Family tree',
  wbRelAdd: 'Relationship',
  wbRelAddTitle: 'Create a relationship between two sheets',
  wbRelModalAddTitle: 'New relationship',
  wbRelModalEditTitle: 'Edit relationship',
  wbRelSourceLabel: 'From sheet',
  wbRelTypeLabel: 'Relationship type',
  wbRelTargetLabel: 'Linked sheet',
  wbRelNoteLabel: 'Note (optional)',
  wbRelNotePlaceholder:
    'e.g. met during the war',
  wbRelSwap: 'Swap',
  wbRelSwapTitle:
    'Swap the starting sheet and the linked sheet',
  wbRelPreview: '“{source}” → {label} → “{target}”',
  wbRelSelectItem: '— Choose a sheet —',
  wbRelSelectRequired:
    'Choose both sheets to link.',
  wbRelSameItem:
    'A sheet cannot be linked to itself.',
  wbRelDuplicate:
    'This relationship already exists between these two sheets.',
  wbRelEdit: 'Edit',
  wbRelDelete: 'Delete',
  wbRelConfirmDelete:
    'Delete the relationship between "{source}" and "{target}"?',
  wbRelEmpty:
    'No relationships yet. Click "+ Relationship" to link two sheets.',
  wbRelNoSheets:
    'You need at least two sheets to create a relationship.',
  wbRelNoMatch:
    'No relationship matches the filters.',
  wbRelFilterTypeLabel: 'Sheets',
  wbRelFilterKindLabel: 'Relationships',
  wbRelFilterAll: 'All',
  wbRelShowIsolated:
    'Show sheets without relationships',
  wbRelResetLayout: 'Rearrange',
  wbRelResetLayoutTitle:
    'Recompute the layout (forgets manually moved positions)',
  wbRelZoomIn: 'Zoom in',
  wbRelZoomOut: 'Zoom out',
  wbRelFit: 'Fit to view',
  wbRelGraphHint:
    'Click: open the sheet • Ctrl+click: tab • Right-click a link: edit • Wheel: zoom • Drag the background: pan',
  wbRelTreeRootLabel: 'Starting person',
  wbRelTreeEmpty:
    'Choose a person to display their tree.',
  wbRelTreeNoFamily:
    'No family links (parent, spouse, sibling) yet.',
  wbRelTreeHint:
    'Click: open the sheet • Double-click: center the tree on this person',
  wbRelCount: '{count} relationship(s)',
  wbRelEdgeTitle:
    'Right-click: edit or delete',

  // -------------------------------------------------------------------------
  // WORKSPACE
  // -------------------------------------------------------------------------

  wbWsBtn: 'Workshop',
  wbWsBtnTitle:
    'Open the World Building workshop (cards, relationships, timeline)',
  wbWsTitle: 'Workshop',
  wbWsClose: 'Close the workshop (Esc)',
  wbWsTabsLabel: 'Workshop views',
  wbWsTabCards: "Sheets",
  wbWsTabRelations: 'Relationships',
  wbWsTabTimeline: 'Timeline',
  wbWsTabMap: "Map",
  wbWsTabPlan: 'Plan',
  wbHistMapImage: "Map image",
  wbTlAdd: 'New event',
  wbTlEmpty: 'No events yet. Create the first one to start the timeline.',
  wbTlFilterLabel: 'Filter by entry',
  wbTlFilterAll: 'All entries',
  wbTlNoMatch: 'No events for this entry.',
  wbTlUntitled: 'Untitled event',
  wbTlNoDate: 'No date',
  wbTlEdit: 'Edit',
  wbTlDelete: 'Delete',
  wbTlDeleteConfirm: 'Delete this event? This cannot be undone.',
  wbTlMoveEarlier: 'Move earlier',
  wbTlMoveLater: 'Move later',
  wbTlModalNew: 'New event',
  wbTlModalEdit: 'Edit event',
  wbTlFieldTitle: 'Title',
  wbTlFieldDate: 'Date (free text)',
  wbTlFieldDatePh: 'E.g. Year 342, spring',
wbTlFieldDescription: 'Description',
  wbTlFieldItems: 'Related entries',
  wbTlFieldItemsSearch: 'Search entries…',
  wbTlFieldChapters: 'Chapters where it is told',
  wbTlFieldColor: 'Color',
  wbTlColorNone: 'None',
  wbTlSave: 'Save',
  wbTlCancel: 'Cancel',
  wbTlFieldScenes: "Scenes where it is told",
  wbTlItemsNone: "No entry for this event.",
  wbTlItemsAdd: "Add an entry" + String.fromCharCode(8230),
  wbTlNoItemMatch: "No entry found.",
  wbTlAll: "All",
  wbTlNone: "None",
  wbTlChaptersSearch: "Filter" + String.fromCharCode(8230),
  wbTlChaptersEmpty: "No result.",
  wbSheetTlLabel: "Timeline",
  wbSheetTlNone: "No timeline event for this entry.",
  wbSheetTlOpen: "Open the timeline",
  // Workspace: undo / redo (Ctrl+Z / Ctrl+Y)
  wbHistUndone: 'Undone: {action}',
  wbHistRedone: 'Redone: {action}',
  wbHistNothingUndo: 'Nothing to undo',
  wbHistNothingRedo: 'Nothing to redo',
  wbHistTlCreate: 'new event',
  wbHistTlEdit: 'event edited',
  wbHistTlDelete: 'event deleted',
  wbHistTlMove: 'event moved',
  wbHistRelCreate: 'new relationship',
  wbHistRelEdit: 'relationship edited',
  wbHistRelDelete: 'relationship deleted',
  wbHistRelMoveNode: 'item moved',
  wbHistRelLayout: 'graph rearranged',
  wbHistItemCreate: 'item created',
  wbHistItemDelete: 'item deleted',
  wbHistItemRename: 'item renamed',
  wbHistItemEdit: 'item edited',
  wbHistItemIcon: 'icon changed',
  wbHistItemColor: 'color changed',
  wbHistItemAliases: 'aliases changed',
  wbHistItemReorder: 'items reordered',
  wbHistCategoryCreate: 'category created',
  wbHistCategoryEdit: 'category edited',
  wbHistCategoryDelete: 'category deleted',

  // -------------------------------------------------------------------------
  // STATUS BAR
  // -------------------------------------------------------------------------

  loadMusicTitle: 'Load music',
  noTrack: 'No track',
  prevTrackTitle: 'Previous track',
  playPauseTitle: 'Play / Pause',
  nextTrackTitle: 'Next track',

  statsNormal:
    '{words} words | {chars} ch. | Total: {total} w',
  statsSelected:
    '{words} sel. words | {chars} sel. ch. | Total: {total} w',
  statsSheetMode: 'Sheet mode',

  saveStatusPending: '● Unsaved changes',
  saveStatusSavedAt: '✓ Saved at {time}',
  saveStatusSaved: '✓ Saved',
  saveStatusError: '⚠ Save failed',
  closeTabUnsavedWarning:
    'The last save of "{name}" failed: closing this tab may lose unsaved changes. Close anyway?',

  // -------------------------------------------------------------------------
  // GENERAL MODALS
  // -------------------------------------------------------------------------

  newChapterModalTitle: 'New Chapter',
  chapterNamePlaceholder: 'Chapter name',
  newWBModalTitle: 'New {type}',
  wbNamePlaceholder: 'Item name',
  renameModalTitle: 'Rename',

  timer5: '5 minutes',
  timer15: '15 minutes',
  timer25: '25 minutes (Pomodoro)',
  timer60: '1 hour',
  timerCustomLabel:
    'Or custom duration (minutes)',
  timerCustomPlaceholder: 'e.g. 45',

  replaceModalTitle: 'Find / Replace',
  findPlaceholder: 'Search...',
  replacePlaceholder: 'Replace with...',
  replaceAllBtn: 'Replace all',

  globalSearchModalTitle:
    'Search across the project',
  globalSearchPlaceholder:
    'Search for a word, a name, a phrase...',
  globalSearchHint:
    'Type at least one character to start searching.',
  globalSearchNoResults: 'No results.',
  occurrences: '{count} occurrence(s)',

  prefWidthLabel: 'Page width',
  prefWidthNarrow:
    'Narrow (reading comfort)',
  prefWidthNormal: 'Normal',
  prefWidthLarge: 'Large',
  prefWidthXLarge: 'Extra large',
  prefFontLabel: 'Reading font',
  prefLineHeightLabel: 'Line spacing',
  settingsPreviewLabel: 'Preview',
  settingsPreviewSample: 'Once upon a time, on the shore of a grey sea, there was a small town where no one ever locked their door. On winter evenings, people told each other stories until the last candle went out.',
  prefLineCompact: 'Compact (1.4)',
  prefLineNormal: 'Normal (1.6)',
  prefLineAiry: 'Airy (1.8)',
  prefLineVeryAiry: 'Very airy (2.2)',
  prefUiFontSizeLabel:
    'Interface text size',
  prefUiFontLabel: 'Interface font',
  prefUiSizeSmall: 'Small',
  prefUiSizeNormal: 'Normal',
  prefUiSizeLarge: 'Large',
  prefUiSizeXLarge: 'Extra large',
  infoModalTitle: 'Information',
  defaultChapterName: 'Chapter',

  // -------------------------------------------------------------------------
  // STATISTICS
  // -------------------------------------------------------------------------

  statsModalTitle:
    'Writing statistics and journal',

  statsTabOverview: 'Overview',
  statsTabSessions: 'History',
  statsTabGoals: 'Goals',


  statsWordsUnit: 'words',

  statsRangeLabel: 'Period',
  statsRangeToday: 'Today',
  statsRangeWeek: 'This week',
  statsRangeMonth: 'This month',
  statsRangeYear: 'This year',
  statsRangeCustom: 'Custom period',
  statsCustomStart: 'Start date',
  statsCustomEnd: 'End date',

  statsSessionsCount: 'Sessions',
  statsWritingTime: 'Writing time',
  statsWrittenWords: 'Words written',
  statsAverageSession:
    'Average per session',
  statsAverageConcentration:
    'Average concentration',
  statsAverageEnergy: 'Average energy',

  statsStreakTitle: 'Writing streaks',
  statsCurrentStreak: 'Current streak',
  statsLongestStreak: 'Longest streak',
  statsActiveDays: 'Active days',
  statsStreakDays:
    '{count} consecutive writing day(s)',

  statsWritingCalendar: 'Writing calendar',
  statsCalendarWords: 'Words',
  statsCalendarDuration: 'Duration',
  statsCalendarPreviousMonth:
    'Previous month',
  statsCalendarNextMonth: 'Next month',
  statsCalendarToday: 'Today',

  statsActivityByDay: 'Activity by day',
  statsActivityByHour: 'Activity by hour',
  statsProductivityByWeekday:
    'Productivity by weekday',
  statsConcentrationByHour:
    'Concentration by hour',
  statsMoodProductivity:
    'Mood and productivity',

  statsSessionHistory: 'Session history',
  statsSessionProject: 'Project',
  statsSessionDocument: 'Documents',
  statsSessionDuration: 'Duration',
  statsSessionWords: 'Words',
  statsSessionConcentration: 'Concentration',
  statsSessionEnergy: 'Energy',
  statsSessionMood: 'Mood',
  statsSessionPomodoro: 'Pomodoro',
  statsSessionManual: 'Free session',
  statsSessionStartedAt: 'Start',
  statsSessionEndedAt: 'End',
  statsSessionNote: 'Note',
  statsSessionDetails: 'Session details',
  statsDeleteSession: 'Delete this session',
  statsConfirmDeleteSession:
    'Permanently delete this session from the history?',
  statsNoSessions:
    'No writing sessions for this period.',


  statsNoData: 'No writing data yet.',

  // -------------------------------------------------------------------------
  // PROJECT GOALS
  // -------------------------------------------------------------------------

  goalsTitle: 'Project goals',
  goalNew: 'New goal',
  goalEdit: 'Edit goal',
  goalName: 'Goal name',
  goalNamePlaceholder: 'e.g. First draft',
  goalDeadline: 'Deadline',
  goalNoDeadline: 'No deadline',
  goalProgressMode: 'Progress calculation',
  goalModeWords: 'Word count',
  goalModeManual: 'Manual progress',
  goalModeTime: "Writing time",
  goalTargetHours: "Hours to reach",
  goalTargetHoursPlaceholder: "e.g. 20",
  goalTimePeriod: "Period",
  goalPeriodTotal: "In total",
  goalPeriodDay: "Per day",
  goalPeriodWeek: "Per week",
  goalPeriodMonth: "Per month",
  goalTargetMinutes: "Minutes to reach",
  goalTargetMinutesPlaceholder: "e.g. 30",
  goalProgressDay: "{current} / {target} today",
  goalProgressWeek: "{current} / {target} this week",
  goalProgressMonth: "{current} / {target} this month",
  goalTimeProgress: "{current} / {target} since the goal was created",
  goalTargetWords: 'Word goal',
  goalTargetWordsPlaceholder: 'e.g. 80000',
  goalManualProgress: 'Current progress',
  goalManualProgressLabel: '{progress}%',
  goalSave: 'Save goal',
  goalDelete: 'Delete goal',
  goalConfirmDelete:
    'Permanently delete the goal "{name}"?',
  goalsNone:
    'No goals for this project. Add a deadline or word target to track your progress.',
  goalDaysRemaining:
    '{days} day(s) remaining',
  goalDueToday: 'Due today',
  goalOverdue: '{days} day(s) overdue',
  goalCompleted: 'Goal completed',
  goalWordsProgress:
    '{current} / {target} words',

  // -------------------------------------------------------------------------
  // UPDATES
  // -------------------------------------------------------------------------

  checkUpdatesMenuBtn:
    'Check for updates…',
  updateAvailableTitle: 'Update available',
  updateAvailableMessage:
    'Version {version} of Scriptorium is available. Do you want to download and install it?',
  updateDownloadBtn:
    'Download and install',
  updateLaterBtn: 'Later',
  updateReadyTitle: 'Update ready',
  updateReadyMessage:
    'Version {version} has been downloaded. It will be installed on next launch. Restart now?',
  updateRestartNowBtn: 'Restart now',
  updateUpToDateTitle: 'Updates',
  updateUpToDateMessage:
    'You are already using the latest version.',
  updateErrorTitle: 'Updates',
  updateErrorMessage:
    'Could not check for updates: {error}',

  // -------------------------------------------------------------------------
  // BACKUPS
  // -------------------------------------------------------------------------

  backupsModalTitle: 'Automatic backups',
  backupsDescription:
    "A timestamped backup is created automatically while you work. Restoring an earlier version replaces the project's current content (a backup of the current state is created first, as a safety net).",
  backupNoneYet:
    'No backups yet. They are created automatically while you write.',
  backupRestoreBtn: 'Restore',
  backupConfirmRestore:
    "Restore the backup from {date}?\n\nThe project's current content will be replaced (a backup of the current state will be created first, as a safety net).",
  backupRestoreSuccess:
    'Backup restored successfully.',
  backupRestoreError:
    'Error while restoring: ',
  unknownDate: 'Unknown date',
  backupVersionsTitle: 'My versions',
  backupVersionsDescription:
    'Create a version to keep a copy of the project at an important moment (for example before a rewrite). Versions are never deleted automatically.',
  backupVersionPlaceholder: 'Version name, e.g. Before rewriting chapter 3',
  backupCreateVersionBtn: 'Create version',
  backupVersionNameRequired: 'Please give the version a name.',
  backupVersionCreated: 'Version "{name}" created.',
  backupVersionCreateError: 'Error while creating the version: ',
  backupNoVersionYet: 'No versions yet.',
  backupUnnamedVersion: 'Unnamed version',
  backupDeleteVersionBtn: 'Delete',
  backupConfirmDeleteVersion: 'Permanently delete the version "{name}"?',
  backupDeleteVersionError: 'Error while deleting: ',
  backupConfirmRestoreVersion:
    "Restore the version \"{name}\" ({date})?\n\nThe project's current content will be replaced (a backup of the current state will be created first, as a safety net).",
  backupPreviewBtn: 'Preview',
  backupPreviewBack: '\u2190 Back',
  backupPreviewReadBack: '\u2190 Back to preview',
  backupPreviewLoading: 'Reading the backup…',
  backupPreviewError: 'Unable to read this backup: ',
  backupPreviewTotal: '{words} words in this backup, {current} today ({diff}).',
  backupPreviewWorld: 'World Building entries: {count} (today: {current}).',
  backupPreviewScenes: 'Scenes: {count} (today: {current}).',
  backupPreviewScreenplayHint:
    'For a screenplay, the preview only shows figures. Recovering a single scene will come later.',
  backupPreviewChaptersTitle: 'Chapters in this backup',
  backupPreviewAddedTitle: 'Chapters added since',
  backupPreviewNoChapter: 'No chapters in this backup.',
  backupPreviewWords: '{count} words',
  backupDiffIdentical: 'unchanged today',
  backupDiffModified: 'changed since ({diff} words)',
  backupDiffRemoved: 'deleted since',
  backupPreviewReadBtn: 'Read',
  backupPreviewRecoverBtn: 'Recover',
  backupPreviewRecoverHint:
    '"Recover" adds a copy of the chapter to the project: the current chapter is not changed.',
  backupPreviewRecovered: 'Chapter recovered as "{name}".',
  backupPreviewRecoverError: 'Unable to recover this chapter.',
  backupPreviewRestoreAll: 'Restore the whole project',
  backupPreviewEmptyChapter: '(empty chapter)',
  backupCopySuffixDate: 'version of {date}',
  backupCompareBtn: 'Compare',
  backupCompareHint:
    'Backup text compared with today’s text: words deleted since are struck through in red, words added are underlined in green.',
  backupCompareSummary: '{added} word(s) added, {removed} word(s) deleted.',
  backupCompareApprox: '(Very long chapter: paragraphs are compared one by one.)',

  // -------------------------------------------------------------------------
  // GRAMMAR CHECKER
  // -------------------------------------------------------------------------

  nativeSpellcheckLabel:
    'Native spellchecker',
  grammarToggleLabel: 'Grammar checking',
  grammarConfigureBtn: 'Configure…',
  grammarPickyLabel: 'Picky mode (style, typography, repetitions)',
  grammarInstallFromEditor:
    'LanguageTool is installed from the editor.',
  grammarModalTitle:
    'Grammar checker (LanguageTool)',
  grammarModalIntro:
    'Scriptorium can use LanguageTool locally, fully offline, to detect grammar, agreement and conjugation mistakes (in addition to the built-in spell checker).',
  grammarJavaLabel: 'Java:',
  grammarJavaOk: '✅ detected',
  grammarJavaMissing: '❌ not found',
  grammarJavaOutdated:
    '⚠️ version {version} too old (17+ required)',
  grammarJavaMissingHint:
    'LanguageTool requires Java 17 or higher. Install it from java.com, then check again.',
  grammarJavaOutdatedHint:
    'LanguageTool requires Java 17 or higher; the installed version is too old to run it. Install Java 17+ (e.g. Eclipse Temurin), then check again.',
  grammarFolderLabel: 'LanguageTool folder:',
  grammarFolderNotSet: 'not configured',
  grammarSelectFolderBtn:
    'Choose the LanguageTool folder…',
  grammarAutoInstallBtn:
    'Install LanguageTool automatically (~200 MB)',
  grammarOrManualLabel: 'or manually',
  grammarOpenJavaBtn:
    'Open java.com to install Java',
  grammarInstallDownloading:
    'Downloading LanguageTool… {percent}%',
  grammarInstallExtracting:
    'Extracting the archive…',
  grammarInstallError:
    '❌ Automatic install failed: {error}',
  grammarDownloadHint:
    'Download LanguageTool Desktop/Server (languagetool-server.jar) from languagetool.org/download, unzip it anywhere, then select that folder here.',
  grammarInvalidFolder:
    'This folder does not contain a valid languagetool-server.jar file.',
  grammarRecheckBtn: 'Recheck',
  grammarStatusChecking: 'Checking…',
  grammarStatusStarting:
    'Starting the local LanguageTool server…',
  grammarStatusReady:
    '✅ LanguageTool server running (offline, port {port}).',
  grammarStatusError:
    '❌ Could not start LanguageTool: {error}',
  grammarStatusDisabled:
    'Grammar checking is disabled.',
  grammarCheckFailedAlert:
    'Grammar checking failed and was disabled: {error}\n\nFix the issue then click "Recheck" in Settings.',
  grammarIgnoreBtn: 'Ignore',
  grammarNoSuggestions: 'No suggestions',
  grammarStatusBarReady: 'Grammar ✓',
  grammarStatusBarReadyTitle:
    'Grammar checking active (click to configure)',
  grammarStatusBarStarting: 'Grammar…',
  grammarStatusBarStartingTitle:
    'Starting the LanguageTool server…',
  grammarStatusBarError: 'Grammar ⚠',
  grammarStatusBarErrorTitle:
    'Grammar checking enabled but unavailable (click to diagnose)',

  // -------------------------------------------------------------------------
  // ALERTS AND ERRORS
  // -------------------------------------------------------------------------

  nothingToExport: 'Nothing to export.',
  exportTxtSuccess:
    'TXT export successful!',
  exportTxtError: 'Error during TXT export: ',
  exportMdSuccess:
    'Markdown export successful!',
  exportMdError:
    'Error during Markdown export: ',
  exportTableOfContents: 'Contents',
  exportDocumentItem: 'Export document…',
  exportModalTitle: 'Export document',
  exportSectionDocument: 'Document',
  exportFormatLabel: 'File format',
  exportFormatPdf: 'PDF (.pdf)',
  exportFormatDocx: 'Word (.docx)',
  exportFormatTxt: 'Plain text (.txt)',
  exportFormatMd: 'Markdown (.md)',
  exportTemplateLabel: 'Template',
  exportTemplateManuscript: 'Standard manuscript',
  exportTemplateNovel: 'Novel (book layout)',
    exportTemplatePocket: 'Paperback (11 × 18 cm)',
    exportTemplateLarge: 'Trade paperback (15.5 × 24 cm)',
  exportTemplateHint: 'Changing the template replaces the layout settings.',
  exportSectionTitlePage: 'Title page',
  exportTitlePageEnabled: 'Add a title page',
  exportTitleLabel: 'Title',
  exportSubtitleLabel: 'Subtitle',
  exportShowAuthor: 'Show the author',
  exportAuthorLabel: 'Author',
  exportAuthorPlaceholder: 'Your name or pen name',
  exportSectionContent: 'Content',
  exportChaptersLabel: 'Chapters to export ({count}/{total})',
  exportCheckAll: 'Select all',
  exportUncheckAll: 'Deselect all',
  exportNoChapters: 'This project has no chapters.',
  exportTocOption: 'Table of contents',
  exportChapterNewPage: 'Start each chapter on a new page',
  exportSceneSeparators: 'Replace scene breaks (***, #…) with',
  exportSeparatorBlank: 'Blank line',
  exportIgnoreEmptyLines: 'Ignore blank lines between paragraphs',
  exportKeepFormatting: "Keep the editor's fonts, sizes and colours",
  exportSectionLayout: 'Layout',
  exportLayoutTextHint: 'Layout settings only apply to PDF and Word.',
  exportPageSize: 'Page size',
  exportPageA4: 'A4',
  exportPageA5: 'A5',
  exportPageLetter: 'US Letter',
    exportPagePocket: 'Paperback (11 × 18 cm)',
    exportPageLarge: 'Trade (15.5 × 24 cm)',
  exportFontFamily: 'Font',
  exportFontSize: 'Text size (pt)',
  exportLineHeight: 'Line spacing',
  exportLineSingle: 'Single (1)',
  exportLine115: '1.15',
  exportLine15: '1.5',
  exportLineDouble: 'Double (2)',
  exportLineCustom: 'Other value…',
  exportLineCustomValue: 'Line spacing value',
  exportMargins: 'Margins (cm)',
  exportIndent: 'First-line indent (cm)',
  exportJustify: 'Justified text',
  exportPageNumbers: 'Page numbers',
  exportRunningHeader: 'Author and title at the top of pages',
  exportCancelBtn: 'Cancel',
  exportConfirmBtn: 'Export',
  exportPreviewTitle: 'Preview',
  exportPreviewHint: 'Approximate preview: the text is not split into pages, and page numbers and the header only appear in the final file.',
  exportPreviewTruncated: 'Only the beginning of the document is shown.',
  exportPreviewNoLayout: 'No preview for plain text and Markdown: these formats have no layout.',
  exportPreviewError: 'The preview could not be displayed. You can still export.',
  exportFormatOdt: 'OpenDocument (.odt)',
  exportOdtSuccess: 'ODT export successful!',
  exportOdtError: 'Error during ODT export: ',
  exportSectionBible: 'World bible',
  exportBibleMode: 'Include the world bible',
  exportBibleModeNone: 'No',
  exportBibleModeAppendix: 'As an appendix, after the novel',
  exportBibleModeOnly: 'Alone (without the chapters)',
  exportBibleCategories: 'Categories to include:',
  exportBiblePortraits: 'Portraits (preview, PDF, Word and ODT)',
  exportBibleRelations: 'Relations between entries',
  exportBibleTimeline: 'Timeline events',
  exportBibleTitle: 'World bible',
  exportBibleRelationsTitle: 'Relations',
  exportBibleTimelineTitle: 'Timeline',
  exportBibleEmpty: 'The world bible has no entries yet.',
  exportInProgress: 'Exporting…',
  exportAlreadyRunning: 'An export is already running. Please wait until it finishes.',
  whatsNewTitle: 'What’s new?',
  whatsNewIntro: 'Scriptorium has been updated. Here is what’s new:',
  chapterStatusMenuTitle: 'Chapter status',
  chapterStatusTodo: 'To write',
  chapterStatusDraft: 'Draft',
  chapterStatusRevision: 'In revision',
  chapterStatusDone: 'Done',
  chapterColorLabel: 'Color',
  chapterColorReset: 'Back to the status color',
  chapterTargetLabel: 'Word goal',
  chapterTargetPlaceholder: 'None',
  chapterTargetUnit: 'words',
  chapterTargetProgress: '{words} / {target} words ({percent}%)',
  prefWbLinksLabel: 'World bible links in the text',
  prefWbLinksHint:
    'Entry names are coloured and clickable, with a preview on hover. When turned off, the text stays plain, but the "Mentioned in" list of each entry keeps working.',
  sessionNewTitle: 'New session',
  sessionPanelStatsLink: 'Statistics and goals \u2192',
  sessionCurrentDocument: 'Chapter: {name}',
  sessionReviewTitle: 'Session review',
  sessionMoodQuestion: 'How did this session go?',
  sessionSkipShort: 'Skip',
  sessionReviewHint: 'The session is already saved. These details are optional.',
  focusModeBtn: 'Focus',
  focusModeBtnTitle: 'Focus mode: hides everything but the page (F11)',
  focusModeExit: 'Exit',
  focusModeExitTitle: 'Exit focus mode (F11 or Esc)',
  prefFocusDimLabel: 'Focus mode: dim the other paragraphs',
  wbTlChipRemove: 'Remove',
  autoRepTabSearch: 'Find / Replace',
  autoRepTabAuto: 'Auto-replace',
  autoRepEnabled: 'Enable auto-replace in this book',
  autoRepHint: 'When you finish a word from the list (space, punctuation or Enter), it is replaced. Ctrl+Z undoes the replacement. Each book has its own list.',
  autoRepFrom: 'Typed word',
  autoRepTo: 'Replaced with',
  autoRepFromPlaceholder: 'e.g. btw',
  autoRepToPlaceholder: 'e.g. by the way',
  autoRepAdd: 'Add',
  autoRepDelete: 'Delete',
  autoRepEmpty: 'No replacements yet.',
  autoRepWarnWord: 'A single word, without spaces or punctuation: otherwise it will never be replaced.',
  autoRepWarnDuplicate: 'This word is already in the list: only the first line counts.',
  autoRepWarnEmpty: 'The replacement text is empty: this line is ignored.',
  notesBtn: 'Notes',
  notesBtnTitle: 'Chapter notes: open or close the panel',
  notesPanelTitle: 'Notes',
  notesPanelClose: 'Close the panel',
  notesChapterLabel: 'Chapter note',
  notesChapterPlaceholder: 'Ideas, reminders, things to fix…',
  notesChapterHint: 'Saved automatically. Never exported.',
  notesPanelEmpty: 'Open a chapter to see its note.',
  commentsLabel: 'Comments',
  commentAddBtn: 'Comment on selection',
  commentAddTitle: 'Select a passage of the chapter, then click here (or Ctrl+Alt+M)',
  commentHideResolved: 'Hide resolved',
  commentPlaceholder: 'Your comment… (Ctrl+Enter to save)',
  commentSave: 'Save',
  commentCancel: 'Cancel',
  commentEdit: 'Edit',
  commentResolve: '\u2713 Resolved',
  commentReopen: 'Reopen',
  commentDelete: 'Delete the comment (the text does not change)',
  commentDeleteConfirm: 'Delete?',
  commentMissing: 'passage deleted',
  commentEdited: 'edited',
  commentGoTitle: 'Go to the passage',
  commentEmpty: 'No comments. Select a passage of the text, then press Ctrl+Alt+M.',
  commentErrNoSelection: 'Select a passage of the chapter first.',
  commentErrOverlap: 'This passage overlaps a passage that already has a comment. Choose another passage.',
  commentErrLost: 'The text changed in the meantime: select the passage again.',
  commentBubbleLabel: 'Comment',
  commentBubbleShow: 'Show in panel',
  replaceWholeWord: 'Whole word',
  replaceMatchCase: 'Match case',
  replaceCountNone: 'No matches.',
  replaceCountChapter: '{count} match(es) in this chapter.',
  replaceCountScene: '{count} match(es) in this scene.',
  replaceCountChapters: '{count} match(es) in {places} chapter(s).',
  replaceCountScenes: '{count} match(es) in {places} scene(s).',
  replaceFindLabel: 'Find',
  replaceWithLabel: 'Replace with',
  replaceScopeGroup: 'Replace scope',
  replaceScopeChapter: 'This chapter',
  replaceScopeProject: 'Whole project',
  replaceScopeScene: 'This scene',
  replaceScopeScreenplay: 'Whole screenplay',
  replaceWholeWordHint: 'Whole word: "cat" does not find "catalog"',
  replaceMatchCaseHint: 'Match case: "Paris" does not find "paris"',
  importPreviewTitle: 'Import preview',
  importPreviewProjectName: 'Project name',
  importPreviewNameTaken: 'A project with this name already exists: this one will be named "{name}".',
  importPreviewSummary: 'Format: {format}, {count} of {total} chapter(s), {words} words',
  importPreviewFormatTxt: 'Plain text (.txt)',
  importPreviewRejoin: 'Rejoin broken lines',
  importPreviewRejoinSuggested: '(recommended for this file)',
  importPreviewRejoinHint: 'For text wrapped at a fixed width: lines of the same paragraph are joined.',
  importPreviewBlankLines: 'Blank lines between paragraphs',
  importPreviewBlankAuto: 'Automatic (recommended)',
  importPreviewBlankRemove: 'Remove all',
  importPreviewBlankKeep: 'Keep all',
  importPreviewBlankFound: '{count} blank line(s) in the document.',
  importPreviewBlankHintAuto: 'Blank lines that simply separate paragraphs are removed; larger gaps (scene breaks) are kept, only once.',
  importPreviewBlankHintRemove: 'All blank lines are removed.',
  importPreviewBlankHintKeep: 'Blank lines are kept as they are.',
  importPreviewBlankMark: 'Blank line',
  importPreviewReloading: 'Analyzing the file…',
  importPreviewChapters: 'Chapters',
  importPreviewInclude: 'Import this chapter',
  importPreviewWords: '{count} words',
  importPreviewMerge: 'Merge',
  importPreviewMergeHint: 'Merge with the previous chapter (which keeps its name)',
  importPreviewDefaultChapter: 'Chapter {n}',
  importPreviewSelect: 'Select a chapter to see its text.',
  importPreviewEmptyChapter: 'This chapter is empty.',
  importPreviewTruncated: 'Preview limited to the beginning of the chapter: the full text will be imported.',
  importPreviewReset: 'Reset',
  importPreviewImport: 'Import',
  importPreviewNoneSelected: 'Select at least one chapter to import.',
  exportFountainItem: 'Fountain (.fountain)',
  exportFountainSuccess: 'Fountain export successful!',
  exportFountainError: 'Error during Fountain export: ',
  screenplayImportSummary: 'Fountain screenplay: {scenes} scene(s), {characters} character(s), {words} words',
  screenplayImportLanguageFr: 'French conventions detected (JOUR, NUIT…).',
  screenplayImportLanguageEn: 'English conventions detected (DAY, NIGHT…).',
  screenplayImportScenes: 'Scenes',
  screenplayImportNoHeading: '(no heading)',
  screenplayImportSelect: 'Select a scene to see its content.',
  screenplayImportEmptyScene: 'This scene is empty.',
  screenplayImportTruncated: 'Preview limited to the beginning of the scene: the full scene will be imported.',
  exportFormatEpub: 'E-book ePub (.epub)',
  exportEpubSuccess: 'ePub export successful!',
  exportEpubSuccessNoCover: 'ePub export successful, but without a cover: the chosen image cannot be found or is not a JPG or PNG image.',
  exportEpubError: 'Error during ePub export: ',
  exportEpubLayoutHint: 'In an e-book, the font, text size and margins are chosen by the reader on their device.',
  exportEpubCover: 'Cover',
  exportEpubNoCover: 'No image',
  exportEpubChooseCover: 'Choose an image…',
  exportEpubRemoveCover: 'Remove',
  exportEpubCoverHint: 'JPG or PNG image, preferably portrait (for example 1600 x 2560 pixels). Without an image, the book opens on the title page.',
  exportEpubCoverThumbAlt: 'Cover preview',
  exportEpubCoverMissing: 'Image not found, or not a JPG or PNG image: the book will be exported without a cover.',
  exportEpubCoverSmall: 'Small image (less than 1000 pixels high): it may look blurry on an e-reader.',
  exportPdfSuccess:
    'PDF export successful!',
  exportPdfError:
    'Error during PDF export: ',
  exportDocxSuccess:
    'DOCX export successful!',
  exportDocxError:
    'Error during DOCX export: ',
  exportProjectError:
    'Error during project export: ',
  confirmDeleteItem:
    'Do you really want to delete "{name}"?',
  replaceNoChapterOpen:
    'Open a chapter first, or check "whole project".',
  replaceNoneInChapter:
    'No occurrence found in this chapter.',
  replaceNoneInProject:
    'No occurrence found in the project.',
  replaceDoneInChapter:
    '{count} occurrence(s) replaced.',
  replaceDoneInProject:
    '{count} occurrence(s) replaced across {chapters} chapter(s).',
  loadingBackups: 'Loading...',
  itemNotFound:
    'Item not found (deleted?)',
  initErrorSuffix:
    '\n\nOpen the console (Ctrl+Shift+I) for more details.',
  menuInitErrorPrefix:
    'An error occurred while loading the project list:\n\n',

  // -------------------------------------------------------------------------
  // INTERFACE: TEXTS PREVIOUSLY HARD-CODED (1.5.1)
  // -------------------------------------------------------------------------
  exportDialogTxt: 'Export as TXT',
  exportDialogMd: 'Export as Markdown',
  exportDialogPdf: 'Export as PDF',
  exportDialogDocx: 'Export as DOCX',
  exportDialogOdt: 'Export as ODT',
  exportDialogEpub: 'Export as ePub',
  exportDialogProject: 'Export the full project',
  exportFilterText: 'Text file',
  exportFilterProject: 'Scriptorium project',
  exportFullSuffix: ' - Complete',
  kbdAccents: 'Ctrl+` Ctrl+\' Ctrl+Shift+^ Ctrl+Shift+: Ctrl+,',
  kbdGlobalSearch: 'Ctrl+Shift+F',
  kbdSwitchTab: 'Ctrl+Tab / Ctrl+Shift+Tab',
  kbdZoomWheel: 'Ctrl+Wheel',
  kbdCtrlClick: 'Ctrl+Click',
  kbdDelete: 'Delete',
  kbdMiddleClick: 'Middle-click',
  kbdActivate: 'Enter / Space',
  kbdEscape: 'Esc',
  kbdRedo: 'Ctrl+Y / Ctrl+Shift+Z',
  fontSizeDecrease: 'Decrease size',
  fontSizeIncrease: 'Increase size',
  grammarSuggDelete: '(delete)',
  grammarSuggSpace: '(space)',
  grammarSuggDeleteTitle: 'Delete this passage',
  grammarSuggSpaceTitle: 'Replace with a space',
  grammarSuggReplaceWith: 'Replace with \u201C{value}\u201D',
  grammarSuggPossibleError: 'Possible error.',
  screenplayDataMissingTitle: 'Screenplay data unavailable',
  screenplayDataMissingText:
    'This project is marked as a screenplay, but its screenplay data is missing.',

  // Chapter actions: Undo / Redo message (Ctrl+Z / Ctrl+Y)
  phUndo: 'Undo',
  phRedo: 'Redo',
  phChapterDeleted: 'Chapter “{name}” deleted',
  phChapterCreated: 'Chapter “{name}” created',
  phChapterRenamed: 'Chapter “{previous}” renamed to “{name}”',
  phChaptersReordered: 'Chapters reordered',
  phChapterDeleteUndone: 'Deletion of chapter “{name}” undone',
  phChapterCreateUndone: 'Creation of chapter “{name}” undone',
  phChapterRenameUndone: 'Rename undone: the chapter is called “{previous}” again',
  phChaptersReorderUndone: 'Chapter reordering undone',
  phConfirmUndoCreate: 'This chapter contains text. Undoing its creation will delete it. Continue?',
  phConfirmRedo: 'This chapter contains text. Redoing this action will delete it. Continue?',
  phUndoFailed: 'Cannot undo: {reason} The chapter history has been cleared.',
  phRedoFailed: 'Cannot redo: {reason} The chapter history has been cleared.',
  phReasonNotEmpty: 'the chapter contains text.',
  phReasonNameExists: 'a chapter already has this name.',
  phReasonMissing: 'the chapter can no longer be found.',
  phReasonChanged: 'the chapters have changed in the meantime.',
  phReasonUnavailable: 'this action is not available in this project.',
  phReasonError: 'an unexpected error occurred.',
  phTypoFixed: 'Typography fixed: {count} correction(s) in {chapters} chapter(s)',
  phTypoUndone: 'Typography corrections undone in {chapters} chapter(s)',
  phTypoFixedScenes: 'Typography fixed: {count} correction(s) in {scenes} scene(s)',
  phTypoUndoneScenes: 'Typography corrections undone in {scenes} scene(s)',
  phSceneCommentDeleted: 'Comment deleted',
  phSceneCommentDeleteUndone: 'Comment deletion undone',
  phCommentDeleted: 'Comment deleted (chapter “{name}”)',
  phCommentDeleteUndone: 'Comment deletion undone (chapter “{name}”)',
  typoTab: 'Typography',
  typoLanguageLabel: 'Text language',
  typoLanguageAuto: 'Auto',
  typoLanguageAutoHint: 'Interface language',
  typoLanguageFr: 'French',
  typoLanguageEn: 'English',
  typoSpacingLabel: 'Punctuation spaces',
  typoSpacingStandard: 'No-break',
  typoSpacingStandardHint: 'No-break space before colons and inside guillemets, narrow no-break space before ; ! ?',
  typoSpacingThin: 'Thin',
  typoSpacingThinHint: 'Narrow no-break space everywhere: colons, guillemets and ; ! ?',
  typoSpacingQuebec: 'Quebec',
  typoSpacingQuebecHint: 'Quebec usage: no-break space before colons and inside guillemets, none before ; ! ?',
  typoDialogueLabel: 'Dialogue',
  typoDialogueAny: 'Any',
  typoDialogueQuotes: 'Guillemets',
  typoDialogueDash: 'Dashes',
  typoDialogueHint: 'Expected dialogue style: differences are reported, never fixed automatically',
  typoScopeGroup: 'Analysis scope',
  typoAnalyze: 'Analyze',
  typoCategoriesLabel: 'Checked rules',
  typoCatApostrophes: 'Apostrophes',
  typoCatQuotes: 'Quotes',
  typoCatPunctuation: 'Punctuation',
  typoCatSpaces: 'Spaces',
  typoCatEllipsis: 'Ellipses',
  typoCatDashes: 'Dashes',
  typoCatNumbers: 'Numbers',
  typoCatDigits: 'Digits',
  typoCatDialogue: 'Dialogue',
  typoReportOnlyHint: 'To check: reported, never fixed automatically',
  typoHint: 'Choose the scope and rules, then click Analyze.',
  typoNone: 'No typography issues found.',
  typoSummaryChapter: '{count} issue(s) found in this chapter',
  typoSummaryProject: '{count} issue(s) found in {chapters} chapter(s)',
  typoTruncated: '(only the first {count} are listed)',
  typoNoChapter: 'Open a chapter to analyze it, or choose Whole project.',
  typoUnavailable: 'Typography applies to chapters: it is not available for a screenplay.',
  typoError: 'An unexpected error occurred.',
  typoCaseChanged: 'This passage has changed since the analysis: the list has been updated.',
  typoGoTo: 'Go to',
  typoGoToHint: 'Open the chapter and select the passage',
  typoFix: 'Fix',
  typoIgnore: 'Ignore',
  typoIgnoreHint: 'Stop reporting this case',
  typoToCheck: 'To check',
  typoNothing: 'removed',
  typoSpaceNormal: 'space',
  typoSpaceNbsp: 'no-break',
  typoSpaceThin: 'thin',
  typoShowMore: 'Show more ({count} left)',
  typoFixAll: 'Fix all',
  typoFixAllHint: 'Fixes every case in the chosen scope, except those to check. Can be undone.',
  typoFixedAll: '{count} correction(s) in {chapters} chapter(s).',
  typoFixedAllScenes: '{count} correction(s) in {scenes} scene(s).',
  typoNoScene: 'Open a scene to analyze it, or choose Whole screenplay.',
  typoSummaryScene: '{count} issue(s) found in this scene',
  typoSummaryScreenplay: '{count} issue(s) found in {scenes} scene(s)',
  typoGoToSceneHint: 'Open the scene and select the passage',
  typoNothingFixed: 'Nothing to fix automatically.',
  typoRestore: 'Restore ignored cases ({count})',
  typoRestoreConfirm: 'Confirm restore?',
  typoRestoreHint: 'Ignored cases will be reported again.',
  typoRestored: '{count} ignored case(s) restored.',
  exportFixTypography: 'Fix typography (in the exported file only)',
    dropCaps: 'Drop cap at the start of chapters',
    dropCapStyle: 'Drop cap style',
    dropCapClassic: 'Classic (3 lines)',
    dropCapSmall: 'Discreet (2 lines)',
    dropCapLarge: 'Large (4 lines)',
    dropCapBold: 'Bold',
    dropCapItalic: 'Italic',
    dropCapColor: 'Burgundy',
    dropCapFramed: 'Framed',
    dropCapFilled: 'White on black',
    dropCapsHint: 'Enlarges the first letter of each chapter, here and in exported files. The text itself is not changed.',
  importPreviewTypo: 'Fix the typography of the imported text',
  importPreviewTypoHint: 'Apostrophes, quotation marks, spaces, ellipses: fixed in the preview and in the project. Dialogue and digits are never changed.',
  importPreviewTypoCount: '{count} typographic fix(es) in the selected chapters.',
  typoTypingLabel: 'While typing',
  typoTyping: 'Fix as you type',
  typoTypingHint: 'Apostrophes, quotes and ellipses are fixed as you type, as well as spaces typed before : ; ! ? in French. Ctrl+Z right after brings back what you typed.',
  sceneSepLabel: 'Scene breaks',
  sceneSepHint: 'Finds lines made only of symbols (***, * * *, #, ~ ~ ~…) and replaces them all with the chosen style. Paragraph formatting is kept; Ctrl+Z undoes.',
  sceneSepStyleLabel: 'Scene break style',
  sceneSepFind: 'Find',
  sceneSepUnify: 'Make uniform',
  sceneSepNone: 'No scene break found.',
  sceneSepSummary: '{count} scene break(s), {variants} different form(s).',
  sceneSepUniform: 'All scene breaks already use the chosen style.',
  sceneSepUnified: '{count} scene break(s) replaced in {chapters} chapter(s).',
  sceneSepScopeChanged: 'The scope changed: click Find again.',
  phSceneDeleted: 'Scene deleted: “{name}”',
  phSceneCreated: 'Scene created: “{name}”',
  phSceneRenamed: 'Scene renamed: “{previous}” is now “{name}”',
  phSceneTitleChanged: 'Scene working title changed',
  phScenesReordered: 'Scenes reordered',
  phSceneDeleteUndone: 'Deletion undone: “{name}” is back',
  phSceneCreateUndone: 'Creation undone: “{name}” has been removed',
  phSceneRenameUndone: 'Rename undone: the scene is called “{previous}” again',
  phSceneTitleUndone: 'Working title change undone',
  phScenesReorderUndone: 'Scene reordering undone',
  phSceneConfirmUndoCreate: 'This scene has been modified since it was created. Undoing its creation will delete it. Continue?',
  phSceneConfirmRedo: 'This scene has been modified. Redoing this action will delete it. Continue?',
  phSceneUndoFailed: 'Cannot undo: {reason} The scene history has been cleared.',
  phSceneRedoFailed: 'Cannot redo: {reason} The scene history has been cleared.',
  phSceneReasonNotEmpty: 'the scene has been modified.',
  phSceneReasonNameExists: 'the scene already exists.',
  phSceneReasonMissing: 'the scene can no longer be found.',
  phSceneReasonChanged: 'the scenes have changed in the meantime.',
};

export const dict = {
  fr,
  en
};
