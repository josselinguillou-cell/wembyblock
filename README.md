# Wemby // No-Fly Zone

Site Next.js : contres de Victor Wembanyama par saison et par joueur, joueurs jamais contrés, probabilités pour le prochain match des Spurs.

## Mise en ligne (wembyblock.com)

Le dépôt GitHub est relié au projet Vercel `wembyblock` : chaque envoi sur `main` redéploie le site. Il reste à :

1. **DNS** : dans la zone OVHcloud, copier les valeurs affichées par `npx vercel domains verify wembyblock.com` et `npx vercel domains verify www.wembyblock.com`, après avoir retiré les enregistrements A, AAAA et TXT d'accueil d'OVH. Ne pas toucher aux MX.
2. **Clé BALLDONTLIE** (https://app.balldontlie.io) : l'ajouter dans GitHub (*Settings > Secrets and variables > Actions*, secret `BDL_API_KEY`) et dans Vercel (*Settings > Environment Variables*, même nom). Avec l'offre GOAT, ajouter dans GitHub la variable `BDL_REQUESTS_PER_MINUTE` à `300`.
3. **Première mise à jour** : *Actions > Mise à jour des statistiques > Run workflow* (voir « Origine des données »). En cas d'erreur 403 à l'enregistrement, choisir *Read and write permissions* dans *Settings > Actions > General > Workflow permissions*.
4. **Contact** : ajouter une adresse dans `lib/site.ts` (`editor.email`).

`www` renvoie vers `https://wembyblock.com` (`next.config.mjs`). Chaque jour, GitHub reconstruit `wemby_data.json` et l'enregistre ; le dépôt étant relié à Vercel, le site se redéploie seul.

## Travailler sur votre ordinateur

Node.js 22 ou plus récent.

```bash
npm install
cp .env.example .env.local     # puis collez votre clé
npm run dev                    # http://localhost:3000
```

| Commande | Rôle |
|---|---|
| `npm run data:update` | Reconstruit `wemby_data.json` |
| `npm run check:data` | Contrôle la cohérence du fichier |
| `npm run videos:sync` | Complète `video_overrides.json` |
| `npm run boxscores` | Ajoute les feuilles de match manquantes à `box_scores.json` |
| `npm run check:site` | Liste ce qui reste à compléter |
| `npm run test:python` | Tests du robot Python, sans réseau |
| `npm test` | Tests du script, sans clé ni réseau |
| `npm run lint` | Contrôle le code |
| `npm run build` | Compile le site |

## Six langues

Français (`/fr`), anglais (`/en`), espagnol (`/es`), portugais du Brésil (`/pt`), chinois simplifié (`/zh`) et japonais (`/ja`).

- **Textes** : un fichier par langue dans `messages/`, avec les mêmes clés ; `npm test` signale un texte, une variable ou un motif de blessure manquant. Gardez les `{variables}` et les balises `<b>` telles quelles.
- **Redirection** : `proxy.ts` envoie `wembyblock.com` vers la langue du navigateur, ou vers l'anglais si elle n'est pas proposée. Pour changer ce repli : `DEFAULT_LANG` dans `lib/i18n.ts`. Le choix fait dans le menu est gardé un an dans le cookie `langue`.
- **Formats** : nombres, pourcentages, dates et rangs suivent la langue ; les heures de match suivent le fuseau du visiteur. L'anglais affiche les distances en pieds.
- **Polices** : les caractères chinois et japonais viennent du système du visiteur. L'image de partage utilise `assets/fonts/og-zh.otf` et `og-ja.otf`, limités aux caractères de ses trois textes : si vous les changez, `npm test` signale ceux qui manquent.
- **Données** : `wemby_data.json` est commun à toutes les langues. Les motifs de blessure y sont en français et sont traduits par la section `injury` des messages.
- **Référencement** : `hreflang`, `sitemap.xml` et image de partage sont produits pour chaque langue.

## Vidéos par région : `public/data/video_overrides.json`

Ce fichier fait foi pour les vidéos. Il contient tous les matchs où Wembanyama a contré, du plus récent au plus ancien :

```json
"2026-01-13-OKC": {
  "sources": { "fr": null, "us": "96bocWTm5eU", "en": null, "es": null, "pt": null, "zh": null, "ja": "EZOgJsXtHSw" },
  "blocks": [
    { "id": "0022500564-123", "quarter": 1, "clock": "8:12", "victimName": "…", "defaultStartTime": null, "startTimes": { "fr": null, "us": 37, "en": null, "es": null, "pt": null, "zh": null, "ja": null } }
  ]
}
```

- **US et EN** : `us` est réservé à la chaîne NBA américaine, que la NBA bloque presque partout en Europe (24 pays autorisés). `en` reçoit les vidéos en anglais lisibles en Europe.
- **Bilibili** : le flux `zh` accepte aussi un identifiant Bilibili (`BV` et 10 caractères).
- **Ajouter une vidéo** : collez les 11 caractères qui suivent `watch?v=` dans l'adresse YouTube, sous la région voulue.
- **Caler un contre** : notez la seconde où il a lieu, retirez 5, et écrivez le résultat sous la région de la vidéo (contre à 0:42 : `37`). `defaultStartTime` sert aux régions restées à `null`. Sans aucune valeur, la vidéo démarre au début et la fiche le précise.
- **Vidéo dédiée à un contre** : quand le résumé du match ne montre pas un contre, ajoutez `customSources` à ce contre, avec les seules régions utiles : `"customSources": { "en": "…" }`. Le lecteur essaie d'abord les vidéos dédiées (région du visiteur, puis repli habituel), ensuite `sources`. Pour une région qui a une vidéo dédiée, `startTimes` donne le départ dans celle-ci, plus dans la vidéo du match.
- **Vérifier** : `npm run check:data` signale un identifiant ou une seconde mal écrits. Enregistrez ensuite le fichier dans le dépôt : le site se redéploie seul.
- **Compléter** : `npm run videos:sync` ajoute les nouveaux matchs et contres, et remplit les cases vides avec les vidéos trouvées par le robot Python. Il ne change jamais une valeur déjà saisie. La mise à jour quotidienne le lance aussi.

Fonctionnement :

- **Ordre** : `useGeoVideoSource` croise le pays (`/api/geo`, en-tête `x-vercel-ip-country`) et la langue du site ; les règles sont dans `regionOrder` (`lib/videoSources.ts`). La langue départage le Canada et décide seule si le pays est inconnu. Un flux bloqué dans le pays du visiteur (`READABLE` : `us` et `fr`) passe en dernier, après les vidéos dédiées au contre.
- **Bascule** : `components/site/VideoPlayer.tsx` écoute les erreurs de YouTube (101 et 150 : pays ou intégration refusés, 100 : vidéo retirée…) et lance la source suivante. Une vidéo de NBA Europe trouvée par le robot sert de dernier recours. Si tout échoue, le lecteur propose la recherche YouTube et le play-by-play NBA.
- **NBA Extra** : YouTube refuse la lecture de ses vidéos hors de YouTube. Quand le flux `fr` est refusé à un visiteur qui peut le lire dans son pays, un bouton ouvre le résumé français sur YouTube.
- **Sélecteur « Flux »** : il change de région à la main et garde ce choix pour les contres suivants de la fiche ouverte.
- **Chine continentale** : YouTube n'y est pas accessible, d'où Bilibili pour `zh`. Son lecteur ne signale pas ses erreurs : la bascule automatique ne vaut que pour YouTube. Après 12 secondes sans réponse, le site l'indique et affiche les liens.

Le robot range ses trouvailles dans `videos[date].videoSources` de `wemby_data.json`, et seulement si la date de mise en ligne et les équipes du titre correspondent au match : `us_global` (NBA, flux `us`), `fr` (Prime Video Sport France, beIN SPORTS France), `es` (NBA En Español, NBA Spain, ESPN Deportes), `br` (NBA Brasil, flux `pt`), `jp` (NBA Japan, flux `ja`), `asia` (Spurs, flux `zh`) et `europe` (NBA Europe, sinon Spurs).

### Remplir le fichier depuis le navigateur : `/admin-videos`

Page privée, absente du menu et de `sitemap.xml`, et refusée aux moteurs de recherche. Le dépôt étant public, son adresse n'est pas un secret : c'est le mot de passe qui la protège. Trois variables à ajouter dans Vercel (*Environment Variables*, environnement Production), puis redéployer :

| Variable | Valeur |
|---|---|
| `ADMIN_PASSWORD` | 12 caractères au moins, sinon la connexion est refusée. La changer ferme les sessions ouvertes, qui durent 12 heures. |
| `GITHUB_TOKEN` | Jeton GitHub *fine-grained* limité à ce dépôt, avec le seul droit *Contents : Read and write*. |
| `GITHUB_REPO` | `propriétaire/dépôt`, ou le nom du dépôt seul. La branche est `main`, sauf si `GITHUB_BRANCH` en indique une autre. |

Dans le tableau des contres, « + Vidéo dédiée » déplie les six champs d'un seul contre, et le badge « Vidéo personnalisée » signale ceux qui n'utilisent pas la vidéo du match.

La colonne « Job d'été » classe chaque contre (Videur, Caissier…) et le menu du même nom, au-dessus des matchs, liste les contres d'un job ou ceux qui restent à classer. Ce tri vit dans `data/block_jobs.json`, hors de `public/` : seule la route protégée l'envoie, jamais le site. Le dépôt étant public, le fichier y reste lisible.

« Enregistrer et Publier » relit le fichier sur GitHub, y reporte les seuls matchs modifiés, le contrôle, puis crée un commit ; Vercel redéploie. « Tester la publication » crée un vrai commit qui ne change que `lastTestedAt`. « Exporter le JSON » fonctionne sans jeton. En local, mettez ces variables dans `.env.local`.

### Détection automatique des 6 vidéos

Le bouton « Auto-détecter les 6 vidéos » (route `/api/admin/auto-find-videos`, réservée à la session admin) et la tâche du matin partagent `scripts/lib/autoFind.mjs` :

- **YouTube** : chaînes officielles Prime Video Sport France (puis NBA Extra si elle n'a pas de résumé complet), NBA, NBA En Español, NBA Brasil et NBA Japan. Avec `YOUTUBE_API_KEY`, par l'API Data v3 (101 unités par région, sur 10 000 par jour par défaut). Sans clé, par les pages publiques : essai du 28 décembre 2026 concluant depuis GitHub pour `us`, `es`, `pt` et `ja` sur Spurs-Knicks, mais pas pour `fr`, dont les vidéos ne sont pas montrées hors de France, et sans lecture des chapitres.
- **Bilibili** : recherche publique, limitée au compte officiel NBA. Bilibili refuse parfois les demandes automatiques (erreur 412) : le script le signale et n'insiste pas.
- **Flux `en`** : pas de recherche automatique, faute de chaîne fixe. Le champ se remplit à la main.
- **Choix** : vidéo publiée dans les 5 jours, titre qui cite les Spurs ou Wembanyama et l'adversaire (à défaut, dans la description). Seuls les résumés complets sont retenus : titre qui annonce un résumé et 4 minutes au moins, sinon 9 minutes au moins ; les vidéos des seules actions de Wembanyama sont écartées. Sans vidéo sûre, la case reste vide.
- **Départs** : un chapitre horodaté qui nomme un contre de Wembanyama donne son départ, moins 5 secondes.
- Une valeur déjà saisie n'est jamais remplacée.

`.github/workflows/prefill-videos.yml` lance `python3 scripts/update_wemby_data.py --preremplir` chaque matin vers 8 h, heure de Paris, pour les matchs des 4 derniers jours, puis publie. Sur GitHub, *Actions > Vidéos du matin > Run workflow* la lance à la main, avec un nombre de jours au choix pour rattraper d'anciens matchs. Un match absent des statistiques est ajouté sans contre ; il disparaît à l'import si Wembanyama n'a pas joué. `YOUTUBE_API_KEY` est à ajouter à deux endroits : Vercel (bouton) et *Settings > Secrets and variables > Actions* sur GitHub (tâche du matin).

## Vidéothèque et robot Python

```bash
python3 -m venv .venv && source .venv/bin/activate
pip install -r scripts/requirements.txt
python scripts/update_wemby_data.py                                    # tout, avec 15 matchs cherchés sur YouTube
python scripts/update_wemby_data.py --videos-seules --max-videos 15   # à relancer de temps en temps pour les anciens matchs
npm run check:data
```

- **À lancer sur votre ordinateur.** NBA.com ne répond pas aux serveurs de GitHub, d'où l'absence de tâche automatique. Enregistrez ensuite le fichier dans le dépôt.
- **NBA.com (`nba_api`).** Contres de la saison (`PlayByPlayV3`), tirs à 3 points (`ShotChartDetail`, `SHOT_ZONE_BASIC`), duels et courbes historiques match par match (`PlayerGameLog`). Au premier passage, les courbes d'Olajuwon, Mutombo et Bol remplacent les estimations tirées des totaux de saison.
- **YouTube (`yt-dlp`, sans téléchargement).** Le robot cherche le résumé du match sur la chaîne officielle NBA, vérifie la date et le droit d'intégration, puis lit les chapitres. Les paliers et les matchs récents passent d'abord. Une vidéo bloquée dans votre pays est ignorée. YouTube bloque les recherches trop nombreuses : le robot s'arrête alors de lui-même et reprendra au passage suivant, quelques heures plus tard. Pour relancer la recherche d'un match, supprimez `vu` à sa date dans `videos`.

**Contres 2026-27, en attendant le robot.** `scripts/releve_2026-27.txt` liste les 120 contres jusqu'au 31 décembre 2026 (joueur, quart-temps, chrono, type de tir, distance), relevés dans le déroulé des matchs de Plain Text Sports et CBS Sports. `python scripts/import_releve.py scripts/releve_2026-27.txt` les importe. Ces sources ne donnent pas les coordonnées : l'angle, et la distance quand elle n'est pas publiée, sont estimés d'après de vrais contres du même type. `estimated` le signale dans `clips`, et le site l'affiche. Le premier passage complet du robot remplace tout par les positions de la NBA.

Après le robot, lancez `npm run videos:sync` pour reporter ses trouvailles dans `video_overrides.json`. Si un chapitre d'une vidéo nomme un contre de Wembanyama, le départ est calé seul, 5 secondes avant ; sinon, calez-le à la main comme expliqué plus haut.

**Onglet Highlights de Replay.** La vidéo est celle du match dans `video_overrides.json` ; un match sans contre y figure aussi. Score, statistiques de Wembanyama et des équipes viennent de `public/data/box_scores.json`. Après chaque match ajouté à `wemby_data.json`, `npm run boxscores` lit la feuille de match publique d'ESPN ; `-- --tout` relit tous les matchs. Un match dont les contres ou les points ne concordent pas est refusé et signalé. Sans feuille, le site affiche la vidéo et annonce les statistiques.

### Avant la mise en ligne

- **NBA.com** (https://www.nba.com/termsofuse, consulté le 28 décembre 2026) : sans autorisation, un site ne peut créer de lien que vers les pages d'accueil. Le lien vers le play-by-play n'apparaît donc que si aucune vidéo n'est lisible ; `NEXT_PUBLIC_NBA_LINKS=1` l'affiche partout. Une base de statistiques complète et mise à jour régulièrement demande aussi l'accord de la NBA.
- **YouTube** : l'intégration de vidéos est prévue par la plateforme quand la chaîne l'autorise. Ses conditions restreignent en revanche les accès automatisés, donc `yt-dlp`. Gardez un usage ponctuel, ou passez à l'API officielle YouTube Data.
- `NEXT_PUBLIC_YOUTUBE=0` remplace le lecteur par un lien.

## Ce que chaque offre BALLDONTLIE met à jour

Tarifs relevés le 28 décembre 2026, par mois et pour la NBA.

| | Gratuite | ALL-STAR (9,99 $) | GOAT (39,99 $) |
|---|---|---|---|
| Prochain match et calendrier | oui | oui | oui |
| Totaux de Wembanyama, quart-temps, rangs NBA | | oui | oui |
| Effectifs, temps de jeu, tirs, blessures | | oui | oui |
| Qui s'est fait contrer, où et quand | | | oui |

Sans l'offre GOAT ni le robot Python, les listes « Joueurs contrés » et « Les Intouchables » restent au 25 décembre 2026 : un joueur contré depuis peut encore apparaître comme jamais contré. Le site affiche la date de cette liste.

## Portraits des joueurs

Le site affiche les portraits officiels, chargés depuis `cdn.nba.com`. `lib/nbaIds.json` associe chaque nom à son identifiant NBA ; un joueur absent de ce fichier, ou une image manquante, laisse place aux initiales. Ces portraits appartiennent à la NBA ou à ses agences et leur reprise demande en principe leur accord : `NEXT_PUBLIC_PORTRAITS=0` les retire partout. Pour vos propres images, indiquez leur adresse dans la même variable, par exemple `/portraits/{slug}.webp` (`{slug}` devient `chet-holmgren`, `{id}` l'identifiant NBA).

## Icône du site

`app/icon.svg` est l'original. Après une modification, `python scripts/generate_icons.py` (avec `cairosvg` et `pillow`) refait `public/favicon.ico`, `app/apple-icon.png`, `public/icon-192.png` et `public/icon-512.png`. Les pages annoncent le manifeste de leur langue (`/fr/manifest.webmanifest`…) ; `public/manifest.webmanifest` en est la version sans langue.

## Photo de l'accueil

`public/images/wemby-hero.png` est posée au centre de l'accueil. Une image transparente garde ses couleurs ; une image à fond sombre est fondue dans la page (`lib/heroImage.ts` choisit à la compilation). Sans le fichier, l'accueil s'affiche sans joueur. Sa taille et sa place par rapport au panneau reprennent la photo du match (`Player` et `Board`, dans `components/site/Hero.tsx`) : elles sont à revoir si l'image change.

## Régler le simulateur

`model.calibration` vaut 0,95 dans `wemby_data.json`. Sur 181 matchs passés, le modèle sans ce coefficient prédisait 3,44 contres par match pour 3,46 constatés : à 0,95, le total projeté est donc environ 5 % trop bas. Mettez `1` pour l'annuler.

## Sécurités du script

- Le fichier n'est remplacé que si tous les contrôles passent. Sinon, l'ancien reste en ligne et GitHub signale l'échec.
- Un total de contres ou de matchs qui baisse bloque la publication.
- Si un seul contre ne peut pas être attribué avec certitude, la liste des victimes n'est pas modifiée.

## Limites connues

- Le script a été testé avec des réponses simulées d'après la documentation, pas avec la vraie API. Surveillez la première exécution, surtout le détail des contres (offre GOAT), dont le texte exact n'est pas documenté.
- La part des tirs pris à moins de 3 m vient des saisons précédentes, ou du poste pour les nouveaux joueurs.
- Minutes et tirs face à Wembanyama en 2026-27 (« Les Intouchables ») : relevé manuel `scripts/presences_2026-27.txt`, à compléter après chaque match puis à importer avec `python scripts/import_presences.py scripts/presences_2026-27.txt`. Un joueur sans détail d'entrées et de sorties est estimé au prorata et marqué « ≈ ».
- Le script est prévu pour la saison 2026-27. Le passage à 2027-28 demandera une petite adaptation du code (`meta.saison`, `meta.exclusions` et les champs `c2026` et `quarters2026`).

## Origine des données

- Le fichier fourni a été assemblé à la main à partir de Basketball-Reference, ESPN, StatMuse, Air Alamo et du play-by-play archivé par nba_data. Sports Reference demande de ne pas créer de site à partir de données aspirées chez eux : la première mise à jour remplace les effectifs et statistiques de la saison en cours par ceux de BALLDONTLIE.
- Les conditions de BALLDONTLIE autorisent le stockage et l'affichage public. Elles interdisent de partager la clé ou de laisser croire à un site officiel.
- Le site n'est affilié ni à la NBA ni aux Spurs. N'ajoutez pas de logo sans autorisation.

## Où se trouve quoi

- `public/data/wemby_data.json` : toutes les données, avec leur date dans `updatedAt`.
- `scripts/update-data.mjs` et `scripts/lib/` : mise à jour quotidienne automatique.
- `scripts/update_wemby_data.py` : détail des contres, vidéos, duels et courbes, depuis votre ordinateur. `scripts/timecodes.json` : moments relevés à la main.
- `app/api/next-game/route.ts` : prochain match, clé gardée côté serveur.
- `hooks/useNextSpursGame.ts` : lecture de cette route, avec repli sur le calendrier local.
- `lib/calculateBlockProbability.ts`, `lib/projectMinutes.ts` : moteur de probabilité.
- `components/site/` : affichage. `Site.tsx` est le cadre commun (données, barre du match, menu `Nav.tsx`, pied de page), `Home.tsx` l'accueil, un fichier par page (`lib/pages.ts` en donne la liste), `LiveShots.tsx` les tirs animés du terrain, `VideoDrawer.tsx` le tiroir vidéo, `About.tsx` la fenêtre « À propos et méthodologie », `Footer.tsx` le pied de page.
- `lib/stats.ts` : calculs communs. `lib/share.ts` : cartes à partager. `lib/court.ts` : terrain.
- `app/[lang]/` : pages de chaque langue. `lib/i18n.ts`, `components/site/i18n.tsx`, `LangSwitch.tsx` : traduction, formats et sélecteur.
- `app/globals.css` : couleurs, polices et styles de base (Tailwind CSS 4).
- `.github/workflows/` : vérifications et mise à jour quotidienne.

## Classement des mini-jeux

Actif seulement si ces quatre variables existent dans Vercel (sinon, les jeux marchent sans classement) :

1. **Base des scores** : installer [Upstash for Redis](https://vercel.com/marketplace/upstash/upstash-kv), région Francfort, et la relier au projet. Vercel ajoute `KV_REST_API_URL` et `KV_REST_API_TOKEN`.
2. **Connexion Google** : dans [Google Auth Platform](https://console.cloud.google.com/auth/clients), créer un client « Application Web » avec les adresses de retour `https://wembyblock.com/api/classement/google/retour` et `https://wembyblock-git-essai-jeu-josse-wemby.vercel.app/api/classement/google/retour`, puis ajouter `GOOGLE_CLIENT_ID` et `GOOGLE_CLIENT_SECRET` dans Vercel.
3. Pour l'ouvrir en ligne : `CLASSEMENT=1` en Production. Sans lui, il ne marche que sur les aperçus.
4. Redéployer.

Notes de référence, contrôles et comptes : `lib/classement.ts`. Les aperçus utilisent la même base que la version en ligne, avec des scores séparés. Page privée : `/admin-classement` (même mot de passe que `/admin-videos`). Avant l'ouverture : compléter le responsable et le contact dans `public/jeux/classement.html`, et mettre à jour les mentions légales (`messages/*.json`, `legal.data1`).
