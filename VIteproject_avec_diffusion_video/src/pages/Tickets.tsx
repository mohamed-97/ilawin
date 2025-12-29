import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FaHome, FaTicketAlt, FaVideo, FaGift, FaChevronLeft, FaChevronRight } from 'react-icons/fa';
import { FiMenu, FiX, FiClock } from 'react-icons/fi';
import { fetchTickets, type Ticket } from '../services/ticketService';
import { getWalletInfo } from '../services/walletService';
import { getLiveDrawsMap } from '../services/liveDrawService';
import LiveButton from '../components/LiveButton';
import Sidebar from '../components/Sidebar';

const TicketsPage: React.FC = () => {
  const navigate = useNavigate();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [walletBalance, setWalletBalance] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalTickets, setTotalTickets] = useState(0);
  const [liveDrawsMap, setLiveDrawsMap] = useState<Record<number, any>>({});

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);
  
  // Check for live draws
  useEffect(() => {
    const fetchLiveDraws = async () => {
      try {
        const drawsMap = await getLiveDrawsMap();
        setLiveDrawsMap(drawsMap);
      } catch (error) {
        console.error('Error fetching live draws:', error);
        setLiveDrawsMap({});
      }
    };
    
    fetchLiveDraws();
    
    // Check every 30 seconds for live draws
    const interval = setInterval(fetchLiveDraws, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const loadData = async () => {
      try {
        const wallet = await getWalletInfo();
        setWalletBalance(wallet.balance);

        const response = await fetchTickets(currentPage);
        // Les tickets sont déjà triés dans ticketService.ts
        setTickets(response.tickets);
        setTotalPages(response.pagination.pages);
        setTotalTickets(response.pagination.total);
      } catch (err) {
        console.error(err);
      }
    };
    loadData();
  }, [currentPage]);

  const toggleMobileMenu = () => setIsMobileMenuOpen(!isMobileMenuOpen);

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Desktop Sidebar */}
      <Sidebar />

      {/* Mobile menu button */}
      {isMobile && (
        <div className="fixed top-4 left-4 z-50">
          <button
            className="bg-black text-white p-2 rounded-md"
            onClick={toggleMobileMenu}
          >
            {isMobileMenuOpen ? <FiX className="w-6 h-6" /> : <FiMenu className="w-6 h-6" />}
          </button>
        </div>
      )}

      {/* Mobile Menu Drawer */}
      {isMobile && isMobileMenuOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-90 z-40 flex flex-col items-center justify-center">
          <div className="text-2xl font-bold text-white mb-8">IlaWinn</div>
          <div className="flex flex-col items-center space-y-6">
            <Link
              to="/home"
              className="flex items-center space-x-3 p-3 rounded-lg text-white"
              onClick={toggleMobileMenu}
            >
              <FaHome className="h-7 w-7" />
              <span>Accueil</span>
            </Link>
            <Link
              to="/tickets"
              className="flex items-center space-x-3 p-3 rounded-lg bg-white text-black"
              onClick={toggleMobileMenu}
            >
              <FaTicketAlt className="h-7 w-7" />
              <span>Tickets</span>
            </Link>
            <Link
              to="/live-draw"
              className="flex items-center space-x-3 p-3 rounded-lg text-white"
              onClick={toggleMobileMenu}
            >
              <FaVideo className="h-7 w-7" />
              <span>Live Draw</span>
            </Link>
            <Link
              to="/results"
              className="flex items-center space-x-3 p-3 rounded-lg text-white"
              onClick={toggleMobileMenu}
            >
              <FaGift className="h-7 w-7" />
              <span>Résultats</span>
            </Link>
          </div>
        </div>
      )}

      {/* Main content */}
      <div className={`flex-1 overflow-y-auto ${isMobile ? 'p-4 pt-16 pb-16' : 'p-6'} bg-gray-100`}>
        {/* Header */}
        <div className={`${isMobile ? 'flex-col space-y-4' : 'flex justify-between items-center'} mb-8`}>
          <div className="flex items-center">
            <h1 className={`${isMobile ? 'text-3xl' : 'text-4xl'} font-bold`}>My Tickets</h1>
          </div>
          <div
            className="bg-white rounded-full px-6 py-3 border border-gray-200 shadow-sm cursor-pointer"
            onClick={() => navigate('/wallet')}
          >
            <div className="flex items-center">
              <div className="bg-green-500 text-white p-1 rounded mr-2">€</div>
              <span className="text-xl font-semibold">{walletBalance.toFixed(2)} €</span>
            </div>
          </div>
        </div>

        {/* Tickets list */}
        {/* Tickets list */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 pb-16">
          {tickets.map(ticket => (
            <div
              key={ticket.id}
              className="relative group hover:transform hover:scale-105 transition-all duration-300"
            >
              {liveDrawsMap[ticket.draw_id] && (
                <div className="absolute -top-3 -right-3 z-20 animate-bounce">
                  <LiveButton drawId={ticket.draw_id.toString()} />
                </div>
              )}
              
              <div className="bg-white rounded-3xl overflow-hidden shadow-xl border border-gray-100 flex flex-col h-full">
                {/* Header Section */}
                <div className="bg-gradient-to-r from-indigo-900 to-indigo-800 p-6 relative overflow-hidden">
                  <div className="absolute top-0 right-0 -mr-8 -mt-8 w-24 h-24 bg-white opacity-10 rounded-full blur-xl"></div>
                  <div className="absolute bottom-0 left-0 -ml-8 -mb-8 w-24 h-24 bg-yellow-400 opacity-10 rounded-full blur-xl"></div>
                  
                  <div className="flex justify-between items-start mb-4">
                    <div className="bg-white/20 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-semibold text-white border border-white/10">
                      TICKET #{ticket.id}
                    </div>
                    <div className={`px-3 py-1 rounded-full text-xs font-bold shadow-sm ${
                      ticket.active 
                        ? 'bg-green-400 text-green-900' 
                        : 'bg-gray-200 text-gray-600'
                    }`}>
                      {ticket.active ? 'ACTIF' : 'TERMINÉ'}
                    </div>
                  </div>
                  
                  <h3 className="text-xl font-bold text-white mb-2 line-clamp-2 min-h-[3.5rem] leading-tight">
                    {ticket.name}
                  </h3>
                </div>

                {/* Body Section */}
                <div className="p-6 flex-grow flex flex-col justify-between bg-gradient-to-b from-white to-gray-50">
                  <div className="mb-6">
                    <p className="text-xs uppercase tracking-wider text-gray-400 font-bold mb-3 flex items-center">
                      <FaTicketAlt className="mr-2 text-yellow-500" />
                      Vos Numéros
                    </p>
                    <div className="bg-gray-100 rounded-xl p-4 border-2 border-dashed border-gray-200 group-hover:border-yellow-400 transition-colors">
                      <p className="text-3xl font-black text-center text-gray-800 tracking-widest font-mono">
                        {ticket.numbers}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-gray-100 pt-4">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600 shadow-sm">
                        <FiClock className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-xs text-gray-400 font-medium">Date du tirage</p>
                        <p className="text-sm font-bold text-gray-700">
                          {new Date(ticket.purchase_date).toLocaleDateString('fr-FR', { 
                            day: 'numeric', 
                            month: 'long',
                            year: 'numeric'
                          })}
                        </p>
                      </div>
                    </div>
                    
                    {ticket.prize && (
                      <div className="flex flex-col items-end">
                        <p className="text-xs text-gray-400 font-medium">Gain potentiel</p>
                        <p className="text-sm font-bold text-green-600">
                          {ticket.prize.value} €
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Decorative Bottom Bar */}
                <div className="h-1.5 w-full bg-gradient-to-r from-yellow-400 via-orange-500 to-red-500"></div>
              </div>
            </div>
          ))}
        </div>

        {/* Pagination Controls */}
        {totalPages > 1 && (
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
        )}
      </div>
    </div>
  );
};

export default TicketsPage;
