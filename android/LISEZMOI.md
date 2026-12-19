# Super CP pour Android (APK)

L'APK est une « enveloppe » Android (Trusted Web Activity, outil Bubblewrap de
Google) autour du site https://babas50.github.io/supercp/. Elle ouvre l'appli
dans Chrome, en plein écran, avec sa propre icône.

**Conséquence importante : l'APK n'a pas besoin d'être refait quand l'appli
change.** Chaque fusion sur `main` met à jour le site, et donc l'appli Android.
On ne refait un APK que si l'on change le nom, l'icône ou les couleurs
(fichier `twa-manifest.json` de ce dossier).

Conditions sur la tablette : Android 7 ou plus récent, et Chrome installé
(il l'est presque toujours). Il faut Internet au premier lancement ; ensuite
l'appli fonctionne hors connexion comme le site.

## Télécharger et installer l'APK

1. Sur la tablette, ouvrir dans Chrome :
   **https://github.com/Babas50/supercp/releases/latest/download/super-cp.apk**
2. Ouvrir le fichier téléchargé (notification « Téléchargement terminé »).
3. Android demande d'autoriser Chrome à « installer des applis inconnues » :
   accepter (Paramètres → Autoriser cette source), puis revenir et toucher
   « Installer ».
4. Si Play Protect affiche « Appli non vérifiée », toucher « Plus de détails »
   puis « Installer quand même ». C'est normal pour une appli qui ne vient pas
   du Play Store.

Les progrès et réglages sont ceux du site dans Chrome : rien n'est perdu si
l'on désinstalle puis réinstalle l'APK.

## Fabriquer un nouvel APK

Onglet **Actions** du dépôt → **APK Android** → **Run workflow** (branche
`main`). Après 5 à 10 minutes, le nouvel APK est publié au lien ci-dessus.
Il s'installe par-dessus l'ancien.

## La clé de signature

Android exige que chaque APK soit signé, et que les mises à jour soient signées
avec **la même clé** que l'appli déjà installée. Sans cette clé, impossible de
mettre à jour : il faudrait désinstaller puis réinstaller.

- La clé est rangée dans deux **secrets GitHub** du dépôt (Settings → Secrets
  and variables → Actions) :
  - `ANDROID_KEYSTORE_BASE64` : le fichier de clé converti en texte ;
  - `ANDROID_KEYSTORE_PASSWORD` : son mot de passe.
- Les secrets sont chiffrés : une fois enregistrés, personne ne peut les
  relire, seuls les workflows du dépôt les utilisent.
- La clé n'est **jamais** dans le dépôt (le `.gitignore` refuse `*.keystore`).
- **Garder une copie de secours** du fichier de clé et de son mot de passe
  hors de GitHub (clé USB, gestionnaire de mots de passe). Si les secrets
  sont effacés, on les recrée à partir de cette copie.

Sans les secrets, le workflow refuse de publier depuis `main`. Sur une autre
branche, il fabrique un APK d'**essai** signé avec une clé jetable (artefact
nommé `super-cp-apk-ESSAI`), pour vérifier que la fabrication marche.

## Enlever la barre d'adresse (facultatif)

Pour qu'Android affiche l'appli sans barre d'adresse, le site doit prouver que
l'APK lui appartient, avec un fichier `assetlinks.json` placé à la **racine**
du domaine : `https://babas50.github.io/.well-known/assetlinks.json`.
Le dépôt `supercp` ne publie que sous `/supercp/` : il faut donc un second
dépôt public nommé `babas50.github.io`, contenant :

- `.nojekyll` (fichier vide, sinon GitHub ignore le dossier `.well-known`) ;
- `.well-known/assetlinks.json` (contenu ci-dessous, avec l'empreinte SHA-256
  affichée dans le journal du workflow et dans les notes de la Release).

```json
[{
  "relation": ["delegate_permission/common.handle_all_urls"],
  "target": {
    "namespace": "android_app",
    "package_name": "io.github.babas50.supercp",
    "sha256_cert_fingerprints": ["EMPREINTE_SHA256"]
  }
}]
```

Sans ce fichier, l'appli fonctionne quand même, avec une fine barre d'adresse
en haut de l'écran.
