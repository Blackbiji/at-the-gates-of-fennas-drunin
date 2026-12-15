# At the Gates of Fennas Drúnin / Au Seuil du Garde-Porte

**Version 1.0.0 — Foundry VTT V14 · Rolemaster Unified (RMU) · MERP-ui**

A bilingual introductory adventure set in Middle-earth, written and adapted by Jean-Brice Gayet. Each World imports a single edition, French or English. This is a separate adventure module, not a component of the MERP-ui repository.

Une aventure d'introduction bilingue située en Terre du Milieu, écrite et adaptée par Jean-Brice Gayet. Chaque World importe une seule édition, française ou anglaise. Ce module d'aventure est indépendant du dépôt MERP-ui.

## Requirements / Prérequis

- Foundry VTT V14
- The official RMU system and applicable official RMU game modules
- [MERP-ui](https://github.com/Blackbiji/merp-ui), baseline 2.0.22
- French core translation for a fully French Foundry interface / traduction française du core pour une interface Foundry entièrement en français

## Installation / Installation

Foundry manifest / Manifeste Foundry: `https://github.com/Blackbiji/at-the-gates-of-fennas-drunin/releases/latest/download/module.json`

The public release requires the rights review described below. / La publication nécessite la vérification des droits décrite ci-dessous.

For local testing, copy the module folder `at-the-gates-of-fennas-drunin` into Foundry's `Data/modules/` directory (replace any previous module folder rather than merging). Create a new RMU World, activate MERP-ui and GATES, and choose the content language. The installer imports one language and activates Welcome / Accueil at the end of the first installation. It does not reinstall or overwrite existing World documents on subsequent logins.

Pour les tests locaux, copier le dossier du module `at-the-gates-of-fennas-drunin` dans `Data/modules/` de Foundry (remplacer l'ancienne version plutôt que fusionner). Créer un World RMU, activer MERP-ui et GATES, puis choisir la langue. L'installateur importe une seule langue et active Accueil / Welcome à la fin de la première installation. Les connexions ultérieures ne réinstallent ni ne réécrivent les documents du World.

## Contents / Contenu — 1.0.0

| Content / Contenu | FR | EN |
|---|---:|---:|
| NPC Actors / Acteurs PNJ | 66 | 66 |
| NPC journals / Journaux PNJ | 64 | 64 |
| Total journals / Journaux | 87 | 86 |
| Journal pages / Pages | 922 | 921 |
| Items | 36 | 36 |
| Item folders / Dossiers d’Items | 12 | 12 |
| Scenes / Scènes | 3 | 3 |

The additional French journal is the localized MERP-ui settings guide. The Fennas Drúnin scene includes 21 linked map notes. The 66 NPCs have linked portraits and tokens. Smallforge and Reedhaven NPCs are reserved for the separate Fate campaign.

Le Journal VF supplémentaire correspond au guide des réglages MERP-ui. La scène de Fennas Drúnin contient 21 repères liés aux Journaux. Les 66 PNJ disposent de liens vers leurs portraits et tokens. Les PNJ de Petite-Forge et Havre-Roseaux sont réservés à la campagne FATE, indépendante.

The Bandits’ Camp now contains 1,718 walls and six initially hidden NPC tokens; the tree overlay uses radial occlusion at 30% opacity. Fresh-world import only.

Le Camp des Bandits contient désormais 1 718 murs et six tokens de PNJ initialement masqués ; le calque des arbres utilise une occlusion radiale à 30 % d’opacité. Import dans un monde neuf uniquement.

## Repository / Dépôt

The repository root is the Foundry module root. `module.json`, `assets/`, `data/`, `scripts/` and `styles/` must remain at that level. World backups and the separate FATE archive are not part of this repository.


## Rights / Droits

Unofficial, free, non-commercial fan project. See [NOTICE.md](NOTICE.md). No general licence for third-party intellectual property is claimed. Keep the repository private for review until the rights status of the material has been checked. Public distribution and public Foundry manifest installation require a separate publication decision.
