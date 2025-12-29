import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FaHome, FaTicketAlt, FaVideo, FaGift, FaCalendarAlt } from 'react-icons/fa';
import { FiMenu, FiX } from 'react-icons/fi';
import { getUpcomingDraws } from '../services/drawService';
import { getWalletInfo } from '../services/walletService';
import { getLiveDrawsMap, getLiveDraws } from '../services/liveDrawService';
import type { LiveDraw } from '../services/liveDrawService';
import type { Draw } from '../services/drawService';
import LiveButton from '../components/LiveButton';

// Billiard balls icon for the draws
const BilliardBallsIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" className="w-20 h-20 mx-auto">
    <circle cx="50" cy="30" r="20" fill="black" />
    <circle cx="50" cy="30" r="18" fill="white" />
    <text x="50" y="35" textAnchor="middle" fontSize="24" fontWeight="bold">8</text>
    <circle cx="30" cy="60" r="20" fill="black" />
    <circle cx="30" cy="60" r="18" fill="white" />
    <text x="30" y="65" textAnchor="middle" fontSize="24" fontWeight="bold">3</text>
    <circle cx="70" cy="60" r="20" fill="black" />
    <circle cx="70" cy="60" r="18" fill="white" />
    <text x="70" y="65" textAnchor="middle" fontSize="24" fontWeight="bold">6</text>
  </svg>
);

import Sidebar from '../components/Sidebar';

export default function Home() {
  const [activeTab, setActiveTab] = useState('home');
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [upcomingDraws, setUpcomingDraws] = useState<Draw[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingLive, setIsLoadingLive] = useState(true);
  const [walletBalance, setWalletBalance] = useState(0);
  const [liveDrawsMap, setLiveDrawsMap] = useState<Record<number, any>>({});
  const [liveDraws, setLiveDraws] = useState<LiveDraw[]>([]);
  const navigate = useNavigate();
  
  // Carousel slides data - will be replaced with actual draws
  const [carouselSlides, setCarouselSlides] = useState<Array<{
    title: string;
    id: number;
    ticketId: string;
    description?: string;
    price?: number;
    date?: string;
    image?: string | null;
    drawData?: any;
  }>>([]);
  
  // Auto-rotate carousel
  useEffect(() => {
    if (carouselSlides.length > 0) {
      const interval = setInterval(() => {
        setCurrentSlide((prev) => (prev + 1) % carouselSlides.length);
      }, 4000); // Change slide every 4 seconds
      return () => clearInterval(interval);
    }
  }, [carouselSlides.length]);
  
  // Fetch upcoming draws
  useEffect(() => {
    const fetchDraws = async () => {
      try {
        setIsLoading(true);
        const draws = await getUpcomingDraws();
        
        // S'assurer que tous les tirages sont affichés, même s'ils ne sont pas correctement formatés
        console.log("Tirages reçus:", draws);
        
        // Filtrer les tirages null ou undefined
        const validDraws = draws.filter(draw => draw !== null && draw !== undefined);
        console.log("Tirages valides:", validDraws);
        
        setUpcomingDraws(validDraws);
        
        if (validDraws.length > 0) {
          const featuredDraws = validDraws.slice(0, 3).map((draw, index) => ({
            title: draw.name || "Tirage sans nom",
            id: index,
            ticketId: draw.id ? draw.id.toString() : "0",
            description: draw.description || "Pas de description disponible",
            price: draw.ticket_price || 0,
            date: draw.draw_date || "Date non spécifiée",
            image: draw.images && draw.images.length > 0 ? draw.images[0] : null,
            drawData: draw
          }));
          
          setCarouselSlides(featuredDraws);
        }
      } catch (error) {
        console.error('Error fetching upcoming draws:', error);
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchDraws();
  }, []);
  
  // Fetch wallet balance
  useEffect(() => {
    const fetchWallet = async () => {
      try {
        const walletData = await getWalletInfo();
        setWalletBalance(walletData.balance);
      } catch (error) {
        console.error('Error fetching wallet balance:', error);
      }
    };
    fetchWallet();
  }, []);
  
  // Detect screen size
  useEffect(() => {
    const checkIfMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkIfMobile();
    window.addEventListener('resize', checkIfMobile);
    return () => window.removeEventListener('resize', checkIfMobile);
  }, []);
  
  // Check for live draws
  useEffect(() => {
    const fetchLiveDraws = async (showLoading = true) => {
      try {
        if (showLoading) setIsLoadingLive(true);
        
        // Récupérer la liste des tirages en direct
        const liveDraw = await getLiveDraws();
        console.log('Live draws in Home:', liveDraw);
        // console.log('DONNÉES DE TIRAGE EN DIRECT REÇUES:', JSON.stringify(liveDraw, null, 2));
        
        if (Array.isArray(liveDraw) && liveDraw.length > 0) {
          setLiveDraws(liveDraw);
          
          // Create a map for the live draws
          const newDrawsMap = {};
          liveDraw.forEach(draw => {
            if (draw && draw.id) {
              (newDrawsMap as Record<number, boolean>)[draw.id] = true;
            }
          });
          
          setLiveDrawsMap(newDrawsMap);
          console.log('Created live draws map:', newDrawsMap);
        } else {
          console.log('No live draws found or invalid response');
          // Don't clear live draws if it's a background update to avoid flickering
          if (showLoading) {
            setLiveDraws([]);
            setLiveDrawsMap({});
          }
        }
      } catch (error) {
        console.error('Error fetching live draws:', error);
        if (showLoading) {
          setLiveDrawsMap({});
          setLiveDraws([]);
        }
      } finally {
        if (showLoading) setIsLoadingLive(false);
      }
    };
    
    // Initial fetch
    fetchLiveDraws(true);
    
    // Check every 3 seconds for live draws
    const interval = setInterval(() => fetchLiveDraws(false), 3000);
    return () => clearInterval(interval);
  }, []);
  
  return (
    <div className="flex h-screen bg-white">
      {/* Mobile menu button */}
      {isMobile && (
        <div className="fixed top-4 left-4 z-50">
          <button 
            className="bg-black text-white p-2 rounded-md"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          >
            {isMobileMenuOpen ? <FiX className="w-6 h-6" /> : <FiMenu className="w-6 h-6" />}
          </button>
        </div>
      )}
      
      {/* Sidebar - Desktop */}
      <Sidebar />
      
      {/* Mobile Menu Dropdown */}
      {isMobile && isMobileMenuOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-90 z-40 flex flex-col items-center justify-center">
          <div className="text-2xl font-bold text-white mb-8">IlaWinn</div>
          
          <div className="flex flex-col items-center space-y-6">
            <Link 
              to="/home" 
              className={`flex items-center space-x-3 p-3 rounded-lg ${activeTab === 'home' ? 'bg-white text-black' : 'text-white'}`}
              onClick={() => { setActiveTab('home'); setIsMobileMenuOpen(false); }}
            >
              <FaHome className="h-7 w-7" />
              <span>Accueil</span>
            </Link>
            
            <Link 
              to="/tickets" 
              className={`flex items-center space-x-3 p-3 rounded-lg ${activeTab === 'tickets' ? 'bg-white text-black' : 'text-white'}`}
              onClick={() => { setActiveTab('tickets'); setIsMobileMenuOpen(false); }}
            >
              <FaTicketAlt className="h-7 w-7" />
              <span>Tickets</span>
            </Link>
            
            <Link 
              to="/live-draw/1" 
              className={`flex items-center space-x-3 p-3 rounded-lg ${activeTab === 'live-draw' ? 'bg-white text-black' : 'text-white'}`}
              onClick={() => { setActiveTab('live-draw'); setIsMobileMenuOpen(false); }}
            >
              <FaVideo className="h-7 w-7" />
              <span>Live Draw</span>
            </Link>
            
            <Link 
              to="/results" 
              className={`flex items-center space-x-3 p-3 rounded-lg ${activeTab === 'results' ? 'bg-white text-black' : 'text-white'}`}
              onClick={() => { setActiveTab('results'); setIsMobileMenuOpen(false); }}
            >
              <FaGift className="h-7 w-7" />
              <span>Résultats</span>
            </Link>
          </div>
        </div>
      )}
      
      {/* Main content */}
      <div className={`flex-1 overflow-y-auto ${isMobile ? 'p-4 pt-16' : 'p-6'}`}>
        {/* Header */}
        <div className={`${isMobile ? 'flex-col space-y-4' : 'flex justify-between items-center'} mb-8`}>
          <div className="flex items-center">
            <h1 className={`${isMobile ? 'text-3xl' : 'text-4xl'} font-bold`}>Home</h1>
          </div>
          <div className="bg-white rounded-full px-6 py-3 border border-gray-200 shadow-sm cursor-pointer" onClick={() => navigate('/wallet')}>
            <div className="flex items-center">
              <div className="bg-green-500 text-white p-1 rounded mr-2">€</div>
              <span className="text-xl font-semibold">{walletBalance.toFixed(2)} €</span>
            </div>
          </div>
        </div>
        

        
        {/* Featured section - Carousel */}
        <div className="mb-12">
          <h2 className={`${isMobile ? 'text-xl' : 'text-2xl'} font-bold mb-4`}>À LA UNE</h2>
          <div className="relative overflow-hidden rounded-xl mx-auto max-w-4xl">
            <div 
              className="flex transition-transform duration-700 ease-in-out" 
              style={{ transform: `translateX(-${currentSlide * 100}%)` }}
            >
              {carouselSlides.map((slide, index) => (
                <div 
                  key={slide.id} 
                  className="min-w-full bg-gradient-to-b from-indigo-900 to-black rounded-xl p-4 cursor-pointer relative h-[300px] w-full flex-shrink-0"
                  onClick={() => navigate(`/draw/${slide.drawData.id}`, { state: { draw: slide.drawData } })}

                >
                  {slide.image ? (
                    <div className="absolute top-0 left-0 w-full h-full">
                      <img 
                        src={slide.image}
                        alt={slide.title} 
                        className="w-full h-full object-cover rounded-xl opacity-30"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                          const icon = e.currentTarget.parentElement?.nextElementSibling;
                          if (icon) icon.classList.remove('hidden');
                        }}
                      />
                    </div>
                  ) : null}
                  
                  <div className={`absolute top-2 right-2 opacity-20 ${slide.image ? 'hidden' : ''}`}>
                    <BilliardBallsIcon />
                  </div>
                  
                  <div className="relative z-10">
                    <h3 className={`${isMobile ? 'text-lg' : 'text-xl'} font-bold text-white mt-2`}>{slide.title}</h3>
                    {slide.description && (
                      <p className="text-white text-opacity-80 mt-1 mb-3 text-sm line-clamp-2">{slide.description}</p>
                    )}
                    <div className={`${isMobile ? 'flex flex-col space-y-1' : 'flex justify-between'} mt-3`}>
                      {slide.price && (
                        <div className="bg-gray-800 text-white px-2 py-1 rounded-full flex items-center text-sm">
                          <span className="mr-1">🎟️</span>
                          <span>{slide.price} €</span>
                        </div>
                      )}
                      {slide.date && (
                        <div className="bg-gray-800 text-white px-2 py-1 rounded-full flex items-center text-sm">
                          <FaCalendarAlt className="mr-1 text-xs" />
                          <span className="text-xs">Finit le {new Date(slide.date).toLocaleDateString()}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
            
            {/* Pagination dots */}
            <div className="flex justify-center mt-4 space-x-2">
              {carouselSlides.map((slide, index) => (
                <button 
                  key={slide.id}
                  onClick={() => setCurrentSlide(index)}
                  className={`h-2 w-2 rounded-full ${currentSlide === index ? 'bg-black' : 'bg-gray-400'}`}
                  aria-label={`Go to slide ${index + 1}`}
                />
              ))}
            </div>
          </div>
        </div>
        
        {/* Live draws section - Always show this section */}
        <div className="mb-8">
          <div className="flex justify-between items-center mb-4">
            <h2 className={`${isMobile ? 'text-xl' : 'text-2xl'} font-bold text-red-600`}>TIRAGES EN DIRECT</h2>
            <div className="bg-red-100 text-red-600 rounded-full px-3 py-1">
              <span className="font-semibold">{liveDraws.length}</span>
            </div>
          </div>
          
          {isLoadingLive && (
            <div className="flex justify-center items-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-red-600"></div>
            </div>
          )}
          
          {!isLoadingLive && liveDraws.length === 0 && (
            <div className="bg-gray-100 rounded-xl p-8 text-center">
              <p className="text-gray-500 text-lg">Aucun tirage en direct pour le moment.</p>
            </div>
          )}
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {!isLoadingLive && liveDraws.map((liveDraw) => liveDraw && (
              <div 
                key={liveDraw.id}
                onClick={() => navigate(`/live-draw/${liveDraw.id}`, { state: { drawId: liveDraw.draw_id } })}
                className="bg-white border border-red-200 rounded-xl shadow-md overflow-hidden cursor-pointer relative hover:shadow-lg transition-shadow duration-300 flex flex-col h-full group"
              >
                <div className="absolute top-2 right-2 z-10">
                  <LiveButton drawId={liveDraw.id ? liveDraw.id.toString() : ''} />
                </div>
                
                <div className="h-48 relative overflow-hidden bg-gray-100">
                  {liveDraw.images && liveDraw.images.length > 0 ? (
                    <img 
                      src={typeof liveDraw.images[0] === 'string' ? liveDraw.images[0].replace(/"/g, '') : ''}
                      alt={liveDraw.name} 
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                        const parent = e.currentTarget.parentElement;
                        // Fallback to gradient if image fails
                        if (parent) {
                          // Create a fallback div manually or just hide image and show fallback sibling if I structured it that way
                          // Simpler: just replace the content
                          const fallbackDiv = document.createElement('div');
                          fallbackDiv.className = "w-full h-full bg-gradient-to-r from-red-500 to-red-700 flex items-center justify-center group-hover:scale-105 transition-transform duration-500";
                          fallbackDiv.innerHTML = `<span class="text-white text-4xl font-bold opacity-30">${liveDraw.name.charAt(0)}</span>`;
                          parent.appendChild(fallbackDiv);
                        }
                      }}
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-r from-red-500 to-red-700 flex items-center justify-center group-hover:scale-105 transition-transform duration-500">
                      <span className="text-white text-4xl font-bold opacity-30">{liveDraw.name.charAt(0)}</span>
                      <FaVideo className="text-white text-5xl absolute opacity-80" />
                    </div>
                  )}
                </div>
                
                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <h2 className="text-lg font-bold mb-1 text-gray-800 line-clamp-1">{liveDraw.name}</h2>
                    <div className="flex items-center text-red-600 mb-3 text-sm font-medium">
                      <span className="animate-pulse mr-2">●</span> En direct
                    </div>
                  </div>
                  
                  <div className="border-t border-gray-100 pt-3 mt-2 flex justify-between items-center">
                    <div>
                      <p className="text-xs text-gray-500">Prix</p>
                      <p className="font-bold text-red-600">
                        {liveDraw.ticket_price !== undefined ? `${liveDraw.ticket_price} €` : `${liveDraw.prize_amount} ${liveDraw.currency}`}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-gray-500">Participants</p>
                      <p className="font-bold text-gray-800">{liveDraw.participants_count}</p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
        
        {/* Upcoming draws section */}
        <div>
          <div className="flex justify-between items-center mb-4">
            <h2 className={`${isMobile ? 'text-xl' : 'text-2xl'} font-bold`}>PROCHAINS TIRAGES</h2>
            <div className="bg-gray-200 rounded-full px-3 py-1">
              <span className="font-semibold">{upcomingDraws.length}</span>
            </div>
          </div>
          
          {isLoading && (
            <div className="flex justify-center items-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-black"></div>
            </div>
          )}
          
          {!isLoading && upcomingDraws.length === 0 && (
            <div className="bg-gray-100 rounded-xl p-8 text-center">
              <p className="text-gray-500 text-lg">Aucun tirage à venir pour le moment.</p>
            </div>
          )}
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {!isLoading && upcomingDraws.map((draw) => draw && (
              <div 
                key={draw.id}
                onClick={() => navigate(`/draw/${draw.id}`, { state: { draw } })}
                className="bg-white border border-gray-200 rounded-xl shadow-md overflow-hidden cursor-pointer relative hover:shadow-lg transition-shadow duration-300 flex flex-col h-full group"
              >
                {/* Toujours afficher le bouton Live si le tirage est en direct */}
                {draw.id && liveDrawsMap[draw.id] && (
                  <div className="absolute top-2 right-2 z-10">
                    <LiveButton drawId={draw.id.toString()} />
                  </div>
                )}
                
                <div className="h-48 relative overflow-hidden bg-gray-100">
                  {draw.images && draw.images.length > 0 ? (
                    <img 
                      src={typeof draw.images[0] === 'string' ? draw.images[0].replace(/"/g, '') : ''}
                      alt={draw.name} 
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                        const parent = e.currentTarget.parentElement;
                        if (parent) {
                          parent.className = 'w-full h-full bg-gradient-to-r from-yellow-300 to-yellow-500 flex items-center justify-center group-hover:scale-105 transition-transform duration-500';
                          parent.innerHTML = `<span class="text-white text-4xl font-bold opacity-30">${draw.name.charAt(0)}</span>`;
                        }
                      }}
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-r from-yellow-300 to-yellow-500 flex items-center justify-center group-hover:scale-105 transition-transform duration-500">
                      <span className="text-white text-4xl font-bold opacity-30">{draw.name.charAt(0)}</span>
                    </div>
                  )}
                </div>
                
                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <h2 className="text-lg font-bold mb-1 text-gray-800 line-clamp-1">{draw.name}</h2>
                    <p className="text-sm text-gray-500 mb-3 line-clamp-2">{draw.description}</p>
                  </div>
                  
                  <div className="border-t border-gray-100 pt-3 mt-2 flex justify-between items-center">
                    <div>
                      <p className="text-xs text-gray-500">Prix du ticket</p>
                      <span className="text-yellow-600 font-bold text-lg">{draw.ticket_price.toFixed(2)} €</span>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-gray-500">Date</p>
                      <span className="text-sm font-medium text-gray-700">
                        {draw.draw_date ? new Date(draw.draw_date).toLocaleDateString() : 'Non définie'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
