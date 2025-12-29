import React, { useEffect, useState, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { FaHome, FaTicketAlt, FaVideo, FaGift } from 'react-icons/fa';
import io, { Socket } from 'socket.io-client';
// Définir directement l'URL du socket pour éviter l'erreur d'importation
const SOCKET_URL = 'https://ilawinn.onrender.com';

// Composant Flag simple pour afficher le drapeau d'un pays
const Flag = ({ country, title }: { country: string, title?: string }) => {
  // Mapping simple des codes de pays vers les emojis de drapeaux
  const countryFlags = {
    'France': '🇫🇷',
    'Belgique': '🇧🇪',
    'Suisse': '🇨🇭',
    'Canada': '🇨🇦',
    'Maroc': '🇲🇦',
    'Algérie': '🇩🇿',
    'Tunisie': '🇹🇳',
    'Sénégal': '🇸🇳',
    'Côte d\'Ivoire': '🇨🇮',
    // Ajouter d'autres pays au besoin
  };

  const flag = (countryFlags as Record<string, string>)[country] || '🏳️';
  
  return <span title={title} className="text-xl">{flag}</span>;
};

// Composant pour l'animation du tirage
const DrawAnimation = ({ isRunning, winningNumbers, progress }: { isRunning: boolean, winningNumbers: string[], progress: number }) => (
  <div className="flex flex-col items-center justify-center py-8">
    <div className="w-full max-w-md bg-background-light rounded-full h-4 mb-6">
      <div 
        className="bg-primary-accent h-4 rounded-full transition-all duration-500 ease-out" 
        style={{ width: `${progress}%` }}
      ></div>
    </div>
    <div className="text-center">
      <p className="text-text-light text-lg mb-4">Tirage en cours...</p>
      <div className="flex justify-center space-x-3">
        {Array(5).fill(0).map((_, i) => (
          <div key={i} className={`w-12 h-12 rounded-full flex items-center justify-center text-xl font-bold 
            ${isRunning ? 'bg-gray-700 animate-pulse' : 'bg-amber-500'}`}>
            {winningNumbers[i] || '?'}
          </div>
        ))}
      </div>
    </div>
  </div>
);

const LiveDrawPage = () => {
  const { drawId } = useParams();
  const socketRef = useRef<Socket | null>(null);

  // State management for multi-phase draw
  const [currentPhase, setCurrentPhase] = useState('connecting');
  const [statusMessage, setStatusMessage] = useState('Initializing...');
  const [drawProgress, setDrawProgress] = useState(0);
  const [presentedParticipants, setPresentedParticipants] = useState<any[]>([]);
  const [announcedWinners, setAnnouncedWinners] = useState<any[]>([]);
  const [finalWinners, setFinalWinners] = useState<any[]>([]);
  
  // State for socket messages
  const [socketMessages, setSocketMessages] = useState<{event: string, data: any, timestamp: string}[]>([]);
  // State for raw polling responses
  const [rawResponses, setRawResponses] = useState<{data: string, timestamp: string}[]>([]);



  // Effect for Socket.IO connection
  useEffect(() => {
    // Reset state when drawId changes
    setCurrentPhase('connecting');
    setStatusMessage('Connecting to live service...');
    setDrawProgress(0);
    setPresentedParticipants([]);
    setAnnouncedWinners([]);
    setFinalWinners([]);

    console.log('Attempting to connect to Socket.IO:', SOCKET_URL);
    
    // Intercept XHR to capture raw Socket.IO polling responses
    const originalXHROpen = XMLHttpRequest.prototype.open;
    const originalXHRSend = XMLHttpRequest.prototype.send;
    
    XMLHttpRequest.prototype.open = function() {
      (this as any)._socketUrl = arguments[1];
      return originalXHROpen.apply(this, arguments as any);
    };
    
    XMLHttpRequest.prototype.send = function() {
      const xhr = this;
      const originalOnReadyStateChange = xhr.onreadystatechange;
      
      xhr.onreadystatechange = function() {
        if (xhr.readyState === 4 && xhr.status === 200) {
          // Check if this is a Socket.IO polling response
          if ((xhr as any)._socketUrl && (xhr as any)._socketUrl.includes('/socket.io/') && xhr.responseText) {
            console.log('Raw Socket.IO response:', xhr.responseText);
            setRawResponses(prev => [
              {
                data: xhr.responseText,
                timestamp: new Date().toLocaleTimeString()
              },
              ...prev
            ].slice(0, 20)); // Keep only the last 20 raw responses
          }
        }
        
        if (originalOnReadyStateChange) {
          originalOnReadyStateChange.apply(this, arguments as any);
        }
      };
      
      return originalXHRSend.apply(this, arguments as any);
    };
    
    // Connect to the main namespace first with polling transport
    socketRef.current = io(SOCKET_URL, { 
      path: '/socket.io/',
      transports: ['polling', 'websocket'],  // Use polling first, then websocket
      withCredentials: true
    });
    
    // Log all socket events for debugging and store them for display
    socketRef.current.onAny((event, ...args) => {
      console.log(`Socket Event [${event}]:`, args);
      // Add message to state
      setSocketMessages(prev => [
        { 
          event, 
          data: args[0] || {}, 
          timestamp: new Date().toLocaleTimeString() 
        },
        ...prev
      ].slice(0, 50)); // Keep only the last 50 messages
    });

    socketRef.current.on('connect', () => {
      console.log('Connected to Socket.IO server');
      setStatusMessage('Connected. Joining draw room...');
      
      // Join the live-draw namespace with draw_id
      console.log('Joining live-draw namespace with draw_id:', drawId);
      socketRef!.current!.emit('join', { draw_id: drawId, namespace: 'live-draw' });
    });

    socketRef.current.on('status', (data) => {
      console.log('Status:', data.msg);
      setStatusMessage(data.msg);
    });

    socketRef.current.on('status_update', (data) => {
      if (data.status === 'live') {
        setStatusMessage('Le tirage est en direct ! En attente de la présentation des participants...');
      }
    });

    socketRef.current.on('participant_presentation', (data) => {
      console.log('Participant Presentation:', data);
      setPresentedParticipants(data.participants || []);
      setCurrentPhase('presenting_participants');
      setStatusMessage('Présentation des participants...');
    });

    socketRef.current.on('draw_update', (data) => {
      console.log('Draw Update:', data);
      setCurrentPhase('drawing_numbers');
      setDrawProgress(data.progress || 0);
      setStatusMessage('Le tirage des numéros est en cours...');
    });

    socketRef.current.on('winner_announced', (data) => {
      console.log('Winner Announced:', data);
      setCurrentPhase('announcing_winners');
      setAnnouncedWinners(prev => [...prev, data.winner]);
      setStatusMessage(`Annonce du gagnant ${data.announcement_index} sur ${data.total_winners}...`);
    });

    socketRef.current.on('draw_complete', (data) => {
      console.log('Draw Complete:', data);
      setFinalWinners(data.winners || []);
      setCurrentPhase('complete');
      setStatusMessage('Tirage terminé !');
    });

    socketRef.current.on('disconnect', () => {
      console.log('Disconnected from Socket.IO server');
      setStatusMessage('Disconnected.');
    });

    return () => {
      if (socketRef.current && socketRef.current.connected) {
        socketRef.current.emit('leave', { draw_id: drawId });
        socketRef.current.disconnect();
        socketRef.current = null;
      }
    };
  }, [drawId]);

  const renderScene = () => { 
     switch (currentPhase) { 
       case 'presenting_participants': 
         // Only render if there are participants
         if (presentedParticipants && Array.isArray(presentedParticipants) && presentedParticipants.length > 0) {
           return <div>
             <h3 className="text-xl font-semibold text-center text-primary-accent mb-4">Participants</h3>
             <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
               {presentedParticipants.map((p, index) => (
                 <div key={index} className="text-center p-2 bg-background-dark rounded-lg">
                   <img src={p.photo || '/default-avatar.png'} alt={p.username} className="w-20 h-20 rounded-full mx-auto mb-2 object-cover border-2 border-primary-accent"/>
                   <p className="font-semibold text-text-light">{p.username}</p>
                   <div className="flex justify-center items-center gap-2">
                     {p.country && typeof p.country === 'string' && <Flag country={p.country} title={p.country} />}
                     <p className="text-sm text-text-muted">{p.country}</p>
                   </div>
                 </div>
               ))}
             </div>
           </div>;
         }
         return <div className="text-center text-text-muted p-4">
           <h3 className="text-xl font-semibold text-center text-primary-accent mb-4">Participants</h3>
           <p className="text-lg">Aucun participant pour ce tirage.</p>
         </div>;
         
       case 'drawing_numbers': 
         return <DrawAnimation isRunning={true} winningNumbers={[]} progress={drawProgress} />; 
         
       case 'announcing_winners': 
         // Only render if there are winners
         if (announcedWinners && Array.isArray(announcedWinners) && announcedWinners.length > 0) {
           return <div>
             <h3 className="text-xl font-semibold text-center text-primary-accent mb-4">Gagnants Annoncés</h3>
             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
               {announcedWinners.map((winner, index) => (
                 <div key={index} className="p-4 bg-background-dark rounded-lg text-center border border-primary-accent shadow-lg">
                   <img src={winner.photo || '/default-avatar.png'} alt={winner.username} className="w-24 h-24 rounded-full mx-auto mb-3 object-cover border-4 border-amber-400"/>
                   <p className="text-2xl font-bold text-amber-400">{winner.username}</p>
                   <div className="flex justify-center items-center gap-2">
                     {winner.country && <Flag country={winner.country} title={winner.country} />}
                     <p className="text-md text-text-muted">{winner.country}</p>
                   </div>
                   <p className="text-sm text-text-light mt-2">Ticket: #{winner.ticket_id}</p>
                   <p className="font-mono text-lg text-white bg-gray-700 rounded px-2 py-1 inline-block mt-2">{winner.selected_numbers}</p>
                 </div>
               ))}
             </div>
           </div>;
         }
         return <div className="text-center text-text-muted p-4">
           <h3 className="text-xl font-semibold text-center text-primary-accent mb-4">Gagnants Annoncés</h3>
           <p className="text-lg">Aucun gagnant annoncé pour le moment.</p>
         </div>;
         
       case 'complete': 
         // Only render if there are final winners
         if (finalWinners && Array.isArray(finalWinners) && finalWinners.length > 0) {
           return <div>
             <h3 className="text-3xl font-bold text-center text-green-400 mb-6">Résultats Finaux</h3>
             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
               {finalWinners.map((winner, index) => (
                 <div key={index} className="p-5 bg-background-dark rounded-xl text-center border-2 border-green-400 shadow-2xl">
                   <img src={winner.photo || '/default-avatar.png'} alt={winner.username} className="w-28 h-28 rounded-full mx-auto mb-4 object-cover border-4 border-green-400"/>
                   <p className="text-2xl font-bold text-green-400">{winner.username}</p>
                   <div className="flex justify-center items-center gap-2">
                     {winner.country && <Flag country={winner.country} title={winner.country} />}
                     <p className="text-md text-text-muted">{winner.country}</p>
                   </div>
                   <p className="text-sm text-text-light mt-2">Ticket: #{winner.ticket_id}</p>
                   <p className="font-mono text-lg text-white bg-gray-700 rounded px-2 py-1 inline-block mt-2">{winner.selected_numbers}</p>
                   <div className="mt-4 bg-green-900/30 p-3 rounded-lg">
                     <p className="text-sm text-green-300 font-semibold">GAGNANT CONFIRMÉ</p>
                   </div>
                 </div>
               ))}
             </div>
           </div>;
         }
         return <div className="text-center text-text-muted p-4">
           <h3 className="text-3xl font-bold text-center text-green-400 mb-6">Résultats Finaux</h3>
           <p className="text-lg">Aucun gagnant pour ce tirage.</p>
         </div>;
         
       case 'connecting': 
       default: 
         return <div className="text-center text-text-muted">En attente du début du tirage...</div>; 
     } 
   }; 
 
   // Message display component
    const SocketMessageDisplay = () => (
      <div className="mt-6 bg-gray-800 rounded-lg p-4 max-h-96 overflow-y-auto">
        <h3 className="text-xl font-semibold mb-3 text-primary-accent">Messages Socket</h3>
        {socketMessages.length === 0 ? (
          <p className="text-gray-400 italic">En attente de messages...</p>
        ) : (
          <div className="space-y-2">
            {socketMessages.map((msg, idx) => (
              <div key={idx} className="p-2 bg-gray-700 rounded border-l-4 border-primary-accent">
                <div className="flex justify-between text-sm">
                  <span className="font-semibold text-primary-accent">{msg.event}</span>
                  <span className="text-gray-400">{msg.timestamp}</span>
                </div>
                <pre className="mt-1 text-xs overflow-x-auto whitespace-pre-wrap">
                  {JSON.stringify(msg.data, null, 2)}
                </pre>
              </div>
            ))}
          </div>
        )}
      </div>
    );
    
    // Raw response display component
    const RawResponseDisplay = () => (
      <div className="mt-6 bg-gray-800 rounded-lg p-4 max-h-96 overflow-y-auto">
        <h3 className="text-xl font-semibold mb-3 text-green-400">Raw Socket.IO Responses</h3>
        {rawResponses.length === 0 ? (
          <p className="text-gray-400 italic">En attente de réponses brutes...</p>
        ) : (
          <div className="space-y-2">
            {rawResponses.map((resp, idx) => (
              <div key={idx} className="p-2 bg-gray-700 rounded border-l-4 border-green-400">
                <div className="flex justify-between text-sm">
                  <span className="font-semibold text-green-400">Raw Response</span>
                  <span className="text-gray-400">{resp.timestamp}</span>
                </div>
                <pre className="mt-1 text-xs overflow-x-auto whitespace-pre-wrap text-green-200">
                  {resp.data}
                </pre>
              </div>
            ))}
          </div>
        )}
      </div>
    );

   return ( 
      <div className="flex h-screen bg-gray-100">
        {/* Desktop Sidebar */}
        <div className="w-24 bg-black text-white flex flex-col items-center py-8">
          <div className="mb-12 text-xl font-bold">IlaWinn</div>
          <div className="flex flex-col items-center space-y-8 flex-grow">
            <Link to="/home" className="flex flex-col items-center">
               <FaHome className="text-2xl" />
               <span className="text-xs mt-1">Accueil</span>
             </Link>
            <Link to="/tickets" className="flex flex-col items-center">
              <FaTicketAlt className="text-2xl" />
              <span className="text-xs mt-1">Tickets</span>
            </Link>
            <Link to="/live-draw/1" className="flex flex-col items-center text-yellow-400">
              <FaVideo className="text-2xl" />
              <span className="text-xs mt-1">Live</span>
            </Link>
            <Link to="/results" className="flex flex-col items-center">
              <FaGift className="text-2xl" />
              <span className="text-xs mt-1">Résultats</span>
            </Link>
          </div>
        </div>
        
        {/* Main content */}
        <div className="flex-1 p-6 overflow-auto"> 
         <div className="flex items-center gap-4 mb-6"> 
           <h1 className="text-3xl font-bold text-text-light">Tirage en direct : {drawId}</h1> 
           {currentPhase !== 'complete' && ( 
               <span className="flex items-center justify-center px-3 py-1 text-sm font-bold text-white bg-red-600 rounded-full animate-pulse"> 
                   LIVE 
               </span> 
           )} 
         </div> 
         <div className="bg-surface-dark rounded-lg shadow-md p-6 min-h-[500px]"> 
           <h2 className="text-2xl font-semibold text-text-light mb-4 text-center">Statut : {statusMessage}</h2> 
           {renderScene()} 
            
            {/* Animated Pool Balls Container */}
            <div className="mt-6 relative flex justify-center">
              <div className="w-[500px] h-[500px] bg-gray-800 rounded-full border-8 border-primary-accent overflow-hidden relative shadow-2xl mx-auto">
                {Array.from({ length: 15 }).map((_, index) => {
                  // Generate random positions and colors for each ball
                  const ballColors = [
                    '#FF5733', '#33FF57', '#3357FF', '#F3FF33', '#FF33F3',
                    '#33FFF3', '#FF8033', '#8033FF', '#33FF80', '#FF3380',
                    '#80FF33', '#3380FF', '#FF3333', '#33FF33', '#3333FF'
                  ];
                  const randomSize = Math.floor(Math.random() * 20) + 40; // 40-60px
                  
                  // Use CSS variables for animation
                  const moveX1 = Math.floor(Math.random() * 200) - 100;
                  const moveY1 = Math.floor(Math.random() * 200) - 100;
                  const moveX2 = Math.floor(Math.random() * 200) - 100;
                  const moveY2 = Math.floor(Math.random() * 200) - 100;
                  
                  // Create faster animation durations and delays
                  const animDuration = Math.floor(Math.random() * 5) + 3; // 3-8s (much faster)
                  const animDelay = Math.floor(Math.random() * 2); // 0-2s
                  
                  return (
                    <div
                      key={index}
                      className="absolute rounded-full flex items-center justify-center font-bold text-white"
                      style={{
                        width: `${randomSize}px`,
                        height: `${randomSize}px`,
                        backgroundColor: ballColors[index],
                        left: `${Math.floor(Math.random() * 80) + 10}%`,
                        top: `${Math.floor(Math.random() * 80) + 10}%`,
                        animation: `
                          moveX${index} ${animDuration}s linear ${animDelay}s infinite alternate,
                          moveY${index} ${animDuration * 0.7}s linear ${animDelay * 0.3}s infinite alternate
                        `,
                        animationTimingFunction: 'ease-in-out',
                        boxShadow: '0 4px 8px rgba(0, 0, 0, 0.5), inset 0 -4px 4px rgba(0, 0, 0, 0.3), inset 0 4px 4px rgba(255, 255, 255, 0.3)',
                        textShadow: '0 1px 2px rgba(0, 0, 0, 0.5)'
                      }}
                    >
                      {index + 1}
                    </div>
                  );
                })}
              </div>
            </div>
            
            {/* Add animation keyframes to the document head */}
            <style dangerouslySetInnerHTML={{ __html: `
              ${Array.from({ length: 15 }).map((_, index) => {
                const moveX1 = Math.floor(Math.random() * 300) - 150;
                const moveX2 = Math.floor(Math.random() * 300) - 150;
                const moveY1 = Math.floor(Math.random() * 300) - 150;
                const moveY2 = Math.floor(Math.random() * 300) - 150;
                
                return `
                  @keyframes moveX${index} {
                    0% { transform: translateX(0); }
                    25% { transform: translateX(${moveX1}px); }
                    75% { transform: translateX(${moveX2}px); }
                    100% { transform: translateX(0); }
                  }
                  @keyframes moveY${index} {
                    0% { transform: translateY(0); }
                    25% { transform: translateY(${moveY1}px); }
                    75% { transform: translateY(${moveY2}px); }
                    100% { transform: translateY(0); }
                  }
                `;
              }).join('\n')}
            `}} />
          </div> 
       </div>
     </div> 
   ); 
 }; 
 
 // --- Sub-components for rendering different phases --- 

interface Participant {
  username: string;
  photo?: string;
  country?: string;
  ticket_id?: string;
  selected_numbers?: string;
}

interface Winner extends Participant {
  ticket_id: string;
  selected_numbers: string;
}
 
 // Tous les composants ont été intégrés directement dans renderScene pour éviter les problèmes d'affichage
 
 export default LiveDrawPage;