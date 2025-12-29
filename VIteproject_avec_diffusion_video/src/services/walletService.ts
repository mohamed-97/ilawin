// Wallet service for handling wallet-related API calls
import axios from 'axios';

const API_URL = 'https://ilawinn.onrender.com/api';

// Types
export interface Transaction {
  id: number;
  amount: number;
  type: string;
  description: string;
  timestamp: string;
}

export interface Pagination {
  total: number;
  pages: number;
  page: number;
  per_page: number;
}

export interface WalletResponse {
  balance: number;
  transactions: Transaction[];
  pagination: Pagination;
}

export interface PaymentMethod {
  id: string;
  type: string;
  brand: string;
  last4: string;
  exp_month: number;
  exp_year: number;
  card?: {
    brand: string;
    last4: string;
    exp_month: number;
    exp_year: number;
  };
}

// Get wallet balance and transaction history
export const getWalletInfo = async (page: number = 1): Promise<WalletResponse> => {
  try {
    const token = localStorage.getItem('access_token');
    const response = await axios.get(`${API_URL}/wallet`, {
      params: { page },
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      }
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching wallet info:', error);
    throw error;
  }
};

// Get saved payment methods
export const getPaymentMethods = async (): Promise<PaymentMethod[]> => {
  try {
    const token = localStorage.getItem('access_token');
    const response = await axios.get(`${API_URL}/payments/payment-methods`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      }
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching payment methods:', error);
    throw error;
  }
};

// Delete a payment method
export const deletePaymentMethod = async (paymentMethodId: string): Promise<void> => {
  try {
    const token = localStorage.getItem('access_token');
    await axios.delete(`${API_URL}/payments/payment-methods/${paymentMethodId}`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      }
    });
  } catch (error) {
    console.error('Error deleting payment method:', error);
    throw error;
  }
};

// Create a setup intent to add a new payment method
export const createSetupIntent = async (): Promise<{ clientSecret: string }> => {
  try {
    const token = localStorage.getItem('access_token');
    const response = await axios.post(`${API_URL}/payments/setup-intent`, {}, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      }
    });
    return response.data;
  } catch (error) {
    console.error('Error creating setup intent:', error);
    throw error;
  }
};

// Create a payment intent for charging the wallet
export const createPaymentIntent = async (amount: number, currency: string = 'eur'): Promise<{ clientSecret: string }> => {
  try {
    const token = localStorage.getItem('access_token');
    const response = await axios.post(`${API_URL}/payments/create-payment-intent`, 
      { amount, currency },
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        }
      }
    );
    return response.data;
  } catch (error) {
    console.error('Error creating payment intent:', error);
    throw error;
  }
};

// Charge a saved card
export const chargeSavedCard = async (data: { amount: number, payment_method_id: string }): Promise<any> => {
  try {
    const token = localStorage.getItem('access_token');
    const response = await axios.post(`${API_URL}/wallet/charge-saved-card`, 
      data,
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        }
      }
    );
    return response.data;
  } catch (error) {
    console.error('Error charging saved card:', error);
    throw error;
  }
};

// Deposit funds after successful payment
export const depositFunds = async (amount: number, paymentIntentId: string): Promise<any> => {
  try {
    const token = localStorage.getItem('access_token');
    const response = await axios.post(`${API_URL}/wallet/deposit`, 
      { amount, payment_intent_id: paymentIntentId },
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        }
      }
    );
    return response.data;
  } catch (error) {
    console.error('Error depositing funds:', error);
    throw error;
  }
};
