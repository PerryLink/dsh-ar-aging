# dsh-ar-aging

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

**Plugin local d'analyse d'ancienneté des créances clients pour DeepSeek Harness : calcule cinq tranches d'ancienneté fixes depuis la date de facture, le statut de retard depuis la date d'échéance, les synthèses clients et le classement des principaux retards, puis exporte des CSV vérifiés par SHA-256.**

![Carte de résultat de l'outil dsh-ar-aging dans l'interface Web DeepSeek Harness](docs/assets/dsh-ar-aging-tool-card-2026-12-13.png)

DSH `>=0.4.0-rc.1 <0.5.0-0` · Node `^24.22.3 || >=26.13.1` · Apache-2.0 · Zéro dépendance d'exécution

## Présentation

`dsh-ar-aging` traite hors ligne des grands livres clients CSV mono-devise (≤ 20 Mo) à l'aide de trois outils. Il sépare l'ancienneté basée sur `invoice_date` (`0-30`, `31-60`, `61-90`, `91-180`, `180+`) du retard basé sur `due_date < as_of`, classe les principaux clients en retard et génère des exports CSV synthétiques ou détaillés sans appel réseau, sans appel de modèle et sans modification des fichiers sources.

> **Avis de statut** : Actuellement en version `alpha` et validé uniquement sur des jeux de données synthétiques publics ; ne contient aucune donnée client et n'offre aucune garantie de production ou d'opinion d'audit.

## Démarrage rapide

1. Installer le plugin :

```sh
dsh plugin --profile <profile> add dsh-ar-aging
```

2. Vérifier l'enregistrement et exécuter le jeu de test de référence :

```sh
# macOS / Linux
dsh --profile <profile> --dump-config | grep dsh-ar-aging
# Windows PowerShell
dsh --profile <profile> --dump-config | Select-String dsh-ar-aging
node samples/quickstart/run.mjs --check
```

3. Interroger l'agent avec votre fichier CSV :

```text
Génère un rapport d'ancienneté des créances au 2026-06-30 avec cinq tranches, synthèse par client et top clients en retard, puis exporte le CSV.
```

![Sortie de démarrage rapide de dsh-ar-aging](docs/assets/quickstart.png)

Pour désinstaller, exécutez `dsh plugin --profile <profile> remove dsh-ar-aging`.

## Capacités principales

- **Ancienneté à double horloge en cinq tranches** : Calcule l'âge à partir de `invoice_date` dans `0-30`, `31-60`, `61-90`, `91-180` et `180+`, tout en calculant le retard strictement depuis `due_date < as_of`.
- **Synthèses clients et top retards** : Trie les clients par solde ouvert et classe les comptes les plus en retard (`top_n` par défaut `5`, plage `1–50`).
- **Deux mises en page d'export CSV** : Prend en charge `layout=summary` (matrice client × tranche avec ligne `TOTAL`) et `layout=detail` (une ligne par facture ouverte) avec empreintes `sha256`.
- **Zéro dépendance et erreurs exploitables** : Prend en charge CSV RFC 4180, alias d'en-têtes chinois, repli GBK et codes d'erreur structurés (`E_AR_XXX`) avec actions recommandées.

## Fonctionnement

![Diagramme d'architecture de dsh-ar-aging](docs/assets/dsh-ar-aging-flow-v5-light.svg)

`ar_ingest` valide les en-têtes CSV, l'unicité de devise et les montants en centimes entiers (renvoyant un aperçu de 5 lignes). `ar_aging` évalue les tranches d'ancienneté et taux de retard à une date `as_of` explicite (en excluant les factures réglées des tranches ouvertes). `ar_export` écrit le CSV résultant dans `$DSH_HOME/dsh-ar-aging/exports/`.

## Commandes, outils et interface

| Outil | Risque | Rôle |
|---|---|---|
| `ar_ingest` | R0 lecture seule | Valide et normalise un grand livre AR CSV, renvoie les totaux et un aperçu de 5 lignes |
| `ar_aging` | R0 lecture seule | Calcule les cinq tranches d'ancienneté, totaux clients, taux de retard et top retards |
| `ar_export` | R1 écriture locale | Exporte un CSV `summary` ou `detail` en local et renvoie le chemin et le `sha256` |

## Configuration

Aucune clé de configuration Cordis n'est requise ; toutes les options sont passées par appel d'outil. Consultez [docs/configuration.md](docs/configuration.md) pour les paramètres, alias d'en-têtes, règles et `DSH_AR_AGING_HOME`.

```yaml
- insert:
    - id: dsh-ar-aging
      name: dsh-ar-aging
```

## Limites de sécurité, permissions et restrictions connues

- **Frontières lecture/écriture** : Lit uniquement le CSV spécifié par l'utilisateur (≤ 20 Mo) et écrit uniquement dans `$DSH_HOME/dsh-ar-aging/exports/`. Les CSV sources ne sont jamais modifiés.
- **Exécution hors ligne** : Aucune requête réseau, aucun service externe ni appel de modèle.
- **Limites fonctionnelles** : Une seule devise par fichier (pas de conversion de change) ; ne traite pas les avoirs négatifs, provisions pour créances douteuses, passages en perte ni l'import direct PDF/Excel.

## Compatibilité

- **DeepSeek Harness** : `>=0.4.0-rc.1 <0.5.0-0`
- **Node.js** : `^24.22.3 || >=26.13.1` (zéro dépendance d'exécution)
- **Peer Dependencies** : `@deepseek-ai/cordis`, `@deepseek-ai/dsh-tools`

## Extensions et utilisation avancée

Redéfinissez le répertoire d'écriture local lors des tests via `DSH_AR_AGING_HOME`, ou exécutez `pnpm run quickstart` pour vérifier la sortie contre le jeu de référence synthétique de 13 lignes (`samples/quickstart/expected/result.json`).

## FAQ

- **L'ancienneté est-elle calculée depuis la date de facture ou la date d'échéance ?**
  L'ancienneté utilise `invoice_date` (`as_of - invoice_date`), tandis que le statut de retard utilise `due_date` (`due_date < as_of`). Une facture vieille de 100 jours non encore échue figure dans `91-180` avec `0` de montant en retard.
- **Comment sont gérées les devises multiples ?**
  Un fichier CSV ne doit contenir qu'un seul code devise à 3 lettres ; un mélange déclenche `E_AR_CSV_ROW`. Séparez les fichiers par devise ou convertissez-les d'abord dans votre ERP.
- **Les montants sont-ils en unités entières ou en centimes ?**
  Les entrées d'outils et sorties JSON utilisent des centimes entiers (`128000000` = 1 280 000,00), tandis que les CSV exportés formatent les montants à deux décimales.

## Écosystème et interopérabilité

S'associe directement à `dsh-ar-collection`, `dsh-ap-three-way` et `dsh-bankrec` dans la famille financière PerryLink. Consultez le catalogue complet dans [docs/family.md](docs/family.md).

## Développement et licence

- Vérification locale : `pnpm run check` (exécute `lint`, `typecheck`, `test`, `check:readmes` et `gate`)
- Licence : Apache-2.0 (voir [LICENSE](LICENSE))

© PerryLink · Apache-2.0
