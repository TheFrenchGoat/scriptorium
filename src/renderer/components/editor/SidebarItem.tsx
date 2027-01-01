// Volet de gauche : une ligne de la liste (chapitre, scene, fiche).
import React, { useState } from 'react';
import { useI18n } from '../../i18n';
import { Icon } from '../common/Icon';
import type { ItemType } from '../../../shared/types';

export interface SidebarItemProps {
  name: string;
  subtitle?: string;
  number?: number;
  type: ItemType;
  icon?: string;
  current: boolean;
  onOpen: () => void;
  onRename: () => void;
  onDelete: () => void;
  draggable: boolean;
  onDragStart: () => void;
  onDragEnd: () => void;
  onDropOn: () => void;
  /** Couleur de la pastille d’état (chapitres seulement). */
  statusColor?: string;
  statusTitle?: string;
  /** Progression vers l’objectif de mots, de 0 à 1 (null : pas d’objectif). */
  progress?: number | null;
  onStatusClick?: (anchor: HTMLElement) => void;
}

export function SidebarItem({
  name,
  subtitle,
  number,
  type,
  icon,
  current,
  onOpen,
  onRename,
  onDelete,
  draggable,
  onDragStart,
  onDragEnd,
  onDropOn,
  statusColor,
  statusTitle,
  progress,
  onStatusClick
}: SidebarItemProps): React.ReactElement {
  const {
    t,
    lang
  } = useI18n();

  const [
    dragOver,
    setDragOver
  ] = useState(false);

  const itemKindLabel =
    type === 'scene'
      ? lang === 'en'
        ? 'Scene'
        : 'Scène'
      : type === 'chapter'
        ? t('ariaChapter')
        : t('ariaSheet');

  const renameTitle =
    type === 'scene'
      ? lang === 'en'
        ? 'Rename scene'
        : 'Renommer la scène'
      : t('renameItemTitle');

  const deleteTitle =
    type === 'scene'
      ? lang === 'en'
        ? 'Delete scene'
        : 'Supprimer la scène'
      : t('deleteItemTitle');

  return (
    <li
      className={`${
        current ? 'current' : ''
      }${
        dragOver
          ? ' drag-over'
          : ''
      }`}
      tabIndex={0}
      role="button"
      aria-label={`${itemKindLabel} : ${name}${
        subtitle
          ? ` — ${subtitle}`
          : ''
      }`}
      draggable={draggable}
      onClick={onOpen}
      onKeyDown={(event) => {
        if (
          event.key === 'Enter' ||
          event.key === ' '
        ) {
          event.preventDefault();
          onOpen();
        }

        if (
          event.key === 'Delete'
        ) {
          event.preventDefault();
          onDelete();
        }
      }}
      onDragStart={onDragStart}
      onDragEnd={() => {
        onDragEnd();
        setDragOver(false);
      }}
      onDragOver={(event) => {
        event.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => {
        setDragOver(false);
      }}
      onDrop={(event) => {
        event.preventDefault();
        setDragOver(false);
        onDropOn();
      }}
    >
      <span
        className="sidebar-item-label"
        style={
          subtitle
            ? {
                display: 'flex',
                minWidth: 0,
                flex: 1,
                alignItems:
                  'flex-start',
                gap: 8
              }
            : undefined
        }
      >
        {statusColor ? (
          <button
            type="button"
            className="chapter-status-dot"
            style={{
              background: statusColor
            }}
            title={statusTitle}
            aria-label={statusTitle}
            draggable={false}
            onClick={(event) => {
              event.stopPropagation();
              onStatusClick?.(
                event.currentTarget
              );
            }}
            onKeyDown={(event) => {
              event.stopPropagation();
            }}
          />
        ) : null}

        {icon ? (
          <span className="item-icon">
            {icon}
          </span>
        ) : null}

        {number !== undefined ? (
          <span
            aria-hidden="true"
            style={{
              flex: '0 0 auto',
              minWidth: 22,
              color:
                'var(--text-muted)',
              fontSize: 12,
              fontWeight: 700,
              lineHeight: 1.35,
              textAlign: 'right'
            }}
          >
            {number}
          </span>
        ) : null}

        {subtitle ? (
          <span
            style={{
              display: 'grid',
              minWidth: 0,
              gap: 2
            }}
          >
            <span
              style={{
                overflow: 'hidden',
                fontWeight:
                  current
                    ? 700
                    : 600,
                lineHeight: 1.25,
                textOverflow:
                  'ellipsis',
                whiteSpace:
                  'nowrap'
              }}
            >
              {name}
            </span>

            <span
              title={subtitle}
              style={{
                overflow: 'hidden',
                color:
                  'var(--text-muted)',
                fontFamily:
                  "'Courier Prime', 'Courier New', Courier, monospace",
                fontSize: 10,
                lineHeight: 1.25,
                textOverflow:
                  'ellipsis',
                whiteSpace:
                  'nowrap'
              }}
            >
              {subtitle}
            </span>
          </span>
        ) : (
          <span
            style={{
              overflow: 'hidden',
              textOverflow:
                'ellipsis',
              whiteSpace: 'nowrap'
            }}
          >
            {name}
          </span>
        )}
      </span>

      <div className="item-actions">
        <button
          type="button"
          className="rename-btn"
          title={renameTitle}
          aria-label={renameTitle}
          onClick={(event) => {
            event.stopPropagation();
            onRename();
          }}
        >
          <Icon name="pencil" size={14} />
        </button>

        <button
          type="button"
          className="delete-btn"
          title={deleteTitle}
          aria-label={deleteTitle}
          onClick={(event) => {
            event.stopPropagation();
            onDelete();
          }}
        >
          <Icon name="trash" size={14} />
        </button>
      </div>
      {typeof progress === 'number' ? (
        <span
          className="chapter-progress"
          aria-hidden="true"
        >
          <span
            className="chapter-progress-fill"
            style={{
              width: `${Math.round(
                progress * 100
              )}%`,
              background: statusColor
            }}
          />
        </span>
      ) : null}
    </li>
  );
}
