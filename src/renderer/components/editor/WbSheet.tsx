import { sectionLabel } from "../../lib/wb-sheet-models";
import { WbStates } from "./WbStates";
// src/renderer/components/editor/WbSheet.tsx
// Formulaire d'une fiche World Building : icône, nom, couleur de surlignage,
// mode lecture, alias, champs de la catégorie (intégrée ou personnalisée), et
// liste des chapitres où la fiche est mentionnée.
//
// La propriété `name` contient l'IDENTIFIANT stable de la fiche (clé de
// `data.world`, identique à `TabRef.name` pour un onglet de type 'world').
// Le nom affiché provient de `item.name`.
//
// La propriété `compact` sert à l'affichage dans le panneau latéral : mise en
// page resserrée, et identifiants HTML suffixés pour ne pas entrer en conflit
// avec la même fiche ouverte dans un onglet.
//
// Le nom et les alias sont édités dans un brouillon, enregistré quand la case
// perd le focus. Si la fiche disparaît avant (changement d'onglet, fermeture
// du panneau...), le brouillon est enregistré juste avant : rien n'est perdu.
//
// Types de champs pris en charge :
// - 'text'      : ligne simple ;
// - 'textarea'  : texte long ;
// - 'number'    : nombre (la case peut rester vide) ;
// - 'select'    : liste de choix (un choix retiré du type reste affiché) ;
// - 'reference' : lien vers une autre fiche (valeur = identifiant de la
//                 fiche), avec un bouton pour l'ouvrir.

import React, { useEffect, useRef, useState } from 'react';
import { useI18n } from '../../i18n';
import { EmojiPicker } from '../common/EmojiPicker';
import { Icon } from '../common/Icon';
import { SearchSelect, type SearchSelectOption } from "../common/SearchSelect";
import { WbIconContent } from "../common/WbItemIcon";
import { pickText, WB_RELATION_KIND_LABELS } from "../../lib/wb-config";
import { fileToPortraitImage } from "../../lib/icon-image";
import { openWbPanel } from './WbSidePanel';
import { toggleWbWorkspace } from "../../lib/wb-workspace";
import type { EditorController } from './useEditorController';

export interface WbSheetProps {
  controller: EditorController;
  /** Identifiant stable de la fiche. */
  name: string;
  /** Affichage resserré (panneau latéral). */
  compact?: boolean;
}

/** Texte affiché dans la case des alias : les alias séparés par des virgules. */
function aliasesToText(aliases: unknown): string {
  return Array.isArray(aliases) ? aliases.join(', ') : '';
}

/** Découpe le texte de la case en liste d'alias (les vides sont retirés). */
function textToAliases(text: string): string[] {
  return text
    .split(',')
    .map((alias) => alias.trim())
    .filter((alias) => alias.length > 0);
}

/** Brouillons non encore enregistrés d'une fiche. */
interface PendingDrafts {
  controller: EditorController;
  itemId: string;
  nameDraft: string;
  aliasesDraft: string;
}

/**
 * Enregistre le nom et les alias encore en brouillon, si la fiche se ferme
 * avant que leur case ait perdu le focus.
 */
function flushPendingDrafts(pending: PendingDrafts, renameInFlight: boolean): void {
  const { controller, itemId, nameDraft, aliasesDraft } = pending;
  const item = controller.wbItem(itemId);
  if (!item) return;

  // Alias d'abord : ils ne dépendent pas d'un éventuel renommage.
  const draftAliases = textToAliases(aliasesDraft);
  if (draftAliases.join(', ') !== aliasesToText(item.aliases)) {
    controller.setWbAliases(itemId, draftAliases);
  }

  const trimmed = nameDraft.trim();
  if (!renameInFlight && trimmed && trimmed !== item.name) {
    void controller.renameItem(itemId, trimmed, 'world');
  }
}

/** Fiche proposée dans un champ « référence ». */
interface ReferenceChoice {
  id: string;
  label: string;
}

// Lot I3 : sections repliees de la fiche, memorisees (liste de noms).
const FOLDED_KEY = "scriptorium.wbSheet.folded";

function readFoldedSections(): string[] {
  try {
    const raw = window.localStorage.getItem(FOLDED_KEY) || "";
    return raw.split(",").filter((part) => part !== "");
  } catch {
    return [];
  }
}

function writeFoldedSections(list: string[]): void {
  try {
    window.localStorage.setItem(FOLDED_KEY, list.join(","));
  } catch {
    // Stockage indisponible : les sections seront ouvertes au prochain lancement.
  }
}

const SHEET_TAB_KEY = "scriptorium.wbSheet.tab";
const SHEET_TAB_EVENT = "scriptorium:wb-sheet-tab";
const SHEET_TABS = [
  { id: "profile", label: "wbSheetTabProfile" },
  { id: "history", label: "wbSheetTabHistory" },
  { id: "relations", label: "wbSheetTabRelations" },
  { id: "mentions", label: "wbSheetTabMentions" },
  { id: "all", label: "wbSheetTabAll" }
] as const;
const HISTORY_FIELDS = ["background", "history"];

function readSheetTab(): string {
  try {
    const saved = window.localStorage.getItem(SHEET_TAB_KEY);
    return SHEET_TABS.some((tab) => tab.id === saved) ? String(saved) : "profile";
  } catch {
    return "profile";
  }
}

function saveSheetTab(id: string): void {
  try {
    window.localStorage.setItem(SHEET_TAB_KEY, id);
  } catch {
    // Stockage indisponible : onglet non memorise.
  }
  window.dispatchEvent(new CustomEvent(SHEET_TAB_EVENT));
}

export function WbSheet({ controller, name, compact = false }: WbSheetProps): React.ReactElement | null {
  const { t } = useI18n();
  const itemId = name;
  const data = controller.data().world[itemId];
  const currentName = data ? data.name : '';
  const currentAliases = data ? aliasesToText(data.aliases) : '';
  const [nameDraft, setNameDraft] = useState(currentName);
  const [aliasesDraft, setAliasesDraft] = useState(currentAliases);
  const [tagDraft, setTagDraft] = useState('');
  const [relTypeDraft, setRelTypeDraft] = useState('');
  const [relTargetDraft, setRelTargetDraft] = useState('');
  const [relError, setRelError] = useState('');
  const [relAddOpen, setRelAddOpen] = useState(false);
  const [folded, setFolded] = useState<string[]>(readFoldedSections);
  const [portraitError, setPortraitError] = useState("");
  const portraitInputRef = useRef<HTMLInputElement | null>(null);
  const [sheetTab, setSheetTab] = useState<string>(readSheetTab);
  // Toutes les fiches affichees suivent le meme onglet.
  useEffect(() => {
    const sync = (): void => setSheetTab(readSheetTab());
    window.addEventListener(SHEET_TAB_EVENT, sync);
    return () => window.removeEventListener(SHEET_TAB_EVENT, sync);
  }, []);

  // Le mode lecture est propre à chaque fiche : on le lit directement sur
  // elle, que la fiche soit affichée dans un onglet ou dans le panneau.
  const readMode = Boolean(data?.readMode);

  // Identifiants HTML distincts dans le panneau (la même fiche peut être
  // ouverte en même temps dans un onglet).
  const idSuffix = compact ? '_panel' : '';

  // Derniers brouillons affichés, et renommage en cours (évite de lancer
  // deux fois le même renommage).
  const pendingRef = useRef<PendingDrafts>({ controller, itemId, nameDraft, aliasesDraft });
  const renameInFlightRef = useRef(false);

  // Mis à jour après chaque affichage : au moment où la fiche se ferme,
  // la référence contient encore les brouillons de cette fiche.
  useEffect(() => {
    pendingRef.current = { controller, itemId, nameDraft, aliasesDraft };
  });

  // Fiche fermée ou remplacée par une autre : on enregistre les brouillons.
  useEffect(() => {
    return () => {
      flushPendingDrafts(pendingRef.current, renameInFlightRef.current);
    };
  }, [itemId]);

  useEffect(() => setNameDraft(currentName), [itemId, currentName]);
  useEffect(() => setAliasesDraft(currentAliases), [itemId, currentAliases]);
  useEffect(() => setTagDraft(''), [itemId]);
  useEffect(() => {
    setRelTargetDraft('');
    setRelError('');
    setRelAddOpen(false);
  }, [itemId]);

  if (!data) return null;

  // Lot I3 : replier ou deplier une section ; bouton place devant son titre.
  const isFolded = (key: string): boolean => folded.includes(key);
  const toggleFold = (key: string) => {
    const next = folded.includes(key) ? folded.filter((entry) => entry !== key) : folded.concat([key]);
    setFolded(next);
    writeFoldedSections(next);
  };
  const foldClass = (key: string, flat: boolean): string =>
    "wb-sheet-foldable" + (flat ? " wb-sheet-foldable-flat" : "") + (isFolded(key) ? " is-folded" : "");
  const foldButton = (key: string): React.ReactElement => (
    <button
      type="button"
      className="wb-sheet-fold"
      data-fold={key}
      aria-expanded={!isFolded(key)}
      title={isFolded(key) ? t("wbSheetUnfold") : t("wbSheetFold")}
      aria-label={isFolded(key) ? t("wbSheetUnfold") : t("wbSheetFold")}
      onClick={() => toggleFold(key)}
    >
      <Icon name={isFolded(key) ? "chevronRight" : "chevronDown"} size={14} />
    </button>
  );

  const hiddenStyle: React.CSSProperties = { display: "none" };
  const tabStyle = (tab: string): React.CSSProperties | undefined =>
    sheetTab === "all" || sheetTab === tab ? undefined : hiddenStyle;
  const fieldStyle = (key: string): React.CSSProperties | undefined =>
    tabStyle(HISTORY_FIELDS.includes(key) ? "history" : "profile");

  const registry = controller.registry;
  const template = registry.templateFor(data.wbType);
  // En mode lecture, les rubriques vides sont masquees.
  const hasParts = template.fields.some((field) => Boolean(field.section));
  const fieldParts: { section: string; fields: typeof template.fields }[] = [];
  template.fields
    .filter((field) => !readMode || (data.content[field.key] || "").trim() !== "")
    .forEach((field) => {
      const section = field.section ?? "";
      const last = fieldParts[fieldParts.length - 1];
      if (last && last.section === section) last.fields.push(field);
      else fieldParts.push({ section, fields: [field] });
    });
  const category = registry.categoryFor(data.wbType);
  const isCustomType = registry.isCustomType(data.wbType);
  const color = registry.colorFor(data);
  // Lot I3 : nombre de champs remplis.
  const filledFields = template.fields.filter((field) => (data.content[field.key] || "").trim() !== "").length;
  const chaptersWithMention = controller.chaptersContaining(itemId);
  const scenesWithMention = controller.scenesContaining(itemId);

  // Lots W5 et I5 : nombre de mentions par lieu, total, premiere et derniere apparition.
  const chapterCounts = chaptersWithMention.map((chapName) => controller.mentionCountInChapter(itemId, chapName));
  const sceneCounts = scenesWithMention.map((scene) => controller.mentionCountInScene(itemId, scene.id));
  const mentionTotal = chapterCounts.concat(sceneCounts).reduce((sum, count) => sum + count, 0);
  const mentionMax = Math.max(1, ...chapterCounts, ...sceneCounts);
  const placeNames = chaptersWithMention.concat(scenesWithMention.map((scene) => scene.title));
  const barWidth = (count: number): string => String(Math.max(4, Math.round((count / mentionMax) * 100))) + "%";

  // Lot W5 : ouvre le chapitre puis selectionne la premiere mention de la fiche.
  const goToMention = (chapName: string) => {
    controller.openItem(chapName, 'chapter');
    let tries = 0;
    const attempt = () => {
      tries += 1;
      const editorEl = document.getElementById('editor');
      const tab = document.querySelector('#tabs [role="tab"][aria-selected="true"]');
      const shown = !tab || (tab.textContent || '').includes(chapName);
      const target = editorEl && shown
        ? Array.from(editorEl.querySelectorAll<HTMLElement>('.wb-mention')).find((span) => span.dataset.wbKey === itemId)
        : undefined;
      if (editorEl && target) {
        editorEl.focus({ preventScroll: true });
        const range = document.createRange();
        range.selectNodeContents(target);
        const selection = window.getSelection();
        if (selection) {
          selection.removeAllRanges();
          selection.addRange(range);
        }
        target.scrollIntoView({ block: 'center' });
        return;
      }
      if (tries < 40) {
        window.setTimeout(attempt, 80);
      }
    };
    window.setTimeout(attempt, 80);
  };

  type SheetField = (typeof template.fields)[number];

  const commitRename = () => {
    const trimmed = nameDraft.trim();
    if (!trimmed || trimmed === currentName) {
      setNameDraft(currentName);
      return;
    }
    if (renameInFlightRef.current) return;
    renameInFlightRef.current = true;
    void controller
      .renameItem(itemId, trimmed, 'world')
      .then((ok) => {
        if (!ok) setNameDraft(currentName);
      })
      .catch((error: unknown) => {
        // Renommage impossible : l'ancien nom revient.
        console.error('[renommage]', error);
        setNameDraft(currentName);
      })
      .finally(() => {
        renameInFlightRef.current = false;
      });
  };

  const commitAliases = () => {
    if (aliasesDraft === currentAliases) return;

    controller.setWbAliases(itemId, textToAliases(aliasesDraft));

    // On réaffiche la liste réellement enregistrée : doublons et nom de la
    // fiche retirés, ou ancienne liste en cas de conflit.
    const fresh = controller.wbItem(itemId);
    setAliasesDraft(fresh ? aliasesToText(fresh.aliases) : '');
  };

  // Lot W4 : relations de la fiche, lues dans les deux sens.
  const relationTypes = registry.relationTypes();
  const sheetRelations = (controller.data().wbRelations ?? [])
    .filter((relation) => relation.sourceId === itemId || relation.targetId === itemId)
    .map((relation) => {
      const fromSource = relation.sourceId === itemId;
      const otherId = fromSource ? relation.targetId : relation.sourceId;
      return {
        relation,
        otherId,
        label: registry.relationLabel(relation.typeId, fromSource),
        other: controller.wbItem(otherId)
      };
    })
    .filter((entry) => Boolean(entry.other));
  // Lot W6 : evenements de la frise ou figure la fiche, du plus ancien au plus recent.
  const sheetEvents = (controller.data().wbTimeline ?? [])
    .map((event, index) => ({ event, index }))
    .filter((entry) => Array.isArray(entry.event.itemIds) && entry.event.itemIds.includes(itemId))
    .sort((a, b) => a.event.sortKey - b.event.sortKey || a.index - b.index)
    .map((entry) => entry.event);
  // Lot I5 : fiches proposees (icone, regroupees par type) et types de relation (par genre).
  const relationTargets: SearchSelectOption[] = Object.entries(controller.data().world)
    .filter(([id, item]) => id !== itemId && Boolean(item))
    .map(([id, item]) => ({
      value: id,
      label: item.name,
      icon: registry.iconFor(item),
      image: item.iconImage,
      group: registry.labelFor(item.wbType)
    }))
    .sort((a, b) =>
      (a.group || "").localeCompare(b.group || "", undefined, { sensitivity: "base" }) ||
      a.label.localeCompare(b.label, undefined, { sensitivity: "base" })
    );
  const kindOrder: string[] = ["family", "social", "other"];
  const relationTypeOptions: SearchSelectOption[] = relationTypes
    .map((type, position) => ({ type, position }))
    .sort((a, b) => (kindOrder.indexOf(a.type.kind) - kindOrder.indexOf(b.type.kind)) || (a.position - b.position))
    .map(({ type }) => ({
      value: type.id,
      label: type.label,
      group: pickText(WB_RELATION_KIND_LABELS[type.kind], registry.currentLang())
    }));
  const relTypeValue = relTypeDraft || (relationTypeOptions[0]?.value ?? "");

  const closeRelationForm = () => {
    setRelAddOpen(false);
    setRelTargetDraft("");
    setRelError("");
  };

  const addRelation = () => {
    const error = controller.addWbRelation(itemId, relTargetDraft, relTypeValue);
    if (error === "duplicate") {
      setRelError(t("wbRelDuplicate"));
    } else if (error === "same") {
      setRelError(t("wbRelSameItem"));
    } else if (error) {
      setRelError(t("wbRelSelectRequired"));
    } else {
      closeRelationForm();
    }
  };

  // Etiquettes de la fiche (lot W2).
  const currentTags: string[] = Array.isArray(data.tags) ? data.tags : [];

  // Ajoute l etiquette tapee (Entree, virgule ou sortie de la case).
  const commitTag = () => {
    const tag = tagDraft.split(',').join(' ').trim();
    setTagDraft('');
    if (!tag) return;
    controller.setWbTags(itemId, currentTags.concat([tag]));
  };

  const removeTag = (index: number) => {
    controller.setWbTags(itemId, currentTags.filter((_tag, position) => position !== index));
  };

  /**
   * Libellé d'un champ : nom choisi par l'auteur pour un type personnalisé,
   * traduction pour un type intégré (ou le nom du champ si aucune
   * traduction n'existe, par exemple pour un champ issu d'un modèle).
   */
  const fieldLabel = (field: SheetField): string => {
    if (isCustomType) return field.label;
    // Nom choisi par l auteur sur une fiche de base.
    if (field.label && field.label !== field.key) return field.label;
    const key = `wbField_${field.key}`;
    const translated = t(key as never);
    if (!translated || translated === key) return registry.fieldLabel(data.wbType, field);
    return translated;
  };

  /** Fiches proposées dans un champ « référence », triées par nom. */
  const referenceChoices = (referenceCategory: string | undefined): ReferenceChoice[] => {
    const world = controller.data().world;
    return Object.entries(world)
      .filter(([id, item]) => {
        if (id === itemId || !item) return false;
        return !referenceCategory || item.wbType === referenceCategory;
      })
      .map(([id, item]) => {
        const icon = item.icon || registry.categoryFor(item.wbType).icon || '';
        return { id, label: icon ? `${icon} ${item.name}` : item.name };
      })
      .sort((a, b) => a.label.localeCompare(b.label, undefined, { sensitivity: 'base' }));
  };

  /** Ouvre la fiche liée : panneau (clic) ou onglet (Ctrl+clic, clic molette). */
  const openLinked = (targetId: string, inTab: boolean) => {
    if (!controller.wbItem(targetId)) return;
    if (inTab) {
      controller.openItem(targetId, 'world');
    } else {
      openWbPanel(targetId);
    }
  };

  // Lot W3 : fiches proposees par un champ reference (icone ou photo, groupees par type).
  const fieldItemChoices = (referenceCategory: string | undefined, excluded: string[]): SearchSelectOption[] => {
    const world = controller.data().world;
    return Object.entries(world)
      .filter(([id, item]) => {
        if (id === itemId || !item || excluded.includes(id)) return false;
        return !referenceCategory || item.wbType === referenceCategory;
      })
      .map(([id, item]) => {
        const choice: SearchSelectOption = { value: id, label: item.name, group: registry.labelFor(item.wbType) };
        const icon = item.icon || registry.categoryFor(item.wbType).icon || "";
        if (icon) choice.icon = icon;
        if (item.iconImage) choice.image = item.iconImage;
        return choice;
      })
      .sort((a, b) => {
        const byGroup = (a.group || "").localeCompare(b.group || "", undefined, { sensitivity: "base" });
        return byGroup !== 0 ? byGroup : a.label.localeCompare(b.label, undefined, { sensitivity: "base" });
      });
  };

  /** Case de saisie d'un champ, selon son type. */
  const renderFieldInput = (field: SheetField, inputId: string): React.ReactElement => {
    const value = data.content[field.key] || '';
    const update = (next: string) => controller.updateWbField(itemId, field.key, next);

    if (field.type === 'textarea') {
      return (
        <textarea
          id={inputId}
          className="wb-textarea"
          value={value}
          readOnly={readMode}
          onChange={(e) => update(e.target.value)}
        />
      );
    }

    if (field.type === 'number') {
      return (
        <input
          type="number"
          id={inputId}
          className="wb-input"
          step="any"
          value={value}
          readOnly={readMode}
          onChange={(e) => update(e.target.value)}
        />
      );
    }

    if (field.type === "select") {
      const options = Array.isArray(field.options) ? field.options : [];
      const isRemoved = value !== "" && !options.includes(value);
      const selectChoices: SearchSelectOption[] = [{ value: "", label: t("wbSelectEmpty") }];
      options.forEach((option) => {
        selectChoices.push({ value: option, label: option });
      });
      if (isRemoved) {
        selectChoices.push({ value, label: t("wbSelectRemovedOption").replace("{value}", value) });
      }
      return (
        <SearchSelect
          id={inputId}
          value={value}
          options={selectChoices}
          onChange={update}
          ariaLabel={fieldLabel(field)}
          searchPlaceholder={t("wbFieldSearchPh")}
          emptyText={t("wbFieldNoMatch")}
          disabled={readMode}
        />
      );
    }

    if (field.type === "reference") {
      const linked = value ? controller.wbItem(value) : undefined;
      const isMissing = value !== "" && !linked;
      const isOutsideChoices = value !== "" && !!linked && !referenceChoices(field.referenceCategory).some((choice) => choice.id === value);
      const refChoices: SearchSelectOption[] = [{ value: "", label: t("wbReferenceNone") }];
      fieldItemChoices(field.referenceCategory, []).forEach((choice) => {
        refChoices.push(choice);
      });
      if (isOutsideChoices && linked) refChoices.push({ value, label: linked.name });
      if (isMissing) refChoices.push({ value, label: t("wbReferenceMissing") });
      return (
        <div>
          <div className="wb-field-ref-row">
            <div className="wb-field-ref-select">
              <SearchSelect
                id={inputId}
                value={value}
                options={refChoices}
                onChange={update}
                ariaLabel={fieldLabel(field)}
                searchPlaceholder={t("wbFieldSearchPh")}
                emptyText={t("wbFieldNoMatch")}
                disabled={readMode}
              />
            </div>
            <button
              type="button"
              className="wb-mentioned-chapter-btn"
              style={{ flexShrink: 0, opacity: linked ? 1 : 0.4, cursor: linked ? "pointer" : "default" }}
              title={t("wbReferenceOpenTitle")}
              disabled={!linked}
              onClick={(e) => openLinked(value, e.ctrlKey || e.metaKey)}
              onMouseDown={(e) => {
                if (e.button === 1) e.preventDefault();
              }}
              onAuxClick={(e) => {
                if (e.button === 1) {
                  e.preventDefault();
                  openLinked(value, true);
                }
              }}
            >
              <Icon name="externalLink" size={14} />
            </button>
          </div>
          {isMissing && (
            <div style={{ color: "var(--text-muted)", fontSize: 12, marginTop: 4 }}>
              <Icon name="warning" size={12} /> {t("wbReferenceMissing")}
            </div>
          )}
        </div>
      );
    }

    if (field.type === "date") {
      const looksLikeDate = value.length === 10 && value.charAt(4) === "-" && value.charAt(7) === "-";
      return (
        <div>
          <input
            type="date"
            id={inputId}
            className="wb-input wb-field-date"
            value={looksLikeDate ? value : ""}
            readOnly={readMode}
            onChange={(e) => update(e.target.value)}
          />
          {value !== "" && !looksLikeDate && (
            <div className="wb-field-raw">{t("wbFieldRawValue").replace("{value}", value)}</div>
          )}
        </div>
      );
    }

    if (field.type === "checkbox") {
      const checked = value === "1";
      return (
        <label className="wb-field-check">
          <input
            type="checkbox"
            id={inputId}
            checked={checked}
            disabled={readMode}
            onChange={(e) => update(e.target.checked ? "1" : "")}
          />
          <span>{checked ? t("wbFieldYes") : t("wbFieldNo")}</span>
        </label>
      );
    }

    if (field.type === "references") {
      const ids = value.split(",").map((part) => part.trim()).filter((part, index, all) => part !== "" && all.indexOf(part) === index);
      const setIds = (next: string[]) => update(next.join(","));
      const addChoices = fieldItemChoices(field.referenceCategory, ids);
      return (
        <div className="wb-field-refs" id={inputId + "_list"}>
          {ids.length === 0 && <div className="wb-field-refs-empty">{t("wbFieldRefsNone")}</div>}
          {ids.length > 0 && (
            <div className="wb-field-refs-chips">
              {ids.map((refId) => {
                const linkedItem = controller.wbItem(refId);
                return (
                  <span key={refId} className="wb-field-ref-chip">
                    <button
                      type="button"
                      className="wb-field-ref-open"
                      title={t("wbReferenceOpenTitle")}
                      disabled={!linkedItem}
                      onClick={(e) => openLinked(refId, e.ctrlKey || e.metaKey)}
                    >
                      {linkedItem ? (
                        <span className="wb-sheet-rel-icon">
                          <WbIconContent icon={registry.iconFor(linkedItem)} image={linkedItem.iconImage} />
                        </span>
                      ) : (
                        <Icon name="warning" size={12} />
                      )}
                      <span className="wb-field-ref-name">{linkedItem ? linkedItem.name : t("wbReferenceMissing")}</span>
                    </button>
                    {!readMode && (
                      <button
                        type="button"
                        className="wb-tag-remove"
                        title={t("wbFieldRefsRemove")}
                        aria-label={t("wbFieldRefsRemove")}
                        onClick={() => setIds(ids.filter((other) => other !== refId))}
                      >
                        <Icon name="close" size={10} />
                      </button>
                    )}
                  </span>
                );
              })}
            </div>
          )}
          {!readMode && addChoices.length > 0 && (
            <SearchSelect
              id={inputId}
              value=""
              options={addChoices}
              onChange={(next) => {
                if (next) setIds(ids.concat([next]));
              }}
              ariaLabel={t("wbFieldRefsAdd")}
              placeholder={t("wbFieldRefsAdd")}
              searchPlaceholder={t("wbFieldSearchPh")}
              emptyText={t("wbFieldNoMatch")}
            />
          )}
        </div>
      );
    }

    return (
      <input
        type="text"
        id={inputId}
        className="wb-input"
        value={value}
        readOnly={readMode}
        onChange={(e) => update(e.target.value)}
      />
    );
  };

  return (
    <div className={`wb-container${compact ? ' wb-container-compact' : ''}`}>
      <div className="wb-header">
        <EmojiPicker
          buttonId={`wbIconBtn${idSuffix}`}
          buttonTitle={t('wbIconInputTitle')}
          value={data.icon || category.icon}
          disabled={readMode}
          onSelect={(icon) => controller.setWbIcon(itemId, icon)}
          imageValue={data.iconImage}
          onSelectImage={(image) => controller.setWbIconImage(itemId, image)}
        />

        <input
          type="text"
          id={`wbNameInput_live${idSuffix}`}
          className="wb-title-input"
          value={nameDraft}
          readOnly={readMode}
          onChange={(e) => setNameDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              (e.target as HTMLInputElement).blur();
            }
          }}
          onBlur={commitRename}
        />

        <label className="wb-color-label" title={t('wbColorLabel')}>
          <input
            type="color"
            id={`wbColorInput${idSuffix}`}
            value={color}
            disabled={readMode}
            onChange={(e) => controller.setWbColor(itemId, e.target.value)}
          />
        </label>

        <button
          type="button"
          id={`wbReadModeBtn${idSuffix}`}
          className={`wb-readmode-btn${readMode ? ' active' : ''}`}
          title={t('wbReadModeTitle')}
          onClick={() => controller.toggleReadMode(itemId)}
        >
          <Icon name={readMode ? 'lock' : 'eye'} size={14} /> <span>{t('wbReadModeLabel')}</span>
        </button>
      </div>

      <div className="wb-sheet-tabs" role="tablist">
        {SHEET_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            data-sheet-tab={tab.id}
            aria-selected={sheetTab === tab.id}
            className={"wb-sheet-tab" + (sheetTab === tab.id ? " is-active" : "")}
            onClick={() => saveSheetTab(tab.id)}
          >
            {t(tab.label)}
          </button>
        ))}
      </div>

      <div id={"wbPortraitSection" + idSuffix} className={foldClass("portrait", false)} style={tabStyle("profile")}>
        <div className="wb-form-group">
          <div className="wb-sheet-section-head">
            {foldButton("portrait")}
            <span className="wb-label">{t("wbPortraitLabel")}</span>
          </div>
          <div className="wb-portrait">
            {data.image ? (
              <img className="wb-portrait-img" src={data.image} alt="" draggable={false} />
            ) : (
              <div className="wb-portrait-empty">{t("wbPortraitNone")}</div>
            )}
            {!readMode && (
              <div className="wb-portrait-actions">
                <input
                  ref={portraitInputRef}
                  type="file"
                  id={"wbPortraitInput" + idSuffix}
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  style={{ display: "none" }}
                  onChange={(e) => {
                    const file = e.target.files ? e.target.files[0] : undefined;
                    e.target.value = "";
                    if (!file) return;
                    setPortraitError("");
                    void fileToPortraitImage(file)
                      .then((image) => controller.setWbImage(itemId, image))
                      .catch((error: unknown) => {
                        console.error("[portrait]", error);
                        setPortraitError(t("wbPortraitError"));
                      });
                  }}
                />
                <button type="button" className="wb-sheet-rel-open" onClick={() => portraitInputRef.current?.click()}>
                  <Icon name="importFile" size={14} /> {data.image ? t("wbPortraitChange") : t("wbPortraitChoose")}
                </button>
                {data.image && (
                  <button type="button" className="wb-sheet-rel-open wb-portrait-remove" onClick={() => controller.setWbImage(itemId, undefined)}>
                    <Icon name="trash" size={14} /> {t("wbPortraitRemove")}
                  </button>
                )}
              </div>
            )}
          </div>
          {portraitError !== "" && <div className="wb-sheet-rel-error">{portraitError}</div>}
        </div>
      </div>

      <div id={"wbAliasesSection" + idSuffix} className={foldClass("aliases", false)} style={tabStyle("profile")}>
        <div className="wb-form-group">
          <div className="wb-sheet-section-head">
            {foldButton("aliases")}
            <label className="wb-label" htmlFor={"wbAliasesInput" + idSuffix}>
              {t("wbAliasesLabel")}
            </label>
          </div>
          <input
            type="text"
            id={`wbAliasesInput${idSuffix}`}
            className="wb-input"
            value={aliasesDraft}
            placeholder={t('wbAliasesPlaceholder')}
            readOnly={readMode}
            onChange={(e) => setAliasesDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                (e.target as HTMLInputElement).blur();
              }
            }}
            onBlur={commitAliases}
          />
          <div style={{ color: 'var(--text-muted)', fontSize: 12, marginTop: 4 }}>
            {t('wbAliasesHint')}
          </div>
        </div>
      </div>

      <div id={"wbTagsSection" + idSuffix} className={foldClass("tags", false)} style={tabStyle("profile")}>
        <div className="wb-form-group">
          <div className="wb-sheet-section-head">
            {foldButton("tags")}
            <label className="wb-label" htmlFor={"wbTagsInput" + idSuffix}>
              {t("wbTagsLabel")}
            </label>
          </div>
          <div className="wb-tags">
            {currentTags.map((tag, index) => (
              <span key={tag} className="wb-tag-chip">
                <span className="wb-tag-text">{tag}</span>
                {!readMode && (
                  <button
                    type="button"
                    className="wb-tag-remove"
                    title={t('wbTagRemove').replace('{tag}', tag)}
                    aria-label={t('wbTagRemove').replace('{tag}', tag)}
                    onClick={() => removeTag(index)}
                  >
                    <Icon name="close" size={10} />
                  </button>
                )}
              </span>
            ))}
            {!readMode && (
              <input
                type="text"
                id={'wbTagsInput' + idSuffix}
                className="wb-input wb-tags-input"
                value={tagDraft}
                placeholder={t('wbTagsPlaceholder')}
                onChange={(e) => setTagDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ',') {
                    e.preventDefault();
                    commitTag();
                  } else if (e.key === 'Backspace' && tagDraft === '' && currentTags.length > 0) {
                    e.preventDefault();
                    removeTag(currentTags.length - 1);
                  }
                }}
                onBlur={commitTag}
              />
            )}
          </div>
        </div>
      </div>

      <div
        id={"wbFormFields" + idSuffix}
        className={sheetTab === "history" || hasParts ? "wb-sheet-foldable wb-sheet-foldable-flat" : foldClass("fields", true)}
        style={sheetTab === "relations" || sheetTab === "mentions" ? hiddenStyle : undefined}
      >
        {template.fields.length > 0 && !hasParts && sheetTab !== "history" && (
          <div className="wb-sheet-section-head wb-sheet-fields-head">
            {foldButton("fields")}
            <span className="wb-label">{t("wbSheetFieldsLabel")}</span>
            <span
              className={"wb-sheet-section-count" + (filledFields === template.fields.length ? " is-complete" : "")}
              title={t("wbCardsFilledTitle")}
            >
              {String(filledFields) + "/" + String(template.fields.length)}
            </span>
          </div>
        )}
 {fieldParts.map((group) => {
          const partKey = "part-" + encodeURIComponent(data.wbType + "-" + group.section);
          const closed = group.section !== "" && isFolded(partKey);
          const shownHere = group.fields.some((field) => fieldStyle(field.key) === undefined);
          return (
            <React.Fragment key={group.fields[0].key}>
       {group.section !== "" && shownHere && (
         <div className="wb-sheet-part">
           {foldButton(partKey)}
           <span className="wb-sheet-part-title">{sectionLabel(group.section, registry.currentLang())}</span>
  </div>
       )}
       {group.fields.map((field) => {
  const inputId = `wbField_${field.key}${idSuffix}`;
  return (
    <div className="wb-form-group" key={field.key} style={closed ? hiddenStyle : fieldStyle(field.key)}>
      <label className="wb-label" htmlFor={inputId}>
        {fieldLabel(field)}
      </label>
      {renderFieldInput(field, inputId)}
    </div>
         );
       })}
            </React.Fragment>
   );
 })}
      </div>

      <div id={"wbRelationsSection" + idSuffix} className={"wb-sheet-section " + foldClass("relations", false)} style={tabStyle("relations")}>
        <div className="wb-form-group">
          <div className="wb-sheet-section-head">
            {foldButton("relations")}
            <label className="wb-label">{t("wbSheetRelLabel")}</label>
            {sheetRelations.length > 0 && <span className="wb-sheet-section-count">{sheetRelations.length}</span>}
          </div>
          {sheetRelations.length === 0 ? (
            <div className="wb-sheet-rel-empty">{t("wbSheetRelNone")}</div>
          ) : (
            <ul className="wb-sheet-rel-list">
              {sheetRelations.map((entry) => (
                <li key={entry.relation.id} className="wb-sheet-rel-row">
                  <span className="wb-sheet-rel-label" title={entry.label}>{entry.label}</span>
                  <span className="wb-sheet-rel-target">
                    <button
                      type="button"
                      className="wb-sheet-rel-other"
                      title={t("wbReferenceOpenTitle")}
                      onClick={(e) => openLinked(entry.otherId, e.ctrlKey || e.metaKey)}
                      onMouseDown={(e) => {
                        if (e.button === 1) e.preventDefault();
                      }}
                      onAuxClick={(e) => {
                        if (e.button === 1) {
                          e.preventDefault();
                          openLinked(entry.otherId, true);
                        }
                      }}
                    >
                      <span className="wb-sheet-rel-icon">
                        <WbIconContent icon={registry.iconFor(entry.other)} image={entry.other ? entry.other.iconImage : undefined} />
                      </span>
                      <span className="wb-sheet-rel-name">{entry.other ? entry.other.name : ""}</span>
                    </button>
                    {entry.relation.note ? <span className="wb-sheet-rel-note">{entry.relation.note}</span> : null}
                  </span>
                  {!readMode && (
                    <button
                      type="button"
                      className="wb-sheet-rel-remove"
                      title={t("wbSheetRelRemove")}
                      aria-label={t("wbSheetRelRemove")}
                      onClick={() => controller.removeWbRelation(entry.relation.id)}
                    >
                      <Icon name="close" size={12} />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
          {!readMode && relationTargets.length > 0 && !relAddOpen && (
            <button
              type="button"
              id={"wbRelOpenBtn" + idSuffix}
              className="wb-sheet-rel-open"
              onClick={() => {
                setRelAddOpen(true);
                setRelError("");
              }}
            >
              <Icon name="plus" size={14} /> {t("wbSheetRelOpen")}
            </button>
          )}
          {!readMode && relationTargets.length > 0 && relAddOpen && (
            <div className="wb-sheet-rel-form">
              <div className="wb-sheet-rel-fields">
                <div className="wb-sheet-rel-field">
                  <span className="wb-sheet-rel-field-label">{t("wbRelTypeLabel")}</span>
                  <SearchSelect
                    id={"wbRelTypeSelect" + idSuffix}
                    value={relTypeValue}
                    options={relationTypeOptions}
                    ariaLabel={t("wbRelTypeLabel")}
                    searchPlaceholder={t("wbSearchSelectFilter")}
                    emptyText={t("wbSearchSelectNone")}
                    onChange={(value) => {
                      setRelTypeDraft(value);
                      setRelError("");
                    }}
                  />
                </div>
                <div className="wb-sheet-rel-field">
                  <span className="wb-sheet-rel-field-label">{t("wbRelTargetLabel")}</span>
                  <SearchSelect
                    id={"wbRelTargetSelect" + idSuffix}
                    value={relTargetDraft}
                    options={relationTargets}
                    ariaLabel={t("wbRelTargetLabel")}
                    placeholder={t("wbRelSelectItem")}
                    searchPlaceholder={t("wbSearchSelectFilter")}
                    emptyText={t("wbSearchSelectNone")}
                    onChange={(value) => {
                      setRelTargetDraft(value);
                      setRelError("");
                    }}
                  />
                </div>
              </div>
              <div className="wb-sheet-rel-actions">
                <button type="button" className="wb-sheet-rel-cancel" onClick={closeRelationForm}>
                  {t("cancel")}
                </button>
                <button type="button" id={"wbRelAddBtn" + idSuffix} className="wb-sheet-rel-add-btn" onClick={addRelation}>
                  <Icon name="plus" size={14} /> {t("wbSheetRelAdd")}
                </button>
              </div>
            </div>
          )}
          {relError !== "" && <div className="wb-sheet-rel-error">{relError}</div>}
        </div>
      </div>

      <div className="wb-sheet-section" style={tabStyle("history")}>
        <WbStates controller={controller} itemId={itemId} readMode={readMode} />
      </div>

      <div id={"wbTimelineSection" + idSuffix} className={"wb-sheet-section " + foldClass("timeline", false)} style={tabStyle("history")}>
        <div className="wb-form-group">
          <div className="wb-sheet-section-head">
            {foldButton("timeline")}
            <label className="wb-label">{t("wbSheetTlLabel")}</label>
            {sheetEvents.length > 0 && <span className="wb-sheet-section-count">{sheetEvents.length}</span>}
          </div>
          {sheetEvents.length === 0 ? (
            <div className="wb-sheet-rel-empty">{t("wbSheetTlNone")}</div>
          ) : (
            <ul className="wb-sheet-tl-list">
              {sheetEvents.map((event) => (
                <li key={event.id} className="wb-sheet-tl-row" style={{ borderLeftColor: event.color || "var(--accent)" }}>
                  <span className="wb-sheet-tl-date">{event.dateLabel || t("wbTlNoDate")}</span>
                  <span className="wb-sheet-tl-title">{event.title || t("wbTlUntitled")}</span>
                </li>
              ))}
            </ul>
          )}
          <button type="button" className="wb-sheet-rel-open wb-sheet-tl-open" onClick={() => toggleWbWorkspace("timeline")}>
            <Icon name="timeline" size={14} /> {t("wbSheetTlOpen")}
          </button>
        </div>
      </div>

      <div id={"wbMentionsSection" + idSuffix} className={"wb-sheet-section " + foldClass("mentions", false)} style={tabStyle("mentions")}>
        <div className="wb-form-group">
          <div className="wb-sheet-section-head">
            {foldButton("mentions")}
            <label className="wb-label">{t("wbMentionedInLabel")}</label>
          </div>
          {chaptersWithMention.length === 0 && scenesWithMention.length === 0 ? (
            <div className="wb-sheet-rel-empty">{t(controller.isScreenplayProject() ? "wbMentionedInNoneScenes" : "wbMentionedInNone")}</div>
          ) : (
            <>
              <div className="wb-mentions-summary">
                <div className="wb-mention-stat">
                  <span className="wb-mention-stat-value">{mentionTotal}</span>{" "}
                  <span className="wb-mention-stat-label">{t("wbMentionsStatTotal")}</span>
                </div>
                {placeNames.length > 1 && (
                  <div className="wb-mention-stat">
                    <span className="wb-mention-stat-label">{t("wbMentionsStatFirst")}</span>{" "}
                    <span className="wb-mention-stat-value" title={placeNames[0]}>{placeNames[0]}</span>
                  </div>
                )}
                {placeNames.length > 1 && (
                  <div className="wb-mention-stat">
                    <span className="wb-mention-stat-label">{t("wbMentionsStatLast")}</span>{" "}
                    <span className="wb-mention-stat-value" title={placeNames[placeNames.length - 1]}>{placeNames[placeNames.length - 1]}</span>
                  </div>
                )}
              </div>
              <ul className="wb-mentions-list">
                {chaptersWithMention.map((chapName, index) => {
                  const count = chapterCounts[index] ?? 0;
                  return (
                    <li key={chapName} className="wb-mentioned-entry">
                      <button
                        type="button"
                        className="wb-mentioned-chapter-btn"
                        title={t("wbMentionsGoTitle")}
                        onClick={() => goToMention(chapName)}
                      >
                        <Icon name="book" size={14} /> <span className="wb-mentioned-name">{chapName}</span>
                      </button>
                      <span className="wb-mention-bar" aria-hidden="true">
                        <span className="wb-mention-bar-fill" style={{ width: barWidth(count) }} />
                      </span>
                      <span className="wb-mention-count" title={t("wbMentionsCountTitle")}>{count}</span>
                    </li>
                  );
                })}
                {scenesWithMention.map((scene, index) => {
                  const count = sceneCounts[index] ?? 0;
                  return (
                    <li key={scene.id} className="wb-mentioned-entry">
                      <button
                        type="button"
                        className="wb-mentioned-chapter-btn"
                        onClick={() => controller.openItem(scene.id, "scene")}
                      >
                        <Icon name="clapperboard" size={14} /> <span className="wb-mentioned-name">{scene.title}</span>
                      </button>
                      <span className="wb-mention-bar" aria-hidden="true">
                        <span className="wb-mention-bar-fill" style={{ width: barWidth(count) }} />
                      </span>
                      <span className="wb-mention-count" title={t("wbMentionsCountTitle")}>{count}</span>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
