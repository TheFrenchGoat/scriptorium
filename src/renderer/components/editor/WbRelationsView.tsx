// src/renderer/components/editor/WbRelationsView.tsx
// Vue des relations entre fiches World Building, affichée dans l'onglet
// « Relations » de l'atelier (WbWorkspace), par-dessus la zone d'écriture.
//
// Onglet « Graphe » :
// - un rond par fiche (icône, nom, couleur) et un trait par relation ;
// - disposition automatique ; les ronds se déplacent à la souris et leurs
//   positions sont enregistrees dans le projet (wbGraphPositions, lot W7) ;
// - molette : zoom ; glisser le fond : déplacement ;
// - filtres par type de fiche et par genre de relation ;
// - clic sur un rond : fiche à gauche et mise en évidence de ses liens ;
//   Ctrl+clic : ouverture dans un onglet (l'atelier se ferme) ;
// - clic ou clic droit sur un trait : modifier ou supprimer la relation.
//
// Onglet « Arbre généalogique » :
// - liens familiaux seulement (parent, conjoint, couple, frère ou sœur) ;
// - générations en lignes, parents en haut, couples côte à côte ;
// - double-clic sur une personne : l'arbre se recentre sur elle.
//
// Les relations sont enregistrées dans le projet (wbRelations).
// L'ouverture, la fermeture et la touche Échap sont gérées par l'atelier.

import { useEffect, useRef, useState, type CSSProperties, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { useI18n } from '../../i18n';
import type { WbItem, WbRelation, WbRelationKind } from '../../../shared/types';
import { pickText, relationLabelFrom, resolveRelationTypes, WB_RELATION_KIND_LABELS, type ResolvedRelationType } from '../../lib/wb-config';
import { closeWbWorkspace, useExclusiveDropdown } from '../../lib/wb-workspace';
import { cloneWbData, pushWbHistory, useWbHistoryVersion } from '../../lib/wb-history';
import { patchStoredPositions, readPositions, storePositions, writePositions } from '../../lib/wb-graph-positions';
import { buildFamily, buildTree, clampZoom, edgeGeometry, extendBounds, layoutWithLoners, NODE_RADIUS, TREE_BOX_H, TREE_BOX_W, zoomAt, type Bounds, type Point, type TreeLayout, type ViewBox } from '../../lib/wb-relations-layout';
import { truncateText, wbTypeSlugs } from '../../lib/wb-view';
import { useDialogs } from '../common/Dialogs';
import { SearchSelect, type SearchSelectOption } from '../common/SearchSelect';
import { Select } from '../common/Select';
import { Modal } from '../common/Modal';
import { Icon } from '../common/Icon';
import type { EditorController } from './useEditorController';
import { openWbPanel } from '../../lib/wb-panel';
import './wb-relations.css';

// ---------------------------------------------------------------------------
// Constantes
// ---------------------------------------------------------------------------

/** Valeur des filtres qui affiche tout. */
const FILTER_ALL = '__all__';

/** Affichage des fiches sans relation. */
const ISOLATED_STORAGE_KEY = 'scriptorium.wbRelations.showIsolated';

const KIND_ORDER: WbRelationKind[] = ['family', 'social', 'other'];

/** Distance (px) en dessous de laquelle un appui reste un simple clic. */
const CLICK_TOLERANCE = 4;

/** Délai maximal entre deux clics pour un double-clic (ms). */
const DOUBLE_TAP_DELAY = 350;

// ---------------------------------------------------------------------------
// Types internes
// ---------------------------------------------------------------------------

type Tab = 'graph' | 'tree';

interface RelationDraft {
  id: string | null;
  sourceId: string;
  typeId: string;
  targetId: string;
  note: string;
}

interface EdgeMenu {
  relationId: string;
  x: number;
  y: number;
}

interface DragState {
  mode: 'pan' | 'node';
  id: string | null;
  startX: number;
  startY: number;
  originX: number;
  originY: number;
  moved: boolean;
  ctrl: boolean;
  pointerId: number;
}

// ---------------------------------------------------------------------------
// Outils
// ---------------------------------------------------------------------------

function readShowIsolated(): boolean {
  try {
    return window.localStorage.getItem(ISOLATED_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function storeShowIsolated(value: boolean): void {
  try {
    window.localStorage.setItem(ISOLATED_STORAGE_KEY, value ? '1' : '0');
  } catch {
    // Sans conséquence.
  }
}

function newRelationId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}

/**
 * Une fenêtre (Modal) est-elle visible ? Les fonds de modale sont `.modal`
 * (Modal.tsx) ; les autres classes couvrent d'éventuelles anciennes fenêtres.
 */
function isAnyModalOpen(): boolean {
  const elements = document.querySelectorAll<HTMLElement>('.modal, .modal-overlay, .modal-backdrop');
  for (const element of Array.from(elements)) {
    if (window.getComputedStyle(element).display !== 'none') return true;
  }
  return false;
}

// ---------------------------------------------------------------------------
// Vue des relations
// ---------------------------------------------------------------------------

interface WbRelationsViewProps {
  controller: EditorController;
}

export function WbRelationsView({ controller }: WbRelationsViewProps) {
  const { t, lang } = useI18n();
  const { showConfirm } = useDialogs();
  const { registry } = controller;

  const [tab, setTab] = useState<Tab>('graph');
  const [filterType, setFilterType] = useState<string>(FILTER_ALL);
  const [filterKind, setFilterKind] = useState<string>(FILTER_ALL);
  const [showIsolated, setShowIsolated] = useState<boolean>(readShowIsolated);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [treeRoot, setTreeRoot] = useState<string | null>(null);
  const [view, setView] = useState<ViewBox>({ x: 0, y: 0, k: 1 });
  const [draft, setDraft] = useState<RelationDraft | null>(null);
  const [draftError, setDraftError] = useState('');
  const [menu, setMenu] = useState<EdgeMenu | null>(null);
  const [svgEl, setSvgEl] = useState<SVGSVGElement | null>(null);
  const [, setVersion] = useState(0);
  // Historique de l'atelier : redessine la vue après Ctrl+Z / Ctrl+Y.
  const historyVersion = useWbHistoryVersion();
  const historySeenRef = useRef(historyVersion);
  // Positions des ronds au repos (avant un glissement), pour l'historique.
  const restPositionsRef = useRef<Record<string, Point>>({});

  // Les positions sont lues une seule fois, au montage (l'atelier démonte
  // la vue à sa fermeture : elles sont donc relues à chaque ouverture).
  const [initialPositions] = useState<Record<string, Point>>(() => readPositions(controller));
  const positionsRef = useRef<Record<string, Point>>(initialPositions);
  const dragRef = useRef<DragState | null>(null);
  const fitPendingRef = useRef(true);
  const boundsRef = useRef<Bounds | null>(null);
  const lastTapRef = useRef<{ id: string; time: number } | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  // Le menu contextuel compte comme un menu déroulant : un seul ouvert.
  useExclusiveDropdown(menu !== null, () => setMenu(null));

  function redraw(): void {
    setVersion((previous) => previous + 1);
  }

  /** Cadre la vue sur tout le contenu dessiné. */
  function fitView(): void {
    const bounds = boundsRef.current;
    if (!svgEl || !bounds) return;
    const rect = svgEl.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;
    const padding = 40;
    const width = Math.max(bounds.maxX - bounds.minX, 1);
    const height = Math.max(bounds.maxY - bounds.minY, 1);
    const k = clampZoom(Math.min((rect.width - padding * 2) / width, (rect.height - padding * 2) / height, 1.4));
    setView({
      k,
      x: rect.width / 2 - ((bounds.minX + bounds.maxX) / 2) * k,
      y: rect.height / 2 - ((bounds.minY + bounds.maxY) / 2) * k,
    });
  }

  // -------------------------------------------------------------------------
  // Clavier, molette, clics en dehors
  // -------------------------------------------------------------------------

  // Échap ferme le menu contextuel. Écouteur en phase de capture : il passe
  // avant celui de l'atelier, qui ignore ensuite la touche (defaultPrevented).
  useEffect(() => {
    if (!menu) return;
    const onKeyDown = (event: globalThis.KeyboardEvent): void => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      if (isAnyModalOpen()) return;
      event.preventDefault();
      setMenu(null);
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [menu]);

  // Molette : zoom autour du curseur (écouteur non passif pour bloquer le
  // défilement de la page d'écriture derrière).
  useEffect(() => {
    if (!svgEl) return;
    const onWheel = (event: WheelEvent): void => {
      event.preventDefault();
      const rect = svgEl.getBoundingClientRect();
      const px = event.clientX - rect.left;
      const py = event.clientY - rect.top;
      const factor = Math.exp(-event.deltaY * 0.0015);
      setView((previous) => zoomAt(previous, px, py, factor));
    };
    svgEl.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      svgEl.removeEventListener('wheel', onWheel);
    };
  }, [svgEl]);

  // Fermeture du menu contextuel au clic en dehors.
  useEffect(() => {
    if (!menu) return;
    const onMouseDown = (event: globalThis.MouseEvent): void => {
      if (!menuRef.current?.contains(event.target as Node)) {
        setMenu(null);
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
    };
  }, [menu]);

  // Cadrage automatique demandé (ouverture, changement d'onglet...). La
  // demande reste en attente tant que le graphe n'est pas visible.
  useEffect(() => {
    if (!fitPendingRef.current || !svgEl || !boundsRef.current) return;
    const rect = svgEl.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;
    fitPendingRef.current = false;
    fitView();
  });

  // -------------------------------------------------------------------------
  // Données
  // -------------------------------------------------------------------------

  const data = controller.data();
  const world: Record<string, WbItem> = data.world ?? {};
  const relationTypes: ResolvedRelationType[] = resolveRelationTypes(data.wbRelationTypes, lang);
  const typeById = new Map<string, ResolvedRelationType>(relationTypes.map((type) => [type.id, type] as const));

  function itemOf(id: string): WbItem | undefined {
    return world[id];
  }

  function nameOf(id: string): string {
    return itemOf(id)?.name ?? '';
  }

  function kindOf(relation: WbRelation): WbRelationKind {
    return typeById.get(relation.typeId)?.kind ?? 'other';
  }

  function relationLabel(relation: WbRelation): string {
    const type = typeById.get(relation.typeId);
    return type ? relationLabelFrom(type, true) : relation.typeId;
  }

  function isDirected(relation: WbRelation): boolean {
    const type = typeById.get(relation.typeId);
    return Boolean(type) && type?.symmetric === false;
  }

  const itemIds: string[] = Object.keys(world)
    .filter((id) => Boolean(world[id]))
    .sort((a, b) => nameOf(a).localeCompare(nameOf(b), undefined, { sensitivity: 'base', numeric: true }));

  const allRelations: WbRelation[] = (data.wbRelations ?? []).filter(
    (relation) => Boolean(world[relation.sourceId]) && Boolean(world[relation.targetId]) && relation.sourceId !== relation.targetId,
  );

  const typeSlugs = wbTypeSlugs(registry, Object.values(world));

  // -------------------------------------------------------------------------
  // Graphe : filtres et disposition
  // -------------------------------------------------------------------------

  const activeType = filterType === FILTER_ALL || typeSlugs.includes(filterType) ? filterType : FILTER_ALL;

  function typeMatches(id: string): boolean {
    return activeType === FILTER_ALL || itemOf(id)?.wbType === activeType;
  }

  const graphRelations: WbRelation[] = allRelations.filter(
    (relation) => (filterKind === FILTER_ALL || kindOf(relation) === filterKind) && typeMatches(relation.sourceId) && typeMatches(relation.targetId),
  );

  const linkedIds = new Set<string>();
  for (const relation of graphRelations) {
    linkedIds.add(relation.sourceId);
    linkedIds.add(relation.targetId);
  }

  const graphNodeIds: string[] = itemIds.filter((id) => typeMatches(id) && (showIsolated || linkedIds.has(id)));

  // Après une annulation ou un rétablissement : positions relues (hors glissement).
  if (historySeenRef.current !== historyVersion && !dragRef.current) {
    historySeenRef.current = historyVersion;
    positionsRef.current = readPositions(controller);
  }

  if (tab === 'graph' && graphNodeIds.some((id) => !positionsRef.current[id])) {
    const edges: Array<[string, string]> = allRelations.map((relation) => [relation.sourceId, relation.targetId] as [string, string]);
    const computed = layoutWithLoners(graphNodeIds, edges, positionsRef.current);
    positionsRef.current = { ...positionsRef.current, ...computed };
    writePositions(controller, positionsRef.current, false);
  }

  // Positions au repos, mémorisées pour pouvoir annuler un déplacement de rond.
  if (!dragRef.current) restPositionsRef.current = cloneWbData(positionsRef.current);

  // Fiche sélectionnée et ses voisins directs.
  const activeSelection = selectedId && graphNodeIds.includes(selectedId) ? selectedId : null;
  const neighborIds = new Set<string>();
  if (activeSelection) {
    for (const relation of graphRelations) {
      if (relation.sourceId === activeSelection) neighborIds.add(relation.targetId);
      if (relation.targetId === activeSelection) neighborIds.add(relation.sourceId);
    }
  }

  // -------------------------------------------------------------------------
  // Arbre généalogique
  // -------------------------------------------------------------------------

  const family = buildFamily(allRelations, (typeId) => typeById.get(typeId)?.treeRole);
  const familyIds: string[] = itemIds.filter((id) => family.members.has(id));
  const rootId: string | null = treeRoot && family.members.has(treeRoot) ? treeRoot : familyIds[0] ?? null;
  const tree: TreeLayout | null = tab === 'tree' && rootId ? buildTree(rootId, family) : null;

  // -------------------------------------------------------------------------
  // Contenu dessiné et cadrage
  // -------------------------------------------------------------------------

  let message: 'noSheets' | 'empty' | 'noMatch' | 'treeNoFamily' | 'treeEmpty' | null = null;
  if (tab === 'graph') {
    if (allRelations.length === 0 && itemIds.length < 2) message = 'noSheets';
    else if (allRelations.length === 0 && !showIsolated) message = 'empty';
    else if (graphNodeIds.length === 0) message = 'noMatch';
  } else if (familyIds.length === 0) {
    message = 'treeNoFamily';
  } else if (!tree) {
    message = 'treeEmpty';
  }

  let bounds: Bounds | null = null;
  if (!message) {
    if (tab === 'graph') {
      for (const id of graphNodeIds) {
        const point = positionsRef.current[id];
        if (!point) continue;
        bounds = extendBounds(bounds, point.x - NODE_RADIUS - 50, point.y - NODE_RADIUS - 10, point.x + NODE_RADIUS + 50, point.y + NODE_RADIUS + 28);
      }
    } else if (tree) {
      bounds = tree.bounds;
    }
  }
  boundsRef.current = bounds;

  // -------------------------------------------------------------------------
  // Enregistrement des relations
  // -------------------------------------------------------------------------

  function writeRelations(next: WbRelation[]): void {
    const projectData = controller.data();
    projectData.wbRelations = next;
    controller.setSaveStatus('pending');
    void controller.saveWholeProject();
  }

  /** Enregistre les relations et ajoute l'action à l'historique de l'atelier. */
  function commitRelations(next: WbRelation[]): void {
    const before = cloneWbData(controller.data().wbRelations ?? []);
    const after = cloneWbData(next);
    writeRelations(next);
    if (JSON.stringify(before) !== JSON.stringify(after)) {
      pushWbHistory({
        tab: 'relations',
        labelKey:
          after.length > before.length
            ? 'wbHistRelCreate'
            : after.length < before.length
              ? 'wbHistRelDelete'
              : 'wbHistRelEdit',
        undo: () => writeRelations(cloneWbData(before)),
        redo: () => writeRelations(cloneWbData(after)),
      });
    }
    redraw();
  }

  function openAdd(sourceId?: string): void {
    if (itemIds.length < 2) return;
    setMenu(null);
    setDraft({
      id: null,
      sourceId: sourceId ?? activeSelection ?? '',
      typeId: relationTypes[0]?.id ?? '',
      targetId: '',
      note: '',
    });
    setDraftError('');
  }

  function openEdit(relation: WbRelation): void {
    setMenu(null);
    setDraft({
      id: relation.id,
      sourceId: relation.sourceId,
      typeId: relation.typeId,
      targetId: relation.targetId,
      note: relation.note ?? '',
    });
    setDraftError('');
  }

  function closeDraft(): void {
    setDraft(null);
    setDraftError('');
  }

  function updateDraft(changes: Partial<RelationDraft>): void {
    setDraft((previous) => (previous ? { ...previous, ...changes } : previous));
    setDraftError('');
  }

  function saveDraft(): void {
    if (!draft) return;
    if (!draft.sourceId || !draft.targetId || !draft.typeId) {
      setDraftError(t('wbRelSelectRequired'));
      return;
    }
    if (draft.sourceId === draft.targetId) {
      setDraftError(t('wbRelSameItem'));
      return;
    }
    const type = typeById.get(draft.typeId);
    const existing = controller.data().wbRelations ?? [];
    const duplicate = existing.some((relation) => {
      if (relation.id === draft.id || relation.typeId !== draft.typeId) return false;
      if (relation.sourceId === draft.sourceId && relation.targetId === draft.targetId) return true;
      return Boolean(type?.symmetric) && relation.sourceId === draft.targetId && relation.targetId === draft.sourceId;
    });
    if (duplicate) {
      setDraftError(t('wbRelDuplicate'));
      return;
    }

    const note = draft.note.trim();
    const relation: WbRelation = {
      id: draft.id ?? newRelationId(),
      sourceId: draft.sourceId,
      targetId: draft.targetId,
      typeId: draft.typeId,
    };
    if (note) relation.note = note;

    if (draft.id) {
      commitRelations(existing.map((entry) => (entry.id === draft.id ? relation : entry)));
    } else {
      commitRelations(existing.concat(relation));
    }
    closeDraft();
  }

  async function askDelete(relation: WbRelation): Promise<void> {
    setMenu(null);
    setDraft(null);
    const names = { source: nameOf(relation.sourceId), target: nameOf(relation.targetId) };
    if (!(await showConfirm(t('wbRelConfirmDelete', names)))) return;
    commitRelations((controller.data().wbRelations ?? []).filter((entry) => entry.id !== relation.id));
  }

  // -------------------------------------------------------------------------
  // Souris : déplacement, zoom, clics
  // -------------------------------------------------------------------------

  function zoomBy(factor: number): void {
    if (!svgEl) return;
    const rect = svgEl.getBoundingClientRect();
    setView((previous) => zoomAt(previous, rect.width / 2, rect.height / 2, factor));
  }

  function resetLayout(): void {
    const removed: Record<string, Point> = {};
    const next = { ...positionsRef.current };
    for (const id of itemIds) {
      if (next[id]) removed[id] = { x: next[id].x, y: next[id].y };
      delete next[id];
    }
    positionsRef.current = next;
    storePositions(controller, next);
    fitPendingRef.current = true;
    if (Object.keys(removed).length > 0) {
      const cleared: Record<string, Point | null> = {};
      for (const id of Object.keys(removed)) cleared[id] = null;
      pushWbHistory({
        tab: 'relations',
        labelKey: 'wbHistRelLayout',
        undo: () => patchStoredPositions(controller, removed),
        redo: () => patchStoredPositions(controller, cleared),
      });
    }
    redraw();
  }

  function handleBackgroundPointerDown(event: ReactPointerEvent<SVGSVGElement>): void {
    if (event.button !== 0) return;
    setMenu(null);
    dragRef.current = {
      mode: 'pan',
      id: null,
      startX: event.clientX,
      startY: event.clientY,
      originX: view.x,
      originY: view.y,
      moved: false,
      ctrl: false,
      pointerId: event.pointerId,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handleNodePointerDown(event: ReactPointerEvent<SVGGElement>, id: string): void {
    if (event.button !== 0) return;
    event.stopPropagation();
    setMenu(null);
    const point = tab === 'graph' ? positionsRef.current[id] : undefined;
    dragRef.current = {
      mode: point ? 'node' : 'pan',
      id,
      startX: event.clientX,
      startY: event.clientY,
      originX: point ? point.x : view.x,
      originY: point ? point.y : view.y,
      moved: false,
      ctrl: event.ctrlKey || event.metaKey,
      pointerId: event.pointerId,
    };
    svgEl?.setPointerCapture(event.pointerId);
  }

  function handlePointerMove(event: ReactPointerEvent<SVGSVGElement>): void {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (!drag.moved && Math.hypot(dx, dy) < CLICK_TOLERANCE) return;
    drag.moved = true;
    if (drag.mode === 'pan') {
      setView((previous) => ({ ...previous, x: drag.originX + dx, y: drag.originY + dy }));
      return;
    }
    if (drag.id) {
      positionsRef.current[drag.id] = {
        x: drag.originX + dx / view.k,
        y: drag.originY + dy / view.k,
      };
      redraw();
    }
  }

  /** Fin du déplacement d'un rond : enregistre la position et l'ajoute à l'historique. */
  function finishNodeMove(id: string | null): void {
    storePositions(controller, positionsRef.current);
    if (!id) return;
    const nodeId = id;
    const before = restPositionsRef.current[nodeId];
    const after = positionsRef.current[nodeId];
    if (!before || !after) return;
    if (Math.round(before.x) === Math.round(after.x) && Math.round(before.y) === Math.round(after.y)) return;
    const from: Point = { x: before.x, y: before.y };
    const to: Point = { x: after.x, y: after.y };
    pushWbHistory({
      tab: 'relations',
      labelKey: 'wbHistRelMoveNode',
      undo: () => patchStoredPositions(controller, { [nodeId]: from }),
      redo: () => patchStoredPositions(controller, { [nodeId]: to }),
    });
  }

  function releasePointer(pointerId: number): void {
    if (svgEl && svgEl.hasPointerCapture(pointerId)) {
      svgEl.releasePointerCapture(pointerId);
    }
  }

  function handlePointerUp(event: ReactPointerEvent<SVGSVGElement>): void {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;
    releasePointer(event.pointerId);
    if (drag.moved) {
      if (drag.mode === 'node') finishNodeMove(drag.id);
      return;
    }
    if (!drag.id) {
      setSelectedId(null);
      return;
    }
    handleNodeTap(drag.id, drag.ctrl);
  }

  function handlePointerCancel(event: ReactPointerEvent<SVGSVGElement>): void {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;
    releasePointer(event.pointerId);
    if (drag.moved && drag.mode === 'node') finishNodeMove(drag.id);
  }

  function handleNodeTap(id: string, ctrl: boolean): void {
    if (ctrl) {
      controller.openItem(id, 'world');
      closeWbWorkspace();
      return;
    }
    const now = Date.now();
    const last = lastTapRef.current;
    const isDouble = Boolean(last) && last?.id === id && now - (last?.time ?? 0) < DOUBLE_TAP_DELAY;
    lastTapRef.current = { id, time: now };
    if (isDouble && tab === 'tree') {
      setTreeRoot(id);
      fitPendingRef.current = true;
      return;
    }
    setSelectedId(id);
    openWbPanel(id);
  }

  function handleEdgeClick(event: ReactMouseEvent<SVGGElement>, relation: WbRelation): void {
    event.stopPropagation();
    openEdit(relation);
  }

  function handleEdgeContextMenu(event: ReactMouseEvent<SVGGElement>, relation: WbRelation): void {
    event.preventDefault();
    event.stopPropagation();
    setMenu({
      relationId: relation.id,
      x: Math.min(event.clientX, window.innerWidth - 200),
      y: Math.min(event.clientY, window.innerHeight - 100),
    });
  }

  function switchTab(next: Tab): void {
    if (next === tab) return;
    if (next === 'tree' && selectedId && family.members.has(selectedId)) {
      setTreeRoot(selectedId);
    }
    setTab(next);
    setMenu(null);
    fitPendingRef.current = true;
  }

  // -------------------------------------------------------------------------
  // Options des menus déroulants
  // -------------------------------------------------------------------------

  const typeFilterOptions: SearchSelectOption[] = [{ value: FILTER_ALL, label: t('wbRelFilterAll') }];
  for (const slug of typeSlugs) {
    typeFilterOptions.push({ value: slug, label: registry.labelFor(slug), icon: registry.iconFor(slug) });
  }

  const kindFilterOptions: SearchSelectOption[] = [{ value: FILTER_ALL, label: t('wbRelFilterAll') }];
  for (const kind of KIND_ORDER) {
    kindFilterOptions.push({ value: kind, label: pickText(WB_RELATION_KIND_LABELS[kind], lang) });
  }

  const itemOptions: SearchSelectOption[] = itemIds.map((id) => {
    const item = itemOf(id) as WbItem;
    return { value: id, label: item.name, icon: registry.iconFor(item), image: item.iconImage };
  });

  const familyOptions: SearchSelectOption[] = itemOptions.filter((option) => family.members.has(option.value));

  const relationTypeOptions: SearchSelectOption[] = [];
  for (const kind of KIND_ORDER) {
    for (const type of relationTypes) {
      if (type.kind === kind) {
        relationTypeOptions.push({ value: type.id, label: type.label, group: pickText(WB_RELATION_KIND_LABELS[kind], lang) });
      }
    }
  }

  // -------------------------------------------------------------------------
  // Affichage : graphe
  // -------------------------------------------------------------------------

  function renderGraph() {
    // Relations multiples entre deux mêmes fiches : traits courbés.
    const pairCounts = new Map<string, number>();
    const pairKey = (relation: WbRelation): string =>
      relation.sourceId < relation.targetId ? relation.sourceId + '|' + relation.targetId : relation.targetId + '|' + relation.sourceId;
    for (const relation of graphRelations) {
      const key = pairKey(relation);
      pairCounts.set(key, (pairCounts.get(key) ?? 0) + 1);
    }
    const pairSeen = new Map<string, number>();

    const edges = graphRelations.map((relation) => {
      const a = positionsRef.current[relation.sourceId];
      const b = positionsRef.current[relation.targetId];
      if (!a || !b) return null;
      const key = pairKey(relation);
      const total = pairCounts.get(key) ?? 1;
      const rank = pairSeen.get(key) ?? 0;
      pairSeen.set(key, rank + 1);
      const sign = relation.sourceId < relation.targetId ? 1 : -1;
      const offset = (rank - (total - 1) / 2) * 46 * sign;
      const directed = isDirected(relation);
      const geometry = edgeGeometry(a, b, offset, directed);
      const kind = kindOf(relation);
      const label = relationLabel(relation);
      const touches = activeSelection !== null && (relation.sourceId === activeSelection || relation.targetId === activeSelection);
      const edgeClass =
        'wb-rel-edge kind-' + kind +
        (activeSelection && !touches ? ' dim' : '') +
        (touches ? ' highlighted' : '');
      const titleLines = [nameOf(relation.sourceId) + ' — ' + label + ' — ' + nameOf(relation.targetId)];
      if (relation.note) titleLines.push(relation.note);
      titleLines.push(t('wbRelEdgeTitle'));
      return (
        <g
          key={relation.id}
          className={edgeClass}
          onPointerDown={(event) => event.stopPropagation()}
          onClick={(event) => handleEdgeClick(event, relation)}
          onContextMenu={(event) => handleEdgeContextMenu(event, relation)}
        >
          <title>{titleLines.join('\n')}</title>
          <path className="wb-rel-edge-hit" d={geometry.path} />
          <path
            className="wb-rel-edge-line"
            d={geometry.path}
            markerEnd={directed ? 'url(#wb-rel-arrow-' + kind + ')' : undefined}
          />
          <text
            className="wb-rel-edge-label"
            x={geometry.label.x}
            y={geometry.label.y}
            textAnchor="middle"
            dy="-0.35em"
          >
            {truncateText(label, 28)}
          </text>
        </g>
      );
    });

    const nodes = graphNodeIds.map((id) => {
      const item = itemOf(id);
      const point = positionsRef.current[id];
      if (!item || !point) return null;
      const isSelected = activeSelection === id;
      const isDim = activeSelection !== null && !isSelected && !neighborIds.has(id);
      const nodeClass = 'wb-rel-node' + (isSelected ? ' selected' : '') + (isDim ? ' dim' : '');
      const nodeStyle = { '--wb-rel-color': registry.colorFor(item) } as CSSProperties;
      return (
        <g
          key={id}
          className={nodeClass}
          style={nodeStyle}
          transform={`translate(${point.x} ${point.y})`}
          onPointerDown={(event) => handleNodePointerDown(event, id)}
        >
          <title>{item.name + ' — ' + registry.labelFor(item.wbType)}</title>
          <circle className="wb-rel-node-circle" r={NODE_RADIUS} />
          {item.iconImage ? (
            <g className="wb-rel-node-photo">
              <clipPath id="wbRelNodePhotoClip" clipPathUnits="objectBoundingBox">
                <circle cx={0.5} cy={0.5} r={0.5} />
              </clipPath>
              <image
                href={item.iconImage}
                x={-(NODE_RADIUS - 3)}
                y={-(NODE_RADIUS - 3)}
                width={(NODE_RADIUS - 3) * 2}
                height={(NODE_RADIUS - 3) * 2}
                preserveAspectRatio="xMidYMid slice"
                clipPath="url(#wbRelNodePhotoClip)"
              />
            </g>
          ) : (
            <text className="wb-rel-node-icon" textAnchor="middle" dy="0.35em">
              {registry.iconFor(item)}
            </text>
          )}
          <text className="wb-rel-node-name" textAnchor="middle" y={NODE_RADIUS + 17}>
            {truncateText(item.name, 24)}
          </text>
        </g>
      );
    });

    return (
      <>
        <g className="wb-rel-edges">{edges}</g>
        <g className="wb-rel-nodes">{nodes}</g>
      </>
    );
  }

  // -------------------------------------------------------------------------
  // Affichage : arbre
  // -------------------------------------------------------------------------

  function renderTree() {
    if (!tree) return null;
    const halfW = TREE_BOX_W / 2;
    const halfH = TREE_BOX_H / 2;
    return (
      <>
        <g className="wb-rel-tree-links">
          {tree.links.map((link) => (
            <path key={link.key} className={'wb-rel-tree-link role-' + link.role} d={link.d} />
          ))}
        </g>
        <g className="wb-rel-tree-nodes">
          {tree.nodes.map((node) => {
            const item = itemOf(node.id);
            if (!item) return null;
            const nodeClass =
              'wb-rel-tree-node' +
              (node.id === rootId ? ' root' : '') +
              (node.id === selectedId ? ' selected' : '');
            const nodeStyle = { '--wb-rel-color': registry.colorFor(item) } as CSSProperties;
            return (
              <g
                key={node.id}
                className={nodeClass}
                style={nodeStyle}
                transform={`translate(${node.x - halfW} ${node.y - halfH})`}
                onPointerDown={(event) => handleNodePointerDown(event, node.id)}
              >
                <title>{item.name + ' — ' + registry.labelFor(item.wbType)}</title>
                <rect className="wb-rel-tree-box" width={TREE_BOX_W} height={TREE_BOX_H} rx={8} />
                <rect className="wb-rel-tree-band" width={6} height={TREE_BOX_H} rx={3} />
                {item.iconImage ? (
                  <g className="wb-rel-tree-photo">
                    <clipPath id="wbRelTreePhotoClip" clipPathUnits="objectBoundingBox">
                      <circle cx={0.5} cy={0.5} r={0.5} />
                    </clipPath>
                    <image
                      href={item.iconImage}
                      x={11}
                      y={halfH - 11}
                      width={22}
                      height={22}
                      preserveAspectRatio="xMidYMid slice"
                      clipPath="url(#wbRelTreePhotoClip)"
                    />
                  </g>
                ) : (
                  <text className="wb-rel-tree-icon" x={22} y={halfH} textAnchor="middle" dy="0.35em">
                    {registry.iconFor(item)}
                  </text>
                )}
                <text className="wb-rel-tree-name" x={40} y={halfH - 8} dy="0.35em">
                  {truncateText(item.name, 17)}
                </text>
                <text className="wb-rel-tree-type" x={40} y={halfH + 10} dy="0.35em">
                  {truncateText(registry.labelFor(item.wbType), 22)}
                </text>
              </g>
            );
          })}
        </g>
      </>
    );
  }

  // -------------------------------------------------------------------------
  // Affichage : corps de la vue
  // -------------------------------------------------------------------------

  function renderMessage() {
    if (message === 'noSheets') {
      return <div className="wb-rel-message">{t('wbRelNoSheets')}</div>;
    }
    if (message === 'empty') {
      return (
        <div className="wb-rel-message">
          <p>{t('wbRelEmpty')}</p>
          <button type="button" className="wb-rel-btn wb-rel-add" onClick={() => openAdd()}>
            <Icon name="plus" size={14} /> {t('wbRelAdd')}
          </button>
        </div>
      );
    }
    if (message === 'noMatch') {
      return <div className="wb-rel-message">{t('wbRelNoMatch')}</div>;
    }
    if (message === 'treeNoFamily') {
      return <div className="wb-rel-message">{t('wbRelTreeNoFamily')}</div>;
    }
    return <div className="wb-rel-message">{t('wbRelTreeEmpty')}</div>;
  }

  function renderBody() {
    if (message) return renderMessage();
    return (
      <svg
        ref={setSvgEl}
        className="wb-rel-svg"
        onPointerDown={handleBackgroundPointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onContextMenu={(event) => event.preventDefault()}
      >
        <defs>
          {KIND_ORDER.map((kind) => (
            <marker
              key={kind}
              id={'wb-rel-arrow-' + kind}
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="11"
              markerHeight="11"
              markerUnits="userSpaceOnUse"
              orient="auto"
            >
              <path className={'wb-rel-arrow kind-' + kind} d="M 0 0 L 10 5 L 0 10 z" />
            </marker>
          ))}
        </defs>
        <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>
          {tab === 'graph' ? renderGraph() : renderTree()}
        </g>
      </svg>
    );
  }

  // -------------------------------------------------------------------------
  // Fenêtres : création, modification, suppression
  // -------------------------------------------------------------------------

  const draftType = draft ? typeById.get(draft.typeId) : undefined;
  const previewText =
    draft && draftType && draft.sourceId && draft.targetId
      ? t('wbRelPreview', { source: nameOf(draft.sourceId), label: relationLabelFrom(draftType, true), target: nameOf(draft.targetId) })
      : '';

  const menuRelation = menu ? allRelations.find((relation) => relation.id === menu.relationId) : undefined;

  const countText = t('wbRelCount', { count: allRelations.length });

  return (
    <div className="wb-rel-overlay">
      <div className="wb-rel-header">
        <h2 className="wb-rel-title">{t('wbRelTitle')}</h2>
        <span className="wb-rel-count">{countText}</span>

        <div className="wb-rel-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'graph'}
            className={'wb-rel-tab' + (tab === 'graph' ? ' active' : '')}
            onClick={() => switchTab('graph')}
          >
            {t('wbRelTabGraph')}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'tree'}
            className={'wb-rel-tab' + (tab === 'tree' ? ' active' : '')}
            onClick={() => switchTab('tree')}
          >
            {t('wbRelTabTree')}
          </button>
        </div>

        <button
          type="button"
          className="wb-rel-btn wb-rel-add"
          title={t('wbRelAddTitle')}
          disabled={itemIds.length < 2}
          onClick={() => openAdd()}
        >
          <Icon name="plus" size={14} /> {t('wbRelAdd')}
        </button>
      </div>

      <div className="wb-rel-toolbar">
        {tab === 'graph' ? (
          <>
            <div className="wb-rel-control">
              <span className="wb-rel-control-label">{t('wbRelFilterTypeLabel')}</span>
              <Select
  value={activeType}
                options={typeFilterOptions}
                onChange={(value) => {
                  setFilterType(value);
                  fitPendingRef.current = true;
                }}
                ariaLabel={t('wbRelFilterTypeLabel')}
              />
            </div>
            <div className="wb-rel-control">
              <span className="wb-rel-control-label">{t('wbRelFilterKindLabel')}</span>
              <Select
  value={filterKind}
                options={kindFilterOptions}
                onChange={(value) => {
                  setFilterKind(value);
                  fitPendingRef.current = true;
                }}
                ariaLabel={t('wbRelFilterKindLabel')}
              />
            </div>
            <label className="wb-rel-control wb-rel-check">
              <input
                type="checkbox"
                checked={showIsolated}
                onChange={(event) => {
                  setShowIsolated(event.target.checked);
                  storeShowIsolated(event.target.checked);
                  fitPendingRef.current = true;
                }}
              />
              <span>{t('wbRelShowIsolated')}</span>
            </label>
            <button
              type="button"
              className="wb-rel-btn"
              title={t('wbRelResetLayoutTitle')}
              onClick={resetLayout}
            >
              <Icon name="refresh" size={14} /> {t('wbRelResetLayout')}
            </button>
          </>
        ) : (
          <div className="wb-rel-control">
            <span className="wb-rel-control-label">{t('wbRelTreeRootLabel')}</span>
            <SearchSelect
              value={rootId ?? ''}
              options={familyOptions}
              onChange={(value) => {
                setTreeRoot(value);
                fitPendingRef.current = true;
              }}
              ariaLabel={t('wbRelTreeRootLabel')}
              placeholder={t('wbRelSelectItem')}
            />
          </div>
        )}

        <div className="wb-rel-zoom">
          <button
            type="button"
            className="wb-rel-btn"
            title={t('wbRelZoomOut')}
            aria-label={t('wbRelZoomOut')}
            disabled={Boolean(message)}
            onClick={() => zoomBy(1 / 1.25)}
          >
            <Icon name="minus" size={14} />
          </button>
          <button
            type="button"
            className="wb-rel-btn"
            title={t('wbRelZoomIn')}
            aria-label={t('wbRelZoomIn')}
            disabled={Boolean(message)}
            onClick={() => zoomBy(1.25)}
          >
            <Icon name="plus" size={14} />
          </button>
          <button
            type="button"
            className="wb-rel-btn"
            title={t('wbRelFit')}
            disabled={Boolean(message)}
            onClick={fitView}
          >
            <Icon name="fitView" size={14} /> {t('wbRelFit')}
          </button>
        </div>
      </div>

      <div className="wb-rel-body">
        {renderBody()}
      </div>

      {!message && (
        <div className="wb-rel-hint">
          {tab === 'graph' ? t('wbRelGraphHint') : t('wbRelTreeHint')}
        </div>
      )}

      {menu && menuRelation && (
        <div
          ref={menuRef}
          className="wb-rel-menu"
          role="menu"
          style={{ left: menu.x, top: menu.y }}
        >
          <button
            type="button"
            role="menuitem"
            className="wb-rel-menu-item"
            onClick={() => openEdit(menuRelation)}
          >
            {t('wbRelEdit')}
          </button>
          <button
            type="button"
            role="menuitem"
            className="wb-rel-menu-item danger"
            onClick={() => void askDelete(menuRelation)}
          >
            {t('wbRelDelete')}
          </button>
        </div>
      )}

      <Modal
        open={draft !== null}
        title={draft?.id ? t('wbRelModalEditTitle') : t('wbRelModalAddTitle')}
        width={480}
        onCancel={closeDraft}
        onPrimary={saveDraft}
        footer={
          <>
            {draft?.id && (
              <button
                type="button"
                className="wb-rel-modal-danger"
                onClick={() => {
                  const current = allRelations.find((relation) => relation.id === draft.id);
                  if (current) void askDelete(current);
                }}
              >
                {t('wbRelDelete')}
              </button>
            )}
            <button type="button" onClick={closeDraft}>
              {t('cancel')}
            </button>
            <button type="button" className="wb-rel-modal-primary" onClick={saveDraft}>
              {draft?.id ? t('save') : t('create')}
            </button>
          </>
        }
      >
        {draft && (
          <div className="wb-rel-form">
            <div className="wb-rel-field">
              <span className="wb-rel-field-label">{t('wbRelSourceLabel')}</span>
              <SearchSelect
                value={draft.sourceId}
                options={itemOptions}
                onChange={(value) => updateDraft({ sourceId: value })}
                ariaLabel={t('wbRelSourceLabel')}
                placeholder={t('wbRelSelectItem')}
              />
            </div>

            <div className="wb-rel-field">
              <span className="wb-rel-field-label">{t('wbRelTypeLabel')}</span>
              <SearchSelect
                value={draft.typeId}
                options={relationTypeOptions}
                onChange={(value) => updateDraft({ typeId: value })}
                ariaLabel={t('wbRelTypeLabel')}
              />
            </div>

            <div className="wb-rel-field">
              <span className="wb-rel-field-label">{t('wbRelTargetLabel')}</span>
              <SearchSelect
                value={draft.targetId}
                options={itemOptions}
                onChange={(value) => updateDraft({ targetId: value })}
                ariaLabel={t('wbRelTargetLabel')}
                placeholder={t('wbRelSelectItem')}
              />
            </div>

            <button
              type="button"
              className="wb-rel-btn wb-rel-swap"
              title={t('wbRelSwapTitle')}
              onClick={() => updateDraft({ sourceId: draft.targetId, targetId: draft.sourceId })}
            >
              <Icon name="swapVertical" size={14} /> {t('wbRelSwap')}
            </button>

            <label className="wb-rel-field">
              <span className="wb-rel-field-label">{t('wbRelNoteLabel')}</span>
              <input
                type="text"
                className="wb-rel-note"
                placeholder={t('wbRelNotePlaceholder')}
                value={draft.note}
                onChange={(event) => updateDraft({ note: event.target.value })}
              />
            </label>

            {previewText && <p className="wb-rel-preview">{previewText}</p>}
            {draftError && <p className="wb-rel-error">{draftError}</p>}
          </div>
        )}
      </Modal>

    </div>
  );
}
