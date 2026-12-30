// src/renderer/components/editor/modals/CustomWbTypeModal.tsx
import React, { useEffect, useState } from 'react';
import { useI18n } from '../../../i18n';
import { useDialogs } from '../../common/Dialogs';
import { Modal } from '../../common/Modal';
import { Select } from '../../common/Select';
import { Icon } from '../../common/Icon';
import { EmojiPicker } from '../../common/EmojiPicker';
import { WB_BUILTIN_FIELDS, WB_CATEGORY_PRESETS, createCategoryFromPreset, pickText } from '../../../lib/wb-config';
import { DETAILED_CHARACTER_FIELDS, WB_SECTION_LABELS, sectionId, sectionLabel } from '../../../lib/wb-sheet-models';
import { buildCustomTypeFields } from '../useEditorController';
import type { EditorController } from '../useEditorController';
import type { BuiltinWbType, WbCategoryDef, WbFieldType } from '../../../../shared/types';

export interface CustomWbTypeModalProps {
  open: boolean;
  controller: EditorController;
  /** null = création d'un nouveau type ; sinon, clé du type en cours de modification. */
  editingSlug: string | null;
  onClose: () => void;
  /** Appelé uniquement à la CRÉATION (pas à la modification), pour enchaîner
   *  sur la création d'une première fiche de ce type. */
  onCreated: (slug: string) => void;
}

interface FieldDraft {
  id: number;
  label: string;
  type: WbFieldType;
  existingKey?: string;
  /** Choix d'une liste de choix, un par ligne (type 'select'). */
  optionsText: string;
  /** Type des fiches proposées (type 'reference') ; chaîne vide = toutes. */
  referenceCategory: string;
  /** Titre de la partie, dans la langue de l interface. */
  section: string;
}

/** Champ transmis à buildCustomTypeFields. */
interface RawField {
  label: string;
  type: WbFieldType;
  existingKey?: string;
  options?: string[];
  referenceCategory?: string;
  section?: string;
}

let fieldIdSeq = 0;

const DEFAULT_ICON = '📁';
const DEFAULT_COLOR = '#94a3b8';

/**
 * Découpe le texte saisi en choix : un par ligne, sans lignes vides ni
 * doublons (majuscules et minuscules confondues).
 */
function textToOptions(text: string): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const line of text.split('\n')) {
    const option = line.trim();
    if (!option) continue;
    const lower = option.toLocaleLowerCase();
    if (seen.has(lower)) continue;
    seen.add(lower);
    result.push(option);
  }
  return result;
}

export function CustomWbTypeModal({
  open,
  controller,
  editingSlug,
  onClose,
  onCreated
}: CustomWbTypeModalProps): React.ReactElement {
  const { t, lang } = useI18n();
  const en = lang === 'en';
  const { showInfo } = useDialogs();

  const [name, setName] = useState('');
  const [icon, setIcon] = useState(DEFAULT_ICON);
  const [color, setColor] = useState(DEFAULT_COLOR);
  const [fields, setFields] = useState<FieldDraft[]>([]);
  const [draggedId, setDraggedId] = useState<number | null>(null);

  const editedBuiltin = editingSlug ? controller.data().wbCategories?.[editingSlug]?.builtin ?? (['character', 'place', 'object', 'animal', 'other'].includes(editingSlug) ? (editingSlug as BuiltinWbType) : undefined) : undefined;

  /** Nom d origine d une rubrique de base, dans la langue de l interface. */
  function defaultLabel(key: string): string {
    const found = editedBuiltin ? WB_BUILTIN_FIELDS[editedBuiltin].find((field) => field.key === key) : undefined;
    if (!found) return '';
    const translationKey = 'wbField_' + key;
    const translated = t(translationKey as never);
    return translated && translated !== translationKey ? translated : pickText(found.label, lang);
  }

  function draft(field: { key?: string; label: string; type: WbFieldType; options?: string[]; referenceCategory?: string; section?: string }): FieldDraft {
    const own = field.label && field.label !== field.key ? field.label : '';
    return {
      id: fieldIdSeq++,
      label: own || (field.key ? defaultLabel(field.key) : '') || field.label,
      type: field.type,
      existingKey: field.key,
      optionsText: (field.options ?? []).join('\n'),
      referenceCategory: field.referenceCategory ?? '',
      section: sectionLabel(field.section, lang)
    };
  }

  useEffect(() => {
    if (!open) return;

    if (editingSlug) {
      // Depuis le format 2, toutes les catégories (intégrées et personnalisées)
      // sont rangées dans wbCategories.
      const def = controller.data().wbCategories?.[editingSlug];
      if (def || editedBuiltin) {
        setName(def?.label || (editedBuiltin ? t(('wbLabel_' + editedBuiltin) as never) : ''));
        setIcon(def?.icon || DEFAULT_ICON);
 setColor(def?.color || DEFAULT_COLOR);
        setFields(controller.registry.fieldsFor(editingSlug).map(draft));
        return;
      }
    }

    setName('');
    setIcon(DEFAULT_ICON);
    setColor(DEFAULT_COLOR);
    setFields([draft({ label: t('customTypeDefaultFieldLabel'), type: 'textarea' })]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editingSlug]);

  const applyPreset = (id: string) => {
    const preset = WB_CATEGORY_PRESETS.find((entry) => entry.id === id);
    if (!preset) return;
    const created = createCategoryFromPreset(preset, lang);
    setName(created.label);
    setIcon(created.icon);
    setColor(created.color);
    setFields(created.fields.map((field) => ({ ...draft(field), existingKey: field.key })));
  };

  // Types crees ou modifies dans les autres projets, a reprendre ici.
  const otherTypes = open ? controller.otherProjectTypes() : [];

  /** Brouillons des rubriques d un type d un autre projet. */
  const foreignDrafts = (definition: WbCategoryDef): FieldDraft[] =>
    (definition.fields ?? []).map((field) => {
      const found = definition.builtin ? WB_BUILTIN_FIELDS[definition.builtin].find((entry) => entry.key === field.key) : undefined;
      const label = field.label && field.label !== field.key ? field.label : found ? pickText(found.label, lang) : field.label || field.key;
      // Un type de fiche absent de ce projet : toutes les fiches sont proposees.
      const known = field.referenceCategory && controller.data().wbCategories?.[field.referenceCategory];
      return { ...draft({ ...field, label, referenceCategory: known ? field.referenceCategory : '' }), label };
    });

  const foreignLabel = (index: number): string => {
    const entry = otherTypes[index];
    const name = entry.definition.label || (entry.definition.builtin ? t(('wbLabel_' + entry.definition.builtin) as never) : entry.slug);
    return name + ' \u2014 ' + entry.project;
  };
  const foreignOptions = otherTypes.map((entry, index) => ({ value: 'projet:' + index, label: foreignLabel(index), icon: entry.definition.icon || DEFAULT_ICON }));

  const chooseTemplate = (value: string) => {
    if (!value.startsWith('projet:')) return applyPreset(value);
    const entry = otherTypes[Number(value.slice(7))];
    if (!entry) return;
    setName(entry.definition.label || (entry.definition.builtin ? t(('wbLabel_' + entry.definition.builtin) as never) : entry.slug));
    setIcon(entry.definition.icon || DEFAULT_ICON);
    setColor(entry.definition.color || DEFAULT_COLOR);
    setFields(foreignDrafts(entry.definition));
  };

  const addMissing = (list: { key: string; type: WbFieldType; label: { fr: string; en: string }; section?: string }[]) =>
    addDrafts(list.map((field) => {
      const label = pickText(field.label, lang);
      return { ...draft({ label, type: field.type, section: field.section }), label, existingKey: field.key };
    }));

  /** Ajoute les rubriques absentes, chacune a la fin de sa partie. */
  const addDrafts = (list: FieldDraft[]) =>
    setFields((prev) => {
      const next = prev.slice();
      list.forEach((added) => {
 if (next.some((other) => other.existingKey === added.existingKey || other.label.trim().toLowerCase() === added.label.toLowerCase())) return;
 let at = next.length;
        for (let i = next.length - 1; i >= 0; i -= 1) {
          if (added.section && next[i].section === added.section) {
     at = i + 1;
     break;
   }
        }
        next.splice(at, 0, added);
      });
      return next;
    });

  const moveField = (index: number, step: number) =>
    setFields((prev) => {
      const target = index + step;
      if (target < 0 || target >= prev.length) return prev;
      const next = prev.slice();
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });

  /** La rubrique tenue a la souris prend la place de celle survolee. */
  const dragOver = (event: React.DragEvent, targetId: number) => {
    if (draggedId === null) return;
    event.preventDefault();
    if (draggedId === targetId) return;
    setFields((prev) => {
      const from = prev.findIndex((field) => field.id === draggedId);
      const to = prev.findIndex((field) => field.id === targetId);
      if (from < 0 || to < 0) return prev;
      const next = prev.slice();
      next.splice(to, 0, ...next.splice(from, 1));
      return next;
    });
  };

  // Types de fiches proposés pour un champ Référence.
  const builtinLabels: Record<BuiltinWbType, string> = {
    character: t('wbLabel_character'),
    place: t('wbLabel_place'),
    object: t('wbLabel_object'),
    animal: t('wbLabel_animal'),
    other: t('wbLabel_other')
  };

  function categoryDisplayLabel(slug: string, def: WbCategoryDef | undefined): string {
    if (def && def.label && def.label.trim()) return def.label;
    const builtin =
      def?.builtin ??
      (Object.prototype.hasOwnProperty.call(builtinLabels, slug) ? (slug as BuiltinWbType) : undefined);
    if (builtin) return builtinLabels[builtin];
    return slug;
  }

  const categoryChoices = Object.entries(controller.data().wbCategories ?? {}).map(([slug, def]) => ({
    slug,
    icon: def.icon,
    label: categoryDisplayLabel(slug, def)
  }));

  const addField = () =>
    setFields((prev) => [
      ...prev,
      { id: fieldIdSeq++, label: '', type: 'text', optionsText: '', referenceCategory: '', section: prev[prev.length - 1]?.section ?? '' }
    ]);
  const removeField = (id: number) => setFields((prev) => prev.filter((f) => f.id !== id));
  const updateField = (id: number, patch: Partial<FieldDraft>) =>
    setFields((prev) => prev.map((f) => (f.id === id ? { ...f, ...patch } : f)));

  const confirm = () => {
    const trimmedName = name.trim();
    if (!trimmedName) {
      showInfo(t('customTypeNameRequired'));
      return;
    }

    const rawFields: RawField[] = fields
      .map((f): RawField => {
        const base: RawField = { label: f.label.trim(), type: f.type, existingKey: f.existingKey, section: sectionId(f.section.trim(), lang) };
        if (f.type === 'select') {
          return { ...base, options: textToOptions(f.optionsText) };
        }
        if ((f.type === "reference" || f.type === "references") && f.referenceCategory) {
          return { ...base, referenceCategory: f.referenceCategory };
        }
        return base;
      })
      .filter((f) => f.label);

    if (rawFields.length === 0) {
      showInfo(t('customTypeFieldsRequired'));
      return;
    }

    // Deux champs avec le même libellé généreraient des clés distinctes sans
    // que rien ne le signale, ce qui porterait à confusion sur la fiche
    // elle-même (deux champs affichant le même nom). On bloque plutôt que de
    // deviner une intention.
    const labelCounts = new Map<string, number>();
    rawFields.forEach((f) => {
      const key = f.label.toLowerCase();
      labelCounts.set(key, (labelCounts.get(key) ?? 0) + 1);
    });
    const duplicate = rawFields.find((f) => (labelCounts.get(f.label.toLowerCase()) ?? 0) > 1);
    if (duplicate) {
      showInfo(t('customTypeDuplicateField', { label: duplicate.label }));
      return;
    }

    // Une liste de choix doit proposer au moins un choix.
    const emptySelect = rawFields.find((f) => f.type === 'select' && (f.options?.length ?? 0) === 0);
    if (emptySelect) {
      showInfo(t('customTypeOptionsRequired', { label: emptySelect.label }));
      return;
    }

    const wasEditing = !!editingSlug;
    const finalFields = buildCustomTypeFields(rawFields);
    // Fiche de base : un nom inchange reste vide, pour suivre la langue.
    if (editedBuiltin) {
      finalFields.forEach((field) => {
 if (field.label === defaultLabel(field.key)) field.label = '';
      });
    }
    const finalSlug = controller.saveCustomType(editingSlug, {
      label: editedBuiltin && trimmedName === t(('wbLabel_' + editedBuiltin) as never) ? '' : trimmedName,
      edited: true,
      icon: icon || DEFAULT_ICON,
      color,
      fields: finalFields
    });

    onClose();
    // À la création (pas à la modification), enchaîne directement sur la
    // création d'une première fiche de ce nouveau type.
    if (!wasEditing) onCreated(finalSlug);
  };

  const subSettingStyle: React.CSSProperties = {
    margin: '6px 0 12px 12px',
    paddingLeft: 10,
    borderLeft: '2px solid var(--border)'
  };

  const subLabelStyle: React.CSSProperties = {
    display: 'block',
    fontSize: 12,
    color: 'var(--text-muted)',
    marginBottom: 4
  };

  return (
    <Modal
      open={open}
      title={editingSlug ? t('customTypeEditModalTitle') : t('customTypeModalTitle')}
      width={720}
      maxHeight="85vh"
      onCancel={onClose}
      footer={
        <>
          <button onClick={onClose}>{t('cancel')}</button>
          <button onClick={confirm}>{editingSlug ? t('save') : t('create')}</button>
        </>
      }
    >
      {!editingSlug && (
 <div className="wb-form-group">
   <label className="wb-label">{en ? 'Start from a template' : 'Partir d\u2019un mod\u00e8le'}</label>
          <Select
     block
            ariaLabel={en ? 'Start from a template' : 'Partir d\u2019un mod\u00e8le'}
     value=""
     options={[
       { value: '', label: en ? 'No template' : 'Aucun mod\u00e8le' },
       ...WB_CATEGORY_PRESETS.map((preset) => ({ value: preset.id, label: pickText(preset.label, lang), icon: preset.icon })),
        ...foreignOptions
     ]}
     onChange={chooseTemplate}
   />
 </div>
      )}

      <div className="wb-form-group">
 <label className="wb-label">{t('customTypeNameLabel')}</label>
        <input
          type="text"
          placeholder={t('customTypeNamePlaceholder')}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>

      <div style={{ display: 'flex', gap: 15 }}>
        <div className="wb-form-group" style={{ flex: '0 0 auto' }}>
          <label className="wb-label">{t('customTypeIconLabel')}</label>
          <EmojiPicker value={icon} onSelect={setIcon} />
        </div>
        <div className="wb-form-group" style={{ flex: 1 }}>
          <label className="wb-label">{t('customTypeColorLabel')}</label>
          <input
            type="color"
            value={color}
            onChange={(e) => setColor(e.target.value)}
            style={{
              width: '100%',
              height: 52,
              cursor: 'pointer',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius)',
              background: 'var(--bg-input)'
            }}
          />
        </div>
      </div>

      <div className="wb-form-group">
        <label className="wb-label">{t('customTypeFieldsLabel')}</label>
        <p className="custom-type-fields-hint">{t('customTypeFieldsHint')}</p>
        <p className="custom-type-fields-hint">
          {en
     ? 'The second box groups fields under a part title. Removing a field hides it: the text already typed is kept in the project.'
     : 'La seconde case regroupe les rubriques sous un titre de partie. Retirer une rubrique la masque : le texte d\u00e9j\u00e0 saisi reste dans le projet.'}
        </p>
        {editedBuiltin && (
   <div className="custom-type-models">
     {editedBuiltin === 'character' && (
       <button type="button" data-action="detailed" onClick={() => addMissing(DETAILED_CHARACTER_FIELDS)}>
         {en ? 'Add the detailed sheet' : 'Ajouter la fiche d\u00e9taill\u00e9e'}
</button>
     )}
            <button type="button" data-action="restore" onClick={() => addMissing(WB_BUILTIN_FIELDS[editedBuiltin])}>
{en ? 'Restore original fields' : 'R\u00e9tablir les rubriques d\u2019origine'}
     </button>
   </div>
        )}
        {editingSlug && foreignOptions.length > 0 && (
          <Select
     block
     id="customTypeForeign"
     ariaLabel={en ? 'Take the fields of another project' : 'Reprendre les rubriques d\u2019un autre projet'}
     value=""
     options={[{ value: '', label: en ? 'Take the fields of another project\u2026' : 'Reprendre les rubriques d\u2019un autre projet\u2026' }, ...foreignOptions]}
     onChange={(value) => {
       const entry = otherTypes[Number(value.slice(7))];
       if (entry) addDrafts(foreignDrafts(entry.definition));
     }}
          />
        )}
 <datalist id="customTypeSections">
   {Object.keys(WB_SECTION_LABELS).map((id) => (
            <option key={id} value={sectionLabel(id, lang)} />
          ))}
        </datalist>
        <div className="custom-type-fields-list">
          {fields.map((field, index) => (
     <div key={field.id} className={draggedId === field.id ? 'is-dragging' : undefined} onDragOver={(event) => dragOver(event, field.id)} onDrop={(event) => { if (draggedId !== null) event.preventDefault(); setDraggedId(null); }}>
       <div className="custom-type-field-row">
  <span
    className="custom-type-grip"
    draggable
    title={en ? 'Drag to move' : 'Glisser pour d\u00e9placer'}
           onDragStart={(event) => {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', field.label);
      setDraggedId(field.id);
    }}
    onDragEnd={() => setDraggedId(null)}
         >
    <Icon name="more" size={14} />
         </span>
                <input
                  type="text"
                  className="custom-type-field-label"
                  placeholder={t('customTypeFieldLabelPlaceholder')}
                  value={field.label}
                  onChange={(e) => updateField(field.id, { label: e.target.value })}
                />
         <input
    type="text"
           className="custom-type-field-label custom-type-field-section"
    list="customTypeSections"
           aria-label={en ? 'Part' : 'Partie'}
           placeholder={en ? 'Part' : 'Partie'}
           value={field.section}
           onChange={(e) => updateField(field.id, { section: e.target.value })}
  />
  <Select
    block
    className="custom-type-field-type"
                  ariaLabel={t('customTypeFieldsLabel')}
                  value={field.type}
                  options={[
                    { value: 'text', label: t('customTypeFieldTypeText') },
                    { value: 'textarea', label: t('customTypeFieldTypeTextarea') },
                    { value: 'number', label: t('customTypeFieldTypeNumber') },
                    { value: 'select', label: t('customTypeFieldTypeSelect') },
                    { value: "reference", label: t("customTypeFieldTypeReference") },
                    { value: "references", label: t("customTypeFieldTypeReferences") },
                    { value: "date", label: t("customTypeFieldTypeDate") },
                    { value: "checkbox", label: t("customTypeFieldTypeCheckbox") }
                  ]}
                  onChange={(value) => updateField(field.id, { type: value as WbFieldType })}
                />
                <button type="button" className="btn-move-field" title={en ? 'Move up' : 'Monter'} aria-label={en ? 'Move up' : 'Monter'} disabled={index === 0} onClick={() => moveField(index, -1)}>
    <Icon name="chevronUp" size={14} />
         </button>
         <button type="button" className="btn-move-field" title={en ? 'Move down' : 'Descendre'} aria-label={en ? 'Move down' : 'Descendre'} disabled={index === fields.length - 1} onClick={() => moveField(index, 1)}>
           <Icon name="chevronDown" size={14} />
         </button>
         <button
           type="button"
    className="btn-remove-field"
                  title={t('customTypeRemoveFieldTitle')}
                  onClick={() => removeField(field.id)}
                >
                  <Icon name="close" size={14} />
                </button>
              </div>

              {field.type === 'select' && (
                <div style={subSettingStyle}>
                  <label style={subLabelStyle}>{t('customTypeOptionsLabel')}</label>
                  <textarea
                    value={field.optionsText}
                    placeholder={t('customTypeOptionsPlaceholder')}
                    rows={4}
                    onChange={(e) => updateField(field.id, { optionsText: e.target.value })}
                    style={{
                      width: '100%',
                      boxSizing: 'border-box',
                      resize: 'vertical',
                      fontFamily: 'inherit',
                      fontSize: 13
                    }}
                  />
                </div>
              )}

              {(field.type === "reference" || field.type === "references") && (
                <div style={subSettingStyle}>
                  <label style={subLabelStyle}>{t('customTypeReferenceLabel')}</label>
                  <Select
                    block
                    ariaLabel={t('customTypeReferenceLabel')}
                    value={field.referenceCategory}
                    options={[
                      { value: '', label: t('customTypeReferenceAll') },
                      ...categoryChoices.map((choice) => ({
                        value: choice.slug,
                        label: choice.label,
                        icon: choice.icon || undefined
                      }))
                    ]}
                    onChange={(value) => updateField(field.id, { referenceCategory: value })}
                  />
                </div>
              )}
            </div>
          ))}
        </div>
        <button type="button" style={{ width: '100%', marginTop: 8 }} onClick={addField}>
          <Icon name="plus" size={14} /> {t('customTypeAddFieldBtn')}
        </button>
      </div>
    </Modal>
  );
}
