import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FaHome, FaTicketAlt, FaVideo, FaGift, FaTrophy, FaCalendarAlt, FaEuroSign, FaUsers } from 'react-icons/fa';
import { motion, AnimatePresence } from 'framer-motion';
import { getToken } from '../services/authService';
// import ReplayAnimation from '../components/ReplayAnimation';
import Sidebar from '../components/Sidebar';

// Définition des interfaces pour les données de l'API
interface ResultItem {
  id: number;
  name: string;
  draw_date: string;
  status: string;
  winning_numbers: string;
  number_of_winners: number;
  images: string[];
  ticket_price: number;
  description: string;
  participants_limit: number;
}

interface ApiResponse {
  items: ResultItem[];
  pagination: {
    total: number;
    pages: number;
    page: number;
    per_page: number;
  };
}

interface Winner {
  ticket_id: number;
  user_id: number;
  username: string;
  photo: string | null;
  country: string;
  selected_numbers: string;
}

// Mapping des codes de pays aux drapeaux
const countryFlags: Record<string, string> = {
  'Tunisie': '🇹🇳',
  'France': '🇫🇷',
  'Maroc': '🇲🇦',
  'Algérie': '🇩🇿',
  'Sénégal': '🇸🇳',
  'Côte d\'Ivoire': '🇨🇮',
  'Cameroun': '🇨🇲',
  'Mali': '🇲🇱',
  'Congo': '🇨🇬',
  'Afghanistan': '🇦🇫',
  // Ajoutez d'autres pays selon vos besoins
};

const Results = () => {
  const [results, setResults] = useState<ResultItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showReplayModal, setShowReplayModal] = useState(false);
  const [recordingUrl, setRecordingUrl] = useState<string | null>(null);
  const [loadingReplay, setLoadingReplay] = useState(false);
  const [currentReplayId, setCurrentReplayId] = useState<number | null>(null);
  const [selectedWinner, setSelectedWinner] = useState<any>(null);

  useEffect(() => {
    const fetchResults = async () => {
      try {
        setLoading(true);
        const token = getToken();
        if (!token) {
          throw new Error('No authentication token found');
        }

        const response = await fetch(`https://ilawinn.onrender.com/api/results?page=${currentPage}`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          }
        });

        if (!response.ok) {
          throw new Error(`Error fetching results: ${response.status} - ${response.statusText}`);
        }

        const data: ApiResponse = await response.json();
        console.log('API Response:', data);
        setResults(data.items);
        setTotalPages(data.pagination?.pages || 1);
        setError(null);
      } catch (err) {
        console.error('Error fetching results:', err);
        setError('Impossible de charger les résultats. Veuillez réessayer plus tard.');
      } finally {
        setLoading(false);
      }
    };

    fetchResults();
  }, [currentPage]);

  const formatDate = (dateString: string) => {
    if (!dateString) return 'Date non disponible';
    
    const options: Intl.DateTimeFormatOptions = { 
      year: 'numeric', 
      month: 'numeric', 
      day: 'numeric'
    };
    return new Date(dateString).toLocaleDateString('fr-FR', options);
  };

  const parseWinners = (winningNumbersStr: string): Winner[] => {
    if (!winningNumbersStr || winningNumbersStr === "[]") return [];
    
    try {
      const winners = JSON.parse(winningNumbersStr);
      return Array.isArray(winners) ? winners : [];
    } catch (e) {
      console.error('Error parsing winners:', e);
      return [];
    }
  };

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage);
    }
  };

  const handleViewReplay = async (drawId: number, winner: any = null) => {
    try {
      setLoadingReplay(true);
      setCurrentReplayId(drawId);
      setSelectedWinner(winner);
      setRecordingUrl(null);
      const token = getToken();
      if (!token) {
        throw new Error('No authentication token found');
      }

      const response = await fetch(`https://ilawinn.onrender.com/api/draws/${drawId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error(`Error fetching replay: ${response.status} - ${response.statusText}`);
      }

      const data = await response.json();
      
      if (data.recording_url) {
        setRecordingUrl(data.recording_url.trim());
      } else {
        setRecordingUrl(null);
      }
      
      setShowReplayModal(true);
    } catch (err) {
      console.error('Error fetching replay:', err);
      alert('Impossible de charger le replay. Veuillez réessayer plus tard.');
    } finally {
      setLoadingReplay(false);
    }
  };

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Desktop Sidebar */}
      <Sidebar />
      
      {/* Main content */}
      <div className="flex-1 p-6 overflow-auto">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-3xl font-bold text-gray-800">Résultats des Tirages</h1>
          {totalPages > 1 && (
            <div className="flex items-center space-x-2">
              <button 
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage === 1}
                className={`px-3 py-1 rounded ${currentPage === 1 ? 'bg-gray-200 text-gray-500 cursor-not-allowed' : 'bg-yellow-500 text-white hover:bg-yellow-600'}`}
              >
                Précédent
              </button>
              <span className="text-gray-600">
                Page {currentPage} sur {totalPages}
              </span>
              <button 
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage === totalPages}
                className={`px-3 py-1 rounded ${currentPage === totalPages ? 'bg-gray-200 text-gray-500 cursor-not-allowed' : 'bg-yellow-500 text-white hover:bg-yellow-600'}`}
              >
                Suivant
              </button>
            </div>
          )}
        </div>
        
        <div className="bg-white rounded-lg shadow-md p-6">
          {loading ? (
            <div className="flex justify-center items-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-yellow-500"></div>
            </div>
          ) : error ? (
            <div className="text-center text-red-500 py-8">
              <p>{error}</p>
              <button 
                onClick={() => window.location.reload()}
                className="mt-4 bg-yellow-500 text-white px-4 py-2 rounded hover:bg-yellow-600 transition-colors"
              >
                Réessayer
              </button>
            </div>
          ) : results.length === 0 ? (
            <div className="text-center text-gray-500 py-8">
              <p>Aucun résultat disponible pour le moment.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {results.map((result) => {
                const winners = parseWinners(result.winning_numbers);
                const mainWinner = winners.length > 0 ? winners[0] : null;
                return (
                  <div 
                    key={result.id}
                    className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow"
                  >
                    {/* Partie supérieure avec fond bleu foncé */}
                    <div className="bg-indigo-900 p-6 relative">
                      <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 opacity-20">
                        <svg width="80" height="80" viewBox="0 0 24 24" fill="white">
                          <path d="M12,2A10,10 0 0,1 22,12A10,10 0 0,1 12,22A10,10 0 0,1 2,12A10,10 0 0,1 12,2M12,4A8,8 0 0,0 4,12A8,8 0 0,0 12,20A8,8 0 0,0 20,12A8,8 0 0,0 12,4M12,10.5A1.5,1.5 0 0,1 13.5,12A1.5,1.5 0 0,1 12,13.5A1.5,1.5 0 0,1 10.5,12A1.5,1.5 0 0,1 12,10.5Z" />
                        </svg>
                      </div>
                      <div className="flex justify-between items-center">
                         <div className="bg-indigo-950 text-white px-4 py-2 rounded-lg font-bold">
                           {result.name || `Tirage #${result.id}`}
                         </div>
                       </div>
                      <div className="h-1 w-32 bg-yellow-400 mt-2"></div>
                    </div>
                    
                    {/* Section gagnant principal */}
                    <div className="bg-gradient-to-r from-yellow-400 to-amber-600 p-4 rounded-t-lg">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center">
                          <div className="mr-4">
                            <svg width="40" height="40" viewBox="0 0 24 24" fill="#fff">
                              <circle cx="8" cy="16" r="3" />
                              <circle cx="16" cy="16" r="3" />
                              <circle cx="12" cy="10" r="3" />
                            </svg>
                          </div>
                          <div className="text-white font-bold text-xl uppercase">
                            GAGNANT PRINCIPAL
                          </div>
                        </div>
                        {mainWinner && (
                          <div className="bg-white text-amber-600 px-3 py-1 rounded-full font-bold text-sm">
                            {mainWinner.username || 'MOHAMED'}
                          </div>
                        )}
                      </div>
                    </div>
                    
                    {/* Section du gagnant avec nom et pays */}
                    {mainWinner && (
                      <div className="p-6 bg-white shadow-inner">
                        <div className="flex items-center mb-6">
                          <div className="relative mr-4">
                            <div className="w-20 h-20 rounded-full bg-gradient-to-r from-amber-300 to-yellow-500 flex items-center justify-center shadow-lg">
                              <svg width="36" height="36" viewBox="0 0 24 24" fill="#FFF">
                                <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" />
                              </svg>
                            </div>
                            <div className="absolute -bottom-1 -right-1 bg-amber-600 rounded-full p-2 shadow-md">
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="white">
                                <path d="M5,16L3,5L8.5,12L12,5L15.5,12L21,5L19,16H5M19,19A1,1 0 0,1 18,20H6A1,1 0 0,1 5,19V18H19V19Z" />
                              </svg>
                            </div>
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center">
                              <h3 className="text-2xl font-bold uppercase bg-clip-text text-transparent bg-gradient-to-r from-amber-600 to-yellow-500">{mainWinner.username || 'MOHAMED'}</h3>
                              <div className="ml-3 px-2 py-1 bg-amber-100 text-amber-800 text-xs rounded-full">GAGNANT</div>
                            </div>
                            <div className="flex items-center mt-3 bg-gradient-to-r from-blue-50 to-blue-100 px-4 py-2 rounded-lg shadow-sm">
                              <img 
                                src={`https://flagcdn.com/w40/${mainWinner.country.toLowerCase().substring(0, 2)}.png`} 
                                alt={mainWinner.country}
                                className="w-8 h-6 mr-3 border shadow-sm"
                                onError={(e) => {
                                  // Fallback to emoji flag if image fails to load
                                  const target = e.target as HTMLImageElement;
                                  target.style.display = 'none';
                                  target.nextSibling!.textContent = countryFlags[mainWinner.country] || '🏳️';
                                  (target.nextSibling as HTMLElement).className = 'mr-3 text-xl';
                                }}
                              />
                              <span className="hidden mr-3 text-xl"></span>
                              <span className="text-gray-700 font-medium">{mainWinner.country || 'Tunisie'}</span>
                            </div>
                          </div>
                        </div>
                        
                        {/* Numéro gagnant */}
                        <div className="bg-gradient-to-r from-amber-400 to-amber-600 text-white py-4 px-6 rounded-lg text-center mb-6 shadow-md transform hover:scale-105 transition-transform">
                          <div className="flex items-center justify-center">
                            <div className="bg-white text-amber-600 rounded-full w-10 h-10 flex items-center justify-center mr-3 shadow-inner">
                              <span className="text-2xl font-bold">#</span>
                            </div>
                            <span className="font-bold text-xl tracking-wider">NUMÉRO GAGNANT: {mainWinner.selected_numbers || '739470'}</span>
                          </div>
                        </div>
                        
                        {/* Date et résultat */}
                         <div className="flex justify-between items-center mb-4">
                           <div className="flex items-center text-gray-600">
                             <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center mr-3">
                               <FaCalendarAlt className="text-gray-500" />
                             </div>
                             <div>
                               <div className="text-xs text-gray-500">Date du tirage</div>
                               <div>{formatDate(result.draw_date || '')}</div>
                             </div>
                           </div>
                           <div className="bg-yellow-400 text-black px-4 py-2 rounded-full font-bold flex items-center">
                             <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" className="mr-2">
                               <path d="M5,16L3,5L8.5,12L12,5L15.5,12L21,5L19,16H5M19,19A1,1 0 0,1 18,20H6A1,1 0 0,1 5,19V18H19V19Z" />
                             </svg>
                             RÉSULTAT
                           </div>
                         </div>
                         
                         {/* Bouton Voir le replay */}
                         <button 
                           onClick={() => handleViewReplay(result.id, mainWinner)}
                           className="w-full bg-indigo-900 hover:bg-indigo-800 text-white py-3 rounded-lg font-bold flex items-center justify-center transition-colors"
                           disabled={loadingReplay}
                         >
                           <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" className="mr-2">
                             <path d="M12,20C7.59,20 4,16.41 4,12C4,7.59 7.59,4 12,4C16.41,4 20,7.59 20,12C20,16.41 16.41,20 12,20M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M10,16.5L16,12L10,7.5V16.5Z" />
                           </svg>
                           {loadingReplay && result.id === currentReplayId ? 'CHARGEMENT...' : 'VOIR LE REPLAY'}
                         </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
          
          {/* Pagination au bas de page */}
          {!loading && !error && results.length > 0 && totalPages > 1 && (
            <div className="flex justify-center mt-8">
              <div className="flex items-center space-x-2">
                <button 
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1}
                  className={`px-3 py-1 rounded ${currentPage === 1 ? 'bg-gray-200 text-gray-500 cursor-not-allowed' : 'bg-yellow-500 text-white hover:bg-yellow-600'}`}
                >
                  Précédent
                </button>
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  // Afficher les pages autour de la page courante
                  let pageToShow;
                  if (totalPages <= 5) {
                    pageToShow = i + 1;
                  } else if (currentPage <= 3) {
                    pageToShow = i + 1;
                  } else if (currentPage >= totalPages - 2) {
                    pageToShow = totalPages - 4 + i;
                  } else {
                    pageToShow = currentPage - 2 + i;
                  }
                  
                  return (
                    <button
                      key={i}
                      onClick={() => handlePageChange(pageToShow)}
                      className={`w-8 h-8 flex items-center justify-center rounded ${
                        currentPage === pageToShow 
                          ? 'bg-yellow-500 text-white' 
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      {pageToShow}
                    </button>
                  );
                })}
                <button 
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage === totalPages}
                  className={`px-3 py-1 rounded ${currentPage === totalPages ? 'bg-gray-200 text-gray-500 cursor-not-allowed' : 'bg-yellow-500 text-white hover:bg-yellow-600'}`}
                >
                  Suivant
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modal de Replay */}
      <AnimatePresence>
        {showReplayModal && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50 backdrop-blur-sm"
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="bg-gradient-to-b from-gray-50 to-gray-100 rounded-xl p-6 max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-yellow-200"
            >
              <div className="flex justify-between items-center mb-6 border-b border-yellow-200 pb-4">
                <h2 className="text-2xl font-bold text-gray-800 flex items-center">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-yellow-500 mr-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  Replay du tirage
                </h2>
                <button 
                  onClick={() => setShowReplayModal(false)}
                  className="text-gray-500 hover:text-red-600 transition-colors duration-200 bg-white rounded-full p-2 shadow-md hover:shadow-lg"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              
              <div className="flex flex-col items-center justify-center min-h-[300px] bg-black rounded-lg overflow-hidden">
                {recordingUrl ? (
                  <video 
                    controls 
                    autoPlay 
                    className="w-full h-full max-h-[600px]"
                    src={recordingUrl}
                  >
                    Votre navigateur ne supporte pas la lecture de vidéos.
                  </video>
                ) : (
                  <div className="text-white text-xl">Vidéo non disponible</div>
                )}
              </div>
              
              <div className="mt-6 flex justify-end">
                <button 
                  onClick={() => setShowReplayModal(false)}
                  className="bg-gradient-to-r from-amber-500 to-yellow-500 text-white px-6 py-3 rounded-lg hover:from-amber-600 hover:to-yellow-600 shadow-md hover:shadow-lg transition-all duration-200 font-semibold"
                >
                  Fermer
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Results;
