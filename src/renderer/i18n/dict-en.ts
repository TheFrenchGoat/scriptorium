// Textes de l'interface en anglais : memes entrees que dict-fr.ts.
import type { TranslationKey } from './dict-fr';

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
  settingsSectionToolbar: 'Toolbar',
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
