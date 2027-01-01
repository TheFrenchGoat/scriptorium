// Textes de l'interface en francais. Le francais fait autorite : chaque entree doit
// exister aussi dans dict-en.ts.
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
  settingsSectionToolbar: 'Barre d’outils',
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
