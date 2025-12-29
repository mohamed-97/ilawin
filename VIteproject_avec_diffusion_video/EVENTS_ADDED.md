# Événements Socket.IO Ajoutés

## Événements Ajoutés selon la Documentation

### 1. `phase_change` ✅
- **Documentation** : Événement principal pour les changements de phase
- **Phases supportées** :
  - `connecting` : Connexion en cours
  - `drawing` : Tirage des numéros
  - `announcingWinners` : Annonce des gagnants
  - `complete` : Tirage terminé

### 2. `number_drawn` ✅
- **Documentation** : Événement quand un numéro est tiré
- **Données** : `{ number, drawn_numbers }`

### 3. `user_joined` ✅
- **Backend** : Émis quand un nouvel utilisateur rejoint la room
- **Usage** : Pour mettre à jour le compteur de viewers

### 4. `request_participants` ✅
- **Action** : Le client peut demander la liste des participants
- **Émis** : Automatiquement après la connexion

## Événements Améliorés

### `status_update`
- ✅ Logging amélioré
- ✅ Gestion de `total_participants`, `total_tickets`, `prize_pool`

### `winner_announced`
- ✅ Support du format documentation : `data.winner`
- ✅ Support du format mobile : `data.new_winner` (compatibilité)
- ✅ Gestion des différents formats de données

### `participants_list`
- ✅ Déjà présent, vérifié et fonctionnel

## Événements de Compatibilité (Fallback)

Ces événements sont gardés pour compatibilité avec l'app mobile :
- `draw_finished`
- `draw_phase_changed`
- `ball_drawn`

## Logging

Tous les événements sont maintenant loggés avec :
```javascript
socketRef.current.onAny((event, ...args) => {
  console.log('EVENT RECEIVED:', event, 'DATA:', args);
});
```

Cela permet de voir TOUS les événements reçus dans la console.

## Test

Pour vérifier que tous les événements sont bien reçus :

1. Ouvrir la console du navigateur (F12)
2. Aller sur `/live-draw/:drawId`
3. Vérifier les logs :
   - `EVENT RECEIVED:` devrait apparaître pour chaque événement
   - Les événements spécifiques devraient aussi être loggés individuellement

## Événements Attendus

Selon la documentation, voici les événements que vous devriez recevoir :

1. **Connexion** :
   - `connect` ✅
   - `status` ✅
   - `viewer_count_update` ✅

2. **Démarrage du tirage** :
   - `status_update` ✅
   - `phase_change` (phase: 'connecting') ✅
   - `participants_list` ✅

3. **Tirage des numéros** :
   - `phase_change` (phase: 'drawing') ✅
   - `number_drawn` ✅

4. **Annonce des gagnants** :
   - `phase_change` (phase: 'announcingWinners') ✅
   - `winner_announced` ✅

5. **Fin du tirage** :
   - `phase_change` (phase: 'complete') ✅
   - `draw_complete` ✅

6. **WebRTC** :
   - `webrtc_offer` ✅
   - `webrtc_answer` ✅
   - `webrtc_ice_candidate` ✅

