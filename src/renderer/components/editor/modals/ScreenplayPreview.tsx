// Apercu de l'export d'un scenario : le meme document que le PDF, affiche en
// feuilles a la largeur de la colonne. Isole dans un shadow DOM, comme
// l'apercu des romans. Les sauts de page dans le texte ne sont pas simules.
import { useEffect, useRef, useState } from 'react';
import { useI18n } from '../../../i18n';
import type { ExportSettings } from '../../../../shared/types';

const SHEET_PX = 390;
/** Au-dela, seul le debut est affiche pour que la fenetre reste fluide. */
const MAX_SCENES = 30;

interface Props {
  settings: ExportSettings;
  buildHtml: (settings: ExportSettings) => string;
  /** Faux pour les formats en texte simple, sans mise en page. */
  hasLayout: boolean;
  letter: boolean;
}

export function ScreenplayPreview({ settings, buildHtml, hasLayout, letter }: Props) {
  const { t, lang } = useI18n();
  const en = lang === 'en';
  const hostRef = useRef<HTMLDivElement | null>(null);
  const buildRef = useRef(buildHtml);
  buildRef.current = buildHtml;
  const [truncated, setTruncated] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!hasLayout) return undefined;
    const timer = window.setTimeout(() => {
      const host = hostRef.current;
      if (!host) return;
      try {
        const doc = new DOMParser().parseFromString(buildRef.current(settings), 'text/html');
 const width = letter ? 215.9 : 210;
        const height = letter ? 279.4 : 297;
 const style = (doc.querySelector('style')?.textContent ?? '')
          .replace('html, body {', '.sheet {')
   .replace('body {', '.sheet {')
   .replace('height: 100vh', 'height: ' + (height - 50.8) + 'mm');
        const sheetStyle = '.sheet { width: ' + width + 'mm; min-height: ' + height + 'mm; padding: 25.4mm 20mm 25.4mm 38mm; margin: 0 0 12px !important; zoom: ' + (SHEET_PX / ((width * 96) / 25.4)).toFixed(4) + '; box-shadow: 0 2px 10px rgba(0,0,0,0.4); }';

        const parts = Array.from(doc.body.children);
 const scenes = parts.filter((part) => part.classList.contains('scene'));
        const sheet = (nodes: Element[]): string => (nodes.length > 0 ? '<div class="sheet">' + nodes.map((node) => node.outerHTML).join('') + '</div>' : '');
        const markup = sheet(parts.filter((part) => part.classList.contains('title-page')))
   + sheet(scenes.slice(0, MAX_SCENES))
   // La bible commence toujours sur une nouvelle page.
   + sheet(parts.filter((part) => !part.classList.contains('title-page') && !part.classList.contains('scene')));

        const root = host.shadowRoot ?? host.attachShadow({ mode: 'open' });
        const css = new CSSStyleSheet();
        css.replaceSync(style + sheetStyle + ':host { display: block; padding: 12px 0; } .sheet { margin-left: auto !important; margin-right: auto !important; }');
        root.adoptedStyleSheets = [css];
        root.innerHTML = markup;
        setTruncated(scenes.length > MAX_SCENES);
        setFailed(false);
      } catch (error) {
 console.error('Apercu du scenario impossible :', error);
        setFailed(true);
      }
    }, 250);
    return () => window.clearTimeout(timer);
  }, [settings, hasLayout, letter]);

  return (
    <aside className="export-preview screenplay-preview" aria-label={t('exportPreviewTitle')}>
      <div className="export-preview-head">
 <strong>{t('exportPreviewTitle')}</strong>
        {!hasLayout
          ? t('exportPreviewNoLayout')
          : en ? 'Layout of the PDF. Page breaks inside the text are not shown.' : 'Mise en page du PDF. Les coupures de page dans le texte ne sont pas affichées.'}
 {hasLayout && truncated && (
          <span className="export-preview-note">
     {en ? 'Only the first ' + MAX_SCENES + ' scenes are shown.' : 'Seules les ' + MAX_SCENES + ' premières scènes sont affichées.'}
   </span>
        )}
      </div>
      {hasLayout && (
        <div className="export-preview-body">
   {failed && <p className="export-preview-empty">{t('exportPreviewError')}</p>}
   <div ref={hostRef} />
        </div>
      )}
    </aside>
  );
}
