// Onglet "Credits" des deux fenetres de parametres.
import type { ReactElement } from "react";
import { useI18n } from "../../i18n";

type Credit = { name: string; license: string; site?: string; fr?: string; en?: string };

const GROUPS: { fr: string; en: string; items: Credit[] }[] = [
  {
    fr: "Dictionnaire (donn\u00e9es filtr\u00e9es pour Scriptorium)",
    en: "Dictionary (data filtered for Scriptorium)",
    items: [
      { name: "Wiktionnaire, via kaikki.org", license: "CC BY-SA", site: "fr.wiktionary.org" },
      { name: "Lexique 3.83 (B. New, C. Pallier)", license: "CC BY-SA 4.0", site: "lexique.org" },
      { name: "Thesaurus fran\u00e7ais (Fr\u00e9d\u00e9ric Labb\u00e9)", license: "LGPL 2.1+", site: "grammalecte.net" }
    ]
  },
  {
    fr: "Correction",
    en: "Proofreading",
    items: [
      {
        name: "LanguageTool",
        license: "LGPL 2.1+",
        site: "languagetool.org",
        fr: "T\u00e9l\u00e9charg\u00e9 \u00e0 votre demande et ex\u00e9cut\u00e9 sur votre ordinateur. N\u00e9cessite Java, install\u00e9 s\u00e9par\u00e9ment.",
        en: "Downloaded at your request and run on your computer. Requires Java, installed separately."
      }
    ]
  },
  {
    fr: "Interface et documents",
    en: "Interface and documents",
    items: [
      { name: "React, React DOM", license: "MIT", site: "react.dev" },
      { name: "docx", license: "MIT" },
      { name: "sanitize-html", license: "MIT" }
    ]
  },
  {
    fr: "Application",
    en: "Application",
    items: [
      { name: "Tauri, tauri-plugin-updater", license: "Apache-2.0 / MIT", site: "tauri.app" },
      { name: "serde, serde_json, base64", license: "MIT / Apache-2.0" },
      { name: "windows-core", license: "MIT / Apache-2.0" },
      { name: "rfd, webview2-com", license: "MIT" }
    ]
  }
];

export function CreditsSection(): ReactElement {
  const { t, lang } = useI18n();
  const en = lang === "en";

  return (
    <div className="settings-section" style={{ borderBottom: "none", marginBottom: 0 }}>
      <h4 className="settings-section-title">{t("settingsSectionCredits")}</h4>
      <p className="backup-section-hint">
        {en
          ? "Scriptorium relies on these free software projects. Thanks to their authors."
          : "Scriptorium s\u2019appuie sur ces logiciels libres. Merci \u00e0 leurs auteurs."}
      </p>
      {GROUPS.map((group) => (
        <div key={group.fr} className="wb-form-group">
          <label className="wb-label">{en ? group.en : group.fr}</label>
          <ul className="shortcut-list">
            {group.items.map((item) => (
              <li key={item.name}>
                <span>
                  {item.name}
                  {item.site ? " \u00b7 " + item.site : ""}
                  {item.fr && (
                    <small style={{ display: "block", color: "var(--text-muted)" }}>{en ? item.en : item.fr}</small>
                  )}
                </span>
                <kbd>{item.license}</kbd>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
