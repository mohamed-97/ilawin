import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

// Composant d'animation pour le replay des tirages

interface Winner {
  username: string;
  photo: string;
  ticket_id: string;
  selected_numbers: string;
}

interface ReplayEvent {
  id: string;
  event_type: string;
  payload: string;
  timestamp: string;
}

interface ReplayAnimationProps {
  events: ReplayEvent[];
  selectedWinner?: Winner | null;
}

const ReplayAnimation: React.FC<ReplayAnimationProps> = ({ events, selectedWinner }) => {
  const [currentPhase, setCurrentPhase] = useState<string>('waiting');
  const [participants, setParticipants] = useState<any[]>([]);
  const [drawnNumbers, setDrawnNumbers] = useState<number[]>([]);
  const [winners, setWinners] = useState<Winner[]>([]);
  const [currentEventIndex, setCurrentEventIndex] = useState<number>(-1);
  const [isAnimating, setIsAnimating] = useState<boolean>(true);
  const [message, setMessage] = useState<string>('Préparation du tirage...');

  useEffect(() => {
    if (events.length === 0) return;
    
    // Démarrer l'animation
    setIsAnimating(true);
    setCurrentPhase('waiting');
    setParticipants([]);
    setDrawnNumbers([]);
    // Si un gagnant est sélectionné, l'utiliser directement
    setWinners(selectedWinner ? [selectedWinner] : []);
    setCurrentEventIndex(-1);
    setMessage('Préparation du tirage...');
    
    let isMounted = true;
    let timeoutIds: number[] = [];
    
    // Fonction pour traiter les événements séquentiellement
    const processEvents = async () => {
      try {
        for (let i = 0; i < events.length; i++) {
          if (!isMounted || !isAnimating) break;
          
          setCurrentEventIndex(i);
          const event = events[i];
          const payload = JSON.parse(event.payload);
          
          switch (event.event_type) {
          case 'status_update':
            if (isMounted) {
              setCurrentPhase('status_update');
              setMessage(payload.status);
            }
            break;
            
          case 'participants_list':
            if (isMounted) {
              setCurrentPhase('participants');
              setMessage('Participants au tirage');
              // Afficher les participants progressivement
              const participantsList = payload.participants;
              setParticipants([]);
              for (let j = 0; j < participantsList.length; j += 3) {
                if (!isMounted || !isAnimating) break;
                const newBatch = participantsList.slice(j, j + 3);
                setParticipants(prev => [...prev, ...newBatch]);
                await new Promise(resolve => setTimeout(resolve, 500));
              }
            }
            break;
            
          case 'ball_drawn':
            if (isMounted) {
              setCurrentPhase('drawing');
              setMessage('Tirage en cours...');
              setDrawnNumbers(prev => [...prev, payload.number]);
            }
            break;
            
          case 'winner_announced':
            if (isMounted) {
              setCurrentPhase('winners');
              setMessage('Gagnant annoncé!');
              // Ne pas ajouter de gagnants si un gagnant a déjà été passé en paramètre
              if (!selectedWinner) {
                setWinners(prev => [...prev, payload.winner]);
              }
            }
            break;
            
          case 'draw_complete':
            if (isMounted) {
              setCurrentPhase('winners'); // Garder l'affichage des gagnants au lieu de passer à 'complete'
              setMessage('Tirage terminé');
            }
            break;
            
          default:
            break;
        }
        
        // Attendre entre chaque événement
        if (isMounted) {
          await new Promise(resolve => {
            const timeoutId = window.setTimeout(resolve, 1500);
            timeoutIds.push(timeoutId);
          });
        }
      }
      
      // Animation terminée avec succès
      if (isMounted) {
        setIsAnimating(false);
      }
    } catch (error) {
      console.error("Erreur pendant l'animation du replay:", error);
      if (isMounted) {
        setIsAnimating(false);
        setMessage("Une erreur s'est produite pendant le replay");
      }
    }
    };
    
    processEvents();
    
    return () => {
      isMounted = false;
      setIsAnimating(false);
      // Nettoyer tous les timeouts en cours
      timeoutIds.forEach(id => window.clearTimeout(id));
    };
  }, [events]);

  // Rendu des participants
  const renderParticipants = () => {
    if (participants.length === 0) {
      return (
        <div className="text-center py-2 text-gray-500">
          Aucun participant pour ce tirage.
        </div>
      );
    }

    return (
      <div className="sticky top-0 bg-white z-10 pt-1 pb-1 border-b border-gray-200">
        <h3 className="text-sm font-semibold text-blue-800 mb-1">Participants</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-1">
          <AnimatePresence>
            {participants.map((participant, index) => (
              <motion.div
                key={participant.id || index}
                initial={{ opacity: 0, y: 10, rotateY: 45 }}
                animate={{ opacity: 1, y: 0, rotateY: 0 }}
                exit={{ opacity: 0, scale: 0.8 }}
                transition={{ 
                  duration: 0.3, 
                  delay: index * 0.05,
                  type: "spring",
                  stiffness: 100
                }}
                className="bg-gradient-to-br from-white to-blue-50 rounded-lg shadow-sm p-1 border border-blue-100 hover:shadow transition-all"
                whileHover={{ scale: 1.02 }}
              >
                <div className="flex items-center space-x-1">
                  <div className="flex-shrink-0">
                    <div className="relative">
                      <img
                        src={participant.photo || '/default-avatar.png'}
                        alt={participant.username}
                        className="w-6 h-6 rounded-full object-cover border border-blue-400 shadow-sm"
                      />
                      <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-blue-500 to-transparent opacity-20"></div>
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-blue-900 truncate">
                      {participant.username}
                    </p>
                    <div className="flex items-center">
                      <span className="inline-flex items-center px-1 py-0.5 rounded text-xxs font-medium bg-blue-100 text-blue-800">
                        #{participant.ticket_id}
                      </span>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>
    );
  };

  // Rendu des numéros tirés
  const renderDrawnNumbers = () => {
    if (drawnNumbers.length === 0) {
      return (
        <div className="text-center py-4 text-gray-500">
          Aucun numéro tiré pour le moment.
        </div>
      );
    }

    // Générer des positions aléatoires pour les boules non tirées
    const generateRandomBalls = () => {
      const ballColors = [
        '#FF5733', '#33FF57', '#3357FF', '#F3FF33', '#FF33F3',
        '#33FFF3', '#FF8033', '#8033FF', '#33FF80', '#FF3380',
        '#80FF33', '#3380FF', '#FF3333', '#33FF33', '#3333FF'
      ];
      
      const balls = [];
      for (let i = 0; i < 15; i++) {
        balls.push({
          id: i,
          color: ballColors[i],
          size: Math.floor(Math.random() * 20) + 40, // 40-60px
          left: `${Math.floor(Math.random() * 80) + 10}%`,
          top: `${Math.floor(Math.random() * 80) + 10}%`,
          animDuration: Math.floor(Math.random() * 5) + 3, // 3-8s
          animDelay: Math.floor(Math.random() * 2), // 0-2s
          moveX1: Math.floor(Math.random() * 300) - 150,
          moveX2: Math.floor(Math.random() * 300) - 150,
          moveY1: Math.floor(Math.random() * 300) - 150,
          moveY2: Math.floor(Math.random() * 300) - 150
        });
      }
      return balls;
    };

    const randomBalls = generateRandomBalls();
    const showPoolBalls = currentPhase === 'drawing';

    return (
      <div className="flex-1 flex flex-col justify-center items-center">
        <h3 className="text-lg font-bold text-center text-amber-800 mb-1">
          {showPoolBalls ? "🎯 Tirage en cours 🎯" : "Numéros tirés"}
        </h3>
        
        {/* Machine à boules - style du tirage en direct - uniquement pendant la phase de tirage */}
        {showPoolBalls && (
          <div className="mt-6 relative flex justify-center">
            <div className="w-[300px] h-[300px] bg-gray-800 rounded-full border-8 border-primary-accent overflow-hidden relative shadow-2xl mx-auto">
              {randomBalls.map((ball) => (
                <div
                  key={ball.id}
                  className="absolute rounded-full flex items-center justify-center font-bold text-white"
                  style={{
                    width: `${ball.size}px`,
                    height: `${ball.size}px`,
                    backgroundColor: ball.color,
                    left: ball.left,
                    top: ball.top,
                    boxShadow: '0 4px 8px rgba(0, 0, 0, 0.5), inset 0 -4px 4px rgba(0, 0, 0, 0.3), inset 0 4px 4px rgba(255, 255, 255, 0.3)',
                    textShadow: '0 1px 2px rgba(0, 0, 0, 0.5)',
                    animation: `
                      moveX${ball.id} ${ball.animDuration}s linear ${ball.animDelay}s infinite alternate,
                      moveY${ball.id} ${ball.animDuration * 0.7}s linear ${ball.animDelay * 0.3}s infinite alternate
                    `,
                    animationTimingFunction: 'ease-in-out'
                  }}
                >
                  {ball.id + 1}
                </div>
              ))}
            </div>
          </div>
        )}
        
        {/* Add animation keyframes to the document head - uniquement si on affiche les boules */}
        {showPoolBalls && (
          <style dangerouslySetInnerHTML={{ __html: `
            ${randomBalls.map((ball) => {
              return `
                @keyframes moveX${ball.id} {
                  0% { transform: translateX(0); }
                  25% { transform: translateX(${ball.moveX1}px); }
                  75% { transform: translateX(${ball.moveX2}px); }
                  100% { transform: translateX(0); }
                }
                @keyframes moveY${ball.id} {
                  0% { transform: translateY(0); }
                  25% { transform: translateY(${ball.moveY1}px); }
                  75% { transform: translateY(${ball.moveY2}px); }
                  100% { transform: translateY(0); }
                }
              `;
            }).join('\n')}
          `}} />
        )}
        
        {/* Numéros tirés en dessous - encore plus compact */}
        <div className="flex flex-wrap justify-center gap-1 mt-4 max-w-md mx-auto">
          {drawnNumbers.map((number, index) => (
            <motion.div
              key={`summary-${index}`}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 + index * 0.03 }}
              className="w-6 h-6 rounded-full bg-amber-100 border border-amber-300 flex items-center justify-center text-amber-800 font-bold text-xs shadow-sm"
            >
              {number}
            </motion.div>
          ))}
        </div>
      </div>
    );
  };

  // Rendu des gagnants
  const renderWinners = () => {
    if (winners.length === 0) {
      return (
        <div className="text-center py-6 text-gray-500">
          Aucun gagnant annoncé pour le moment.
        </div>
      );
    }

    return (
      <div className="flex-1 flex flex-col justify-center">
        <h3 className="text-xl font-bold text-center text-green-800 mb-2">🏆 Gagnants du Tirage 🏆</h3>
        <div className="space-y-2 overflow-hidden">
          <AnimatePresence>
            {winners.map((winner, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, scale: 0.8, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.8 }}
                transition={{ 
                  type: "spring", 
                  stiffness: 100, 
                  damping: 10,
                  duration: 0.5
                }}
                className="bg-gradient-to-r from-green-100 to-emerald-50 p-3 rounded-xl border border-green-300 shadow-md relative overflow-hidden"
              >
                {/* Effet de confettis simplifié */}
                <div className="absolute -top-4 -right-4 w-16 h-16 bg-gradient-to-br from-yellow-300 to-yellow-500 rounded-full opacity-20"></div>
                
                <div className="flex items-center">
                  <div className="flex-shrink-0 mr-3 relative">
                    <img
                      src={(winner && winner.photo) ? winner.photo : '/default-avatar.png'}
                      alt={(winner && winner.username) ? winner.username : 'Gagnant'}
                      className="w-12 h-12 rounded-full object-cover border-2 border-yellow-400 shadow-md relative z-10"
                    />
                    <div className="absolute -top-1 -right-1 bg-yellow-400 text-white rounded-full w-5 h-5 flex items-center justify-center shadow-md z-20">
                      <span className="text-xs font-bold">{index + 1}</span>
                    </div>
                  </div>
                  
                  <div className="flex-1">
                    <h3 className="text-lg font-bold text-green-800">{winner && winner.username ? winner.username : 'Gagnant'}</h3>
                    <div className="flex items-center gap-2 text-xs">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-green-200 text-green-800">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 mr-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" />
                        </svg>
                        #{winner && winner.ticket_id ? winner.ticket_id : 'N/A'}
                      </span>
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-blue-100 text-blue-800">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 mr-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 20l4-16m2 16l4-16M6 9h14M4 15h14" />
                        </svg>
                        {winner && winner.selected_numbers ? winner.selected_numbers : 'N/A'}
                      </span>
                    </div>
                  </div>
                  
                  <motion.div 
                    className="flex-shrink-0"
                    initial={{ rotate: 0 }}
                    animate={{ rotate: [0, 15, -15, 0] }}
                    transition={{ duration: 0.8, repeat: 1, delay: 0.3 }}
                  >
                    <div className="bg-gradient-to-r from-green-500 to-emerald-600 text-white p-1.5 rounded-full shadow-md">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                  </motion.div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>
    );
  };

  // Rendu du message de statut
  const renderStatusMessage = () => {
    return (
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6 text-center"
      >
        <h3 className="text-lg font-semibold text-blue-800">{message}</h3>
      </motion.div>
    );
  };

  // Rendu principal basé sur la phase actuelle
  const renderContent = () => {
    // Toujours afficher du contenu, même si currentPhase est undefined
    if (!currentPhase || currentPhase === '') {
      return (
        <div className="flex flex-col items-center justify-center py-10">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
            className="mb-4"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 text-yellow-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </motion.div>
          <p className="text-lg text-gray-600">Préparation du tirage...</p>
        </div>
      );
    }
    
    switch (currentPhase) {
      case 'waiting':
        return (
          <div className="flex flex-col items-center justify-center py-10">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
              className="mb-4"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 text-yellow-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            </motion.div>
            <p className="text-lg text-gray-600">{message}</p>
          </div>
        );
        
      case 'status_update':
        return (
          <div className="py-4">
            {renderStatusMessage()}
          </div>
        );
        
      case 'participants':
        return (
          <div className="py-4">
            {renderStatusMessage()}
            {renderParticipants()}
          </div>
        );
        
      case 'drawing':
        return (
          <div className="py-4">
            {renderStatusMessage()}
            {renderDrawnNumbers()}
            {participants.length > 0 && renderParticipants()}
          </div>
        );
        
      case 'winners':
        return (
          <div className="py-4">
            {renderStatusMessage()}
            {renderDrawnNumbers()}
            {renderWinners()}
          </div>
        );
        
      case 'complete':
        return (
          <div className="py-4">
            {renderStatusMessage()}
            {renderDrawnNumbers()}
            {renderWinners()}
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="mt-6 bg-purple-50 border border-purple-200 rounded-lg p-4 text-center"
            >
              <h3 className="text-lg font-semibold text-purple-800">Tirage terminé</h3>
              <p className="text-purple-600 mt-2">Merci d'avoir participé!</p>
            </motion.div>
          </div>
        );
        
      default:
        return (
          <div className="text-center py-10 text-gray-500">
            Aucune donnée disponible pour ce replay.
          </div>
        );
    }
  };

  return (
    <div className="flex flex-col h-screen overflow-hidden">



      {/* Contenu principal - sans défilement */}
      <motion.div 
        className="flex-grow flex items-center justify-center bg-gradient-to-b from-gray-50 to-gray-100 p-2"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5, delay: 0.2 }}
      >
        <div className="container mx-auto bg-white rounded-lg shadow-md p-4 max-w-4xl h-full flex flex-col">
          {renderContent()}
        </div>
      </motion.div>
    </div>
  );
};

export default ReplayAnimation;