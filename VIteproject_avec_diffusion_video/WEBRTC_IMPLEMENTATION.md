# Implémentation WebRTC pour la Diffusion Vidéo en Direct

## 📋 Résumé

L'interface client web (Viteproject) a été mise à jour pour recevoir et afficher la diffusion vidéo en direct via WebRTC, similaire à l'implémentation mobile Flutter.

## ✅ Fonctionnalités Implémentées

### 1. **Gestion WebRTC**
- Création automatique d'une connexion peer-to-peer (RTCPeerConnection)
- Configuration avec serveur STUN (Google)
- Gestion des événements WebRTC (offer, answer, ICE candidates)

### 2. **Intégration Socket.IO**
- Réception des offres WebRTC via l'événement `webrtc_offer`
- Envoi des réponses WebRTC via l'événement `webrtc_answer`
- Échange des candidats ICE via `webrtc_ice_candidate`

### 3. **Interface Utilisateur**
- Affichage vidéo avec élément `<video>` HTML5
- Indicateur de statut de connexion WebRTC (connecté, connexion, déconnecté)
- Message d'attente lorsque la vidéo n'est pas disponible
- Design responsive et moderne

### 4. **Gestion d'Erreurs**
- Gestion des erreurs de connexion WebRTC
- Gestion des erreurs Socket.IO
- Reconnexion automatique de la peer connection si nécessaire
- Logs détaillés pour le débogage

## 🔧 Architecture Technique

### Flux de Connexion WebRTC

```
1. Client Web se connecte à Socket.IO
   ↓
2. Client rejoint la room du tirage (draw_id)
   ↓
3. Admin envoie une offre WebRTC (webrtc_offer)
   ↓
4. Client reçoit l'offre et crée une réponse (webrtc_answer)
   ↓
5. Échange des candidats ICE (webrtc_ice_candidate)
   ↓
6. Connexion P2P établie → Vidéo affichée
```

### Composants Principaux

#### `LiveDrawPage.tsx`
- **État WebRTC** : `hasVideoStream`, `webrtcConnectionState`
- **Références** : `videoRef`, `peerConnectionRef`
- **Fonction** : `createPeerConnection()` - Crée et configure la connexion WebRTC

### Événements Socket.IO Gérés

1. **`webrtc_offer`** : Reçoit l'offre SDP de l'admin
2. **`webrtc_answer`** : Envoie la réponse SDP au serveur
3. **`webrtc_ice_candidate`** : Échange les candidats ICE pour la connexion P2P

## 📱 Comparaison avec l'App Mobile

| Fonctionnalité | Mobile (Flutter) | Web (React/TypeScript) |
|----------------|------------------|------------------------|
| WebRTC | ✅ flutter_webrtc | ✅ Native WebRTC API |
| Socket.IO | ✅ socket_io_client | ✅ socket.io-client |
| Affichage vidéo | ✅ RTCVideoView | ✅ HTML5 `<video>` |
| Gestion ICE | ✅ Automatique | ✅ Automatique |
| Reconnexion | ✅ Gérée | ✅ Gérée |

## 🎯 Utilisation

### Pour l'Utilisateur

1. Accéder à la page `/live-draw/:drawId`
2. La connexion WebRTC s'établit automatiquement
3. La vidéo apparaît dès qu'elle est disponible
4. L'indicateur de statut montre l'état de la connexion

### Pour le Développeur

#### Débogage
- Les logs WebRTC sont visibles dans la console du navigateur
- États de connexion : `connecting`, `connected`, `disconnected`, `failed`
- Messages d'erreur détaillés en cas de problème

#### Configuration
- Serveur STUN : `stun:stun.l.google.com:19302`
- URL Socket.IO : `https://ilawinn.onrender.com/live-draw`
- Transport : WebSocket avec fallback polling

## 🔄 Améliorations Futures Possibles

1. **TURN Server** : Ajouter un serveur TURN pour les connexions derrière NAT strict
2. **Qualité Adaptative** : Ajuster la qualité vidéo selon la bande passante
3. **Reconnexion Automatique** : Implémenter une reconnexion automatique en cas de déconnexion
4. **Contrôles Vidéo** : Ajouter des contrôles (play/pause, volume, plein écran)
5. **Indicateur de Latence** : Afficher la latence de la connexion

## 📝 Notes Techniques

- **WebRTC natif** : Utilise l'API WebRTC native du navigateur (pas de dépendance externe)
- **TypeScript** : Code typé pour une meilleure maintenabilité
- **React Hooks** : Utilisation de `useRef` et `useEffect` pour la gestion du cycle de vie
- **Cleanup** : Nettoyage approprié des connexions lors du démontage du composant

## 🐛 Problèmes Connus

1. **NAT/Firewall** : Certains réseaux peuvent bloquer les connexions P2P (nécessite TURN)
2. **Navigateurs** : Support WebRTC variable selon les navigateurs (Chrome, Firefox, Safari)
3. **HTTPS** : WebRTC nécessite HTTPS en production (ou localhost en développement)

## 📚 Ressources

- [WebRTC API Documentation](https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API)
- [Socket.IO Documentation](https://socket.io/docs/v4/)
- [Backend WebRTC Events](../app/routes/live_draw_socket_events.py)

