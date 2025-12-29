import React, { useEffect, useState, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import io, { Socket } from 'socket.io-client';
import { FaHome, FaTicketAlt, FaVideo, FaGift } from 'react-icons/fa';
import { SOCKET_URL } from '../services/api';
import Sidebar from '../components/Sidebar';

// Interfaces
interface Participant {
  username: string;
  photo?: string;
  country?: string;
  ticket_id?: string;
}

interface Winner extends Participant {
  ticket_id: string;
  selected_numbers: string;
}

const LiveDrawPage: React.FC = () => {
  const { drawId } = useParams<{ drawId: string }>();
  const socketRef = useRef<Socket | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);

  // State management for multi-phase draw
  const [currentPhase, setCurrentPhase] = useState<'connecting' | 'presenting_participants' | 'drawing_numbers' | 'announcing_winners' | 'complete'>('connecting');
  const [statusMessage, setStatusMessage] = useState<string>('Initializing...');
  const [drawProgress, setDrawProgress] = useState<number>(0);
  const [presentedParticipants, setPresentedParticipants] = useState<Participant[]>([]);
  const [announcedWinners, setAnnouncedWinners] = useState<Winner[]>([]);
  const [finalWinners, setFinalWinners] = useState<Winner[]>([]);
  const [hasVideoStream, setHasVideoStream] = useState<boolean>(false);
  const [webrtcConnectionState, setWebrtcConnectionState] = useState<string>('disconnected');

  // WebRTC Configuration - Create peer connection like mobile app
  const createPeerConnection = () => {
    if (!drawId) {
      console.error('drawId is required for WebRTC connection');
      return null;
    }
    
    const configuration = {
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
      ]
    };
    
    const pc = new RTCPeerConnection(configuration);
    
    // Handle ICE candidates - format like mobile app
    pc.onicecandidate = (event) => {
      if (event.candidate != null && socketRef.current && drawId) {
        socketRef.current.emit('webrtc_ice_candidate', {
          draw_id: drawId,
          candidate: {
            candidate: event.candidate.candidate,
            sdpMid: event.candidate.sdpMid,
            sdpMLineIndex: event.candidate.sdpMLineIndex,
          },
        });
      }
    };
    
    // Handle incoming stream - exactly like mobile app
    // Mobile: pc.onTrack = (event) { if (event.track.kind == 'video') { _remoteRenderer.srcObject = event.streams[0]; } }
    pc.ontrack = (event) => {
      console.log('Received remote track:', event);
      console.log('Track kind:', event.track.kind);
      console.log('Streams:', event.streams);
      
      if (!videoRef.current) {
        console.warn('Video element not available');
        return;
      }
      
      // Mobile: if (event.track.kind == 'video') { setState(() { _remoteRenderer.srcObject = event.streams[0]; }); }
      if (event.track.kind === 'video' && event.streams && event.streams.length > 0) {
        const stream = event.streams[0];
        console.log('Video track received, assigning stream to video element');
        console.log('Stream tracks:', stream.getTracks().map(t => ({ kind: t.kind, id: t.id, enabled: t.enabled })));
        
        // Assigner le stream directement (comme le mobile)
        videoRef.current.srcObject = stream;
        console.log('Video stream assigned to element');
        
        // Essayer de jouer la vidéo (unmuted)
        videoRef.current.muted = false;
        const playPromise = videoRef.current.play();
        if (playPromise !== undefined) {
          playPromise.then(() => {
            console.log('Video playback started successfully');
            // Vérifier les dimensions après un court délai
            setTimeout(() => {
              if (videoRef.current) {
                const width = videoRef.current.videoWidth;
                const height = videoRef.current.videoHeight;
                console.log('Video dimensions after play:', width, 'x', height);
                if (width > 0 && height > 0) {
                  setHasVideoStream(true);
                }
              }
            }, 500);
          }).catch((error) => {
            console.error('Error playing video:', error);
            console.log('Video will play after user interaction');
            // Fallback: try muted if unmuted fails (autoplay policy)
            if (videoRef.current) {
               videoRef.current.muted = true;
               videoRef.current.play().then(() => {
                 console.log('Video playback started successfully (muted fallback)');
                 setHasVideoStream(true);
               }).catch(e => console.error('Muted fallback failed:', e));
            }
          });
        }
      } else if (event.track.kind === 'audio') {
        console.log('Audio track received (video should already be playing)');
      }
    };
    
    // Handle connection state changes
    pc.onconnectionstatechange = () => {
      const state = pc.connectionState;
      console.log('WebRTC connection state:', state);
      setWebrtcConnectionState(state);
      
      if (state === 'connected') {
        setStatusMessage('Vidéo connectée !');
        // Vérifier que la vidéo a des dimensions valides
        if (videoRef.current && videoRef.current.srcObject) {
          const width = videoRef.current.videoWidth;
          const height = videoRef.current.videoHeight;
          console.log('Connection connected, video dimensions:', width, 'x', height);
          if (width > 0 && height > 0) {
            setHasVideoStream(true);
          }
        }
      } else if (state === 'disconnected' || state === 'failed') {
        setHasVideoStream(false);
        if (state === 'failed') {
          console.error('WebRTC connection failed');
          setStatusMessage('Échec de la connexion vidéo');
        }
      } else if (state === 'connecting') {
        setStatusMessage('Connexion vidéo en cours...');
      }
    };
    
    // Handle ICE connection state changes
    pc.oniceconnectionstatechange = () => {
      console.log('ICE connection state:', pc.iceConnectionState);
      if (pc.iceConnectionState === 'failed') {
        console.error('ICE connection failed');
      }
    };
    
    return pc;
  };

  // Effect for Socket.IO connection
  useEffect(() => {
    // Reset state when drawId changes
    setCurrentPhase('connecting');
    setStatusMessage('Connecting to live service...');
    setDrawProgress(0);
    setPresentedParticipants([]);
    setAnnouncedWinners([]);
    setFinalWinners([]);
    setHasVideoStream(false);
    setWebrtcConnectionState('disconnected');

    // Cleanup previous peer connection
    if (peerConnectionRef.current) {
      peerConnectionRef.current.close();
      peerConnectionRef.current = null;
    }

    if (!drawId) {
      console.error('drawId is missing');
      setStatusMessage('Erreur: ID de tirage manquant');
      return;
    }

    socketRef.current = io(`${SOCKET_URL}/live-draw`, { 
      transports: ['websocket'],
      autoConnect: true,
    }); 
    
    // DEBUG: Log all incoming events (like mobile app)
    socketRef.current.onAny((event, ...args) => {
      console.log('EVENT RECEIVED:', event, 'DATA:', args);
    });
 
    socketRef.current.on('connect', () => { 
      console.log('Connected to Socket.IO server'); 
      console.log('Socket ID:', socketRef.current?.id);
      setStatusMessage('Connecté'); 
      socketRef.current?.emit('join', { draw_id: drawId });
      console.log('Emitted join for draw_id:', drawId);
      
      // Demander les participants si le tirage a déjà commencé
      // (pour récupérer l'état si on rejoint en cours de route)
      socketRef.current?.emit('request_participants', { draw_id: drawId });
      console.log('Emitted request_participants for draw_id:', drawId);
      
      // Attendre un peu puis vérifier si on a reçu une offre WebRTC
      // Si pas d'offre après 3 secondes, on peut essayer de demander
      setTimeout(() => {
        if (!peerConnectionRef.current && socketRef.current?.connected) {
          console.log('No WebRTC offer received after 3 seconds');
          console.log('This might mean:');
          console.log('1. Admin is not connected');
          console.log('2. Admin has not started webcam');
          console.log('3. Backend is not relaying user_joined event to admin');
        }
      }, 3000);
    }); 

    socketRef.current.on('status', (data) => { 
      console.log('Status:', data.msg); 
      setStatusMessage(data.msg); 
    }); 

    socketRef.current.on('status_update', (data) => { 
      console.log('Status Update:', data);
      if (data.status === 'live') { 
        setStatusMessage('Le tirage est en direct ! En attente de la présentation des participants...'); 
      }
      // Mettre à jour les stats si disponibles
      if (data.total_participants !== undefined) {
        console.log('Total participants:', data.total_participants);
      }
      if (data.total_tickets !== undefined) {
        console.log('Total tickets:', data.total_tickets);
      }
      if (data.prize_pool !== undefined) {
        console.log('Prize pool:', data.prize_pool);
      }
    }); 

    // Listen to participants_list (like mobile app)
    socketRef.current.on('participants_list', (data) => { 
      console.log('Participants List:', data); 
      const participantList = data.participants || [];
      setPresentedParticipants(participantList); 
      setCurrentPhase('presenting_participants'); 
      setStatusMessage('Présentation des participants...'); 
    });
    
    // Also listen to participant_presentation as fallback
    socketRef.current.on('participant_presentation', (data) => { 
      console.log('Participant Presentation:', data); 
      setPresentedParticipants(data.participants || []); 
      setCurrentPhase('presenting_participants'); 
      setStatusMessage('Présentation des participants...'); 
    }); 

    // Événement phase_change selon la documentation
    socketRef.current.on('phase_change', (data: any) => {
      console.log('Phase Change:', data);
      const phase = data.phase;
      
      switch(phase) {
        case 'connecting':
          setCurrentPhase('connecting');
          setStatusMessage('Connexion en cours...');
          break;
        case 'drawing':
          setCurrentPhase('drawing_numbers');
          setStatusMessage('Le tirage des numéros est en cours...');
          break;
        case 'announcingWinners':
          setCurrentPhase('announcing_winners');
          setStatusMessage('Annonce des gagnants...');
          break;
        case 'complete':
          setCurrentPhase('complete');
          setStatusMessage('Tirage terminé !');
          break;
        default:
          console.log('Unknown phase:', phase);
      }
    });
    
    // Événement number_drawn selon la documentation
    socketRef.current.on('number_drawn', (data: any) => {
      console.log('Number Drawn:', data);
      if (data.number) {
        console.log(`Numéro tiré: ${data.number}`);
      }
      if (data.drawn_numbers) {
        console.log('Numéros tirés:', data.drawn_numbers);
      }
    });
    
    // Événement draw_update (fallback)
    socketRef.current.on('draw_update', (data) => { 
      console.log('Draw Update:', data); 
      setCurrentPhase('drawing_numbers'); 
      setDrawProgress(data.progress || 0); 
      setStatusMessage('Le tirage des numéros est en cours...'); 
    }); 

    socketRef.current.on('winner_announced', (data) => { 
      console.log('Winner Announced:', data); 
      setCurrentPhase('announcing_winners'); 
      
      // Format selon la documentation : data.winner
      if (data.winner) {
        const winner = {
          username: data.winner.username || data.winner.first_name || 'Utilisateur',
          photo: data.winner.profile_picture || data.winner.photo,
          country: data.winner.country_code || data.winner.country || '',
          ticket_id: data.winner.participant_id?.toString() || data.winner.ticket_id || '',
          selected_numbers: Array.isArray(data.winner.selected_numbers) 
            ? data.winner.selected_numbers.join(', ') 
            : data.winner.selected_numbers || ''
        };
        setAnnouncedWinners(prev => [...prev, winner]);
        console.log('Winner added:', winner);
      } 
      // Format alternatif : data.new_winner (compatibilité mobile)
      else if (data.new_winner) {
        const winner = {
          username: data.new_winner.username || 'Utilisateur',
          photo: data.new_winner.photo,
          country: data.new_winner.country || '',
          ticket_id: data.new_winner.ticket_id || '',
          selected_numbers: data.new_winner.selected_numbers || ''
        };
        setAnnouncedWinners(prev => [...prev, winner]);
        console.log('Winner added (new_winner format):', winner);
      }
      
      if (data.announcement_index && data.total_winners) {
        setStatusMessage(`Annonce du gagnant ${data.announcement_index} sur ${data.total_winners}...`);
      } else {
        setStatusMessage('Nouveau gagnant annoncé !');
      }
    }); 

    socketRef.current.on('draw_complete', (data) => { 
      console.log('Draw Complete:', data); 
      setFinalWinners(data.winners || []); 
      setCurrentPhase('complete'); 
      setStatusMessage('Tirage terminé !'); 
    });
    
    // Événement user_joined (quand un nouvel utilisateur rejoint)
    // NOTE: Cet événement est émis aux autres clients (comme l'admin), pas au client qui vient de rejoindre
    // L'admin écoute cet événement et envoie alors l'offre WebRTC
    socketRef.current.on('user_joined', (data: any) => {
      console.log('User Joined event received (this means another user joined, not us):', data);
      console.log('If you see this, it means the backend is emitting user_joined events');
      // Peut être utilisé pour mettre à jour le compteur de viewers
    });
    
    // IMPORTANT: L'admin envoie l'offre WebRTC quand il reçoit user_joined avec notre sid
    // Le backend devrait émettre user_joined avec include_self=False vers l'admin
    // Si l'admin est connecté et a démarré sa webcam, il devrait envoyer l'offre
    
    // Événements de compatibilité mobile (fallback)
    socketRef.current.on('draw_finished', () => {
      console.log('Draw Finished');
      setCurrentPhase('complete');
      setStatusMessage('Tirage terminé !');
    });
    
    socketRef.current.on('draw_phase_changed', (data: any) => {
      console.log('Draw Phase Changed (fallback):', data);
      if (data.phase === 'ball_drawing') {
        setCurrentPhase('drawing_numbers');
        setStatusMessage('Le tirage des numéros est en cours...');
      }
    });
    
    socketRef.current.on('ball_drawn', (data: any) => {
      console.log('Ball drawn (fallback):', data.number);
    }); 

    socketRef.current.on('disconnect', () => { 
      console.log('Disconnected from Socket.IO server'); 
      setStatusMessage('Déconnecté'); 
      setHasVideoStream(false);
      setWebrtcConnectionState('disconnected');
    });
    
    socketRef.current.on('connect_error', (error) => {
      console.error('Socket connection error:', error);
      setStatusMessage('Erreur de connexion');
    });
    
    socketRef.current.on('error', (error) => {
      console.error('Socket error:', error);
      setStatusMessage('Erreur de connexion');
    });

    // WebRTC event handlers - Create peer connection AFTER receiving offer (like mobile)
    // Mobile: socket.on('webrtc_offer', (data) async { if (data['offer'] != null) { ... } })
    socketRef.current.on('webrtc_offer', async (data: any) => {
      console.log('=== WEBRTC OFFER RECEIVED ===');
      console.log('Full offer data:', data);
      
      // Mobile uses: if (data['offer'] != null)
      if (data && data['offer'] != null) {
        const offerData = data['offer'];
        console.log('Offer data found:', offerData);
        console.log('Offer type:', offerData['type']);
        console.log('Offer SDP length:', offerData['sdp']?.length);
        
        try {
          // Fermer la connexion précédente si elle existe
          if (peerConnectionRef.current) {
            console.log('Closing previous peer connection');
            peerConnectionRef.current.close();
            peerConnectionRef.current = null;
          }
          
          // Réinitialiser le stream vidéo
          if (videoRef.current) {
            if (videoRef.current.srcObject) {
              const stream = videoRef.current.srcObject as MediaStream;
              stream.getTracks().forEach(track => track.stop());
            }
            videoRef.current.srcObject = null;
            setHasVideoStream(false);
          }
          
          // Create peer connection when offer is received (like mobile app)
          // Mobile: await _createPeerConnection();
          peerConnectionRef.current = createPeerConnection();
          if (!peerConnectionRef.current) {
            console.error('Failed to create peer connection');
            return;
          }
          
          // Mobile: final offer = RTCSessionDescription(data['offer']['sdp'], data['offer']['type']);
          const offer = new RTCSessionDescription({
            type: offerData['type'] || 'offer',
            sdp: offerData['sdp'] || '',
          });
          
          console.log('RTCSessionDescription created:', offer);
          console.log('Setting remote description...');
          
          // Mobile: await _peerConnection!.setRemoteDescription(offer);
          await peerConnectionRef.current.setRemoteDescription(offer);
          console.log('Remote description set successfully');
          
          console.log('Creating answer...');
          // Mobile: final answer = await _peerConnection!.createAnswer();
          const answer = await peerConnectionRef.current.createAnswer();
          console.log('Answer created:', answer);
          
          // Mobile: await _peerConnection!.setLocalDescription(answer);
          await peerConnectionRef.current.setLocalDescription(answer);
          console.log('Local description set');
          
          // Mobile: socket.emit('webrtc_answer', { 'draw_id': widget.drawId, 'sid': data['sid'], 'answer': answer.toMap() });
          const answerPayload = {
            draw_id: drawId,
            sid: data['sid'],
            answer: {
              type: answer.type,
              sdp: answer.sdp,
            },
          };
          
          console.log('Sending WebRTC answer:', answerPayload);
          socketRef.current?.emit('webrtc_answer', answerPayload);
          
          console.log('Sent WebRTC answer');
          setStatusMessage('Négociation vidéo en cours...');
        } catch (error) {
          console.error('Error handling WebRTC offer:', error);
          setStatusMessage('Erreur lors de la connexion vidéo');
        }
      } else {
        console.warn('Invalid webrtc_offer data format:', data);
      }
    });

    // Mobile: socket.on('webrtc_ice_candidate', (data) { if (data['candidate'] != null) { ... } })
    socketRef.current.on('webrtc_ice_candidate', async (data: any) => {
      console.log('Received ICE candidate:', data);
      if (data && data['candidate'] != null && peerConnectionRef.current) {
        try {
          // Mobile: final candidate = RTCIceCandidate(data['candidate']['candidate'], data['candidate']['sdpMid'], data['candidate']['sdpMLineIndex']);
          const candidateData = data['candidate'];
          const candidate = new RTCIceCandidate({
            candidate: candidateData['candidate'],
            sdpMid: candidateData['sdpMid'],
            sdpMLineIndex: candidateData['sdpMLineIndex'],
          });
          // Mobile: _peerConnection?.addCandidate(candidate);
          await peerConnectionRef.current.addIceCandidate(candidate);
          console.log('ICE candidate added successfully');
        } catch (error) {
          console.error('Error adding ICE candidate:', error);
        }
      }
    }); 

    return () => { 
      if (socketRef.current && socketRef.current.connected) { 
        socketRef.current.emit('leave', { draw_id: drawId }); 
        socketRef.current.disconnect(); 
        socketRef.current = null; 
      }
      
      // Cleanup WebRTC
      if (peerConnectionRef.current) {
        peerConnectionRef.current.close();
        peerConnectionRef.current = null;
      }
      
      if (videoRef.current) {
        // Arrêter tous les tracks du stream avant de le retirer
        if (videoRef.current.srcObject) {
          const stream = videoRef.current.srcObject as MediaStream;
          stream.getTracks().forEach(track => track.stop());
        }
        videoRef.current.srcObject = null;
      }
    }; 
  }, [drawId]);

  const renderScene = () => { 
    switch (currentPhase) { 
      case 'presenting_participants': 
        return <ParticipantsPresenter participants={presentedParticipants} />; 
      case 'drawing_numbers': 
        return <DrawAnimation isRunning={true} winningNumbers={[]} progress={drawProgress} />; 
      case 'announcing_winners': 
        return <WinnersDisplay winners={announcedWinners} />; 
      case 'complete': 
        return <FinalResult winners={finalWinners} />; 
      case 'connecting': 
      default: 
        return <div className="text-center text-text-muted">En attente du début du tirage...</div>; 
    } 
  }; 

  return (
    <div className="flex h-screen bg-black overflow-hidden">
      <Sidebar />
      <div className="flex-1 flex flex-col h-full relative">
        
        {/* Header Overlay - Minimalist & Premium */}
        <div className="absolute top-0 left-0 right-0 z-30 p-6 pointer-events-none bg-gradient-to-b from-black/90 via-black/50 to-transparent">
          <div className="flex items-center justify-between pointer-events-auto max-w-[1920px] mx-auto w-full">
            <div className="flex items-center gap-4">
              <h1 className="text-2xl font-bold text-white tracking-tight drop-shadow-md">
                Tirage <span className="text-amber-500">#{drawId}</span>
              </h1>
              {currentPhase !== 'complete' && (
                <span className="flex items-center gap-2 px-3 py-1 bg-red-600/90 backdrop-blur-md rounded-full text-xs font-bold text-white shadow-lg shadow-red-600/20 animate-pulse">
                  <span className="w-2 h-2 bg-white rounded-full"></span>
                  EN DIRECT
                </span>
              )}
            </div>
            
            {/* Status Connection Indicator (Mini) */}
            <div className="flex items-center gap-3 bg-black/40 backdrop-blur-md px-4 py-2 rounded-full border border-white/5 transition-all hover:bg-black/60">
                <div className={`w-2 h-2 rounded-full shadow-[0_0_8px_currentColor] ${
                  webrtcConnectionState === 'connected' ? 'bg-green-500 text-green-500' :
                  webrtcConnectionState === 'connecting' ? 'bg-amber-500 text-amber-500 animate-pulse' :
                  'bg-red-500 text-red-500'
                }`}></div>
                <span className="text-xs font-bold text-white/80 uppercase tracking-wider">
                  {webrtcConnectionState === 'connected' ? 'Connecté' : 
                   webrtcConnectionState === 'connecting' ? 'Connexion...' : 'Hors ligne'}
                </span>
            </div>
          </div>
        </div>

        {/* Main Content - Full Screen Background with Overlays */}
        <div className="flex-1 relative h-full bg-[#0F0F13] overflow-hidden">
          
          {/* 1. MAIN STAGE (Participants / Animation) - Full Screen */}
          <div className="absolute inset-0 z-10 flex flex-col overflow-y-auto custom-scrollbar">
             <div className="min-h-full flex flex-col items-center justify-center pt-24 pb-32 px-4">
                
                {/* Status Pill */}
                <div className="mb-8 bg-black/40 backdrop-blur-md px-6 py-2 rounded-full border border-white/5 shadow-lg">
                  <p className="text-gray-300 text-sm font-medium flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
                    {statusMessage}
                  </p>
                </div>

                {/* The Scene (Participants, Boules, etc.) */}
                <div className="w-full max-w-[1920px] mx-auto relative">
                   {renderScene()}
                </div>
             </div>
          </div>

          {/* 2. VIDEO OVERLAY (Bottom Right) */}
          <div className="absolute bottom-6 right-6 w-80 h-60 bg-black rounded-2xl overflow-hidden shadow-2xl border border-white/10 z-50 transition-all duration-300 hover:scale-105 group">
             {/* Background Ambient Effect */}
             <div className="absolute inset-0 bg-gradient-to-br from-zinc-900/50 to-black z-0"></div>
             
             {/* Video Container */}
             <div className="relative w-full h-full flex items-center justify-center z-10">
                <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted={false}
                    className="w-full h-full object-cover"
                    onClick={() => {
                      if (videoRef.current && videoRef.current.paused) {
                        videoRef.current.play().catch(console.error);
                      }
                      if (videoRef.current) {
                        videoRef.current.muted = !videoRef.current.muted;
                      }
                    }}
                    onLoadedMetadata={() => {
                      console.log('Video metadata loaded');
                      const width = videoRef.current?.videoWidth || 0;
                      const height = videoRef.current?.videoHeight || 0;
                      if (videoRef.current) {
                        // Try unmuted first
                        videoRef.current.muted = false;
                        videoRef.current.play().then(() => {
                          if (width > 0 && height > 0) setHasVideoStream(true);
                        }).catch(err => {
                          console.log('Auto-play unmuted prevented:', err.name);
                          // Fallback to muted if unmuted fails
                          if (videoRef.current) {
                            videoRef.current.muted = true;
                            videoRef.current.play().then(() => {
                               if (width > 0 && height > 0) setHasVideoStream(true);
                            }).catch(e => console.error('Auto-play muted also prevented', e));
                          }
                        });
                      }
                    }}
                    onLoadedData={() => {
                      if (videoRef.current) {
                        const width = videoRef.current.videoWidth;
                        const height = videoRef.current.videoHeight;
                        if (width > 0 && height > 0) setHasVideoStream(true);
                        // Ensure we try to play unmuted if possible, but respect current state
                        if (videoRef.current.paused) {
                            videoRef.current.play().catch(err => console.log('Play on loadedData prevented:', err.name));
                        }
                      }
                    }}
                    onCanPlay={() => {
                      if (videoRef.current) {
                        const width = videoRef.current.videoWidth;
                        const height = videoRef.current.videoHeight;
                        if (width > 0 && height > 0) setHasVideoStream(true);
                        if (videoRef.current.paused) {
                            videoRef.current.play().catch(err => console.log('Play on canPlay prevented:', err.name));
                        }
                      }
                    }}
                    onPlaying={() => {
                      const width = videoRef.current?.videoWidth || 0;
                      const height = videoRef.current?.videoHeight || 0;
                      if (width > 0 && height > 0) setHasVideoStream(true);
                    }}
                    onError={(e) => {
                      console.error('Video error:', e);
                      setHasVideoStream(false);
                    }}
                  />
                  
                  {/* Video Controls Overlay */}
                  <div className="absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-black/80 via-black/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex justify-end items-end pointer-events-none">
                     <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          if (videoRef.current) {
                            videoRef.current.muted = !videoRef.current.muted;
                          }
                        }}
                        className="pointer-events-auto w-8 h-8 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md text-white transition-all border border-white/10"
                        title={videoRef.current?.muted ? "Activer le son" : "Couper le son"}
                      >
                        <span className="text-sm">
                          {videoRef.current?.muted ? '🔇' : '🔊'}
                        </span>
                      </button>
                  </div>

                  {/* Placeholder / Status Message */}
                  {!hasVideoStream && (
                    <div className="absolute inset-0 flex items-center justify-center bg-zinc-950 z-20">
                      <div className="text-center p-4">
                         <div className="w-10 h-10 mx-auto mb-2 rounded-full bg-white/5 flex items-center justify-center border border-white/5">
                            <FaVideo className="text-lg text-white/20" />
                         </div>
                         <p className="text-white/30 text-xs font-light">
                           {webrtcConnectionState === 'connecting' 
                             ? "Connexion..." 
                             : "Signal perdu"}
                         </p>
                         
                         {videoRef.current?.paused && videoRef.current?.srcObject && (
                            <button 
                              onClick={() => videoRef.current?.play()}
                              className="mt-2 px-3 py-1 bg-white/10 text-white text-[10px] rounded-full hover:bg-white/20 transition-all"
                            >
                              RELANCER
                            </button>
                         )}
                      </div>
                    </div>
                  )}
             </div>
          </div>

        </div>
      </div>
    </div> 
  ); 
}; 

// --- Sub-components for rendering different phases --- 

interface ParticipantsPresenterProps {
  participants: Participant[];
}

const ParticipantsPresenter: React.FC<ParticipantsPresenterProps> = ({ participants }) => { 
  console.log("ParticipantsPresenter received participants:", participants); 
  
  // Create a stacked layout effect
  return ( 
    <div className="w-full h-full flex flex-col items-center justify-center p-8"> 
      <h3 className="text-4xl font-black text-center text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-yellow-400 to-amber-600 mb-12 drop-shadow-sm uppercase tracking-widest">
        Participants
      </h3> 
      
      <div className="relative w-full max-w-6xl mx-auto min-h-[500px] flex items-center justify-center">
        {Array.isArray(participants) && participants.length > 0 ? (
          <div className="flex flex-wrap justify-center gap-6 perspective-1000">
             {participants.map((p, index) => { 
              if (typeof p !== 'object' || p === null) return null;
              
              // Calculate stagger effect
              const isEven = index % 2 === 0;
              
              return ( 
                <div 
                  key={index} 
                  className={`
                    relative group flex flex-col items-center p-1 w-48 transition-all duration-500 hover:z-50 hover:scale-110
                  `}
                  style={{
                    transform: `translateY(${isEven ? '0' : '20px'})`,
                    animationDelay: `${index * 100}ms`
                  }}
                > 
                  <div className="relative mb-4">
                    <div className="absolute inset-0 bg-gradient-to-tr from-amber-600 to-yellow-300 rounded-full blur-md opacity-40 group-hover:opacity-80 transition-opacity"></div>
                    <div className="w-24 h-24 rounded-full p-[2px] bg-gradient-to-b from-yellow-200 to-amber-600 relative z-10 shadow-xl">
                      <img 
                        src={p.photo || '/default-avatar.png'} 
                        alt={p.username} 
                        className="w-full h-full rounded-full object-cover border-2 border-black/50 bg-black"
                      />
                    </div>
                    {/* Badge Ticket */}
                    {p.ticket_id && (
                       <div className="absolute -bottom-2 left-1/2 transform -translate-x-1/2 bg-black/80 backdrop-blur-sm border border-amber-500/30 text-amber-400 text-[10px] font-bold px-2 py-0.5 rounded-full z-20 whitespace-nowrap shadow-lg">
                         #{p.ticket_id.toString().slice(-4)}
                       </div>
                    )}
                  </div>
                  
                  <div className="text-center bg-black/40 backdrop-blur-sm p-3 rounded-xl border border-white/5 w-full group-hover:bg-black/60 group-hover:border-amber-500/30 transition-all">
                    <p className="font-bold text-white text-sm truncate w-full mb-1">{p.username}</p> 
                    <div className="flex justify-center items-center gap-1"> 
                      <span className="text-xs text-gray-400 uppercase tracking-wider font-medium">{p.country || 'Global'}</span> 
                    </div> 
                  </div>
                </div> 
              ); 
            })}
          </div>
        ) : (
          <div className="text-center text-white/30 animate-pulse">
            <div className="w-24 h-24 mx-auto mb-4 rounded-full bg-white/5 flex items-center justify-center">
               <span className="text-4xl">👥</span>
            </div>
            <p className="text-lg font-light tracking-wider">En attente des participants...</p>
          </div>
        )}
      </div> 
    </div> 
  ); 
}; 

interface DrawAnimationProps {
  isRunning: boolean;
  winningNumbers: string[];
  progress: number;
}

const DrawAnimation: React.FC<DrawAnimationProps> = ({ isRunning, winningNumbers, progress }) => {
  const message = isRunning ? "Tirage en cours..." : (progress >= 100 ? "Tirage terminé" : "Tirage en cours...");
  
  // Générer des positions aléatoires pour les boules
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
  
  return (
    <div className="flex flex-col items-center justify-center py-8">
      <div className="w-full max-w-md bg-background-light rounded-full h-4 mb-6">
        <div 
          className="bg-primary-accent h-4 rounded-full transition-all duration-500 ease-out" 
          style={{ width: `${progress}%` }}
        ></div>
      </div>
      <div className="text-center">
        <p className="text-text-light text-lg mb-4">{message}</p>
        
        {/* Machine à boules - exactement comme dans le replay */}
        <div className="w-[300px] h-[300px] bg-gray-800 rounded-full border-8 border-primary-accent overflow-hidden relative shadow-2xl mx-auto mb-6">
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
                animation: isRunning ? `
                  moveX${ball.id} ${ball.animDuration}s linear ${ball.animDelay}s infinite alternate,
                  moveY${ball.id} ${ball.animDuration * 0.7}s linear ${ball.animDelay * 0.3}s infinite alternate
                ` : 'none',
                animationTimingFunction: 'ease-in-out'
              }}
            >
              {ball.id + 1}
            </div>
          ))}
        </div>
        
        {/* Numéros tirés en dessous */}
        <div className="flex justify-center items-center space-x-4 my-4">
          {Array(5).fill(0).map((_, i) => (
            <div 
              key={i} 
              className={`w-12 h-12 rounded-full flex items-center justify-center text-xl font-bold text-white mx-2
                ${isRunning ? 'bg-gray-700 animate-bounce' : 'bg-amber-500'}`}
              style={{
                boxShadow: '0 4px 8px rgba(0, 0, 0, 0.5), inset 0 -4px 4px rgba(0, 0, 0, 0.3), inset 0 4px 4px rgba(255, 255, 255, 0.3)',
                textShadow: '0 1px 2px rgba(0, 0, 0, 0.5)',
                animationDuration: isRunning ? `${0.5 + i * 0.1}s` : '0s',
                animationDelay: isRunning ? `${i * 0.1}s` : '0s'
              }}
            >
              {winningNumbers[i] || '?'}
            </div>
          ))}
        </div>
      </div>
      
      {/* Add animation keyframes to the document head */}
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
    </div>
  );
};

interface WinnersDisplayProps {
  winners: Winner[];
}

const WinnersDisplay: React.FC<WinnersDisplayProps> = ({ winners }) => {
  // Récupérer le dernier gagnant annoncé
  const latestWinner = winners.length > 0 ? winners[winners.length - 1] : null;
  
  if (!latestWinner) return null;

  return (
    <div className="w-full h-full flex flex-col items-center justify-center p-8 min-h-[500px]">
      <div className="relative animate-fade-in-down">
         <div className="absolute -inset-10 bg-amber-500/20 blur-3xl rounded-full animate-pulse"></div>
         <h3 className="relative text-5xl font-black text-center text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-yellow-400 to-amber-600 mb-16 drop-shadow-sm uppercase tracking-widest">
            🎉 Nouveau Gagnant 🎉
         </h3>
      </div>
      
      {/* Carte du gagnant unique et centrée */}
      <div className="relative group w-full max-w-md mx-auto perspective-1000 animate-zoom-in">
        {/* Glow effect */}
        <div className="absolute -inset-1 bg-gradient-to-r from-amber-600 via-yellow-400 to-amber-600 rounded-2xl blur opacity-75 group-hover:opacity-100 transition duration-1000 group-hover:duration-200 animate-tilt"></div>
        
        <div className="relative bg-[#1A1A1D] rounded-2xl p-8 flex flex-col items-center border border-amber-500/30 shadow-2xl">
           
           {/* Avatar avec couronne */}
           <div className="relative mb-8">
              <div className="absolute -top-10 left-1/2 transform -translate-x-1/2 text-6xl drop-shadow-lg animate-bounce">
                 👑
              </div>
              <div className="w-40 h-40 rounded-full p-1 bg-gradient-to-b from-yellow-300 to-amber-600 shadow-[0_0_30px_rgba(245,158,11,0.5)]">
                 <img 
                    src={latestWinner.photo || '/default-avatar.png'} 
                    alt={latestWinner.username} 
                    className="w-full h-full rounded-full object-cover border-4 border-[#1A1A1D] bg-black"
                 />
              </div>
              <div className="absolute -bottom-4 left-1/2 transform -translate-x-1/2 bg-gradient-to-r from-amber-600 to-yellow-500 text-black font-black px-6 py-1 rounded-full shadow-lg whitespace-nowrap border-2 border-white/20">
                 GAGNANT
              </div>
           </div>

           {/* Infos */}
           <h2 className="text-4xl font-bold text-white mb-2 text-center tracking-tight">{latestWinner.username}</h2>
           <p className="text-amber-400/80 font-medium uppercase tracking-widest text-sm mb-8 flex items-center gap-2">
              <span className="text-lg">🌍</span> {latestWinner.country || 'International'}
           </p>

           {/* Ticket & Numbers */}
           <div className="w-full grid grid-cols-2 gap-4">
              <div className="bg-white/5 rounded-xl p-4 text-center border border-white/5 hover:bg-white/10 transition-colors">
                 <p className="text-xs text-gray-400 uppercase font-bold mb-1">Ticket N°</p>
                 <p className="text-2xl font-mono font-bold text-amber-400">#{latestWinner.ticket_id}</p>
              </div>
              <div className="bg-white/5 rounded-xl p-4 text-center border border-white/5 hover:bg-white/10 transition-colors">
                 <p className="text-xs text-gray-400 uppercase font-bold mb-1">Numéros</p>
                 <p className="text-xl font-mono font-bold text-white tracking-wider">{latestWinner.selected_numbers}</p>
              </div>
           </div>
        </div>
      </div>
    </div>
  );
}; 

interface FinalResultProps {
  winners: Winner[];
}

const FinalResult: React.FC<FinalResultProps> = ({ winners }) => ( 
  <div className="w-full flex flex-col items-center justify-center min-h-[400px]"> 
    {winners.length > 0 ? ( 
      <div className="w-full max-w-6xl mx-auto">
        <h3 className="text-4xl font-black text-center text-transparent bg-clip-text bg-gradient-to-r from-green-400 via-emerald-500 to-green-600 mb-12 drop-shadow-sm uppercase tracking-widest animate-fade-in-down">
          Résultats Finaux
        </h3> 
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 px-4"> 
          {winners.map((winner, index) => ( 
            <div key={index} className="relative group bg-[#1A1A1D] rounded-2xl p-1 overflow-hidden transition-all duration-300 hover:-translate-y-2 hover:shadow-2xl hover:shadow-green-500/20"> 
              <div className="absolute inset-0 bg-gradient-to-br from-green-500/20 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
              
              <div className="bg-[#131316] rounded-xl p-6 h-full flex flex-col items-center border border-white/5 group-hover:border-green-500/30 transition-colors relative z-10">
                <div className="relative mb-6">
                   <div className="absolute inset-0 bg-green-500 rounded-full blur-md opacity-20 group-hover:opacity-40 transition-opacity"></div>
                   <img src={winner.photo || '/default-avatar.png'} alt={winner.username} className="w-28 h-28 rounded-full object-cover border-4 border-[#1A1A1D] ring-2 ring-green-500/50 shadow-xl relative z-10"/> 
                </div>
                
                <h4 className="text-2xl font-bold text-white mb-1">{winner.username}</h4> 
                <p className="text-sm text-gray-400 uppercase tracking-wider font-medium mb-6">{winner.country || 'Global'}</p> 
                
                <div className="mt-auto w-full space-y-3"> 
                  <div className="flex justify-between items-center bg-white/5 px-4 py-2 rounded-lg border border-white/5">
                    <span className="text-xs text-gray-500 uppercase font-bold">Ticket</span>
                    <span className="text-green-400 font-mono font-bold">#{winner.ticket_id}</span>
                  </div>
                  <div className="bg-green-500/10 px-4 py-3 rounded-lg border border-green-500/20 text-center">
                     <p className="text-xs text-green-400/70 uppercase font-bold mb-1">Numéros Gagnants</p>
                     <p className="font-mono text-xl text-white tracking-widest">{winner.selected_numbers}</p> 
                  </div>
                </div> 
              </div>
            </div> 
          ))} 
        </div> 
      </div>
    ) : ( 
      <div className="text-center animate-fade-in-up p-12">
        <div className="relative inline-block mb-8">
           <div className="absolute inset-0 bg-amber-500 blur-2xl opacity-20 animate-pulse"></div>
           <span className="relative text-6xl md:text-8xl">🏁</span>
        </div>
        <h2 className="text-5xl md:text-7xl font-black text-transparent bg-clip-text bg-gradient-to-b from-white via-gray-200 to-gray-500 mb-6 drop-shadow-lg tracking-tighter">
          TIRAGE FINI
        </h2>
        <div className="h-1 w-32 bg-gradient-to-r from-transparent via-amber-500 to-transparent mx-auto rounded-full opacity-50"></div>
      </div> 
    )} 
  </div> 
); 

export default LiveDrawPage;