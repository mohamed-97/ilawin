import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { FaHome, FaTicketAlt, FaVideo, FaGift } from 'react-icons/fa';
import { getWalletInfo } from '../services/walletService';

const Sidebar: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [walletBalance, setWalletBalance] = useState(0);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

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

  const isActive = (path: string) => {
    if (path === '/home' && (location.pathname === '/home' || location.pathname === '/')) return true;
    if (path === '/live-draw' && location.pathname.includes('/live-draw')) return true;
    return location.pathname.startsWith(path);
  };

  if (isMobile) return null;

  return (
    <div className="w-64 bg-black text-white flex flex-col items-center py-8 shadow-2xl z-10 transition-all duration-300 h-screen sticky top-0">
      <div className="mb-12 flex flex-col items-center">
         <div className="text-3xl font-extrabold tracking-tighter bg-clip-text text-transparent bg-gradient-to-r from-yellow-400 to-yellow-600 mb-2">
           IlaWinn
         </div>
         <div className="h-1 w-16 bg-gradient-to-r from-yellow-400 to-transparent rounded-full"></div>
      </div>
      
      <div className="flex flex-col w-full px-4 space-y-4 flex-grow">
        <Link 
          to="/home" 
          className={`flex items-center space-x-4 px-6 py-4 rounded-xl transition-all duration-300 group ${
            isActive('/home')
              ? 'bg-gradient-to-r from-yellow-500 to-yellow-600 text-black shadow-lg transform scale-105 font-bold' 
              : 'text-gray-400 hover:bg-gray-900 hover:text-white'
          }`}
        >
          <FaHome className={`text-xl ${isActive('/home') ? 'text-black' : 'text-gray-500 group-hover:text-yellow-400'} transition-colors`} />
          <span className="text-sm tracking-wide">Accueil</span>
        </Link>
        
        <Link 
          to="/tickets" 
          className={`flex items-center space-x-4 px-6 py-4 rounded-xl transition-all duration-300 group ${
            isActive('/tickets')
              ? 'bg-gradient-to-r from-yellow-500 to-yellow-600 text-black shadow-lg transform scale-105 font-bold' 
              : 'text-gray-400 hover:bg-gray-900 hover:text-white'
          }`}
        >
          <FaTicketAlt className={`text-xl ${isActive('/tickets') ? 'text-black' : 'text-gray-500 group-hover:text-yellow-400'} transition-colors`} />
          <span className="text-sm tracking-wide">Mes Tickets</span>
        </Link>
        
        <Link 
          to="/live-draw" 
          className={`flex items-center space-x-4 px-6 py-4 rounded-xl transition-all duration-300 group ${
            isActive('/live-draw')
              ? 'bg-gradient-to-r from-red-500 to-red-600 text-white shadow-lg transform scale-105 font-bold' 
              : 'text-gray-400 hover:bg-gray-900 hover:text-white'
          }`}
        >
          <div className="relative">
            <FaVideo className={`text-xl ${isActive('/live-draw') ? 'text-white' : 'text-gray-500 group-hover:text-red-500'} transition-colors`} />
            <span className="absolute -top-1 -right-1 flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
            </span>
          </div>
          <span className="text-sm tracking-wide">Live Draw</span>
        </Link>
        
        <Link 
          to="/results" 
          className={`flex items-center space-x-4 px-6 py-4 rounded-xl transition-all duration-300 group ${
            isActive('/results')
              ? 'bg-gradient-to-r from-yellow-500 to-yellow-600 text-black shadow-lg transform scale-105 font-bold' 
              : 'text-gray-400 hover:bg-gray-900 hover:text-white'
          }`}
        >
          <FaGift className={`text-xl ${isActive('/results') ? 'text-black' : 'text-gray-500 group-hover:text-yellow-400'} transition-colors`} />
          <span className="text-sm tracking-wide">Résultats</span>
        </Link>
      </div>

      <div className="mt-auto pb-8 w-full px-4">
         <div className="bg-gradient-to-br from-gray-800 to-black rounded-xl p-4 border border-gray-700">
           <div className="flex items-center space-x-3 mb-2">
             <div className="w-8 h-8 rounded-full bg-yellow-500 flex items-center justify-center text-black font-bold text-xs">
               user
             </div>
             <div>
               <p className="text-xs text-gray-400">Solde actuel</p>
               <p className="text-sm font-bold text-white">{walletBalance.toFixed(2)} €</p>
             </div>
           </div>
           <button 
             onClick={() => navigate('/wallet')}
             className="w-full mt-2 bg-gray-700 hover:bg-gray-600 text-white text-xs py-2 rounded-lg transition-colors"
           >
             Gérer mon portefeuille
           </button>
         </div>
      </div>
    </div>
  );
};

export default Sidebar;
