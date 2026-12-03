# MMM-HomelabStatus

Module [MagicMirror²](https://magicmirror.builders/) qui affiche l'état du homelab à partir d'une page de statut **Uptime Kuma**, en mode « par exception » :

| Situation | Affichage |
| --- | --- |
| Tout est en ligne | ✅ Homelab OK (gris, discret) |
| Une sonde en attente (nouvelle tentative en cours) | 🟠 Vérification en cours + nom de la sonde |
| Une ou plusieurs sondes hors ligne | 🔴 N service(s) en panne + liste |
| Kuma injoignable | ⚠ Supervision injoignable (orange) |

## Fonctionnement

- Le `node_helper` interroge l'API **publique** de la page de statut Kuma (aucune authentification) :
  - `GET /api/status-page/<slug>` → liste des sondes (`publicGroupList`)
  - `GET /api/status-page/heartbeat/<slug>` → derniers battements (`heartbeatList`)
- Les requêtes partent du serveur MagicMirror : pas de problème de CORS.
- Aucune dépendance npm : `fetch` natif de Node.js (**Node ≥ 18**).
- Statuts Kuma : `0` hors ligne, `1` en ligne, `2` en attente, `3` maintenance.

## Prérequis

- Uptime Kuma (testé en v2) avec une **page de statut publiée** contenant les sondes à afficher.
- Le MagicMirror doit joindre Kuma sur le réseau. Vérification depuis le miroir :

```bash
curl -s http://192.168.1.107:3001/api/status-page/dashboard | grep -o '"publicGroupList"'
```

## Installation

```bash
cd ~/MagicMirror/modules
gh repo clone g-fab/MMM-HomelabStatus      # ou : git clone https://github.com/g-fab/MMM-HomelabStatus.git
```

Ajouter dans le tableau `modules` de `~/MagicMirror/config/config.js` (attention à la virgule entre deux blocs) :

```js
{
  module: "MMM-HomelabStatus",
  position: "middle_center",
  config: {
    kumaUrl: "http://<ip-kuma>:3001",
    slug: "dashboard"
  }
},
```

Puis :

```bash
cd ~/MagicMirror && npm run config:check
pm2 restart mm
```
## Comportement

![No Alert](hmlb_status_ok.png)
![Alert check](hmlb_status_check.png)
![Service down](hmlb_status_no_ok.png)



## Options

| Option | Défaut | Description |
| --- | --- | --- |
| `kumaUrl` | `http://192.168.xxx.yyy:3001` | URL de l'instance Uptime Kuma |
| `slug` | `dashboard` | Slug de la page de statut |
| `updateInterval` | `60000` | Fréquence de rafraîchissement (ms) |
| `okText` | `Homelab OK` | Texte affiché quand tout va bien |
| `showPending` | `true` | Affiche les sondes en attente (orange) |
| `showMaintenance` | `false` | Affiche les sondes en maintenance |

## Dépannage

- **« Supervision injoignable »** : Kuma arrêté, VM `dashboard` (where Kuma is hosted) éteinte, ou mauvais `kumaUrl`/`slug`. Le message d'erreur exact est dans les logs :

  ```bash
  pm2 logs mm --lines 50 | grep -i HomelabStatus
  ```

- **Le miroir ne s'affiche plus après modification de `config.js`** : erreur de syntaxe (souvent une virgule manquante). Lancer `npm run config:check`.
- **Une sonde n'apparaît pas** : elle doit être ajoutée à la page de statut Kuma, pas seulement exister comme sonde.

## Désinstallation

Retirer le bloc de `config.js`, supprimer le dossier `modules/MMM-HomelabStatus`, puis `pm2 restart mm`.
