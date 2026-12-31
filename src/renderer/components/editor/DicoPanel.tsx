// Panneau Dictionnaire (roman et scenario), entierement hors ligne.
import React, { useEffect, useRef, useState } from "react";
import { useI18n } from "../../i18n";
import { Icon } from "../common/Icon";
import { alliterations, byDefinition, definitions, field, restoreAccents, rhymes, spellingHelp, synonyms, type DicoGroup } from "../../lib/dico-data";
import { markTarget, readTarget, replaceTarget, TARGET_STYLE, targetIsAlive, type DicoTarget } from "../../lib/dico-replace";
import type { EditorController } from "./useEditorController";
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

type TabId = (typeof TABS)[number]["id"];
interface Step { word: string; tab: TabId; }
const MAX_STEPS = 50;

export function DicoPanel({ controller, docKey }: { controller: EditorController; docKey: string | null }): React.ReactElement | null {
  const { lang } = useI18n();
  const en = lang === "en";
  const request = useDico();
  const [input, setInput] = useState("");
  const [word, setWord] = useState("");
  const [tab, setTab] = useState<TabId>("syn");
  const [groups, setGroups] = useState<DicoGroup[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  // Mot reellement cherche (accents remis) et mots proposes.
  const [help, setHelp] = useState<{ fixed: string | null; others: string[]; missing: boolean }>({ fixed: null, others: [], missing: false });
  const [steps, setSteps] = useState<Step[]>([]);
  const [target, setTarget] = useState<DicoTarget | null>(null);
  const [replaced, setReplaced] = useState("");
  const now = useRef<Step>({ word: "", tab: "syn" });
  now.current = { word, tab };

  // Nouveau mot : le precedent reste joignable par le bouton Retour.
  const visit = (nextWord: string, nextTab: TabId): void => {
    const from = now.current;
    const clean = nextWord.trim();
    if (from.word && clean !== from.word) setSteps((list) => [...list, from].slice(-MAX_STEPS));
    setInput(nextWord);
    setWord(clean);
    setTab(nextTab);
  };
  const back = (): void => {
    const last = steps[steps.length - 1];
    if (!last) return;
    setSteps(steps.slice(0, -1));
    setInput(last.word);
    setWord(last.word);
    setTab(last.tab);
  };

  useEffect(() => {
    if (!request.word) return;
    const current = now.current.tab;
    visit(request.word, current === "figures" || current === "reverse" ? "syn" : current);
  }, [request.n]);

  // Mot selectionne dans le texte : c'est lui que l'on pourra remplacer.
  useEffect(() => {
    if (!request.open) {
      setSteps([]);
      setTarget(null);
      setReplaced("");
      return undefined;
    }
    const follow = (): void => {
      const next = readTarget();
      if (next === undefined) return;
      setTarget((old) => (old && next && old.word === next.word && old.range.compareBoundaryPoints(Range.START_TO_START, next.range) === 0 ? old : next));
    };
    follow();
    document.addEventListener("selectionchange", follow);
    return () => { document.removeEventListener("selectionchange", follow); };
  }, [request.open, request.n]);
  useEffect(() => { setTarget((old) => (targetIsAlive(old) ? old : null)); }, [docKey]);
  useEffect(() => {
    setReplaced((old) => (target && target.word === old ? old : ""));
    markTarget(request.open ? target : null);
    return () => { markTarget(null); };
  }, [target, request.open]);

  const replace = (next: string): void => {
    if (!targetIsAlive(target)) {
      setTarget(null);
      return;
    }
    const done = replaceTarget(target, next, () => { controller.commitTyping(); });
    setReplaced(done ? done.word : "");
    setTarget(done);
  };

  useEffect(() => {
    const run = TABS.find((item) => item.id === tab)?.run;
    setGroups(null);
    setFailed(false);
    setBusy(false);
    setHelp({ fixed: null, others: [], missing: false });
    if (!request.open || !word || !run) return undefined;
    let cancelled = false;
    setBusy(true);
    const look = async (): Promise<void> => {
      let result = await run(tab === "reverse" ? await restoreAccents(word) : word);
      const near = tab === "reverse" ? { fixed: null, others: [] } : await spellingHelp(word);
      const fixed = result.length === 0 ? near.fixed : null;
      if (fixed) result = await run(fixed);
      if (cancelled) return;
      const others = near.fixed && !fixed ? [near.fixed, ...near.others] : near.others;
      setHelp({ fixed, others, missing: result.length === 0 });
      setGroups(result);
      setBusy(false);
    };
    look()
      .catch((error: unknown) => {
        console.error("[dictionnaire]", error);
        if (!cancelled) { setFailed(true); setBusy(false); }
      });
    return () => { cancelled = true; };
  }, [request.open, word, tab]);

  if (!request.open) return null;

  return (
    <aside className="dico-panel" aria-label={en ? "Dictionary" : "Dictionnaire"}>
      <style>{TARGET_STYLE}</style>
      <div className="dico-head">
 {steps.length > 0 && (
   <button type="button" className="dico-back" title={(en ? "Back to: " : "Revenir à : ") + steps[steps.length - 1].word}
     onMouseDown={(event) => { event.preventDefault(); }} onClick={back}>
     <Icon name="arrowLeft" size={12} /> {en ? "Back" : "Retour"}
   </button>
        )}
        <strong>{en ? "Dictionary (French)" : "Dictionnaire"}</strong>
        <button type="button" className="dico-close" aria-label={en ? "Close" : "Fermer"} onClick={() => { closeDico(); }}>{"\u2715"}</button>
      </div>
      <form className="dico-form" onSubmit={(event) => { event.preventDefault(); visit(input, tab); }}>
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
      {target && (
 <p className="dico-target" role="status">
   {replaced
     ? (en ? "Replaced with \u201c" + replaced + "\u201d. Check the agreement." : "Remplacé par « " + replaced + " ». Vérifiez l’accord et le petit mot devant.")
     : (en ? "To replace in the text: \u201c" + target.word + "\u201d" : "À remplacer dans le texte : « " + target.word + " »")}
        </p>
      )}
      <div className="dico-results">
 {help.fixed && <p className="dico-note dico-fixed">{(en ? "Results for: " : "Résultats pour : ") + help.fixed}</p>}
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
 {help.others.length > 0 && (
   <div className="dico-help">
     <p className="dico-note">{help.missing ? (en ? "Did you mean:" : "Vouliez-vous dire :") : (en ? "See also:" : "Voir aussi :")}</p>
     <div className="dico-words">
       {help.others.map((item) => <button key={item} type="button" onClick={() => { visit(item, tab); }}>{item}</button>)}
     </div>
   </div>
 )}
        {tab !== "figures" && groups?.map((group, index) => (
          <div key={index}>
            {group.title && (group.link
              ? <h5><button type="button" className="dico-link" onClick={() => { visit(group.link ?? "", "def"); }}>{group.title}</button></h5>
              : <h5>{group.title}</h5>)}
            {group.lines && (group.link
              ? group.lines.map((line, i) => <p key={i}>{line}</p>)
              : <ol>{group.lines.map((line, i) => <li key={i}>{line}</li>)}</ol>)}
            {group.words && (
              <div className="dico-words">
                {group.words.map((item) => (
          <span key={item} className="dico-chip">
     <button type="button" title={en ? "Look up this word" : "Chercher ce mot"} onClick={() => { visit(item, tab); }}>{item}</button>
     {target && (
       <button type="button" className="dico-replace" title={(en ? "Replace with: " : "Remplacer par : ") + item} aria-label={(en ? "Replace with: " : "Remplacer par : ") + item}
  onMouseDown={(event) => { event.preventDefault(); }} onClick={() => { replace(item); }}>
  <Icon name="replace" size={12} />
       </button>
     )}
   </span>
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
