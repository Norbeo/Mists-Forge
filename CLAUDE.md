# Crucible — notes pour reprendre le projet

Toujours répondre en **français**. Pas de Unity tant que le jeu n'est pas finalisé. Jeu séparé de « Couronne de Cendres » (dépôt Ash-Crown).

## Le jeu (refonte complète, minimaliste)
Un forgeron et un compagnon descendent une mine maudite sans fond, étage par étage.
- Chaque étage est une grille 5×7 jouée en portrait, à une main. À son tour : **1 déplacement + 1 frappe**, en touchant la grille.
- Les monstres de mêlée frappent au contact (zone de menace rouge pâle) ; les tirs, explosions et gardiens annoncent leurs cases (rouge vif).
- Filons de minerai (fer, argent, âme) à frapper pendant le combat : ils s'effondrent quand l'étage est nettoyé.
- Gardien tous les 5 étages (rune offerte, choix remonter / continuer), campement avec 1 faveur sur 3.
- À la forge : 7 armes aux frappes différentes, 3 paliers de métal, armures visibles sur le forgeron, mini-jeu de 3 coups de marteau (qualité), runes, améliorations en braises.
- Mort : on perd une partie du minerai de la descente.
- Personnalisation du forgeron (`S.look`) : carrure, peau, coiffure, cheveux, barbe, cicatrice, tenue, cape, finition du métal, casque, nom et blason (champ + meuble). Ouverte au premier lancement, puis via le blason en haut ou en touchant le forgeron.

- Entre les étages : événements (marchand fantôme, autel maudit, mineur coincé, source claire), payés avec le minerai de la descente.
- Gardiens à phases (à mi-vie) : le dragon s'envole (pluie de feu, piqué), le ver brise le sol (gouffres : un monstre poussé dedans tombe), le Contremaître et la Reine rallient des renforts.
- Codex : bestiaire (`S.bestiary`), collection d'armes, succès à réclamer en braises (`S.ach`, `achList()`).
- Défi du jour : graine du jour (`dailySeed`), même mine et même équipement imposé (`dailyLoadout`), score, braises une fois par jour, partage. L'équipement normal est mis de côté dans `S.dailyBak`.
- Contrôles : appui court = action ; appui long ou clic droit = fiche (monstre : PV, prochaine action) ; sur téléphone, vue rapprochée (bouton loupe) qui cadre forgeron + monstres, on peut faire glisser.
- Décors : un mur/filon devient transparent sous la souris, et à moitié s'il cache une unité ou un piège ; le clic va en priorité à la case jouable derrière.
- Sons : un son par arme (`w_<arme>`) et par compagnon (`p_<compagnon>`), une musique + ambiance par profondeur (`b0`…`b4`).

## Style graphique
Pixel art sombre **dessiné par le code** (rien de Couronne de Cendres) : petits sprites en pixels, contour auto, agrandis d'un facteur entier sans lissage.
- La mine en **losanges isométriques** (case 32×16, blocs en relief, tri par profondeur), 5 ambiances selon la profondeur.
- Police Cinzel (titres, boutons, nombres dans le canevas via PIXFONT), Alegreya (textes) — Pixelify retirée le 8 déc.
- Canva : un fond de forge peint a été généré (compte de l'utilisateur), mais les crédits de génération étaient épuisés. L'utilisateur dira quand reprendre avec Canva (style peint, forgerons au choix en 4 armures, tuiles iso peintes). L'export PNG Canva se télécharge bien depuis export-download.canva.com.

## Structure
- Racine = jeu publié (GitHub Pages) : https://norbeo.github.io/Crucible/
- `source/src/` : 00 util · 01 données · 02 règles (testables sous node) · 10–13 pixel art (moteur, forgeron, monstres, monde iso) · 20–21 son et icônes · 30 interface/forge · 31 mine · 39 démarrage.
- `source/build.sh` → `index.html` (aperçu) et `dist/` (à copier à la racine pour publier).
- `source/test/sim.js` : bots (`node test/sim.js 10 25 3`) — erreurs, équilibrage, record moyen. `source/test/rules.js` : points de règles précis (`node test/rules.js`).
- Sauvegarde : localStorage `crucible-v1` (l'ancienne clé est reprise une fois au chargement, `SAVE_KEY_OLD`).

## Commits
Auteur `Norbeo`, terminer par : Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

## Art Canva (déc. 2026) — leçons
- Document d'export : DAHY2f_BlCc (une page 1920×1080 par planche, export png pro 3840) ; ids et fichiers dans source/art/canva.json ; découpe source/art/tools/split.py puis cut.py (ISNet, ash-crown/source/art/pipeline).
- Forgeron : planches de poses repos / marteau levé / frappe par armure — les 4 faites et intégrées (7 déc., publié). `source/art/tools/mkgame.py` → `source/assets/smith_<armure>_<rest|up|hit>.webp`, `anvil`, `bg_forge` + `source/art/paint.json` (taille, pieds ax/ay, tête du marteau hx/hy) injecté par build.sh en `window.PAINT_META`. Code : `src/14_paint.js` (`paintImg`, `drawPaint`, `smithPaint`), forge peinte dans `drawForgeScene` (repli pixel `drawForgeScenePix`), mine dans `drawUnit`. Personnalisation : seuls nom et blason restent quand le forgeron est peint.
- Colorations testées (aperçu, non intégrées) : /home/claude/work/recolor.py (`zones3` cheveux/cuir/métal + `ramp`/`tint`) — REFUSÉES par l'utilisateur (« ça va pas du tout ») : ne pas recolorer les images peintes. Pose « touché » abandonnée : le coup reçu est rendu par le code (flash, recul, secousse).
- MARCHE : Canva dessine toujours le même pas, même avec les jambes décrites et sans référence de pose (3 essais ratés, crédits gâchés). Ne plus relancer de planche de marche ; le pas sera fait dans le code (alterner une foulée et le repos + rebond) jusqu'à nouvel ordre de l'utilisateur.
- Ne pas dépenser un crédit pour retenter une même erreur : proposer d'abord une solution sans crédit.

- Monstres peints (planche 3 monstres × repos/attaque, réf. MAHdABKkgbg pour le style) : rat, squelette, chauve-souris, goule, archer d’os, spore, araignée, spectre, cultiste faits (planches 1–3), golem (planche 4) ; `MONS` dans mkgame.py → `mon_<art>_<rest|atk>` (wh = hauteur dans la mine) ; dessin dans `drawUnit`. Personnalisation du forgeron retirée (bouton blason et écran d'ouverture).
- Compagnons peints : loup, corbeau, chouette (planche 4, page 13, media MAHdEuHt_0o), chat, salamandre, drakonnet (planche 5, page 14, MAHdEi6c2bg ; halo gris des flammes atténué) → `pet_<id>_<rest|atk>` (liste dans mkgame.py) ; dessin dans `drawUnit` (même branche que les monstres) et fiches `paintMarks` (pet/foe). Gardiens peints (une planche chacun : repos / arme levée = `_up` quand il annonce ses cases / frappe = `_atk`, liste dans mkgame.py, `paintBase(u)` dans 31_mine) : Contremaître (`chevalier_os`, page 15, MAHdFlA-qdg). Cases iso peintes (8 déc.) : planche de 8 textures vues de dessus (page 16, MAHdGL3jg1k → art/cut/tx_*.png) projetées en losanges par `art/tools/mktiles.py` (lancé par mkgame) → `assets/tiles_<ambiance>.webp` (16 cellules : 4 sols tournés, gravats, lave, piège off/on, escalier, gouffre, 3 murs, filons fer/argent/âme recolorés depuis les cristaux) ; étalonnage léger par ambiance ; `drawTilePaint` dans 14_paint, repli pixel. Fond de grotte peint (page 17, carrée, MAHdGBpaXY0 → art/raw/bg_grotte.jpg → `assets/cave_<ambiance>.webp` par mktiles, braises non étalonnées ; dessiné au début de drawMine, parois gardées visibles en portrait). Forge : aperçu proposé (forgeron derrière l'enclume, entre feu et enclume, enclume du décor détourée par-dessus = /tmp/claude-0/canva/cut/anvil_bg.png à (239,776) dans bg_forge, coupée au-dessus de y 816 pour laisser voir le marteau) — VALIDÉ et en jeu (8 déc.) : `bg_forge_front` (enclume entière devant), meta bg_forge `hit` [540,744] / `smith` 1.1, seule la tête du marteau repasse devant pendant la frappe ; braises du feu derrière le forgeron (`f.fire`), étincelles devant. Reine (`reine`, refaite page 19, MAHdGZSF_Fc : 8 pattes d'araignée dans les 3 poses — la 1re version, page 18, se tenait debout sur 2 jambes, refusée ; la pose levée (2 pattes levées du même côté, puis 9 pattes après retouche) est REFUSÉE et retirée : `NO_POSE` dans mkgame.py ; un gardien sans `_up` se cabre dans le code (bascule du corps) pendant qu'il annonce ses cases). Ver (`ver`, page 20, MAHdWVr5R3U ; enfoui = bas de l'illustration de repos, les gravats, qui tremble). Araignées : exiger 8 pattes et des pattes levées symétriques (1 ou 2 de chaque côté). Écran de chargement `paintGate` (14_paint) : le jeu attend les illustrations, plus de pixels entrevus. Sons enregistrés : `audio/gen_impacts.py` (Kenney Impact Sounds CC0, miroir GitHub series-ai/jam-ready-assets) → `sfx/<clé>_<n>.mp3`, `window.SFX_LIST` injecté par build.sh, `recPlay` dans 20_audio (repli synthèse) : enclume `forge`, armes `w_*`, `hit`, `heavy`, `crit`, `mine`, `step`, `door`, `fall`. Icône du jeu peinte (10 déc., page 21, MAHdXXEAKXA → source/art/raw/icone.png → pwa/icon-512/192, apple-touch-icon, favicon-64, icon-maskable-512 réduite à 86 % ; liens en ?v=2). Dragon (`dragon`, page 22, MAHdXuJL1Zo ; ailes ouvertes `_up` aussi pendant le vol de la phase 2). Les 4 gardiens sont peints. ARMES : planche refusée 2 fois par le filtre de sécurité de Canva (CLIENT_UNSAFE_INPUT, 10 déc.) ; l'utilisateur a choisi de garder les armes en pixels pour l'instant — ne pas relancer sans son accord (pistes : outils accrochés au mur, ou une seule arme sans référence). Reste : titre, icônes d'interface, repères au sol.

## Point au 10 déc. 2026 (soir) — état de la refonte peinte
- Tout est peint sauf 6 armes : forgeron (4 armures), 10 monstres, 6 compagnons, 4 gardiens (Contremaître, Reine page 19 sans pose levée, Ver, Dragon), cases iso + fond de grotte, forge portrait + paysage (`bg_forge_l`, page 25), écran-titre portrait + paysage (`bg_title_l`, page 26), icône du jeu (page 21), icônes d'interface (`ui_icons`, page 24).
- ARMES : la planche de 7 armes a été refusée 2 fois par le filtre Canva ; UNE arme seule, décrite comme « outil d'artisan », passe (marteau, page 27, MAHdXteuUnI → art/cut/w_marteau.png → `wpn_marteau`, mkgame lit tous les art/cut/w_<art>.png). Faire les 6 autres de la même façon, une par Go (lance, hache, arbalete, faux, fleau, espadon = art de WEAPONS).
- Pixels retirés de l'affichage : unités, cases, grotte, forge, vignettes (plus de repli) ; repères au sol en trait lisse (`diaVec` dans 14_paint). Restent en pixels : les 6 armes non peintes (codex) et le code pixel lui-même (fichiers 10–13, non appelé sauf armes).
- Fenêtres restylées (cadre fer/laiton `.orn`, ✕ `.x`) ; paysage téléphone : `body.side` (boutons à droite).
- Sons : enclume enregistrée (`forge`) jouée à chaque frappe de la forge animée et du mini-jeu.
- 11 déc. : lance peinte (page 28, MAHdXyYJN10). Restent 5 armes : hache, arbalete, faux, fleau, espadon. Hache peinte (page 29, MAHdX290o7k) , arbalète peinte (page 30, MAHdayOXZj0, « antique hunting crossbow, museum artifact », passe le filtre) , faux peinte (page 31, MAHdbI2WdYo, « antique harvester's scythe, farming tool »), fléau peint (page 32, MAHdb3m6t78, « antique grain-threshing flail »), lame runique peinte (page 33, MAHdcJKQO3A, « antique ceremonial longsword, museum artifact ») : LES 7 ARMES SONT PEINTES, tout le jeu est peint. Jauges de PV forgées (cadre + liseré laiton + crans + trace blanche du dégât, `v.hpShow`), respiration/balancement des monstres et du forgeron au repos, fondu noir à braises entre écrans (`fadeVeil`, `#veil`), mort de gardien (secousse, vagues de cendres, « Gardien vaincu », effacement lent en gris), arme peinte dans la liste de la forge (`.wpnc`). Musique enregistrée : Kenney « Music Loops » (CC0, LFS via media.githubusercontent.com) assombries → `music/forge|mine_a|mine_b|mine_c.mp3` (`TRACK_OF`, `trackPlay` dans 20_audio ; la nappe synthétique se tait, l'ambiance reste).

## 24 déc. 2026 — passe de finition
- `run.stage` (gate / event / camp) garde dans la sauvegarde ce qui attend entre deux étages ; `showStage()` l'affiche, `resumeRun()` le retrouve. L'étage suivant est déjà généré à ce moment : toute faveur ou soin passe par `takeBoon` / `setRunHp` / `campHeal`, qui mettent aussi le plateau à jour.
- `phase = "dead"` aussi pendant le tour du joueur (`heroFell`). Gardien repoussé ou étourdi : `st.brace`, il résiste au tour suivant.
- `dangerMap` : PV risqués par case, affichés en rouge sur les cases accessibles ; point doré = case sûre.
- Barre de vie chiffrée (`.life`) à la place des cœurs, menu pause (`mPause` : équipement, faveurs, options, abandon), choix du départ avec l'ascenseur (`startDepths`), clavier (Espace, P, Échap).
- `GAME_URL` suit l'adresse réelle du site : le dépôt s'appelle encore Mists-Forge, le lien /Crucible/ ne marchera qu'une fois le dépôt renommé.
