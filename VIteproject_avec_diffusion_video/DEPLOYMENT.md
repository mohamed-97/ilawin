# Guide de Déploiement Docker

Ce guide explique comment déployer l'application Vite avec Docker.

## Prérequis

- Docker installé sur votre machine
- Docker Compose (optionnel, pour utiliser docker-compose.yml)

## Construction de l'image

### Méthode 1: Docker build simple

```bash
cd VIteproject_avec_diffusion_video
docker build -t vite-frontend:latest .
```

### Méthode 2: Avec docker-compose

```bash
cd VIteproject_avec_diffusion_video
docker-compose build
```

## Exécution du conteneur

### Méthode 1: Docker run

```bash
docker run -d -p 3000:80 --name vite-frontend vite-frontend:latest
```

L'application sera accessible sur `http://localhost:3000`

### Méthode 2: Avec docker-compose

```bash
docker-compose up -d
```

L'application sera accessible sur `http://localhost:3000`

## Configuration

### Variables d'environnement

Si vous devez changer les URLs de l'API, vous pouvez :

1. Modifier directement `src/services/api.ts` avant de construire l'image
2. Ou utiliser des variables d'environnement avec un script de build personnalisé

### Configuration Nginx

Le fichier `nginx.conf` est configuré pour :
- Servir les fichiers statiques de l'application
- Gérer le routing côté client (React Router)
- Proxifier les requêtes WebSocket vers le backend (si nécessaire)
- Proxifier les requêtes API vers le backend (si nécessaire)

**Note**: Les configurations de proxy dans `nginx.conf` sont commentées par défaut car l'API est déjà accessible publiquement. Si vous voulez utiliser le proxy, décommentez les sections correspondantes et ajustez l'URL du backend.

## Production

### Build optimisé

Le Dockerfile utilise un build multi-stage pour :
- Réduire la taille de l'image finale
- Optimiser les performances
- Sécuriser l'application

### Optimisations incluses

- Compression Gzip activée
- Cache des assets statiques (1 an)
- Headers de sécurité
- Support du routing côté client

## Dépannage

### Vérifier que le conteneur fonctionne

```bash
docker ps
docker logs vite-frontend
```

### Accéder au conteneur

```bash
docker exec -it vite-frontend sh
```

### Reconstruire l'image

```bash
docker-compose build --no-cache
docker-compose up -d
```

## Déploiement sur un serveur distant

### 1. Construire et tagger l'image

```bash
docker build -t votre-registry/vite-frontend:latest .
```

### 2. Pousser vers un registry

```bash
docker push votre-registry/vite-frontend:latest
```

### 3. Sur le serveur, pull et run

```bash
docker pull votre-registry/vite-frontend:latest
docker run -d -p 80:80 --name vite-frontend votre-registry/vite-frontend:latest
```

## Notes importantes

- L'application utilise des URLs d'API en dur dans `src/services/api.ts`
- Assurez-vous que le backend est accessible depuis le navigateur du client
- Pour le WebSocket, l'URL doit être accessible publiquement (pas via proxy localhost)
- Le port par défaut est 80 dans le conteneur, mappé sur 3000 en local

