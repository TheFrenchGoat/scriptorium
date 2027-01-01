// Onglet "Credits" des deux fenetres de parametres.
import { useEffect, useState, type ReactElement } from "react";
import { useI18n } from "../../i18n";
import { setUsageChoice, usageChoice } from "../../lib/usage";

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
      { name: "sanitize-html", license: "MIT" },
      { name: "Roboto, Merriweather, Lora, Open Sans, Montserrat", license: "OFL 1.1" }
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

const PRIVACY = {
  fr: [
    "Vos textes restent sur votre ordinateur. Pas de compte, pas de publicit\u00e9, pas de statistiques : l\u2019auteur de Scriptorium ne re\u00e7oit rien.",
    "Le logiciel cherche les mises \u00e0 jour sur GitHub au d\u00e9marrage puis toutes les quelques heures. GitHub re\u00e7oit alors votre adresse IP, mais aucun de vos textes.",
    "LanguageTool n\u2019est t\u00e9l\u00e9charg\u00e9 depuis languagetool.org qu\u2019\u00e0 votre demande, puis il corrige vos textes sur votre ordinateur.",
    "L\u2019affichage utilise le composant WebView2 de Microsoft, soumis aux r\u00e9glages de confidentialit\u00e9 de Windows et de Microsoft."
  ],
  en: [
    "Your texts stay on your computer. No account, no ads, no statistics: the author of Scriptorium receives nothing.",
    "The app looks for updates on GitHub at startup and then every few hours. GitHub receives your IP address, but none of your texts.",
    "LanguageTool is downloaded from languagetool.org only at your request, then checks your texts on your computer.",
    "The display uses Microsoft\u2019s WebView2 component, subject to the privacy settings of Windows and Microsoft."
  ]
};

// Remplace la premiere ligne quand le logiciel est fourni avec le compteur.
const WITH_COUNTER = {
  fr: [
    "Vos textes restent sur votre ordinateur. Pas de compte, pas de publicité.",
    "Compteur anonyme, seulement si vous l’acceptez : au plus un signal par jour et un par mois, plus un la première fois, avec la version du logiciel et « Windows ». Ni texte, ni projet, ni nom, ni identifiant de votre ordinateur. Le service Aptabase, sur des serveurs de l’Union européenne, reçoit votre adresse IP ; il indique en déduire le pays et la région sans la conserver."
  ],
  en: [
    "Your texts stay on your computer. No account, no ads.",
    "Anonymous counter, only if you agree: at most one signal a day and one a month, plus one the first time, with the app version and “Windows”. No text, project, name or identifier of your computer. The Aptabase service, on servers in the European Union, receives your IP address; it says it works out the country and region from it without storing it."
  ]
};

function CounterSwitch({ en }: { en: boolean }): ReactElement {
  const [on, setOn] = useState(() => usageChoice() === "yes");
  return (
    <label className="settings-checkbox-row">
      <input
 type="checkbox"
        id="usageToggle"
        checked={on}
 onChange={(event) => {
          setOn(event.target.checked);
          setUsageChoice(event.target.checked ? "yes" : "no");
 }}
      />
      <span>{en ? "Take part in the anonymous counter" : "Participer au compteur anonyme"}</span>
    </label>
  );
}

// Texte lu seulement a l ouverture.
function LicenseText({ label, file }: { label: string; file: string }): ReactElement {
  const [text, setText] = useState("");
  return (
    <details
      onToggle={(event) => {
 if (!event.currentTarget.open || text) return;
 void fetch(file).then((response) => response.text()).then(setText).catch(() => setText("?"));
      }}
    >
      <summary style={{ cursor: "pointer" }}>{label}</summary>
      <pre style={{ maxHeight: 240, overflow: "auto", whiteSpace: "pre-wrap", fontSize: 11 }}>{text}</pre>
    </details>
  );
}

export function CreditsSection(): ReactElement {
  const { t, lang } = useI18n();
  const en = lang === "en";
  const [counter, setCounter] = useState(false);
  useEffect(() => {
    void window.api.usageActive().then(setCounter).catch(() => undefined);
  }, []);
  const code = en ? "en" : "fr";
  const privacy = counter ? [...WITH_COUNTER[code], ...PRIVACY[code].slice(1)] : PRIVACY[code];

  return (
    <div className="settings-section" style={{ borderBottom: "none", marginBottom: 0 }}>
      <h4 className="settings-section-title">{t("settingsSectionCredits")}</h4>
      <div className="wb-form-group">
        <label className="wb-label">{en ? "Privacy" : "Confidentialit\u00e9"}</label>
        {privacy.map((line) => (
   <p key={line} className="backup-section-hint">{line}</p>
               ))}
        {counter && <CounterSwitch en={en} />}
      </div>
      <div className="wb-form-group">
        <label className="wb-label">Licence</label>
        <p className="backup-section-hint">
   {en
     ? "Scriptorium is free software under the GNU GPL, version 3 or later, with no warranty. Source code: github.com/TheFrenchGoat/scriptorium"
            : "Scriptorium est un logiciel libre sous licence GNU GPL, version 3 ou ult\u00e9rieure, fourni sans garantie. Code source : github.com/TheFrenchGoat/scriptorium"}
 </p>
 <LicenseText label={en ? "Read the license" : "Lire la licence"} file="./LICENCE.txt" />
        <LicenseText label={en ? "Component licenses" : "Licences des composants"} file="./LICENCES-TIERCES.txt" />
        <LicenseText label={en ? "Dictionary licenses" : "Licences du dictionnaire"} file="./dico/LICENCES.txt" />
      </div>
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
