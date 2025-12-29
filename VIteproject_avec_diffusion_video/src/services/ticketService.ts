// @ts-ignore
import axios from 'axios';

export interface Ticket {
  id: string;
  name: string;
  numbers: string;
  date: string;
  purchase_date: string;
  active: boolean;
  draw_id: number;
}

export interface Pagination {
  total: number;
  pages: number;
  page: number;
  per_page: number;
}

export interface TicketsResponse {
  tickets: Ticket[];
  pagination: Pagination;
}

export interface BuyTicketPayload {
  draw_id: number;
  selected_numbers: string;
}

export interface BuyTicketResponse {
  id: number;
  username: string;
  draw_name: string;
  selected_numbers: string;
  purchase_date: string;
}

const API_URL = 'https://ilawinn.onrender.com'; // Using the direct URL from your example

export const fetchTickets = async (page = 1): Promise<TicketsResponse> => {
  try {
    const token = localStorage.getItem('access_token');
    
    // Inverser la page pour que les tickets récents soient sur la première page
    const totalPagesCache = localStorage.getItem('total_pages');
    let invertedPage = page;
    
    if (totalPagesCache) {
      const totalPages = parseInt(totalPagesCache);
      invertedPage = totalPages - page + 1;
    }

    const response = await axios.get(`${API_URL}/api/ticketsByPerson`, {
      params: { 
        page: invertedPage,
        sort_by: 'purchase_date',
        sort_order: 'desc'
      },
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      }
    });

    // Map API response to your Ticket interface
    const items = response.data.items || [];
    
    // Trier les items par date d'achat (plus récent en premier) avant de les mapper
    const sortedItems = [...items].sort((a: any, b: any) => {
      return new Date(b.purchase_date).getTime() - new Date(a.purchase_date).getTime();
    });
    
    const tickets = sortedItems.map((item: any) => ({
      id: item.id.toString(),
      name: item.draw_name,
      numbers: item.selected_numbers,
      date: new Date(item.purchase_date).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' }),
      purchase_date: item.purchase_date,
      active: new Date(item.purchase_date) >= new Date(), // example logic: future draws active
      draw_id: item.draw_id
    }));

    // Store total pages in localStorage for pagination inversion
    const pagination = response.data.pagination || {
      total: 0,
      pages: 0,
      page: 1,
      per_page: 10
    };
    
    localStorage.setItem('total_pages', pagination.pages.toString());
    
    return {
      tickets,
      pagination
    };
  } catch (error) {
    console.error('Error fetching tickets:', error);
    throw error;
  }
};

export const buyTicket = async (payload: BuyTicketPayload): Promise<BuyTicketResponse> => {
  try {
    const token = localStorage.getItem('access_token');
    
    const response = await axios.post(`${API_URL}/api/tickets`, payload, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      }
    });
    
    return response.data;
  } catch (error) {
    console.error('Error buying ticket:', error);
    throw error;
  }
};
