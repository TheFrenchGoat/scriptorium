// src/renderer/lib/wb-sheet-models.ts
// Parties des fiches et modeles detailles (personnage, creature, plante).
import type { LanguageCode, WbFieldType } from "../../shared/types";

/** Parties connues : enregistrees par leur identifiant, traduites a l affichage. */
export const WB_SECTION_LABELS: Record<string, { fr: string; en: string }> = {
  identity: { fr: "Identit\u00e9", en: "Identity" },
  daily: { fr: "Vie quotidienne", en: "Daily life" },
  physical: { fr: "Physique", en: "Appearance" },
  style: { fr: "Style vestimentaire", en: "Clothing style" },
  personality: { fr: "Personnalit\u00e9", en: "Personality" },
  tastes: { fr: "Go\u00fbts et pr\u00e9f\u00e9rences", en: "Likes and dislikes" },
  motivation: { fr: "Motivations et croyances", en: "Motivations and beliefs" },
  entourage: { fr: "Relations et entourage", en: "Relationships" },
  behavior: { fr: "Comportements et habitudes", en: "Behavior and habits" },
  environment: { fr: "Environnement", en: "Environment" },
  properties: { fr: "Propri\u00e9t\u00e9s et vertus", en: "Properties and virtues" },
  harvest: { fr: "R\u00e9colte et conservation", en: "Harvest and storage" },
  other: { fr: "Autres", en: "Other" }
};

export function sectionLabel(section: string | undefined, lang: LanguageCode): string {
  if (!section) return "";
  return Object.prototype.hasOwnProperty.call(WB_SECTION_LABELS, section) ? WB_SECTION_LABELS[section][lang === "en" ? "en" : "fr"] : section;
}

export function sectionId(label: string, lang: LanguageCode): string {
  const found = Object.keys(WB_SECTION_LABELS).find((id) => sectionLabel(id, lang) === label);
  return found ?? label;
}

export interface SheetModelField {
  key: string;
  type: WbFieldType;
  label: { fr: string; en: string };
  section: string;
}

// Une ligne par rubrique : cle | francais | anglais ; "*" devant la cle = texte long.
function part(section: string, lines: string[]): SheetModelField[] {
  return lines.map((line) => {
    const [key, fr, en] = line.split("|");
    const long = key.startsWith("*");
    return { key: long ? key.slice(1) : key, type: long ? "textarea" : "text", label: { fr, en }, section };
  });
}

/** Rubriques ajoutees a la fiche Personnage de base par "fiche detaillee". */
export const DETAILED_CHARACTER_FIELDS: SheetModelField[] = [
  ...part("identity", [
    "bloodType|Groupe sanguin|Blood type", "orientation|Orientation sexuelle|Sexual orientation", "allergies|Allergies|Allergies",
    "phobias|Phobies|Phobias", "health|Handicaps / maladies chroniques|Disabilities / chronic illnesses",
    "handedness|Droitier, gaucher, ambidextre|Handedness", "*powers|Pouvoirs / capacit\u00e9s surnaturelles|Powers / supernatural abilities"
  ]),
  ...part("daily", [
    "housing|Type d\u2019habitation|Type of home", "education|\u00c9ducation re\u00e7ue|Education", "languages|Langues parl\u00e9es|Languages",
    "eating|Habitudes alimentaires|Eating habits", "pets|Animaux de compagnie|Pets", "tidiness|Organisation / propret\u00e9|Tidiness"
  ]),
  ...part("physical", [
    "hair|Couleur des cheveux|Hair color", "eyes|Couleur des yeux|Eye color", "skin|Couleur de la peau / fourrure|Skin / fur color",
    "height|Taille|Height", "weight|Poids|Weight", "scars|Cicatrices|Scars", "tattoos|Tatouages|Tattoos", "piercings|Piercings|Piercings",
    "birthmarks|Marques de naissance|Birthmarks", "expression|Expression la plus courante|Usual facial expression"
  ]),
  ...part("style", [
    "outfitDaily|Tenue quotidienne|Everyday outfit", "outfitEvening|Tenue de soir\u00e9e|Evening outfit",
    "accessories|Accessoires favoris|Favorite accessories", "brands|Marques / styles privil\u00e9gi\u00e9s|Preferred brands / styles"
  ]),
  ...part("personality", [
    "childhoodDreams|R\u00eaves d\u2019enfant|Childhood dreams", "*traumas|Traumatismes|Traumas", "*socialLife|Relations avec les autres|Relationships with others",
    "authority|Rapport \u00e0 l\u2019autorit\u00e9|Attitude to authority", "stress|Gestion du stress|Handling stress",
    "communication|Style de communication|Communication style", "weakPoint|Point faible \u00e9motionnel|Emotional weak point",
    "strongPoint|Point fort \u00e9motionnel|Emotional strength"
  ]),
  ...part("tastes", [
    "favColor|Couleur pr\u00e9f\u00e9r\u00e9e|Favorite color", "favDish|Plat pr\u00e9f\u00e9r\u00e9|Favorite dish", "hatedDish|Plat d\u00e9test\u00e9|Disliked dish",
    "favDrink|Boisson favorite|Favorite drink", "favSmell|Odeur pr\u00e9f\u00e9r\u00e9e|Favorite smell", "hatedSmell|Odeur d\u00e9test\u00e9e|Disliked smell",
    "favAnimal|Animal pr\u00e9f\u00e9r\u00e9|Favorite animal", "hatedAnimal|Animal d\u00e9test\u00e9|Disliked animal", "activities|Activit\u00e9s favorites|Favorite activities",
    "passions|Passions|Passions", "favMusic|Musique pr\u00e9f\u00e9r\u00e9e|Favorite music", "favFilm|Film / s\u00e9rie pr\u00e9f\u00e9r\u00e9|Favorite film / series",
    "favBook|Livre pr\u00e9f\u00e9r\u00e9|Favorite book", "favPlace|Lieu pr\u00e9f\u00e9r\u00e9|Favorite place"
  ]),
  ...part("motivation", [
    "*ideals|Id\u00e9aux|Ideals", "rejectedValues|Valeurs qu\u2019il ne cautionne pas|Values they reject",
    "*justice|Vision du bien, du mal et de la justice|View of good, evil and justice",
    "superstitions|Superstitions|Superstitions", "destiny|Opinion sur le destin|View on fate"
  ]),
  ...part("entourage", [
    "*friends|Amiti\u00e9s importantes|Important friendships", "*enemies|Ennemis|Enemies",
    "*loves|Amours / relations pass\u00e9es|Loves / past relationships", "*workRelations|Relations professionnelles|Work relationships"
  ]),
  ...part("behavior", [
    "sleep|Rythme de sommeil|Sleep pattern", "diet|Gourmandise ou r\u00e9gime particulier|Food cravings or special diet",
    "addictions|Addictions / d\u00e9pendances|Addictions", "tics|Tics et habitudes nerveuses|Tics and nervous habits",
    "strangers|Attitude face aux inconnus|Attitude to strangers", "inGroup|Comportement en groupe|Behavior in a group"
  ])
];

const creature = (fr: string, lines: string[]): SheetModelField[] => part(fr, lines);

export const CREATURE_FIELDS: SheetModelField[] = [
  ...creature("identity", [
    "scientificName|Nom scientifique|Scientific name", "vernacular|Surnoms ou noms vernaculaires|Common nicknames",
    "kind|Type (mammif\u00e8re, reptile, cr\u00e9ature magique\u2026)|Type (mammal, reptile, magical creature\u2026)"
  ]),
  ...creature("physical", [
    "*appearance|Apparence physique|Physical appearance", "legs|Nombre de pattes|Number of legs", "marks|Signe distinctif|Distinctive feature",
    "*senses|Organes sensoriels et sens d\u00e9velopp\u00e9s|Sense organs and heightened senses", "movement|Mode de d\u00e9placement|Way of moving",
    "temper|Caract\u00e8re|Temperament"
  ]),
  ...creature("behavior", [
    "*habitatText|Habitat et territoire|Habitat and territory", "diet|R\u00e9gime alimentaire|Diet", "*hunting|Chasse|Hunting",
    "*social|Structure sociale (meute, couple, solitaire\u2026)|Social structure", "*lifeCycle|Cycle de vie et reproduction|Life cycle and reproduction",
    "lifeSpanText|Esp\u00e9rance de vie|Lifespan", "*defense|Mani\u00e8re de se d\u00e9fendre|Defense", "*abilities|Capacit\u00e9s surnaturelles / magiques|Supernatural abilities",
    "*weaknesses|Points faibles et vuln\u00e9rabilit\u00e9s|Weaknesses", "*humans|Comportement face aux humains|Behavior towards humans",
    "*creatures|Comportement face aux autres cr\u00e9atures|Behavior towards other creatures"
  ]),
  ...creature("other", [
    "domestication|Domestication|Domestication", "*resources|Ressources exploitables (viande, cuir, venin\u2026)|Usable resources",
    "*legend|L\u00e9gendes|Legends", "*symbolism|Symbolisme|Symbolism", "*notes|Notes|Notes"
  ])
];

export const PLANT_FIELDS: SheetModelField[] = [
  ...part("identity", [
    "scientificName|Nom scientifique|Scientific name", "vernacular|Surnoms ou noms vernaculaires|Common nicknames",
    "kind|Classification (foug\u00e8re, champignon, arbre\u2026)|Classification (fern, fungus, tree\u2026)"
  ]),
  ...part("physical", [
    "*appearance|Apparence g\u00e9n\u00e9rale|General appearance", "*seasons|Changements selon les saisons ou le milieu|Seasonal or environmental changes",
    "roots|Racines|Roots", "smell|Odeur|Smell", "touch|Toucher|Touch", "sound|Bruit|Sound", "taste|Go\u00fbt|Taste"
  ]),
  ...part("environment", [
    "grows|Lieu o\u00f9 elle pousse|Where it grows", "discovered|Lieu de d\u00e9couverte|Where it was discovered",
    "*needs|Besoins vitaux (eau, lumi\u00e8re, magie\u2026)|Vital needs", "lifeCycle|Cycle de vie|Life cycle",
    "*fauna|Interaction avec la faune|Interaction with wildlife", "rarity|Raret\u00e9|Rarity"
  ]),
  ...part("properties", [
    "*medicinal|Propri\u00e9t\u00e9s m\u00e9dicinales|Medicinal properties", "*magic|Propri\u00e9t\u00e9s magiques|Magical properties",
    "*virtues|Vertus|Virtues", "*uses|Usage domestique ou industriel|Domestic or industrial use", "*toxicity|Toxicit\u00e9 ou danger|Toxicity or danger"
  ]),
  ...part("harvest", [
    "harvest|P\u00e9riode de r\u00e9colte|Harvest season", "*picking|M\u00e9thode de cueillette|Picking method", "*storage|M\u00e9thode de conservation|Storage method"
  ]),
  ...part("other", [
    "value|Valeur marchande|Market value", "*legends|Mythes et l\u00e9gendes|Myths and legends", "*notes|Notes|Notes"
  ])
];
