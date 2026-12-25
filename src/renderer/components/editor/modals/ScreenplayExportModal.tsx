// Fenetre "Exporter le document" des scenarios : format, scenes, bible.
import { useState } from "react";
import type { ExportBibleMode, ExportBibleSettings, ExportFormat, ExportSettings, ProjectData } from "../../../../shared/types";
import { useI18n } from "../../../i18n";
import type { ExportBibleCategory } from "../../../lib/export/build-bible";
import { getSceneDisplayTitle, getSceneHeadingText } from "../../../lib/screenplay";
import { Modal } from "../../common/Modal";
import { Select } from "../../common/Select";
import { ScreenplayPreview } from "./ScreenplayPreview";

type ScreenplayFormat = "pdf" | "docx" | "odt" | "txt" | "md" | "fountain";

const FORMATS: { value: ScreenplayFormat; label: string }[] = [
  { value: "pdf", label: "PDF (.pdf)" },
  { value: "docx", label: "Word (.docx)" },
  { value: "odt", label: "OpenDocument (.odt)" },
  { value: "txt", label: "Texte (.txt)" },
  { value: "md", label: "Markdown (.md)" },
  { value: "fountain", label: "Fountain (.fountain)" }
];

interface Props {
  screenplay: ProjectData["screenplay"];
  bibleCategories: ExportBibleCategory[];
  initialSettings: ExportSettings;
  onCancel: () => void;
  onExport: (settings: ExportSettings, format: ScreenplayFormat) => void;
  buildPreview: (settings: ExportSettings) => string;
}

export function ScreenplayExportModal({ screenplay, bibleCategories, initialSettings, onCancel, onExport, buildPreview }: Props) {
  const { t, lang } = useI18n();
  const en = lang === "en";
  const [settings, setSettings] = useState<ExportSettings>(initialSettings);
  const [format, setFormat] = useState<ScreenplayFormat>(
    () => FORMATS.find((entry) => entry.value === initialSettings.format)?.value ?? "pdf"
  );
  const scenes = screenplay?.scenes ?? [];
  const convention = screenplay?.settings.conventionLanguage === "en" ? "en" : "fr";
  const excluded = new Set(settings.content.excludedChapters);
  const included = scenes.filter((scene) => !excluded.has(scene.id)).length;
  const bible = settings.bible;
  const bibleCount = bibleCategories
    .filter((category) => !bible.excludedCategories.includes(category.slug))
    .reduce((sum, category) => sum + category.count, 0);
  const fountain = format === "fountain";
  const canExport = !fountain && bible.mode === "only" ? bibleCount > 0 : included > 0;

  const setExcluded = (ids: string[]) =>
    setSettings((prev) => ({ ...prev, content: { ...prev.content, excludedChapters: ids } }));
  const setBible = (patch: Partial<ExportBibleSettings>) =>
    setSettings((prev) => ({ ...prev, bible: { ...prev.bible, ...patch } }));

  const check = (key: string, checked: boolean, label: string, onChange: (value: boolean) => void) => (
    <label key={key} className="export-check">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      <span>{label}</span>
    </label>
  );

  const confirm = () => {
    const next: ExportSettings = fountain ? settings : { ...settings, format: format as ExportFormat };
    // Fountain est un format de scenario : la bible n y est jamais ajoutee.
    onExport(next, format);
  };

  return (
    <Modal
      open
      title={t("exportModalTitle")}
      width="min(1080px, 95vw)"
      onCancel={onCancel}
      footer={
        <>
          <button type="button" onClick={onCancel}>{t("exportCancelBtn")}</button>
          <button type="button" className="export-confirm" disabled={!canExport} onClick={confirm}>
            {t("exportConfirmBtn")}
          </button>
        </>
      }
    >
      <div className="export-layout">
      <div className="export-modal screenplay-export">
        <section className="export-section">
          <h4>{t("exportSectionDocument")}</h4>
          <div className="export-row">
            <span className="export-row-label">{t("exportFormatLabel")}</span>
            <div className="export-row-control">
              <Select block value={format} options={FORMATS} ariaLabel={t("exportFormatLabel")} onChange={(value) => setFormat(value as ScreenplayFormat)} />
            </div>
          </div>
        </section>

        <section className="export-section">
          <h4>{t("exportSectionContent")}</h4>
          <div className="export-chapters-head">
            <span>{(en ? "Scenes to export" : "Sc\u00e8nes \u00e0 exporter") + " (" + included + "/" + scenes.length + ")"}</span>
            <div className="export-chapter-tools">
              <button type="button" onClick={() => setExcluded([])}>{t("exportCheckAll")}</button>
              <button type="button" onClick={() => setExcluded(scenes.map((scene) => scene.id))}>{t("exportUncheckAll")}</button>
            </div>
          </div>
          <div className="export-chapters">
            {scenes.map((scene, index) => {
              const heading = getSceneHeadingText(scene, convention).trim();
              const title = getSceneDisplayTitle(scene, index, convention);
              return check(scene.id, !excluded.has(scene.id), heading ? title + " \u2014 " + heading : title, (value) => {
                const others = settings.content.excludedChapters.filter((id) => id !== scene.id);
                setExcluded(value ? others : [...others, scene.id]);
              });
            })}
          </div>
        </section>

        <section className="export-section">
          <h4>{t("exportSectionBible")}</h4>
          {fountain ? (
            <p className="export-hint">{en ? "Fountain only contains the screenplay." : "Le format Fountain ne contient que le sc\u00e9nario."}</p>
          ) : (
            <>
              <div className="export-row">
                <span className="export-row-label">{t("exportBibleMode")}</span>
                <div className="export-row-control">
                  <Select
                    block
                    value={bible.mode}
                    options={[
                      { value: "none", label: t("exportBibleModeNone") },
                      { value: "appendix", label: t("exportBibleModeAppendix") },
                      { value: "only", label: t("exportBibleModeOnly") }
                    ]}
                    ariaLabel={t("exportBibleMode")}
                    onChange={(value) => setBible({ mode: value as ExportBibleMode })}
                  />
                </div>
              </div>
              {bible.mode === "none" ? null : bibleCategories.length === 0 ? (
                <p className="export-hint">{t("exportBibleEmpty")}</p>
              ) : (
                <>
                  <p className="export-hint">{t("exportBibleCategories")}</p>
                  <div className="export-chapters">
                    {bibleCategories.map((category) =>
                      check(category.slug, !bible.excludedCategories.includes(category.slug), category.label + " (" + category.count + ")", (value) => {
                        const others = bible.excludedCategories.filter((slug) => slug !== category.slug);
                        setBible({ excludedCategories: value ? others : [...others, category.slug] });
                      })
                    )}
                  </div>
                  {check("relations", bible.relations, t("exportBibleRelations"), (value) => setBible({ relations: value }))}
                  {check("timeline", bible.timeline, t("exportBibleTimeline"), (value) => setBible({ timeline: value }))}
                </>
              )}
            </>
          )}
        </section>
      </div>
      <ScreenplayPreview
 settings={settings}
        buildHtml={buildPreview}
 hasLayout={format === "pdf" || format === "docx" || format === "odt"}
        letter={screenplay?.settings.pageFormat === "letter"}
      />
      </div>
    </Modal>
  );
}
