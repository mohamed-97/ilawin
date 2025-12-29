// Configuration des URLs de l'API
export const API_URL = 'https://ilawinn.onrender.com/api';
//export const API_URL = 'http://localhost/api';
export const SOCKET_URL = 'https://ilawinn.onrender.com';
//export const SOCKET_URL = 'http://localhost.com';

// Fonction utilitaire pour les requêtes API
export async function fetchApi(endpoint: string, options: RequestInit = {}) {
  const token = localStorage.getItem('token');
  
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    ...options.headers
  };
  
  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers
  });
  
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || `Erreur ${response.status}: ${response.statusText}`);
  }
  
  return response.json();
}