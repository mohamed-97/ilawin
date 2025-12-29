import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FaHome, FaTicketAlt, FaVideo, FaGift, FaCreditCard, FaArrowLeft, FaTrash } from 'react-icons/fa';
import { FiMenu, FiX } from 'react-icons/fi';
import { MdAdd } from 'react-icons/md';
import { IoCardOutline } from 'react-icons/io5';
import { FaChevronLeft, FaChevronRight } from 'react-icons/fa';
import { loadStripe } from '@stripe/stripe-js';
import {
  Elements,
  CardElement,
  useStripe,
  useElements
} from '@stripe/react-stripe-js';
import {
  getWalletInfo,
  getPaymentMethods as getWalletPaymentMethods,
  chargeSavedCard,
  type PaymentMethod,
  type Transaction
} from '../services/walletService';
import {
  getPaymentMethods,
  addPaymentMethod,
  deletePaymentMethod,
  createSetupIntent
} from '../services/paymentService';
import Sidebar from '../components/Sidebar';

// Initialisation de Stripe avec la clé publique
const stripePromise = loadStripe('pk_test_51SBBYrDfPhdiMQm5oIIEmpHiL1rARXjeDLjxhi9DEqlNGoMCGrNlVR7EEY7UWhwUbrWbyzaQmmi5JXufOQs3pcNv00ycCCfYZJ'); // Clé publique Stripe de votre compte

// Composant pour le formulaire de carte avec Stripe Elements
interface CardSetupFormProps {
  onSuccess: (paymentMethodId: string) => void;
  onCancel: () => void;
  clientSecret: string;
}

const CardSetupForm: React.FC<CardSetupFormProps> = ({ onSuccess, onCancel, clientSecret }) => {
  const stripe = useStripe();
  const elements = useElements();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    
    if (!stripe || !elements) {
      return;
    }
    
    setLoading(true);
    setError('');
    
    try {
      const cardElement = elements.getElement(CardElement);
      
      if (!cardElement) {
        setError('Élément de carte non trouvé');
        return;
      }
      
      if (!clientSecret) {
        setError('Client secret non fourni');
        return;
      }
      
      console.log('Utilisation du client secret fourni par le backend');
      
      // Utilisation directe du clientSecret fourni par le backend
      const { setupIntent, error } = await stripe.confirmCardSetup(
        clientSecret,
        {
          payment_method: {
            card: cardElement,
            billing_details: {
              name: 'Utilisateur IlaWinn',
            },
          },
        }
      );
      
      if (error) {
        setError(error.message || 'Erreur inconnue');
        console.error('Erreur de confirmation SetupIntent:', error);
      } else if (setupIntent.status === 'succeeded') {
        console.log('SetupIntent confirmé avec succès:', setupIntent);
        if (setupIntent.payment_method) {
          onSuccess(setupIntent.payment_method as string);
        } else {
          setError('Aucune méthode de paiement retournée');
        }
      } else {
        setError(`SetupIntent status: ${setupIntent.status}`);
      }
    } catch (err) {
      console.error('Erreur lors de la confirmation:', err);
      setError('Une erreur est survenue lors du traitement de votre carte');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="p-4 border border-gray-300 rounded-lg bg-white">
        <CardElement 
          options={{
            style: {
              base: {
                fontSize: '16px',
                color: '#424770',
                '::placeholder': {
                  color: '#aab7c4',
                },
              },
              invalid: {
                color: '#9e2146',
              },
            },
            hidePostalCode: true
          }}
        />
      </div>
      
      {error && <div className="text-red-500 text-sm">{error}</div>}
      
      <div className="flex space-x-4">
        <button 
          type="button" 
          onClick={onCancel}
          className="flex-1 py-3 px-4 border border-gray-300 rounded-lg text-center"
        >
          Annuler
        </button>
        <button 
          type="submit" 
          disabled={!stripe || loading} 
          className="flex-1 py-3 px-4 bg-black text-white rounded-lg text-center flex items-center justify-center"
        >
          {loading ? 'Traitement...' : 'Enregistrer la carte'}
        </button>
      </div>
    </form>
  );
};

const Wallet: React.FC = () => {
  const navigate = useNavigate();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [showAddCard, setShowAddCard] = useState(false);
  const [showRecharge, setShowRecharge] = useState(false);
  const [rechargeAmount, setRechargeAmount] = useState("0,00");
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [walletBalance, setWalletBalance] = useState(0);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedCard, setSelectedCard] = useState<PaymentMethod | null>(null);
  const [isCharging, setIsCharging] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalTransactions, setTotalTransactions] = useState(0);
  const [setupIntentClientSecret, setSetupIntentClientSecret] = useState('');
  const [isLoadingSetupIntent, setIsLoadingSetupIntent] = useState(false);

  // Fetch wallet data
  useEffect(() => {
    const fetchWalletData = async () => {
      try {
        setIsLoading(true);
        const token = localStorage.getItem('access_token');
        if (!token) {
          navigate('/login', { state: { from: '/wallet' } });
          return;
        }
        const walletData = await getWalletInfo(currentPage);
        setWalletBalance(walletData.balance);
        setTransactions(walletData.transactions);
        setTotalPages(walletData.pagination.pages);
        setTotalTransactions(walletData.pagination.total);
        const methods = await getWalletPaymentMethods();
        setPaymentMethods(methods);
      } catch (error) {
        console.error('Error fetching wallet data:', error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchWalletData();
  }, [navigate, currentPage]);

  const toggleMobileMenu = () => setIsMobileMenuOpen(!isMobileMenuOpen);

  const handleDeleteCard = async (id: string, event: React.MouseEvent) => {
    event.stopPropagation();
    try {
      await deletePaymentMethod(id);
      setPaymentMethods(paymentMethods.filter(card => card.id !== id));
      if (selectedCard?.id === id) setSelectedCard(null);
    } catch (error) {
      console.error('Error deleting payment method:', error);
      alert('Erreur lors de la suppression de la méthode de paiement');
    }
  };

  const handleAddCard = async () => {
    try {
      setIsLoadingSetupIntent(true);
      
      // Créer un SetupIntent pour obtenir le clientSecret
      const setupIntentResponse = await createSetupIntent();
      
      if (setupIntentResponse && setupIntentResponse.clientSecret) {
        // Stocker le clientSecret pour l'utiliser dans le composant CardSetupForm
        setSetupIntentClientSecret(setupIntentResponse.clientSecret);
        
        // Afficher le formulaire Stripe Elements
        setShowAddCard(true);
      } else {
        throw new Error('Impossible d\'obtenir le client secret pour le SetupIntent');
      }
    } catch (error) {
      console.error('Error creating setup intent:', error);
      alert('Erreur lors de la préparation du formulaire de carte');
    } finally {
      setIsLoadingSetupIntent(false);
    }
  };
  
  // Fonction appelée après confirmation réussie du SetupIntent
  const handleSetupSuccess = async (paymentMethodId: string) => {
    try {
      // Appeler l'API pour ajouter la méthode de paiement
      const result = await addPaymentMethod(paymentMethodId);
      
      if (result && result.payment_method) {
        // Rafraîchir la liste des méthodes de paiement
        const methods = await getWalletPaymentMethods();
        setPaymentMethods(methods);
        
        // Fermer le modal
        setShowAddCard(false);
        
        // Afficher un message de succès
        alert('Carte ajoutée avec succès');
      } else {
        throw new Error('Échec de l\'ajout de la carte');
      }
    } catch (error) {
      console.error('Error adding payment method:', error);
      alert('Erreur lors de l\'ajout de la méthode de paiement');
    }
  };

  const handleConfirmRecharge = async () => {
    if (!selectedCard) {
      alert('Veuillez sélectionner une carte pour recharger');
      return;
    }
    const amountNumber = parseFloat(rechargeAmount.replace(',', '.'));
    if (isNaN(amountNumber) || amountNumber <= 0) {
      alert('Veuillez entrer un montant valide');
      return;
    }
    try {
      setIsCharging(true);
      const result = await chargeSavedCard({
        amount: amountNumber,
        payment_method_id: selectedCard.id
      });
      alert(`Recharge réussie ! Nouveau solde: ${result.new_balance} €`);
      const walletData = await getWalletInfo();
      setWalletBalance(walletData.balance);
      setTransactions(walletData.transactions);
      setShowRecharge(false);
      setRechargeAmount("0,00");
    } catch (error) {
      console.error('Error in recharge:', error);
      alert('Erreur lors de la recharge');
    } finally {
      setIsCharging(false);
    }
  };

  const formatTransactionDate = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' }) +
           ' - ' +
           date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  };

  const formatTransactionAmount = (amount: number, type: string) => {
    if (type === 'purchase') {
      return '-' + Math.abs(amount).toFixed(2) + ' €';
    }
    return (amount > 0 ? '+' : '') + amount.toFixed(2) + ' €';
  };

  const getTransactionTypeColor = (type: string) => {
    if (type === 'deposit') return 'bg-green-100 text-green-500';
    if (type === 'purchase') return 'bg-red-100 text-red-500';
    return 'bg-red-100 text-red-500';
  };

  const getTransactionTypeIcon = (type: string) => {
    if (type === 'deposit') return '↑';
    if (type === 'purchase') return '↓';
    return '↓';
  };

  return (
    <div className="flex h-screen bg-gray-100 relative">
      {/* Sidebar */}
      <Sidebar />

      {/* Main content */}
      <div className="flex-1 overflow-y-auto p-6">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold">Portefeuille</h1>
          <button onClick={() => navigate(-1)} className="text-gray-600">
            <FiX className="text-3xl" />
          </button>
        </div>

        {/* Balance Card */}
        <div className="bg-gradient-to-r from-purple-500 to-yellow-500 rounded-2xl p-6 text-white mb-8">
          <p className="text-sm opacity-80">SOLDE ACTUEL</p>
          <p className="text-4xl font-bold">{walletBalance.toFixed(2)} €</p>
          <p className="text-sm opacity-80 mt-2">
            Mise à jour le {new Date().toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })}
          </p>
        </div>

        {/* Payment Methods */}
        <div className="mb-8">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold">Moyens de paiement</h2>
            <button 
              onClick={handleAddCard} 
              disabled={isLoadingSetupIntent}
              className="flex items-center bg-blue-600 text-white px-3 py-2 rounded-lg hover:bg-blue-700 transition-colors disabled:bg-blue-400"
            >
              {isLoadingSetupIntent ? 'Chargement...' : <><MdAdd className="mr-1" /> Ajouter</>}
            </button>
          </div>

          {paymentMethods.map(pm => (
            <div
              key={pm.id}
              className={`bg-white rounded-xl p-4 flex items-center justify-between shadow-sm cursor-pointer mb-3 ${selectedCard?.id === pm.id ? 'border-2 border-blue-500' : ''}`}
              onClick={() => {
                setSelectedCard(pm);
                setShowRecharge(true);
              }}
            >
              <div className="flex items-center">
                <FaCreditCard className="text-blue-600 mr-3 text-xl" />
                <div>
                  <p className="font-bold">xxxx{pm.last4 || pm.card?.last4}</p>
                  <p className="text-sm text-gray-500">{pm.brand || pm.card?.brand} • Exp: {(pm.exp_month || pm.card?.exp_month || 0).toString().padStart(2,'0')}/{pm.exp_year || pm.card?.exp_year}</p>
                </div>
              </div>
              <button onClick={(e) => handleDeleteCard(pm.id, e)} className="text-gray-500 hover:text-red-500 transition-colors">
                <FaTrash />
              </button>
            </div>
          ))}
        </div>

        {/* Transactions */}
        <div>
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold">Historique des transactions</h2>
            <span className="bg-gray-200 px-3 py-1 rounded-full text-sm">{totalTransactions}</span>
          </div>
          {isLoading ? (
            <div className="text-center py-4">Chargement...</div>
          ) : transactions.length > 0 ? (
            <>
              <div className="space-y-4">
                {transactions.map((tx) => (
                    <div key={tx.id} className="bg-white rounded-xl p-4 flex justify-between items-center shadow-sm">
                      <div className="flex items-center">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center mr-3 ${getTransactionTypeColor(tx.type)}`}>
                          {getTransactionTypeIcon(tx.type)}
                        </div>
                        <div>
                          <p className="font-semibold">{tx.description}</p>
                          <p className="text-sm text-gray-500">{formatTransactionDate(tx.timestamp)}</p>
                        </div>
                      </div>
                      <span className={`font-bold ${tx.type === 'purchase' ? 'text-red-500' : (tx.amount > 0 ? 'text-green-500' : 'text-red-500')}`}>
                        {formatTransactionAmount(tx.amount, tx.type)}
                      </span>
                    </div>
                  ))}
              </div>
              
              {/* Pagination */}
              <div className="flex justify-center items-center mt-6 space-x-2">
                <button 
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                  className={`p-2 rounded-full ${currentPage === 1 ? 'text-gray-400' : 'text-gray-700 hover:bg-gray-200'}`}
                >
                  <FaChevronLeft />
                </button>
                <span className="text-sm">
                  Page {currentPage} sur {totalPages}
                </span>
                <button 
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  disabled={currentPage >= totalPages}
                  className={`p-2 rounded-full ${currentPage >= totalPages ? 'text-gray-400' : 'text-gray-700 hover:bg-gray-200'}`}
                >
                  <FaChevronRight />
                </button>
              </div>
            </>
          ) : (
            <div className="text-center py-4">Aucune transaction</div>
          )}
        </div>
      </div>

      {/* Add Card Modal */}
      {showAddCard && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg w-full max-w-md overflow-hidden">
            <div className="p-4 bg-gray-50 flex items-center">
              <button onClick={() => setShowAddCard(false)} className="mr-4"><FaArrowLeft className="text-xl" /></button>
              <h2 className="text-2xl font-bold">Ajouter une carte</h2>
            </div>
            <div className="p-6">
              {isLoadingSetupIntent ? (
                <div className="text-center py-8">
                  <p className="mb-4">Préparation du formulaire sécurisé...</p>
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto"></div>
                </div>
              ) : setupIntentClientSecret ? (
                <Elements stripe={stripePromise}>
                  <CardSetupForm 
                    onSuccess={handleSetupSuccess} 
                    onCancel={() => setShowAddCard(false)} 
                    clientSecret={setupIntentClientSecret}
                  />
                </Elements>
              ) : (
                <div className="text-center py-8">
                  <p className="text-red-500">Erreur lors de la préparation du formulaire</p>
                  <button 
                    onClick={() => setShowAddCard(false)} 
                    className="mt-4 px-4 py-2 bg-gray-200 rounded-lg"
                  >
                    Fermer
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Recharge Modal */}
      {showRecharge && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg w-full max-w-md overflow-hidden">
            <div className="p-6">
              <h2 className="text-2xl font-bold text-center mb-2">Recharger le portefeuille</h2>
              <p className="text-center mb-4">
                Carte sélectionnée: {selectedCard ? `xxxx${selectedCard.last4 || selectedCard.card?.last4 || ''}` : 'Aucune'}
              </p>
              <div className="flex items-center justify-center mb-8">
                <span className="text-3xl mr-2">€</span>
                <input
                  type="text"
                  value={rechargeAmount}
                  onChange={(e) => setRechargeAmount(e.target.value)}
                  className="text-4xl text-center outline-none w-32"
                />
              </div>
              <div className="flex space-x-4">
                <button onClick={() => setShowRecharge(false)} className="flex-1 py-3 px-4 border border-gray-300 rounded-lg text-center">Annuler</button>
                <button onClick={handleConfirmRecharge} disabled={isCharging} className="flex-1 py-3 px-4 bg-black text-white rounded-lg text-center">
                  {isCharging ? 'Patientez...' : 'Confirmer'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Wallet;
