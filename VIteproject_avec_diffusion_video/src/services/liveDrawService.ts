// Service pour les tirages en direct
import axios from 'axios';

const API_URL = 'https://ilawinn.onrender.com/api';

export interface LiveDraw {
  id: number;
  name: string;
  status: string;
  start_time: string;
  end_time: string;
  prize_amount: number;
  currency: string;
  participants_count: number;
  draw_id: number; // ID du tirage original
  images?: string[];
  ticket_price?: number;
}

/**
 * Récupère la liste des tirages en direct auxquels l'utilisateur est abonné
 * @returns Promise avec la liste des tirages en direct
 */
export const getLiveDraws = async (): Promise<LiveDraw[]> => {
  try {
    const token = localStorage.getItem('access_token');
    if (!token) {
      console.warn('No authentication token found');
      return [];
    }

    try {
      const response = await axios.get(`${API_URL}/draws/live/subscribed`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        timeout: 10000 // Timeout après 10 secondes
      });
      
      // Pour le débogage - afficher les données reçues
      console.log('Live draws data received:', response.data);
      
      return Array.isArray(response.data) ? response.data : [];
    } catch (apiError) {
      // Gestion spécifique des erreurs d'API
      console.error('API Error fetching live draws:', apiError);
      
      // Utiliser des données de secours en cas d'erreur serveur
      return [];
    }
  } catch (error) {
    console.error('Error in getLiveDraws function:', error);
    return [];
  }
};

/**
 * Vérifie si un tirage est actuellement en direct
 * @returns Promise avec un booléen indiquant si un tirage est en direct
 */
export const checkLiveDrawActive = async (): Promise<boolean> => {
  try {
    const liveDraws = await getLiveDraws();
    return liveDraws.length > 0;
  } catch (error) {
    console.error('Error checking live draws:', error);
    return false;
  }
};

/**
 * Récupère les IDs des tirages originaux qui sont actuellement en direct
 * @returns Promise avec un tableau d'IDs des tirages originaux en direct
 */
export const getLiveDrawIds = async (): Promise<number[]> => {
  try {
    const liveDraws = await getLiveDraws();
    // Récupère les draw_id (ID du tirage original) et non l'ID du tirage en direct
    return liveDraws.map(draw => draw.draw_id).filter(id => id !== undefined);
  } catch (error) {
    console.error('Error getting live draw IDs:', error);
    return [];
  }
};

/**
 * Vérifie si un tirage spécifique est actuellement en direct
 * @param drawId ID du tirage original à vérifier
 * @returns Promise avec un booléen indiquant si le tirage est en direct
 */
export const isDrawLive = async (drawId: number): Promise<boolean> => {
  try {
    const liveDrawIds = await getLiveDrawIds();
    return liveDrawIds.includes(drawId);
  } catch (error) {
    console.error(`Error checking if draw ${drawId} is live:`, error);
    return false;
  }
};

/**
 * Récupère les informations complètes des tirages en direct
 * @returns Promise avec un objet mappant les IDs des tirages originaux aux tirages en direct
 */
export const getLiveDrawsMap = async (): Promise<Record<number, LiveDraw>> => {
  try {
    const liveDraws = await getLiveDraws();
    const drawsMap: Record<number, LiveDraw> = {};
    
    liveDraws.forEach(draw => {
      if (draw.draw_id) {
        drawsMap[draw.draw_id] = draw;
      }
    });
    
    return drawsMap;
  } catch (error) {
    console.error('Error creating live draws map:', error);
    return {};
  }
};