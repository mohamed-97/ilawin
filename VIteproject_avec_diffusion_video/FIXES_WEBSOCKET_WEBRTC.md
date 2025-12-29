# Corrections WebSocket et WebRTC - Client Web

## Problèmes identifiés et corrigés

### 1. **Création de la Peer Connection**
- ❌ **Avant** : La peer connection était créée AVANT de recevoir l'offre WebRTC
- ✅ **Après** : La peer connection est créée APRÈS avoir reçu l'offre (comme le mobile)

### 2. **Transport Socket.IO**
- ❌ **Avant** : `transports: ['websocket', 'polling']`
- ✅ **Après** : `transports: ['websocket']` uniquement (comme le mobile)

### 3. **Format des données WebRTC**
- ❌ **Avant** : Utilisait `data.offer.type` et `data.offer.sdp`
- ✅ **Après** : Utilise `data['offer']['type']` et `data['offer']['sdp']` (comme le mobile)

### 4. **Événements Socket.IO manquants**
- ✅ Ajout de `participants_list` (le mobile écoute cet événement)
- ✅ Ajout de `draw_finished`
- ✅ Ajout de `draw_phase_changed`
- ✅ Ajout de `ball_drawn`

### 5. **Logging de débogage**
- ✅ Ajout de `socket.onAny()` pour logger tous les événements (comme le mobile)

### 6. **Gestion des erreurs**
- ✅ Ajout de `socket.on('error')` pour capturer les erreurs

## Changements principaux dans LiveDrawPage.tsx

### Connexion Socket.IO
```typescript
socketRef.current = io(`${SOCKET_URL}/live-draw`, { 
  transports: ['websocket'],  // Seulement websocket
  autoConnect: true,
}); 

// Log tous les événements
socketRef.current.onAny((event, ...args) => {
  console.log('EVENT RECEIVED:', event, 'DATA:', args);
});
```

### WebRTC - Création de la peer connection
```typescript
socketRef.current.on('webrtc_offer', async (data: any) => {
  // Créer la peer connection QUAND l'offre est reçue (pas avant)
  peerConnectionRef.current = createPeerConnection();
  
  // Utiliser le format du mobile
  const offer = new RTCSessionDescription({
    type: data['offer']['type'] || data['offer'].type,
    sdp: data['offer']['sdp'] || data['offer'].sdp,
  });
  // ...
});
```

### Événements participants
```typescript
// Écouter participants_list (comme le mobile)
socketRef.current.on('participants_list', (data) => {
  const participantList = data.participants || [];
  setPresentedParticipants(participantList);
  // ...
});
```

## Test

Pour tester :
1. Ouvrir la console du navigateur (F12)
2. Aller sur `/live-draw/:drawId`
3. Vérifier les logs :
   - `EVENT RECEIVED:` devrait apparaître pour tous les événements
   - `Connected to Socket.IO server` devrait apparaître
   - `Received WebRTC offer:` devrait apparaître quand l'admin démarre la diffusion

## Comparaison Mobile vs Web

| Aspect | Mobile (Flutter) | Web (React) - Avant | Web (React) - Après |
|--------|------------------|---------------------|---------------------|
| Transport | `['websocket']` | `['websocket', 'polling']` | `['websocket']` ✅ |
| Peer Connection | Créée après l'offre | Créée avant l'offre | Créée après l'offre ✅ |
| Format données | `data['offer']['sdp']` | `data.offer.sdp` | `data['offer']['sdp']` ✅ |
| Événements | `participants_list` | `participant_presentation` | `participants_list` ✅ |
| Logging | `socket.onAny()` | Pas de logging général | `socket.onAny()` ✅ |

