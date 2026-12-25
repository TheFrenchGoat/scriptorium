// Panneau Dictionnaire (roman et scenario), entierement hors ligne.
import React, { useEffect, useState } from "react";
import { useI18n } from "../../i18n";
import { Icon } from "../common/Icon";
import { alliterations, byDefinition, definitions, field, rhymes, synonyms, type DicoGroup } from "../../lib/dico-data";
import { FIGURES } from "../../lib/dico-figures";
import { closeDico, toggleDico, useDico } from "../../lib/dico-store";

const TABS = [
  { id: "def", fr: "D\u00e9finitions", en: "Definitions", run: definitions },
  { id: "syn", fr: "Synonymes", en: "Synonyms", run: synonyms },
  { id: "field", fr: "Champ lexical", en: "Related words", run: field },
  { id: "rhyme", fr: "Rimes", en: "Rhymes", run: rhymes },
  { id: "allit", fr: "Allit\u00e9rations", en: "Alliteration", run: alliterations },
  { id: "reverse", fr: "Par d\u00e9finition", en: "By meaning", run: byDefinition },
  { id: "figures", fr: "Figures de style", en: "Figures of speech", run: null }
] as const;

export function DicoButton(): React.ReactElement {
  const { lang } = useI18n();
  const { open } = useDico();
  const label = lang === "en" ? "Dictionary" : "Dictionnaire";
  return (
    <button type="button" className={open ? "toolbar-dico-btn active" : "toolbar-dico-btn"} title={label + " (FR)"} aria-pressed={open}
      onMouseDown={(event) => { event.preventDefault(); }} onClick={() => { toggleDico(); }}>
      <Icon name="dictionary" size={15} />{label}
    </button>
  );
}

export function DicoPanel(): React.ReactElement | null {
  const { lang } = useI18n();
  const en = lang === "en";
  const request = useDico();
  const [input, setInput] = useState("");
  const [word, setWord] = useState("");
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("syn");
  const [groups, setGroups] = useState<DicoGroup[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!request.word) return;
    setInput(request.word);
    setWord(request.word);
    setTab((current) => (current === "figures" || current === "reverse" ? "syn" : current));
  }, [request.n]);

  useEffect(() => {
    const run = TABS.find((item) => item.id === tab)?.run;
    setGroups(null);
    setFailed(false);
    setBusy(false);
    if (!request.open || !word || !run) return undefined;
    let cancelled = false;
    setBusy(true);
    run(word)
      .then((result) => { if (!cancelled) { setGroups(result); setBusy(false); } })
      .catch((error: unknown) => {
        console.error("[dictionnaire]", error);
        if (!cancelled) { setFailed(true); setBusy(false); }
      });
    return () => { cancelled = true; };
  }, [request.open, word, tab]);

  if (!request.open) return null;

  const search = (value: string): void => {
    setInput(value);
    setWord(value.trim());
  };

  return (
    <aside className="dico-panel" aria-label={en ? "Dictionary" : "Dictionnaire"}>
      <div className="dico-head">
        <strong>{en ? "Dictionary (French)" : "Dictionnaire"}</strong>
        <button type="button" className="dico-close" aria-label={en ? "Close" : "Fermer"} onClick={() => { closeDico(); }}>{"\u2715"}</button>
      </div>
      <form className="dico-form" onSubmit={(event) => { event.preventDefault(); setWord(input.trim()); }}>
        <input type="text" value={input} autoFocus={!request.word}
          placeholder={tab === "reverse" ? (en ? "Describe the word" : "D\u00e9crivez le mot cherch\u00e9") : (en ? "A word" : "Un mot")}
          onChange={(event) => { setInput(event.target.value); }}
          onKeyDown={(event) => { event.stopPropagation(); }} />
        <button type="submit">OK</button>
      </form>
      <div className="dico-tabs">
        {TABS.map((item) => (
          <button key={item.id} type="button" className={tab === item.id ? "active" : undefined} onClick={() => { setTab(item.id); }}>
            {en ? item.en : item.fr}
          </button>
        ))}
      </div>
      <div className="dico-results">
        {tab === "figures" && FIGURES.map(([name, text, example]) => (
          <div key={name}>
            <h5>{name}</h5>
            <p>{text}</p>
            <p className="dico-example">{example}</p>
          </div>
        ))}
        {busy && <p className="dico-note">{en ? "Searching..." : "Recherche..."}</p>}
        {failed && <p className="dico-note">{en ? "The dictionary could not be read." : "Lecture du dictionnaire impossible."}</p>}
        {groups !== null && groups.length === 0 && <p className="dico-note">{en ? "No result." : "Aucun r\u00e9sultat."}</p>}
        {tab !== "figures" && groups?.map((group, index) => (
          <div key={index}>
            {group.title && (group.link
              ? <h5><button type="button" className="dico-link" onClick={() => { setTab("def"); search(group.link ?? ""); }}>{group.title}</button></h5>
              : <h5>{group.title}</h5>)}
            {group.lines && (group.link
              ? group.lines.map((line, i) => <p key={i}>{line}</p>)
              : <ol>{group.lines.map((line, i) => <li key={i}>{line}</li>)}</ol>)}
            {group.words && (
              <div className="dico-words">
                {group.words.map((item) => (
                  <button key={item} type="button" onClick={() => { if (tab === "reverse") setTab("def"); search(item); }}>{item}</button>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
      <p className="dico-source">Wiktionnaire (CC BY-SA), Lexique 3.83 (CC BY-SA 4.0), Thesaurus (LGPL)</p>
    </aside>
  );
}
