import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { FiShare2 } from 'react-icons/fi';
import { useEffect, useState } from 'react';
import { getDrawById } from '../services/drawService';
import type { Draw } from '../services/drawService';
import { purchaseTicket } from '../services/paymentService';
import { isDrawLive } from '../services/liveDrawService';
import LiveButton from '../components/LiveButton';

// Normalize draw data from different sources (carousel vs API)
const normalizeDrawData = (drawData: any): Draw => {
  // If it's from carousel navigation
  if (drawData.price && !drawData.ticket_price) {
    return {
      id: drawData.id || parseInt(drawData.ticketId || '0'),
      name: drawData.title || drawData.name || `Tirage #${drawData.ticketId || ''}`,
      ticket_price: drawData.price,
      draw_date: drawData.draw_date || '2025-10-11',
      description: drawData.description || 'Une tombola pleine de suspense et de récompenses.',
      participants_limit: drawData.participants_limit || 0,
      number_of_winners: drawData.number_of_winners || 0,
      status: drawData.status || 'upcoming',
      winning_numbers: drawData.winning_numbers || null,
      images: drawData.image ? [drawData.image] : drawData.images || []
    };
  }
  
  // If it's already in the correct format
  return drawData;
};

// Billiard balls icon for fallback (3 pools)
const BilliardBallsIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 80" className="w-24 h-16 mx-auto">
    {/* First pool ball */}
    <circle cx="30" cy="25" r="18" fill="black" />
    <circle cx="30" cy="25" r="16" fill="white" />
    <text x="30" y="30" textAnchor="middle" fontSize="18" fontWeight="bold">1</text>
    
    {/* Second pool ball */}
    <circle cx="60" cy="25" r="18" fill="black" />
    <circle cx="60" cy="25" r="16" fill="white" />
    <text x="60" y="30" textAnchor="middle" fontSize="18" fontWeight="bold">2</text>
    
    {/* Third pool ball */}
    <circle cx="90" cy="25" r="18" fill="black" />
    <circle cx="90" cy="25" r="16" fill="white" />
    <text x="90" y="30" textAnchor="middle" fontSize="18" fontWeight="bold">3</text>
  </svg>
);

// Format date to display in French format
const formatDate = (dateString: string) => {
  const date = new Date(dateString);
  return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
};

// Interface pour les méthodes de paiement
interface PaymentMethod {
  id: string;
  brand: string;
  last4: string;
  exp_month: number;
  exp_year: number;
}

function DrawDetails() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const [draw, setDraw] = useState<Draw | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isPurchasing, setIsPurchasing] = useState(false);
  const [purchaseSuccess, setPurchaseSuccess] = useState(false);
  const [purchaseError, setPurchaseError] = useState<string | null>(null);
  const [isLive, setIsLive] = useState(false);
  
  // Check if the draw is live
  useEffect(() => {
    const checkIfDrawIsLive = async () => {
      if (id) {
        try {
          const drawIsLive = await isDrawLive(parseInt(id));
          console.log(`Draw ${id} is live:`, drawIsLive);
          setIsLive(drawIsLive);
        } catch (error) {
          console.error('Error checking if draw is live:', error);
          setIsLive(false);
        }
      }
    };
    
    checkIfDrawIsLive();
    
    // Check every 30 seconds
    const interval = setInterval(checkIfDrawIsLive, 30000);
    return () => clearInterval(interval);
  }, [id]);

  useEffect(() => {
    const fetchDrawDetails = async () => {
      // First check if we have data in navigation state
      if (location.state?.draw) {
        console.log('Using draw data from navigation state:', location.state.draw);
        // Normalize the draw data to match the expected structure
        const normalizedDraw = normalizeDrawData(location.state.draw);
        setDraw(normalizedDraw);
        setIsLoading(false);
        return;
      }
      
      // If no navigation state, fetch from API
      try {
        setIsLoading(true);
        if (id) {
          console.log('Fetching draw details for ID:', id);
          const drawData = await getDrawById(id);
          console.log('Received draw data:', drawData);
          setDraw(drawData);
        }
      } catch (error) {
        console.error('Error fetching draw details:', error);
        setError('Impossible de charger les détails du tirage');
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchDrawDetails();
  }, [id, location.state]);
  
  // Fallback data if API call fails
  const getFallbackData = (): Draw => {
    return {
      id: parseInt(id || '0'),
      name: `Tirage #${id || ''}`,
      ticket_price: 55.00,
      draw_date: '2025-10-11',
      description: 'Une tombola pleine de suspense et de récompenses. Achetez votre ticket et découvrez si la chance est de votre côté 🎁',
      participants_limit: 0,
      number_of_winners: 0,
      status: 'upcoming',
      winning_numbers: null,
      images: []
    };
  };
  
  const handleBack = () => {
    navigate(-1);
  };
  
  const handleShare = () => {
    if (navigator.share && draw) {
      navigator.share({
        title: draw.name,
        text: draw.description,
        url: window.location.href
      }).catch(err => console.error('Erreur lors du partage:', err));
    } else {
      alert('Le partage n\'est pas supporté sur ce navigateur');
    }
  };
  
  const handleBuyTicket = async () => {
    if (!draw) return;
    
    try {
      setIsPurchasing(true);
      setPurchaseError(null);
      
      // Générer des numéros aléatoires pour le ticket (exemple: 5 numéros entre 1 et 50)
      const selectedNumbers = Array.from({ length: 5 }, () => 
        Math.floor(Math.random() * 50) + 1
      ).join(',');
      
      // Utiliser la fonction purchaseTicket du service de paiement
      // Cette fonction gère à la fois le paiement et l'ajout du ticket
      const response = await purchaseTicket({
        draw_id: draw.id,
        selected_numbers: selectedNumbers,
        payment_method: 'default', // Utilise la méthode de paiement par défaut
        amount: draw.ticket_price
      });
      
      if (response.success) {
        setPurchaseSuccess(true);
        
        // Ne pas rediriger vers la page des tickets, juste afficher le succès
      } else {
        setPurchaseError(response.message || 'Erreur lors du paiement');
      }
    } catch (err) {
      setPurchaseError(err instanceof Error ? err.message : 'Erreur lors de l\'achat du ticket');
      console.error('Erreur lors de l\'achat du ticket:', err);
    } finally {
      setIsPurchasing(false);
    }
  };
  
  // La fonction handlePaymentSubmit a été supprimée car nous utilisons directement handleBuyTicket
  
  // Use the actual draw data from API, or show loading/error state
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-yellow-500"></div>
      </div>
    );
  }
  
  if (error || !draw) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-4">
        <div className="text-red-500 text-xl mb-4">❌</div>
        <h2 className="text-2xl font-bold mb-2">Erreur de chargement</h2>
        <p className="text-gray-600 mb-4">{error || 'Impossible de charger les détails du tirage'}</p>
        <button 
          onClick={() => window.location.reload()}
          className="bg-yellow-500 text-white px-6 py-2 rounded-lg hover:bg-yellow-600 transition-colors"
        >
          Réessayer
        </button>
      </div>
    );
  }
  
  return (
    <div className="min-h-screen bg-gray-50 pb-20 md:pb-0">
      {/* Header / Navigation */}
      <nav className="bg-black text-white shadow-md sticky top-0 z-20">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <button 
            onClick={handleBack}
            className="flex items-center text-gray-300 hover:text-white hover:bg-white/10 px-3 py-2 rounded-lg transition-all"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mr-2">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
            <span className="font-medium hidden sm:inline text-sm uppercase tracking-wide">Fermer</span>
          </button>
          
          <div className="font-extrabold text-xl tracking-tighter bg-clip-text text-transparent bg-gradient-to-r from-yellow-400 to-yellow-600">
            IlaWinn
          </div>
          
          <button 
            onClick={handleShare}
            className="p-2 text-gray-300 hover:text-white hover:bg-white/10 rounded-full transition-all"
            title="Partager"
          >
            <FiShare2 size={20} />
          </button>
        </div>
      </nav>

      <main className="container mx-auto px-4 py-8 max-w-6xl">
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-2">
            
            {/* Left Column: Visuals */}
            <div className="relative h-64 lg:h-auto min-h-[300px] lg:min-h-[600px] bg-black flex items-center justify-center group">
              {draw.images && draw.images.length > 0 ? (
                <>
                  {/* Background Blur Effect */}
                  <div 
                    className="absolute inset-0 opacity-30 blur-xl scale-110"
                    style={{ 
                      backgroundImage: `url(${draw.images[0]})`,
                      backgroundPosition: 'center',
                      backgroundSize: 'cover'
                    }}
                  />
                  
                  {/* Main Image */}
                  <img 
                    src={draw.images[0]} 
                    alt={draw.name} 
                    className="relative w-full h-full object-cover z-10 transition-transform duration-700 group-hover:scale-105"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                      const fallbackDiv = document.getElementById('draw-fallback');
                      if (fallbackDiv) fallbackDiv.style.display = 'flex';
                    }}
                  />
                </>
              ) : null}
              
              {/* Fallback content */}
              <div 
                id="draw-fallback"
                className={`w-full h-full bg-gradient-to-br from-gray-900 to-black flex flex-col items-center justify-center p-8 absolute inset-0 z-0 ${draw.images && draw.images.length > 0 ? 'hidden' : 'flex'}`}
              >
                <div className="bg-white/10 backdrop-blur-sm rounded-full p-8 mb-6 shadow-lg">
                  <BilliardBallsIcon />
                </div>
                <h1 className="text-3xl lg:text-5xl font-bold text-white text-center drop-shadow-md">{draw.name}</h1>
              </div>


            </div>

            {/* Right Column: Info & Action */}
            <div className="p-6 lg:p-10 flex flex-col h-full">
              
              <div className="flex-1">
                {/* Header Info */}
                <div className="mb-8">
                  <h1 className="text-3xl lg:text-4xl font-extrabold text-gray-900 mb-2 leading-tight">
                    {draw.name}
                  </h1>
                  <p className="text-gray-500 flex items-center">
                    <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    Tirage le {formatDate(draw.draw_date)}
                  </p>
                </div>

                {/* Price Card */}
                <div className="bg-gradient-to-r from-gray-900 to-gray-800 rounded-xl p-6 mb-8 text-white shadow-lg transform transition-transform hover:scale-[1.02]">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <p className="text-gray-400 text-sm font-medium uppercase tracking-wider mb-1">Prix du ticket</p>
                      <div className="text-4xl font-bold text-white">
                        {draw.ticket_price.toFixed(2)} €
                      </div>
                    </div>
                    <div className="bg-white/10 p-3 rounded-lg">
                       <svg className="w-8 h-8 text-yellow-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" />
                      </svg>
                    </div>
                  </div>
                  <div className="border-t border-gray-700 pt-4 flex justify-between items-center text-sm text-gray-300">
                    <span>Places restantes</span>
                    <span className="font-semibold text-white">
                      {draw.participants_limit === 0 ? 'Illimité' : `${Math.max(0, draw.participants_limit - draw.number_of_winners)} / ${draw.participants_limit}`}
                    </span>
                  </div>
                </div>

                {/* Description */}
                <div className="mb-8">
                  <h3 className="text-lg font-bold text-gray-900 mb-3 flex items-center">
                    <svg className="w-5 h-5 mr-2 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    À propos de ce tirage
                  </h3>
                  <div className="prose prose-sm text-gray-600 bg-gray-50 p-5 rounded-xl border border-gray-100">
                    {draw.description}
                  </div>
                </div>
              </div>

              {/* Action Area */}
              <div className="mt-auto pt-6 border-t border-gray-100">
                {/* Error/Success Messages */}
                {purchaseError && (
                  <div className="mb-4 p-4 bg-red-50 border-l-4 border-red-500 text-red-700 rounded-r shadow-sm">
                    <div className="flex">
                      <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                      {purchaseError}
                    </div>
                  </div>
                )}
                
                {purchaseSuccess && (
                  <div className="mb-4 p-4 bg-green-50 border-l-4 border-green-500 text-green-700 rounded-r shadow-sm">
                    <div className="flex">
                      <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                      Ticket acheté avec succès! Redirection...
                    </div>
                  </div>
                )}

                <button 
                  onClick={handleBuyTicket}
                  disabled={isPurchasing || purchaseSuccess}
                  className={`w-full py-4 px-6 rounded-xl flex items-center justify-center text-white font-bold text-lg shadow-lg transform transition-all duration-200 
                    ${isPurchasing || purchaseSuccess 
                      ? 'bg-gray-400 cursor-not-allowed' 
                      : 'bg-red-600 hover:bg-red-700 hover:shadow-xl hover:-translate-y-1 active:scale-95'
                    }`}
                >
                  {isPurchasing ? (
                    <>
                      <div className="animate-spin rounded-full h-6 w-6 border-4 border-white border-t-transparent mr-3"></div>
                      Traitement sécurisé...
                    </>
                  ) : purchaseSuccess ? (
                    'Ticket acheté ✓'
                  ) : (
                    <>
                      <span className="mr-2">Acheter un ticket maintenant</span>
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                      </svg>
                    </>
                  )}
                </button>
                <p className="text-center text-xs text-gray-400 mt-3 flex items-center justify-center">
                  <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
                  Paiement 100% sécurisé
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default DrawDetails;