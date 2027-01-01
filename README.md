# Scriptorium

Un logiciel d'écriture libre et gratuit pour Windows, pensé pour les **romans** et les **scénarios**. Vos textes restent sur votre ordinateur.

*Scriptorium is a free and open source writing app for Windows, for novels and screenplays. The interface is available in French and English.*

## Ce qu'il sait faire

**Écrire**
- Romans découpés en chapitres, scénarios avec une mise en forme adaptée
- Commentaires, objectifs de temps d'écriture, thèmes, polices et barre d'outils au choix
- Brouillons : versions d'un chapitre à comparer et restaurer, passages mis en réserve
- Mode lecture pour relire un roman ou un scénario comme un livre
- Statistiques et objectifs, par projet ou pour tous vos projets

**Préparer son histoire (l'Atelier)**
- Fiches de personnages, de lieux, de créatures ou de plantes, aux rubriques modifiables, y compris des fiches qui évoluent au fil du livre
- Grille d'intrigue : une ligne par chapitre, vos propres colonnes
- Cartes et plans d'intérieurs
- Repérage d'incohérences (dates, âges, lieux)

**Corriger**
- Dictionnaire français hors ligne : définitions, synonymes, rimes et plus
- Détecteur de répétitions
- Correction grammaticale avec [LanguageTool](https://languagetool.org), en option, exécuté sur votre ordinateur (nécessite Java)

**Importer et exporter**
- Import : DOCX, ODT, TXT, Markdown, Fountain
- Export des romans : PDF, DOCX, ODT, EPUB, TXT, Markdown, avec lettrines au choix
- Export des scénarios : PDF, DOCX, ODT, TXT, Markdown, Fountain

## Installer

1. Ouvrez la page [Releases](https://github.com/TheFrenchGoat/scriptorium/releases/latest).
2. Téléchargez le fichier `Scriptorium-Setup-x.y.z.exe`.
3. Lancez-le. L'application n'a pas encore de signature Windows : si l'écran « Windows a protégé votre ordinateur » apparaît, cliquez sur **Informations complémentaires**, puis **Exécuter quand même**. Ne le faites que pour un fichier téléchargé depuis cette page.

Les mises à jour sont ensuite proposées dans l'application ; rien n'est téléchargé sans votre accord.

## Vos données et votre vie privée

- Projets et sauvegardes sont dans `%APPDATA%\scriptorium`. Gardez aussi une copie ailleurs (clé USB, autre disque).
- Pas de compte, pas de publicité.
- Compteur anonyme, seulement si vous l'acceptez : au plus un signal par jour et un par mois, plus un la première fois. Ni texte, ni projet, ni nom, ni identifiant de votre ordinateur. Vous pouvez changer d'avis dans Paramètres, onglet Crédits. Il passe par [Aptabase](https://aptabase.com), sur des serveurs de l'Union européenne.
- Le logiciel contacte GitHub pour chercher les mises à jour, et languagetool.org seulement si vous demandez à télécharger LanguageTool.

## Signaler un problème

Ouvrez une [issue](https://github.com/TheFrenchGoat/scriptorium/issues). La page est publique : n'y joignez pas vos textes.

## Développement

Il faut Node.js, Rust et, pour les tests de grammaire, Java 17.

- `npm install`
- `npm run essai` : essayer le logiciel
- `npm run test:e2e` : tests de l'interface
- `node scripts/generer-licences.cjs` : après un changement de dépendance

## Licence

© 2026 TheFrenchGoat. Scriptorium est distribué sous la licence [GNU GPL version 3 ou ultérieure](LICENSE), sans aucune garantie.

Les données du dictionnaire et les composants tiers gardent leurs propres licences : voir [le dictionnaire](src/renderer/public/dico/LICENCES.txt) et [les composants](src/renderer/public/LICENCES-TIERCES.txt).
