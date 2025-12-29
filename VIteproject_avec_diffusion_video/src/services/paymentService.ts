// Fonction pour récupérer le token depuis localStorage
const getToken = (): string | null => {
  const token = localStorage.getItem('access_token');
  if (!token) {
    console.error('Authentication token not found');
  }
  return token;
};

import { depositFunds } from './walletService';

interface SetupIntentResponse {
  clientSecret: string;
}

interface PaymentResponse {
  success: boolean;
  message: string;
  clientSecret?: string;
  payment_intent_id?: string;
  transaction?: {
    id: number;
    amount: number;
    date: string;
    type: string;
  };
  balance?: number;
}

interface TicketPurchaseResponse {
  success: boolean;
  message: string;
  ticket?: {
    id: number;
    draw_id: number;
    selected_numbers: string;
    purchase_date: string;
  };
  transaction?: {
    id: number;
    amount: number;
    date: string;
    type: string;
  };
}

/**
 * Creates a setup intent for payment processing
 * @returns Promise with the client secret
 */
export const createSetupIntent = async (): Promise<SetupIntentResponse> => {
  const token = getToken();
  
  if (!token) {
    throw new Error('Authentication token not found. Please log in again.');
  }
  
  try {
    const response = await fetch('https://ilawinn.onrender.com/api/payments/setup-intent', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/json'
      }
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Error ${response.status}: ${errorText}`);
    }

    const data = await response.json();
    console.log('Setup intent created successfully:', data);
    return data;
  } catch (error) {
    console.error('Error creating setup intent:', error);
    throw error;
  }
};

/**
 * Process a payment via create-payment-intent
 * @param paymentData Payment data including amount and ticket information
 * @returns Promise with payment response
 */
// Import de la fonction depositFunds
// Removed saved-card flow per requested payment/deposit pipeline

/**
 * Purchase a ticket with direct payment
 * @param ticketData Ticket purchase data including draw_id, selected_numbers, and payment details
 * @returns Promise with ticket purchase response
 */
export const purchaseTicket = async (ticketData: {
  draw_id: number;
  selected_numbers: string;
  payment_method: string;
  amount: number;
}): Promise<TicketPurchaseResponse> => {
  const token = getToken();
  
  if (!token) {
    throw new Error('Authentication token not found. Please log in again.');
  }
  
  try {
    // 1) Vérifier le solde du portefeuille
    const walletResponse = await fetch('https://ilawinn.onrender.com/api/wallet', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/json'
      }
    });

    if (!walletResponse.ok) {
      const errorText = await walletResponse.text();
      throw new Error(`Wallet Error ${walletResponse.status}: ${errorText}`);
    }

    const walletData = await walletResponse.json();
    const balance = Number(walletData.balance ?? 0);
    const price = Math.round(ticketData.amount);
    if (Number.isNaN(balance) || balance < price) {
      throw new Error('Insufficient wallet balance to buy ticket');
    }

    // 2) Débiter le portefeuille côté backend implicitement lors de la création du ticket
    // Le backend est responsable de créer la transaction de débit lors de l'achat du ticket
    let transactionId: number | undefined = undefined;

    // 2. Ensuite, créer le ticket avec la référence au paiement
    const ticketPayload = {
      draw_id: ticketData.draw_id,
      selected_numbers: ticketData.selected_numbers,
      // pas d'ID de paiement Stripe lorsque l'on débite le portefeuille
    };
    
    // Ajouter l'ID de transaction si disponible
    if (transactionId) {
      (ticketPayload as any).transaction_id = transactionId;
    }
    
    const ticketResponse = await fetch('https://ilawinn.onrender.com/api/tickets', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/json'
      },
      body: JSON.stringify(ticketPayload)
    });

    if (!ticketResponse.ok) {
      const errorText = await ticketResponse.text();
      throw new Error(`Ticket Error ${ticketResponse.status}: ${errorText}`);
    }

    const ticketResponseData = await ticketResponse.json();
    
    const createdTicket = ticketResponseData.ticket || ticketResponseData;

    return {
      success: true,
      message: 'Ticket purchased successfully',
      ticket: createdTicket
    };
  } catch (error) {
    console.error('Error purchasing ticket:', error);
    return {
      success: false,
      message: error instanceof Error ? error.message : 'An unknown error occurred'
    };
  }
};

export const processPayment = async (paymentData: any): Promise<PaymentResponse> => {
  const token = getToken();
  
  if (!token) {
    throw new Error('Authentication token not found. Please log in again.');
  }
  
  // Format attendu par l'API create-payment-intent (selon la documentation)
  const formattedPayload = {
    // Utiliser des euros (entiers) pour l'API backend
    amount: Math.round(paymentData.amount),
    currency: 'eur',
    payment_method: paymentData.payment_method || paymentData.paymentMethodId,
    confirm: true
  };
  
  console.log('Sending payment data:', paymentData);
  
  try {
    console.log('Sending payment payload:', formattedPayload);
    
    const response = await fetch('https://ilawinn.onrender.com/api/payments/create-payment-intent', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        'accept': 'application/json'
      },
      body: JSON.stringify(formattedPayload)
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Error ${response.status}: ${errorText}`);
    }

    const responseData = await response.json();

    // Vérifier la présence du clientSecret (flux standard PaymentIntent)
    if (responseData.clientSecret) {
      try {
        console.log('Client Secret complet:', responseData.clientSecret);
        
        // Extraire l'ID du PaymentIntent à partir du clientSecret
        let paymentIntentId;
        
        // Format pour payment intent: pi_XXXX_secret_YYYY
        if (responseData.clientSecret.includes('_secret_')) {
          // Extraire uniquement l'ID du PaymentIntent (pi_XXXX)
          const match = responseData.clientSecret.match(/^(pi_[A-Za-z0-9]+)_secret_/);
          if (match && match[1]) {
            paymentIntentId = match[1];
          } else {
            paymentIntentId = responseData.clientSecret.split('_secret_')[0];
          }
          console.log('Payment Intent ID extrait:', paymentIntentId);
        }
        // Si l'API renvoie directement l'ID du paiement
        else if (responseData.payment_intent_id) {
          paymentIntentId = responseData.payment_intent_id;
          console.log('Payment Intent ID fourni directement:', paymentIntentId);
        }
        // Autre format inconnu
        else {
          // Utiliser l'ID de la transaction comme fallback
          paymentIntentId = `payment_${Date.now()}`;
          console.log('Format inconnu, utilisation de l\'ID fallback:', paymentIntentId);
        }
        
        if (!paymentIntentId) {
          throw new Error('Impossible d\'extraire un ID de paiement valide');
        }
        
        // Appeler le webhook Stripe pour confirmer le paiement
    console.log('=== DÉBUT APPEL WEBHOOK STRIPE ===');
    try {
      console.log('Tentative d\'appel au webhook Stripe avec ID:', paymentIntentId);
      await notifyStripeWebhook(paymentIntentId);
      console.log('=== WEBHOOK STRIPE APPELÉ AVEC SUCCÈS ===');
    } catch (webhookError) {
      console.warn('=== ERREUR WEBHOOK STRIPE ===', webhookError);
      console.warn('Webhook notification failed, but payment may still be valid:', webhookError);
      // Continuer même si le webhook échoue, car le paiement peut être valide
    }
    console.log('=== FIN APPEL WEBHOOK STRIPE ===');
        
        // Return intent info to allow buy -> deposit flow (payment/deposit only)
        return {
          success: true,
          message: 'Payment processed successfully',
          clientSecret: responseData.clientSecret,
          payment_intent_id: paymentIntentId
        };
      } catch (depositError) {
        console.error('Error depositing funds:', depositError);
        // Capturer le message d'erreur spécifique
        const errorMessage = depositError instanceof Error ? depositError.message : 'Unknown error';
        console.log(`Le paiement a réussi mais le dépôt a échoué: ${errorMessage}`);
        // Retourner une réponse indiquant un problème de confirmation/dépôt
        return {
          ...responseData,
          success: false,
          message: `Payment confirmation or wallet update failed: ${errorMessage}`,
          depositError: true
        };
      }
    }
    
    // Fallback si le clientSecret est manquant - considérer comme un échec
    return {
      ...responseData,
      success: false,
      message: 'Payment client secret missing. Payment incomplete or failed.',
      depositError: true
    };
  } catch (error) {
    console.error('Error processing payment:', error);
    throw error;
  }
};

/**
 * Get transaction history for the current user
 * @returns Promise with transaction history
 */
/**
 * Notifie le webhook Stripe après un paiement réussi
 * @param paymentIntentId L'ID de l'intention de paiement
 */
/**
 * Ajoute une nouvelle méthode de paiement pour l'utilisateur
 * @param paymentMethodId L'ID de la méthode de paiement à ajouter
 * @returns Promise avec le résultat de l'opération
 */
export const addPaymentMethod = async (paymentMethodId: string): Promise<any> => {
  const token = getToken();
  
  if (!token) {
    throw new Error('Authentication token not found. Please log in again.');
  }
  
  try {
    const response = await fetch('https://ilawinn.onrender.com/api/payments/setup-intent', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/json'
      },
      body: JSON.stringify({
        payment_method_id: paymentMethodId
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Error ${response.status}: ${errorText}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Error adding payment method:', error);
    throw error;
  }
};

/**
 * Supprime une méthode de paiement existante
 * @param paymentMethodId L'ID de la méthode de paiement à supprimer
 * @returns Promise avec le résultat de l'opération
 */
export const deletePaymentMethod = async (paymentMethodId: string): Promise<any> => {
  const token = getToken();
  
  if (!token) {
    throw new Error('Authentication token not found. Please log in again.');
  }
  
  try {
    // Supprimer la méthode de paiement
    const response = await fetch(`https://ilawinn.onrender.com/api/payments/payment-methods/${paymentMethodId}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      }
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Error ${response.status}: ${errorText}`);
    }

    // Récupérer la liste mise à jour des méthodes de paiement
    const updatedPaymentMethods = await getPaymentMethods();
    return updatedPaymentMethods;
  } catch (error) {
    console.error('Error deleting payment method:', error);
    throw error;
  }
};

/**
 * Récupère les méthodes de paiement enregistrées pour l'utilisateur
 * @returns Promise avec la liste des méthodes de paiement
 */
export const getPaymentMethods = async (): Promise<any> => {
  const token = getToken();
  
  if (!token) {
    throw new Error('Authentication token not found. Please log in again.');
  }
  
  try {
    const response = await fetch('https://ilawinn.onrender.com/api/payments/payment-methods', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Error ${response.status}: ${errorText}`);
    }

    const result = await response.json();
    // Stocker dans le localStorage pour les futures requêtes
    if (result.payment_methods) {
      localStorage.setItem('payment_methods', JSON.stringify(result.payment_methods));
    }
    return result;
  } catch (error) {
    console.error('Error fetching payment methods:', error);
    // En cas d'erreur, retourner un tableau vide
    return { payment_methods: [] };
  }
};

export const notifyStripeWebhook = async (paymentIntentId: string): Promise<void> => {
  const token = getToken();
  
  if (!token) {
    throw new Error('Authentication token not found. Please log in again.');
  }
  
  try {
    console.log('Notifying Stripe webhook for payment:', paymentIntentId);
    
    // Ajout du paymentIntentId dans le payload pour le webhook
    
    // L'API stripe-webhook a besoin du paymentIntentId
    const response = await fetch('https://ilawinn.onrender.com/api/payments/stripe-webhook', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        'accept': 'application/json'
      },
      // Inclure le paymentIntentId dans le payload
      body: JSON.stringify({ payment_intent_id: paymentIntentId })
    });

    console.log('Réponse du webhook Stripe - Status:', response.status);
    const responseText = await response.text();
    console.log('Réponse du webhook Stripe - Contenu:', responseText);

    if (!response.ok) {
      throw new Error(`Webhook error ${response.status}: ${responseText}`);
    }

    console.log('Stripe webhook notification successful');
  } catch (error) {
    console.error('Error notifying Stripe webhook:', error);
    throw error;
  }
};

/**
 * Get transaction history for the current user
 * @returns Promise with transaction history
 */
export const getTransactionHistory = async (): Promise<any> => {
  const token = getToken();
  
  try {
    const response = await fetch('https://ilawinn.onrender.com/api/payments/transactions', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    if (!response.ok) {
      throw new Error(`Error: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Error fetching transaction history:', error);
    throw error;
  }
};