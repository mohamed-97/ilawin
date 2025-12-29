// Function to retrieve the access token
export const getToken = () => localStorage.getItem('access_token');

export interface Draw {
  id: number;
  name: string;
  draw_date: string;
  status: string;
  winning_numbers: string | null;
  number_of_winners: number;
  images: string[];
  ticket_price: number;
  description: string;
  participants_limit: number;
}

export interface DrawsResponse {
  items: Draw[];
  pagination: {
    total: number;
    pages: number;
    page: number;
    per_page: number;
  };
}

export const fetchDrawsInProgress = async (page = 1, perPage = 10): Promise<DrawsResponse> => {
  const token = getToken();
  
  try {
    if (!token) {
      throw new Error('No authentication token found');
    }
    
    const response = await fetch(
      `https://ilawinn.onrender.com/api/draws/in-progress?page=${page}&per_page=${perPage}`,
      {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      }
    );

    if (!response.ok) {
      throw new Error(`Error fetching draws: ${response.status}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Failed to fetch draws:', error);
    throw error;
  }
};

export const getUpcomingDraws = async (page = 1, perPage = 10): Promise<Draw[]> => {
  const response = await fetchDrawsInProgress(page, perPage);
  // Ne pas filtrer par status pour afficher tous les tirages, y compris ceux en direct
  return response.items;
};

export const getDrawById = async (id: string): Promise<Draw> => {
  try {
    const token = getToken();
    if (!token) {
      throw new Error('No authentication token found');
    }

    const response = await fetch(`https://ilawinn.onrender.com/api/draws/${id}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      }
    });

    if (!response.ok) {
      throw new Error(`Error fetching draw: ${response.status} - ${response.statusText}`);
    }

    const data = await response.json();
    console.log('API Response for draw:', data);
    
    // Handle both possible response formats
    if (data.draw) {
      return data.draw;
    } else if (data.id) {
      return data;
    } else {
      throw new Error('Invalid response format from API');
    }
  } catch (error) {
    console.error(`Error fetching draw with id ${id}:`, error);
    throw error;
  }
};

export interface ReplayDraw {
  id: number;
  name: string;
  draw_date: string;
  status: string;
  winning_numbers: string;
  winners?: any[];
  participants?: any[];
  // Ajout de champs potentiellement présents dans la nouvelle API
  draw_id?: number;
  result_date?: string;
}

export interface ResultsResponse {
  items: ReplayDraw[];
  pagination: {
    total: number;
    pages: number;
    page: number;
    per_page: number;
  };
}

export const getDrawReplays = async (page = 1): Promise<ReplayDraw[]> => {
  try {
    const token = getToken();
    if (!token) {
      throw new Error('No authentication token found');
    }

    const response = await fetch(`https://ilawinn.onrender.com/api/results?page=${page}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      }
    });

    if (!response.ok) {
      throw new Error(`Error fetching results: ${response.status} - ${response.statusText}`);
    }

    const data = await response.json();
    console.log('API Response for results:', data);
    
    // S'assurer de retourner les items du tableau
    if (data.items && Array.isArray(data.items)) {
      return data.items;
    } else if (Array.isArray(data)) {
      return data;
    } else {
      console.warn('Unexpected API response format:', data);
      return [];
    }
  } catch (error) {
    console.error('Error fetching results:', error);
    throw error;
  }
};