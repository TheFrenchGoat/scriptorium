// Notes de version affichees par la fenetre "Quoi de neuf".
// Pour une nouvelle version : ajouter un bloc EN TETE du tableau.

export interface WhatsNewEntry {
  version: string;
  fr: string[];
  en: string[];
}

export const WHATS_NEW: WhatsNewEntry[] = [
  {
    version: "1.12.0",
    fr: [
      "Carte : de vrais calques, avec un panneau à droite pour les afficher, les verrouiller et les ranger.",
      "Carte : tournez, retournez et sélectionnez plusieurs éléments à la fois, et choisissez la couleur de chaque territoire.",
      "Carte : côtes, pinceau doux, masques, semis d’éléments et nouveaux tampons.",
      "Carte : racontez votre histoire avec des textes, des lignes, des notes et des voyages ; créez des villes et posez vos propres images.",
      "Carte : export en image amélioré, et grandes cartes plus fluides.",
      "Mode lecture pour les romans et les scénarios, avec le bouton « Lecture ». Un scénario s’affiche avec les mêmes pages que le PDF, et un rôle peut être surligné.",
      "Lettrines à l’export des romans, avec 8 styles au choix.",
      "Répétitions : un bouton repère les mots répétés trop près les uns des autres et vous y emmène.",
      "Dictionnaire : synonymes triés du plus proche au plus éloigné, remplacement du mot en un clic, accents et petites fautes pardonnés, bouton « Retour ».",
      "Barre d’outils à votre goût : masquez et déplacez les boutons, ou choisissez la barre simple. Clic droit sur la barre, ou Paramètres, onglet Barre d’outils.",
      "Statistiques et objectifs : suivez un seul projet ou tous vos projets ensemble, aussi depuis l’accueil.",
      "Statistiques : les mots écrits sans lancer de session comptent aussi, avec un nouveau graphique des mots écrits par jour. Elles peuvent être remises à zéro dans Paramètres, onglet Sessions et minuteur.",
      "Compteur d’utilisation anonyme, seulement si vous l’acceptez. Le choix se change dans Paramètres, onglet Crédits.",
      "Corrections : la barre d’outils tient mieux sur les petits écrans, et la règle ne passe plus sous son bouton.",
      "À savoir : un projet modifié avec cette version, puis rouvert et enregistré avec la 1.11, perd les nouveautés de la carte."
    ],
    en: [
      "Map: true layers, with a panel on the right to show, lock and arrange them.",
      "Map: rotate, flip and select several items at once, and choose the color of each territory.",
      "Map: coastlines, soft brush, masks, scattered items and new stamps.",
      "Map: tell your story with text, lines, notes and journeys; create towns and place your own images.",
      "Map: improved image export, and smoother large maps.",
      "Reading mode for novels and screenplays, with the “Read” button. A screenplay shows the same pages as the PDF, and one role can be highlighted.",
      "Drop caps when exporting novels, with 8 styles to choose from.",
      "Repetitions: a button finds words repeated close together and takes you to them.",
      "French dictionary: synonyms sorted from closest to most distant, one-click word replacement, accents and small typos forgiven, and a Back button.",
      "A toolbar to your taste: hide and move buttons, or pick the simple bar. Right-click the toolbar, or go to Settings, Toolbar tab.",
      "Statistics and goals: follow one project or all your projects together, also from the home screen.",
      "Statistics: words written without starting a session count too, with a new chart of words written per day. They can be reset in Settings, in the sessions and timer tab.",
      "Anonymous usage counter, only if you accept it. You can change your choice in Settings, Credits tab.",
      "Fixes: the toolbar fits small screens better, and the ruler no longer runs under its button.",
      "Good to know: a project edited with this version, then reopened and saved with 1.11, loses the new map features."
    ]
  },
  {
    version: "1.11.0",
    fr: [
      "Fiches rang\u00e9es en parties, fiche Personnage plus riche et fiche d\u00e9taill\u00e9e au choix, fiches de base modifiables, mod\u00e8les (cr\u00e9ature, plante, faction, magie\u2026) et rubriques vides masqu\u00e9es en mode lecture. Une fiche peut aussi \u00eatre cr\u00e9\u00e9e depuis l\u2019Atelier.",
      "Fiches plus agr\u00e9ables \u00e0 remplir : en-t\u00eate compact, sommaire des parties, vraie lecture, menu \u00ab \u2026 \u00bb, et un onglet qui montre ce que la fiche devient au fil de l\u2019histoire.",
      "Changez le type d\u2019une fiche, modifiez une relation et sa note, ajoutez un \u00e9v\u00e9nement de la frise ou exportez une seule fiche, sans quitter la fiche.",
      "Volet des fiches en arborescence : dossiers dans les dossiers, glisser-d\u00e9poser, recherche dans tout le contenu.",
      "Atelier : renommer, dupliquer, donner une couleur ou des \u00e9tiquettes \u00e0 plusieurs fiches \u00e0 la fois ; le tri, les filtres et le dossier ouvert sont gard\u00e9s.",
      "Carte : posez aussi vos personnages, factions et cr\u00e9atures. Coh\u00e9rence : une entr\u00e9e par fiche, avec un acc\u00e8s direct au chapitre.",
      "Mod\u00e8les de fiches : rubriques \u00e0 d\u00e9placer \u00e0 la souris, et reprise des mod\u00e8les de vos autres projets.",
      "Texte coll\u00e9 depuis Word ou ailleurs : chaque ligne devient un vrai paragraphe, et le retrait de premi\u00e8re ligne s\u2019applique partout.",
      "Grille d\u2019intrigue dans l\u2019Atelier : une ligne par chapitre, vos propres colonnes d\u2019intrigue et des chapitres pr\u00e9vus \u00e0 l\u2019avance.",
      "Grille : vue compacte, colonnes au choix, mod\u00e8le tout pr\u00eat et collage d\u2019un tableau venu d\u2019un tableur.",
      "Brouillons : gardez des versions d\u2019un chapitre, comparez-les, restaurez-les, et mettez des passages en r\u00e9serve.",
      "Export : aper\u00e7u du sc\u00e9nario avant de cr\u00e9er le fichier, et mod\u00e8les Livre de poche et Grand format pour les romans.",
      "Survol des commentaires de sc\u00e9nario beaucoup plus l\u00e9ger.",
      "Barre d\u2019outils et menus mieux rang\u00e9s, lecteur de musique masquable.",
      "Visites guid\u00e9es de l\u2019\u00e9diteur et de l\u2019Atelier, \u00e0 revoir depuis Param\u00e8tres, onglet Aide.",
      "Scriptorium est d\u00e9sormais sous licence libre GPL. Les polices sont incluses, sans connexion \u00e0 Google, et la confidentialit\u00e9 est expliqu\u00e9e dans Param\u00e8tres, onglet Cr\u00e9dits."
    ],
    en: [
      "Sheets organised in parts, a richer Character sheet with an optional detailed version, editable basic sheets, templates (creature, plant, faction, magic\u2026) and empty fields hidden in read mode. Sheets can also be created from the Workshop.",
      "Sheets are nicer to fill in: compact header, list of parts, a true reading mode, a \u201c\u2026\u201d menu, and a tab showing how the sheet changes through the story.",
      "Change a sheet\u2019s type, edit a relation and its note, add a timeline event or export a single sheet, without leaving the sheet.",
      "Sheet panel as a tree: folders inside folders, drag and drop, and search through all the content.",
      "Workshop: rename, duplicate, or color and tag several sheets at once; sorting, filters and the open folder are remembered.",
      "Map: also place your characters, factions and creatures. Consistency: one entry per sheet, with direct access to the chapter.",
      "Sheet templates: fields can be moved with the mouse, and templates from your other projects can be reused.",
      "Text pasted from Word or elsewhere: each line becomes a true paragraph, and the first-line indent applies everywhere.",
      "Plot grid in the Workshop: one row per chapter, your own plot line columns and chapters planned ahead.",
      "Grid: compact view, choice of columns, ready-made template and pasting a table from a spreadsheet.",
      "Drafts: keep versions of a chapter, compare and restore them, and put passages aside.",
      "Export: screenplay preview before creating the file, and Paperback and Trade templates for novels.",
      "Much lighter hovering over screenplay comments.",
      "Tidier toolbar and menus, and the music player can be hidden.",
      "Guided tours of the editor and the Workshop, available again from Settings, Help tab.",
      "Scriptorium is now free software under the GPL. Fonts are included, with no connection to Google, and privacy is explained in Settings, Credits tab."
    ]
  },
  {
    version: "1.10.0",
    fr: [
      "Dictionnaire fran\u00e7ais hors ligne : d\u00e9finitions, synonymes, antonymes, champ lexical, rimes, allit\u00e9rations et figures de style (bouton, clic droit ou Ctrl+D).",
      "Retrouvez un mot par sa d\u00e9finition, par exemple en tapant quelques mots qui le d\u00e9crivent.",
      "Sc\u00e9nario : \u00e9tat, couleur, objectif et note pour chaque sc\u00e8ne, commentaires et reprise \u00e0 l\u2019endroit o\u00f9 vous \u00e9criviez.",
      "Export du sc\u00e9nario : choisissez les sc\u00e8nes et ajoutez votre bible.",
      "Raccourcis clavier modifiables et tri des projets.",
      "Barre d\u2019outils all\u00e9g\u00e9e avec de nouvelles ic\u00f4nes, et pourcentage de zoom dans la barre du bas.",
      "Nouvel onglet Cr\u00e9dits dans les Param\u00e8tres."
    ],
    en: [
      "Offline French dictionary: definitions, synonyms, antonyms, related words, rhymes, alliteration and figures of speech (button, right-click or Ctrl+D).",
      "Find a word from its meaning by typing a few words that describe it.",
      "Screenplays: status, color, goal and note for each scene, comments, and resume where you were writing.",
      "Screenplay export: choose the scenes and add your story bible.",
      "Customizable keyboard shortcuts and project sorting.",
      "Lighter toolbar with new icons, and zoom percentage in the bottom bar.",
      "New Credits tab in Settings."
    ]
  },
  {
    version: "1.9.0",
    fr: [
      "Cartes : cr\u00e9ez-en plusieurs, partez d\u2019une page vierge et dessinez terrains, routes, rivi\u00e8res, voies ferr\u00e9es, b\u00e2timents et textes.",
      "Continents trac\u00e9s en un geste, territoires color\u00e9s et nomm\u00e9s.",
      "Trois styles de carte : Couleurs, Parchemin et Espace.",
      "Int\u00e9rieurs : sols, murs, meubles et mod\u00e8les tout pr\u00eats (modernes, fantasy et science-fiction), li\u00e9s \u00e0 vos lieux.",
      "Modifiez apr\u00e8s coup : d\u00e9placer, agrandir, tourner, dupliquer. Exportez la carte en image.",
      "\u00c9chelle et temps de trajet entre vos lieux.",
      "Fiches \u00e9volutives plus claires et nouveau centre de coh\u00e9rence (morts, \u00e2ges, dates, lieux)."
    ],
    en: [
      "Maps: create several, start from a blank page and draw terrain, roads, rivers, railways, buildings and text.",
      "Continents drawn in one gesture, and colored, named territories.",
      "Three map styles: Colors, Parchment and Space.",
      "Interiors: floors, walls, furniture and ready-made templates (modern, fantasy and science fiction), linked to your places.",
      "Edit afterwards: move, resize, rotate, duplicate. Export the map as an image.",
      "Map scale and travel times between your places.",
      "Clearer evolving sheets and a new consistency center (deaths, ages, dates, places)."
    ]
  },
  {
    version: "1.8.0",
    fr: [
      "Atelier : l\u2019onglet Fiches fonctionne comme un explorateur (dossiers, s\u00e9lection, copier, couper, coller, glisser-d\u00e9poser).",
      "Carte : importez l\u2019image de votre monde, placez vos lieux et suivez les trajets.",
      "Fiches \u00e9volutives : notez ce qui change au fil du livre, et les incoh\u00e9rences sont signal\u00e9es.",
      "Nouveau plan du livre, fiches organis\u00e9es en onglets et dates libres.",
      "Objectifs de temps d\u2019\u00e9criture : au total, par jour, par semaine ou par mois.",
      "Romans : chaque chapitre se rouvre \u00e0 l\u2019endroit o\u00f9 vous \u00e9criviez.",
      "Correcteur : LanguageTool ne red\u00e9marre plus en boucle."
    ],
    en: [
      "Workshop: the Sheets tab works like a file explorer (folders, selection, copy, cut, paste, drag and drop).",
      "Map: import a picture of your world, place your locations and follow journeys.",
      "Evolving sheets: note what changes along the book, and inconsistencies are reported.",
      "New book outline, sheets organised in tabs and free-form dates.",
      "Writing time goals: in total, per day, per week or per month.",
      "Novels: each chapter reopens where you were writing.",
      "Spell checker: LanguageTool no longer restarts in a loop."
    ]
  },
  {
    version: '1.7.0',
    fr: [
      'Nouveau moteur : Scriptorium est bien plus léger à télécharger et à installer.',
      'Vos projets, réglages et sauvegardes sont repris tels quels.',
      'Dans le menu du clic droit, Copier, Coller et le correcteur suivent désormais la langue de Windows.'
    ],
    en: [
      'New engine: Scriptorium is much lighter to download and install.',
      'Your projects, settings and backups are kept as they are.',
      'In the right-click menu, Copy, Paste and spelling suggestions now follow the Windows language.'
    ]
  },
  {
    version: '1.6.1',
    fr: [
      'Préparation de la prochaine version : vos réglages d’affichage sont recopiés avec vos données, pour les retrouver après la mise à jour.'
    ],
    en: [
      'Preparing the next version: your display settings are copied next to your data, so that you keep them after updating.'
    ]
  },
  {
    version: '1.6.0',
    fr: [
      'Fiches : nouvelle section Portrait, sections repliables et nombre de champs remplis.',
      'Nouveaux champs : date, case à cocher et plusieurs fiches ; menus de choix aux couleurs du thème, avec recherche.',
      'Étiquettes : ajoutez-les dans la fiche, puis filtrez et recherchez-les dans les cartes et le panneau.',
      'Relations visibles et modifiables directement dans la fiche.',
      'Mentionné dans : nombre de mentions par chapitre, première et dernière apparition, et clic vers le passage.',
      'Frise : elle suit le renommage des chapitres, propose les scènes d’un scénario, et chaque fiche affiche ses événements. Fenêtre d’événement redessinée.',
      'Graphe des relations : les positions sont enregistrées dans le projet (sauvegardes, autre PC).',
      'Panneau des fiches : bouton Dupliquer ; icônes à la place des symboles ; étiquettes dans l’export de la bible.'
    ],
    en: [
      'Sheets: new Portrait section, collapsible sections and number of filled fields.',
      'New fields: date, checkbox and multiple sheets; theme-colored choice menus with search.',
      'Tags: add them in the sheet, then filter and search them in the cards and the panel.',
      'Relationships shown and editable directly in the sheet.',
      'Mentioned in: number of mentions per chapter, first and last appearance, and a click to jump to the passage.',
      'Timeline: follows renamed chapters, offers the scenes of a screenplay, and each sheet shows its events. Redesigned event window.',
      'Relationship graph: positions are saved in the project (backups, other PC).',
      'Sheets panel: Duplicate button; icons instead of symbols; tags in the world bible export.'
    ]
  },
  {
    version: '1.5.5',
    fr: [
      'Typographie des scénarios : bouton Ignorer pour ne plus signaler un cas.',
      'Typographie des romans : les ordinaux (1er, 2e, XIXe) sont signalés et proposés en exposant.',
      'Recherche globale : un clic sur un résultat sélectionne le passage dans le chapitre.',
      'Rechercher / Remplacer : le texte est trouvé même s’il traverse une mise en forme ou le nom d’une fiche.',
      'Export Word : le nom de l’auteur remplace « Un-named » dans les propriétés du fichier.',
      'Moteur de l’application mis à jour : plus sûr et plus récent.',
      'Langue de l’interface : le choix Français / English s’applique tout de suite.'
    ],
    en: [
      'Screenplay typography: Ignore button to stop reporting a case.',
      'Novel typography (French): ordinals such as 1er, 2e and XIXe are reported and set in superscript.',
      'Global search: clicking a result selects the passage in the chapter.',
      'Find / Replace: text is found even across formatting or a World Building entry name.',
      'Word export: the author name replaces "Un-named" in the file properties.',
      'App engine updated: safer and more up to date.',
      'Interface language: switching between French and English now applies immediately.'
    ]
  },
  {
    version: '1.5.4',
    fr: [
      'Projets enregistrés chacun dans son propre fichier : enregistrement plus rapide et plus sûr. Le transfert se fait tout seul au premier lancement.',
      'Recherche plus tolérante : le texte est trouvé malgré les différences d’apostrophes et d’espaces.',
      'Scénarios : typographie vérifiée dans Rechercher / Remplacer et pendant la frappe, statistiques plus claires, Annuler et Rétablir pour les scènes.',
      'Sauvegardes : comparaison mot à mot d’un chapitre avec son texte actuel.',
      'Exposants : nouveau bouton Exposant, et exposants conservés à l’import et à l’export.',
      'Nouvelles icônes à la place des émojis, et barre d’outils réorganisée.',
      'Nouveau thème Noël, avec de la neige en option.',
      'La suppression d’un commentaire peut être annulée.',
      'Plus fluide et plus sûr : les imports Word, la grammaire et la compression ne figent plus l’application, mises à jour de sécurité, et Ctrl+Y corrigé dans les scénarios.'
    ],
    en: [
      'Each project is saved in its own file: faster, safer saving. The transfer happens automatically on first launch.',
      'More tolerant search: text is found despite differences in apostrophes and spaces.',
      'Screenplays: typography checked in Find / Replace and while typing, clearer statistics, Undo and Redo for scenes.',
      'Backups: word-by-word comparison of a chapter with its current text.',
      'Superscript: new Superscript button, and superscripts kept on import and export.',
      'New icons instead of emojis, and a reorganized toolbar.',
      'New Christmas theme, with optional snow.',
      'Deleting a comment can now be undone.',
      'Smoother and safer: Word imports, grammar checking and compression no longer freeze the app, security updates, and Ctrl+Y fixed in screenplays.'
    ]
  },
  {
    version: '1.5.3',
    fr: [
      'Plus fluide : les sauvegardes, leur restauration et les imports (texte, Fountain, ODT, projets Scriptorium) ne figent plus l’application.',
      'Sauvegardes plus sûres : elles s’enregistrent une par une et ne peuvent plus se gêner entre elles.',
      'Sécurité renforcée et plusieurs petits bugs corrigés.',
      'Application allégée : du code inutile a été retiré.'
    ],
    en: [
      'Smoother: backups, restoring them and imports (text, Fountain, ODT, Scriptorium projects) no longer freeze the app.',
      'Safer backups: they are saved one at a time and can no longer interfere with each other.',
      'Stronger security and several small bug fixes.',
      'Lighter app: unused code has been removed.'
    ]
  },
  {
    version: '1.5.2',
    fr: [
      'Rechercher et remplacer : les boutons restent toujours visibles.',
      'Fiabilité renforcée : la frappe, Annuler et Rétablir, la typographie, les séparateurs de scène, l’import et l’export sont désormais vérifiés automatiquement avant chaque version.'
    ],
    en: [
      'Find and Replace: the buttons now always stay visible.',
      'Improved reliability: typing, Undo and Redo, typography, scene separators, import and export are now checked automatically before each release.'
    ]
  },
  {
    version: '1.5.1',
    fr: [
      'Sauvegardes plus sûres et plus fiables.',
      'Versions nommées : donnez un nom à une version pour la retrouver facilement.',
      'Aperçu d’une sauvegarde avant de la restaurer, et récupération d’un seul chapitre.',
      'Traductions de l’interface complétées.',
      'Annuler et Rétablir plus fiables ; Ctrl+R et Ctrl+W ne rechargent plus et ne ferment plus la fenêtre par erreur.'
    ],
    en: [
      'Safer, more reliable backups.',
      'Named versions: give a version a name so you can find it easily.',
      'Preview a backup before restoring it, and recover a single chapter.',
      'Interface translations completed.',
      'More reliable Undo and Redo; Ctrl+R and Ctrl+W no longer reload or close the window by accident.'
    ]
  },
  {
    version: '1.5.0',
    fr: [
      'Import de documents ODT (LibreOffice), Word (.docx), TXT et Markdown, avec découpage automatique en chapitres.',
      'Aperçu avant import : vous voyez les chapitres détectés, pouvez en fusionner, et les lignes coupées sont recollées.',
      'Scénarios : import et export au format Fountain.',
      'Nouvel export en livre numérique ePub, avec couverture, page de titre et table des matières.',
      'Couverture ePub : vignette, aperçu, et alerte si l’image est introuvable ou trop petite.'
    ],
    en: [
      'Import ODT (LibreOffice), Word (.docx), TXT and Markdown documents, with automatic chapter splitting.',
      'Preview before import: see the detected chapters, merge them, and broken lines are joined back together.',
      'Screenplays: import and export in Fountain format.',
      'New ePub e-book export, with cover, title page and table of contents.',
      'ePub cover: thumbnail, preview, and a warning if the image is missing or too small.'
    ]
  },
  {
    version: '1.4.2',
    fr: [
      'Nouveau panneau Notes (bouton dans la barre d’outils) : une note libre pour chaque chapitre.',
      'Commentaires : sélectionnez un passage, puis Ctrl+Alt+M ou clic droit. Le passage est surligné, le commentaire s’affiche au survol et tous sont listés dans le panneau Notes.',
      'Rechercher / Remplacer : options « Mot entier » et « Majuscules », et nombre d’occurrences affiché avant de remplacer.',
      'Rechercher / Remplacer : présentation plus claire et plus compacte.',
      'Scénarios : les remplacements automatiques fonctionnent dans les actions, les dialogues et les didascalies.'
    ],
    en: [
      'New Notes panel (toolbar button): a free-form note for each chapter.',
      'Comments: select a passage, then press Ctrl+Alt+M or right-click. The passage is highlighted, the comment shows on hover, and all comments are listed in the Notes panel.',
      'Find / Replace: "Whole word" and "Match case" options, and the number of matches is shown before replacing.',
      'Find / Replace: a clearer, more compact layout.',
      'Screenplays: auto-replace now works in action, dialogue and parenthetical elements.'
    ]
  },
  {
    version: '1.4.1',
    fr: [
      'Chaque chapitre peut recevoir un état d’avancement, une couleur et un objectif de mots.',
      'Nouveau réglage pour choisir l’affichage des liens de la bible dans le texte.',
      'Sessions d’écriture repensées : bouton dans la barre d’outils, panneau plus clair et bilan de fin de session.',
      'Nouvelle fenêtre Statistiques avec onglets, historique dépliable et objectifs présentés en cartes.',
      'Mode concentration : écriture en plein écran (F11 pour entrer, Échap pour sortir), avec une option pour estomper les autres paragraphes.',
      'Remplacements automatiques propres à chaque livre (ex. : « tjrs » → « toujours »), dans la fenêtre Rechercher / Remplacer. Ctrl+Z annule un remplacement.'
    ],
    en: [
      'Each chapter can have a progress status, a color and a word goal.',
      'New setting to choose how world bible links are shown in the text.',
      'Redesigned writing sessions: toolbar button, clearer panel and an end-of-session summary.',
      'New Statistics window with tabs, an expandable history and goals shown as cards.',
      'Focus mode: full-screen writing (F11 to enter, Esc to leave), with an option to dim the other paragraphs.',
      'Per-book auto-replace (e.g. "btw" → "by the way") in the Find / Replace window. Ctrl+Z undoes a replacement.'
    ]
  },
  {
    version: '1.4.0',
    fr: [
      'Nouvelle fenêtre d’export avec un aperçu de la mise en page.',
      'Modèles et réglages de mise en page pour vos exports.',
      'Nouveau format ODT (LibreOffice, OpenOffice).',
      'Les scénarios s’exportent maintenant en Word et en ODT.',
      'La bible de l’univers peut être jointe à l’export, avec les portraits.',
      'Les couleurs du texte sont conservées à l’export, sans les surlignages de la bible.',
      'Un indicateur « Export en cours… » s’affiche pendant les exports.'
    ],
    en: [
      'New export window with a layout preview.',
      'Layout templates and settings for your exports.',
      'New ODT format (LibreOffice, OpenOffice).',
      'Screenplays can now be exported to Word and ODT.',
      'The world bible can be included in exports, with portraits.',
      'Text colors are kept on export, without the world bible highlights.',
      'An "Exporting…" indicator is shown during exports.'
    ]
  }
];

/** Compare deux versions "1.4.0" : negatif si a < b, 0 si egales, positif si a > b. */
export function compareVersions(a: string, b: string): number {
  const pa = a.split('.').map((part) => parseInt(part, 10) || 0);
  const pb = b.split('.').map((part) => parseInt(part, 10) || 0);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const diff = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (diff !== 0) return diff < 0 ? -1 : 1;
  }
  return 0;
}
