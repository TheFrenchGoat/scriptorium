// src/shared/export-docx.ts
// Lot T4e : code sans Node.js, commun a Electron et a Tauri.
// Document intermédiaire d'export -> fichier Word (.docx).
//
// Romans : format de page, marges, police du modèle, interligne, retrait,
// en-tête courant et numéros de page.

import {
  AlignmentType,
  BorderStyle,
  Document,
  DropCapType,
  Footer,
  FrameAnchorType,
  FrameWrap,
  Header,
  HeadingLevel,
  ImageRun,
  LineRuleType,
  Packer,
  PageNumber,
  Paragraph,
  ShadingType,
  TextRun,
  type ISectionOptions
} from 'docx';
import { decodeImageDataUrlBytes as decodeImageDataUrl } from './image-data-url';
import type { ExportBlock, ExportDocument, ExportRun } from './export-document';
import { dropCapHeight, dropCapSize, splitDropCap, type DropCapLook } from './drop-cap';
import {
  chapterStartsNewPage,
  getRunningHeaderText,
  hasTableOfContents
} from './export-document';
import { EXPORT_PAGE_SIZES_MM } from './export-settings';

const TWIPS_PER_CM = 1440 / 2.54;

function cmToTwips(cm: number): number {
  return Math.round(cm * TWIPS_PER_CM);
}

interface BaseStyle {
  font: string;
  /** Demi-points (24 = 12 pt). */
  size: number;
  /** Interligne en 240e de ligne (240 = simple). */
  line: number;
}

function makeRun(run: ExportRun, base: BaseStyle): TextRun {
  if (run.text === '\n') {
    return new TextRun({ break: 1 });
  }

  return new TextRun({
    text: run.text,
    bold: run.bold === true,
    italics: run.italic === true,
    underline: run.underline ? {} : undefined,
    superScript: run.superscript === true ? true : undefined,
    font: run.font ?? base.font,
    size: run.sizePt !== undefined ? Math.round(run.sizePt * 2) : base.size,
    color: run.color ?? '000000'
  });
}

interface CenteredOptions {
  sizeFactor: number;
  bold?: boolean;
  italic?: boolean;
  before?: number;
  after?: number;
  pageBreakBefore?: boolean;
}

function centered(text: string, base: BaseStyle, options: CenteredOptions): Paragraph {
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    pageBreakBefore: options.pageBreakBefore === true,
    spacing: { before: options.before ?? 0, after: options.after ?? 0 },
    children: [
      new TextRun({
        text,
        bold: options.bold === true,
        italics: options.italic === true,
        font: base.font,
        size: Math.round(base.size * options.sizeFactor),
        color: '000000'
      })
    ]
  });
}

/**
 * Lettrine de Word : un petit paragraphe encadre, place juste avant celui
 * du texte. L'interligne exact et l'abaissement posent la lettre sur la
 * derniere ligne, comme le fait la commande « Lettrine » de Word.
 */
function makeDropCap(cap: ExportRun, look: DropCapLook, doc: ExportDocument, base: BaseStyle): Paragraph {
  const points = base.size / 2;
  // Une ligne « simple » de Word mesure environ 1,15 fois la taille du texte.
  const pitch = doc.layout.lineHeight * 1.15;
  // En demi-points, seule unite comprise par toutes les versions de Word.
  const lowering = Math.max(0, Math.round((0.2 * look.lines * pitch - 0.22) * points * 2));
  const twips = (value: number): number => Math.round(value * points * 20);
  // Avec un cadre, la lettre est deja centree par l'interligne exact.
  const edge = { style: BorderStyle.SINGLE, size: 6, color: '000000' };
  const side = { ...edge, space: 4 };
  const flat = { ...edge, space: 0 };

  return new Paragraph({
    keepNext: true,
    frame: {
      type: 'absolute',
      position: { x: 0, y: 0 },
      dropCap: DropCapType.DROP,
      lines: look.lines,
      wrap: FrameWrap.AROUND,
      anchor: { horizontal: FrameAnchorType.TEXT, vertical: FrameAnchorType.TEXT },
      space: { horizontal: look.box ? 160 : 80, vertical: 0 }
    },
    indent: look.box ? { left: 90, right: 90 } : undefined,
    border: look.box ? { top: flat, bottom: flat, left: side, right: side } : undefined,
    shading: look.box === 'fill' ? { type: ShadingType.CLEAR, color: 'auto', fill: '000000' } : undefined,
    spacing: {
      before: look.box ? Math.max(0, twips(pitch - 0.886)) : 0,
      after: 0,
      line: twips(look.box ? dropCapHeight(pitch, look.lines) : look.lines * pitch),
      lineRule: LineRuleType.EXACT
    },
    children: [
      new TextRun({
        text: cap.text,
 bold: cap.bold === true,
        italics: cap.italic === true,
        font: cap.font ?? base.font,
        size: Math.round(base.size * dropCapSize(pitch, look)),
        color: cap.color ?? '000000',
        position: look.box ? undefined : `-${lowering}` as `-${number}pt`
      })
    ]
  });
}

function makeBlock(block: ExportBlock, doc: ExportDocument, base: BaseStyle): Paragraph {
  if (block.kind === 'image') {
    const image = decodeImageDataUrl(block.dataUrl);
    if (image === null) {
      return new Paragraph({ children: [] });
    }

    return new Paragraph({
      alignment: AlignmentType.CENTER,
      indent: { firstLine: 0 },
      spacing: { before: 120, after: 120 },
      keepNext: true,
      children: [
        new ImageRun({
          type: image.extension,
          data: image.data,
          transformation: {
            width: Math.round((block.widthCm / 2.54) * 96),
            height: Math.round((block.heightCm / 2.54) * 96)
          }
        })
      ]
    });
  }

  if (block.kind === 'empty') {
    return new Paragraph({
      spacing: { line: base.line },
      children: [new TextRun({ text: '', font: base.font, size: base.size })]
    });
  }

  if (block.kind === 'separator') {
    return new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { line: base.line, before: 240, after: 240 },
      children: [new TextRun({ text: block.symbol, font: base.font, size: base.size, color: '000000' })]
    });
  }

  const layout = doc.layout;
  const alignment =
    block.align === 'center'
      ? AlignmentType.CENTER
      : block.align === 'right'
        ? AlignmentType.RIGHT
        : layout.justify
          ? AlignmentType.JUSTIFIED
          : AlignmentType.LEFT;
  const indented = !block.noIndent && block.align === undefined && layout.firstLineIndentCm > 0;

  return new Paragraph({
    alignment,
    spacing: { line: base.line },
    indent: indented ? { firstLine: cmToTwips(layout.firstLineIndentCm) } : undefined,
    children: block.runs.map((run) => makeRun(run, base))
  });
}

export async function buildExportDocxBytes(doc: ExportDocument): Promise<Uint8Array> {
  const layout = doc.layout;
  const base: BaseStyle = {
    font: layout.fontFamily,
    size: Math.round(layout.fontSize * 2),
    line: Math.round(240 * layout.lineHeight)
  };
  const children: Paragraph[] = [];

  // Page de titre
  if (doc.titlePage) {
    children.push(centered(doc.title, base, { sizeFactor: 2, bold: true, before: cmToTwips(6), after: 240 }));
    if (doc.subtitle) children.push(centered(doc.subtitle, base, { sizeFactor: 1.3, italic: true }));
    if (doc.author) children.push(centered(doc.author, base, { sizeFactor: 1, before: 720 }));
  }

  // Table des matières (liste des titres)
  if (hasTableOfContents(doc)) {
    children.push(
      centered(doc.labels.tableOfContents, base, {
        sizeFactor: 1.5,
        bold: true,
        after: 480,
        pageBreakBefore: doc.titlePage
      })
    );
    for (const chapter of doc.chapters) {
      children.push(
        new Paragraph({
          spacing: { after: 120 },
          children: [new TextRun({ text: chapter.title, font: base.font, size: base.size, color: '000000' })]
        })
      );
    }
  }

  // Chapitres : style Titre 1 pour le volet de navigation de Word.
  doc.chapters.forEach((chapter, index) => {
    const newPage = chapterStartsNewPage(doc, index);

    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_1,
        alignment: AlignmentType.CENTER,
        pageBreakBefore: newPage,
        keepNext: true,
        spacing: { before: newPage ? cmToTwips(3) : cmToTwips(1.5), after: cmToTwips(1) },
        children: [
          new TextRun({
            text: chapter.title,
            bold: true,
            font: base.font,
            size: Math.round(base.size * 1.5),
            color: '000000'
          })
        ]
      })
    );

    for (const block of chapter.blocks) {
      const parts = block.kind === 'paragraph' && block.dropCap ? splitDropCap(block) : null;
      if (block.kind === 'paragraph' && parts !== null) {
        children.push(makeDropCap(parts.cap, parts.look, doc, base));
 children.push(makeBlock({ ...block, runs: parts.rest, noIndent: true }, doc, base));
      } else {
        children.push(makeBlock(block, doc, base));
      }
    }
  });

  if (children.length === 0) {
    children.push(new Paragraph({}));
  }

  // En-tête et pied de page (absents de la page de titre)
  const smallSize = Math.max(16, base.size - 4);
  const headerText = getRunningHeaderText(doc);
  const headers: { default?: Header; first?: Header } = {};
  const footers: { default?: Footer; first?: Footer } = {};

  if (doc.runningHeader && headerText !== '') {
    headers.default = new Header({
      children: [
        new Paragraph({
          alignment: AlignmentType.RIGHT,
          children: [new TextRun({ text: headerText, font: base.font, size: smallSize, color: '000000' })]
        })
      ]
    });
    if (doc.titlePage) headers.first = new Header({ children: [new Paragraph({})] });
  }

  if (layout.pageNumbers) {
    footers.default = new Footer({
      children: [
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [
            new TextRun({ children: [PageNumber.CURRENT], font: base.font, size: smallSize, color: '000000' })
          ]
        })
      ]
    });
    if (doc.titlePage) footers.first = new Footer({ children: [new Paragraph({})] });
  }

  const pageSize = EXPORT_PAGE_SIZES_MM[layout.pageSize];
  const margin = cmToTwips(layout.marginCm);

  const section: ISectionOptions = {
    properties: {
      titlePage: doc.titlePage,
      page: {
        size: {
          width: cmToTwips(pageSize.width / 10),
          height: cmToTwips(pageSize.height / 10)
        },
        margin: {
          top: margin,
          right: margin,
          bottom: margin,
          left: margin,
          header: cmToTwips(layout.marginCm / 2),
          footer: cmToTwips(layout.marginCm / 2)
        }
      }
    },
    headers,
    footers,
    children
  };

  const wordDocument = new Document({
    creator: doc.author || 'Scriptorium',
    lastModifiedBy: doc.author || 'Scriptorium',
    title: doc.title,
    sections: [section]
  });

  // Lot T4c : octets du fichier, sans ecriture sur le disque.
  // Packer.toBlob fonctionne aussi dans le navigateur (interface Tauri).
  const blob = await Packer.toBlob(wordDocument);
  return new Uint8Array(await blob.arrayBuffer());
}
