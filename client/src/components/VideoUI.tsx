import React, { useEffect, useRef, useState } from 'react';
import Peer from 'peerjs';
import type { MediaConnection } from 'peerjs';
import { socket } from '../socket';
import { floorLayer, TILES, MAP_WIDTH, MAP_HEIGHT } from '../game/MapData';
import ChatPanel from './ChatPanel';
import { SettingsModal } from './SettingsModal';

interface VideoUIProps {
    roomId?: string;
}

export const VideoUI: React.FC<VideoUIProps> = ({ roomId: _roomId }) => {
    const [peers, setPeers] = useState<Record<string, { stream: MediaStream, name: string }>>({});
    
    // UI Toggles
    const [isMuted, setIsMuted] = useState<boolean>(true);
    const [isVideoOff, setIsVideoOff] = useState<boolean>(true);
    const [isScreenSharing, setIsScreenSharing] = useState<boolean>(false);
    const [isMinimapOpen, setIsMinimapOpen] = useState<boolean>(false);
    const [isWhiteboardOpen, setIsWhiteboardOpen] = useState<boolean>(false);
    const [isEmotePickerOpen, setIsEmotePickerOpen] = useState<boolean>(false);
    const [isParticipantsOpen, setIsParticipantsOpen] = useState<boolean>(false);
    const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
    const [isChatOpen, setIsChatOpen] = useState<boolean>(false);
    const [chatBadge, setChatBadge] = useState<number>(0);
    const [screenShareStream, setScreenShareStream] = useState<{ peerId: string, stream: MediaStream } | null>(null);
    const [connStatus, setConnStatus] = useState<'online'|'reconnecting'|'offline'>('online');
    const [zoomLevel, setZoomLevel] = useState<number>(2);
    
    // Profile & Notes
    const [localProfile, setLocalProfile] = useState({ name: '', shirtColor: '#1976d2' });
    const [notes, setNotes] = useState<string>(() => localStorage.getItem('office_notes') || '');

    // Coordinates for Minimap
    const [localPos, setLocalPos] = useState<{ x: number, y: number }>({ x: 12 * 32, y: 12 * 32 });
    const [remotePos, setRemotePos] = useState<Array<{ id: string, x: number, y: number }>>([]);

    const myVideoRef = useRef<HTMLVideoElement>(null);
    const peerInstance = useRef<Peer | null>(null);
    const myStream = useRef<MediaStream | null>(null);
    const calls = useRef<Record<string, MediaConnection>>({});
    const screenStreamRef = useRef<MediaStream | null>(null);
    const hasRealAudioRef = useRef<boolean>(false);
    const hasRealVideoRef = useRef<boolean>(false);

    useEffect(() => {
        let peer: Peer | null = null;
        let active = true;
        let pendingPeers = new Set<string>();
        let activeProximityPeers = new Set<string>();

        // Listen for window open-whiteboard event
        const openWhiteboardHandler = () => setIsWhiteboardOpen(true);
        window.addEventListener('open-whiteboard', openWhiteboardHandler);

        // Listen for local player movement updates for minimap
        const localMovedHandler = (e: any) => setLocalPos(e.detail);
        const remoteMovedHandler = (e: any) => setRemotePos(e.detail);
        window.addEventListener('player-local-moved', localMovedHandler);
        window.addEventListener('player-remote-moved', remoteMovedHandler);

        // Listen for zoom changes
        const zoomChangedHandler = (e: any) => setZoomLevel(e.detail.zoom);
        window.addEventListener('zoom-changed', zoomChangedHandler);

        // Connection status listeners
        const onConnect = () => setConnStatus('online');
        const onDisconnect = () => setConnStatus('offline');
        const onReconnectAttempt = () => setConnStatus('reconnecting');
        socket.on('connect', onConnect);
        socket.on('disconnect', onDisconnect);
        socket.on('reconnect_attempt', onReconnectAttempt);

        const onCurrentPlayers = (players: any) => {
            if (socket.id && players[socket.id]) {
                setLocalProfile({ name: players[socket.id].name, shirtColor: players[socket.id].shirtColor });
            }
        };

        const onProfileUpdated = (playerInfo: any) => {
            if (playerInfo.id === socket.id) {
                setLocalProfile({ name: playerInfo.name, shirtColor: playerInfo.shirtColor });
            }
        };

        socket.on('currentPlayers', onCurrentPlayers);
        socket.on('profileUpdated', onProfileUpdated);

        const connectToPeer = (peerId: string) => {
            if (!peerInstance.current) return;
            // PeerJS requires a stream to initiate a call
            if (!myStream.current) {
                console.warn("No local stream available, cannot call peer:", peerId);
                return;
            }
            // Prevent duplicate calls: only higher socket ID initiates
            if (socket.id && socket.id > peerId) {
                try {
                    const call = peerInstance.current.call(peerId, myStream.current);
                    if (!call) return;
                    
                    call.on('stream', (remoteStream) => {
                        setPeers(prev => ({ ...prev, [peerId]: { stream: remoteStream, name: `Guest-${peerId.slice(0, 4)}` } }));
                    });
                    call.on('close', () => {
                        setPeers(prev => { const newPeers = { ...prev }; delete newPeers[peerId]; return newPeers; });
                    });
                    calls.current[peerId] = call;
                } catch (err) {
                    console.error("PeerJS call failed", err);
                }
            }
        };

        const onPeerConnect = (peerId: string) => {
            console.log('Proximity connect to:', peerId);
            activeProximityPeers.add(peerId);
            if (peerInstance.current) {
                connectToPeer(peerId);
            } else {
                pendingPeers.add(peerId);
            }
        };

        const onPeerDisconnect = (peerId: string) => {
            console.log('Proximity disconnect from:', peerId);
            activeProximityPeers.delete(peerId);
            pendingPeers.delete(peerId);
            if (calls.current[peerId]) {
                calls.current[peerId].close();
                delete calls.current[peerId];
            }
            setPeers(prev => {
                const newPeers = { ...prev };
                delete newPeers[peerId];
                return newPeers;
            });
        };

        socket.on('peerConnect', onPeerConnect);
        socket.on('peerDisconnect', onPeerDisconnect);

        const initPeer = () => {
            const host = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' 
                         ? 'localhost' : window.location.hostname;
            
            peer = new Peer(socket.id as string, {
                host: host,
                port: 3000,
                path: '/peerjs',
                debug: 2
            });

            peer.on('open', () => {
                pendingPeers.forEach(peerId => connectToPeer(peerId));
                pendingPeers.clear();
            });

            peer.on('call', (call) => {
                if (myStream.current) {
                    call.answer(myStream.current);
                } else {
                    call.answer();
                }
                
                call.on('stream', (remoteStream) => {
                    setPeers(prev => ({ ...prev, [call.peer]: { stream: remoteStream, name: `Guest-${call.peer.slice(0, 4)}` } }));
                });
                call.on('close', () => {
                    setPeers(prev => { const newPeers = { ...prev }; delete newPeers[call.peer]; return newPeers; });
                });
                calls.current[call.peer] = call;
            });

            peer.on('error', (err: any) => {
                console.error('PeerJS error:', err);
                if (err.type === 'peer-unavailable') {
                    const match = err.message.match(/Could not connect to peer (.+)/);
                    if (match && match[1]) {
                        const failedPeerId = match[1];
                        if (activeProximityPeers.has(failedPeerId)) {
                            setTimeout(() => {
                                if (activeProximityPeers.has(failedPeerId) && active) {
                                    connectToPeer(failedPeerId);
                                }
                            }, 2000);
                        }
                    }
                }
            });

            peerInstance.current = peer;
        };

        const createDummyVideoTrack = () => {
            const canvas = document.createElement('canvas');
            canvas.width = 1;
            canvas.height = 1;
            const ctx = canvas.getContext('2d');
            if (ctx) {
                ctx.fillStyle = 'black';
                ctx.fillRect(0, 0, 1, 1);
            }
            return canvas.captureStream(1).getVideoTracks()[0];
        };

        const createDummyAudioTrack = () => {
            const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
            const oscillator = audioCtx.createOscillator();
            const dst = audioCtx.createMediaStreamDestination();
            oscillator.connect(dst);
            oscillator.start();
            return dst.stream.getAudioTracks()[0];
        };

        // Progressive media acquisition: try both → audio only → video only → none
        const acquireMedia = async (): Promise<MediaStream> => {
            let stream: MediaStream | null = null;
            if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
                try {
                    stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
                } catch (e) {
                    try {
                        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
                    } catch (e2) {
                        try {
                            stream = await navigator.mediaDevices.getUserMedia({ video: true });
                        } catch (e3) {
                            console.warn("Could not get any media devices.");
                        }
                    }
                }
            } else {
                console.warn("getUserMedia not available (requires HTTPS for non-localhost).");
            }
            
            // Ensure we ALWAYS have at least one audio and one video track
            // so that peer connection senders are created, allowing replaceTrack to work later
            const finalStream = stream ? new MediaStream(stream.getTracks()) : new MediaStream();
            
            hasRealVideoRef.current = finalStream.getVideoTracks().length > 0;
            if (!hasRealVideoRef.current) {
                const dummyVideo = createDummyVideoTrack();
                dummyVideo.enabled = false;
                finalStream.addTrack(dummyVideo);
            }

            hasRealAudioRef.current = finalStream.getAudioTracks().length > 0;
            if (!hasRealAudioRef.current) {
                const dummyAudio = createDummyAudioTrack();
                dummyAudio.enabled = false;
                finalStream.addTrack(dummyAudio);
            }
            return finalStream;
        };

        acquireMedia().then(stream => {
            if (!active) { stream.getTracks().forEach(t => t.stop()); return; }

            stream.getAudioTracks().forEach(track => track.enabled = false);
            stream.getVideoTracks().forEach(track => track.enabled = false);
            myStream.current = stream;
            if (myVideoRef.current) {
                myVideoRef.current.srcObject = stream;
            }
            initPeer();
        });

        return () => {
            active = false;
            socket.off('connect', onConnect);
            socket.off('disconnect', onDisconnect);
            socket.off('reconnect_attempt', onReconnectAttempt);
            socket.off('currentPlayers', onCurrentPlayers);
            socket.off('profileUpdated', onProfileUpdated);
            socket.off('peerConnect', onPeerConnect);
            socket.off('peerDisconnect', onPeerDisconnect);
            window.removeEventListener('open-whiteboard', openWhiteboardHandler);
            window.removeEventListener('player-local-moved', localMovedHandler);
            window.removeEventListener('player-remote-moved', remoteMovedHandler);
            window.removeEventListener('zoom-changed', zoomChangedHandler);
            if (peerInstance.current) {
                peerInstance.current.destroy();
            }
            if (myStream.current) {
                myStream.current.getTracks().forEach(track => track.stop());
            }
        };
    }, []);

    // Toggle Media Stream States
    const toggleMute = async () => {
        const currentAudioTrack = myStream.current?.getAudioTracks()[0];
        const isTrackEnded = currentAudioTrack && currentAudioTrack.readyState === 'ended';

        if (!hasRealAudioRef.current || isTrackEnded) {
            // We don't have a real active track, so we must acquire one
            try {
                const audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
                const realAudioTrack = audioStream.getAudioTracks()[0];
                const oldTrack = myStream.current?.getAudioTracks()[0];
                
                if (myStream.current && oldTrack) {
                    myStream.current.removeTrack(oldTrack);
                    myStream.current.addTrack(realAudioTrack);
                    
                    Object.values(calls.current).forEach(call => {
                        const sender = (call as any).peerConnection?.getSenders()?.find(
                            (s: any) => s.track?.kind === 'audio'
                        );
                        if (sender) sender.replaceTrack(realAudioTrack).catch((err: any) => console.error("replaceTrack error:", err));
                    });
                } else if (myStream.current) {
                    myStream.current.addTrack(realAudioTrack);
                }
                
                hasRealAudioRef.current = true;
                setIsMuted(false);
            } catch (e: any) {
                console.error("Cannot acquire microphone:", e);
                alert("Microphone Error: " + (e.message || e.name) + "\nPlease check your device settings.");
            }
        } else if (myStream.current && myStream.current.getAudioTracks().length > 0) {
            // We have a real track, just toggle its enabled state (Safe, works cross-browser)
            const track = myStream.current.getAudioTracks()[0];
            track.enabled = !track.enabled;
            setIsMuted(!track.enabled);
        }
    };

    const toggleVideo = async () => {
        const currentVideoTrack = myStream.current?.getVideoTracks()[0];
        const isTrackEnded = currentVideoTrack && currentVideoTrack.readyState === 'ended';

        if (!hasRealVideoRef.current || isTrackEnded) {
            // We don't have a real active track, so we must acquire one
            try {
                const videoStream = await navigator.mediaDevices.getUserMedia({ video: true });
                const realVideoTrack = videoStream.getVideoTracks()[0];
                const oldTrack = myStream.current?.getVideoTracks()[0];
                
                if (myStream.current && oldTrack) {
                    myStream.current.removeTrack(oldTrack);
                    myStream.current.addTrack(realVideoTrack);
                    
                    Object.values(calls.current).forEach(call => {
                        const sender = (call as any).peerConnection?.getSenders()?.find(
                            (s: any) => s.track?.kind === 'video'
                        );
                        if (sender) sender.replaceTrack(realVideoTrack).catch((err: any) => console.error("replaceTrack error:", err));
                    });
                } else if (myStream.current) {
                    myStream.current.addTrack(realVideoTrack);
                }
                
                hasRealVideoRef.current = true;
                setIsVideoOff(false);
                if (myVideoRef.current && myStream.current) {
                    myVideoRef.current.srcObject = myStream.current;
                }
            } catch (e: any) {
                console.error("Cannot acquire camera:", e);
                alert("Camera Error: " + (e.message || e.name) + "\nPlease check your device settings.");
            }
        } else if (myStream.current && myStream.current.getVideoTracks().length > 0) {
            // We have a real track, just toggle its enabled state
            const track = myStream.current.getVideoTracks()[0];
            track.enabled = !track.enabled;
            setIsVideoOff(!track.enabled);
            if (myVideoRef.current && myStream.current) {
                myVideoRef.current.srcObject = myStream.current;
            }
        }
    };

    // Screen Share Toggle
    const toggleScreenShare = async () => {
        if (isScreenSharing) {
            // Stop screen sharing
            if (screenStreamRef.current) {
                screenStreamRef.current.getTracks().forEach(track => track.stop());
                screenStreamRef.current = null;
            }
            // Replace screen track back with camera track in all active calls
            if (myStream.current) {
                const videoTrack = myStream.current.getVideoTracks()[0];
                if (videoTrack) {
                    Object.values(calls.current).forEach(call => {
                        const sender = (call as any).peerConnection?.getSenders()?.find(
                            (s: any) => s.track?.kind === 'video'
                        );
                        if (sender) sender.replaceTrack(videoTrack);
                    });
                }
            }
            setIsScreenSharing(false);
            socket.emit('screenShareStopped');
            return;
        }

        // Start screen sharing
        try {
            const screenStream = await navigator.mediaDevices.getDisplayMedia({
                video: { cursor: 'always' } as any,
                audio: false
            });
            screenStreamRef.current = screenStream;
            const screenTrack = screenStream.getVideoTracks()[0];

            // Replace camera track with screen track in all active calls
            Object.values(calls.current).forEach(call => {
                const sender = (call as any).peerConnection?.getSenders()?.find(
                    (s: any) => s.track?.kind === 'video'
                );
                if (sender) sender.replaceTrack(screenTrack);
            });

            setIsScreenSharing(true);
            socket.emit('screenShareStarted');

            // When the user stops via browser UI (the "Stop sharing" button)
            screenTrack.onended = () => {
                screenStreamRef.current = null;
                if (myStream.current) {
                    const videoTrack = myStream.current.getVideoTracks()[0];
                    if (videoTrack) {
                        Object.values(calls.current).forEach(call => {
                            const sender = (call as any).peerConnection?.getSenders()?.find(
                                (s: any) => s.track?.kind === 'video'
                            );
                            if (sender) sender.replaceTrack(videoTrack);
                        });
                    }
                }
                setIsScreenSharing(false);
                socket.emit('screenShareStopped');
            };
        } catch (err) {
            console.error('Screen sharing failed:', err);
        }
    };

    // Listen for remote screen share events
    React.useEffect(() => {
        const onScreenShareStarted = (data: { id: string }) => {
            // The remote peer's video stream will automatically switch to screen share
            // via replaceTrack. We just need to show it in fullscreen.
            const peerData = peers[data.id];
            if (peerData) {
                setScreenShareStream({ peerId: data.id, stream: peerData.stream });
            }
        };
        const onScreenShareStopped = (data: { id: string }) => {
            setScreenShareStream(prev => {
                if (prev?.peerId === data.id) return null;
                return prev;
            });
        };

        socket.on('screenShareStarted', onScreenShareStarted);
        socket.on('screenShareStopped', onScreenShareStopped);
        return () => {
            socket.off('screenShareStarted', onScreenShareStarted);
            socket.off('screenShareStopped', onScreenShareStopped);
        };
    }, [peers]);

    // Emote Trigger
    const triggerEmote = (emote: string) => {
        socket.emit('playerEmote', { emote });
        window.dispatchEvent(new CustomEvent('my-emote', { detail: emote }));
        setIsEmotePickerOpen(false);
    };

    // Save Whiteboard Notes
    const saveNotes = (val: string) => {
        setNotes(val);
        localStorage.setItem('office_notes', val);
    };

    return (
        <div style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            pointerEvents: 'none',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            zIndex: 1000,
            fontFamily: 'Arial, sans-serif'
        }}>
            
            {/* Top Row: Minimap (Left) & Remote Videos (Right) */}
            <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                width: '100%',
                padding: '20px',
                boxSizing: 'border-box'
            }}>
                {/* Top-Left: Connection Status & Minimap */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', alignItems: 'flex-start' }}>
                    <div style={{
                        display: 'flex', alignItems: 'center', gap: '8px',
                        backgroundColor: 'rgba(27, 27, 34, 0.85)', backdropFilter: 'blur(10px)',
                        padding: '6px 12px', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.1)',
                        color: 'white', fontSize: '12px', fontWeight: 'bold', pointerEvents: 'auto'
                    }}>
                        <div style={{
                            width: '10px', height: '10px', borderRadius: '50%',
                            backgroundColor: connStatus === 'online' ? '#4caf50' : connStatus === 'reconnecting' ? '#ff9800' : '#f44336'
                        }} />
                        {connStatus === 'online' ? 'Online' : connStatus === 'reconnecting' ? 'Reconnecting...' : 'Offline'}
                    </div>

                    {/* Minimap Panel */}
                    {isMinimapOpen && (
                        <MinimapPanel localPos={localPos} remotePos={remotePos} />
                    )}
                </div>

                {/* Video Grids Container */}
                <div style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                    pointerEvents: 'auto'
                }}>
                    {/* Local Video */}
                    <div style={{
                        width: '150px',
                        height: '110px',
                        backgroundColor: '#1b1b22',
                        borderRadius: '12px',
                        overflow: 'hidden',
                        border: '3px solid #00acc1',
                        boxShadow: '0 8px 16px rgba(0,0,0,0.3)',
                        position: 'relative'
                    }}>
                        <video 
                            ref={myVideoRef} 
                            autoPlay 
                            muted 
                            playsInline 
                            style={{ width: '100%', height: '100%', objectFit: 'cover', transform: 'scaleX(-1)' }} 
                        />
                        <div style={{
                            position: 'absolute',
                            bottom: 5,
                            left: 5,
                            color: 'white',
                            fontSize: '10px',
                            backgroundColor: 'rgba(0,0,0,0.6)',
                            padding: '3px 6px',
                            borderRadius: '4px',
                            fontWeight: 'bold'
                        }}>
                            You {isMuted && '🔇'}
                        </div>
                    </div>

                    {/* Remote Videos */}
                    {Object.entries(peers).map(([peerId, data]) => (
                        <RemoteVideoFrame key={peerId} stream={data.stream} name={data.name} />
                    ))}
                </div>
            </div>

            {/* Bottom Row: Emote picker above toolbar, Toolbar itself */}
            <div style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                width: '100%',
                paddingBottom: '20px',
                boxSizing: 'border-box',
                gap: '10px'
            }}>
                {/* Emote Picker Floating Popover */}
                {isEmotePickerOpen && (
                    <div style={{
                        display: 'flex',
                        gap: '8px',
                        backgroundColor: 'rgba(27, 27, 34, 0.85)',
                        backdropFilter: 'blur(10px)',
                        padding: '10px 14px',
                        borderRadius: '20px',
                        border: '1px solid rgba(255,255,255,0.15)',
                        pointerEvents: 'auto',
                        boxShadow: '0 10px 25px rgba(0,0,0,0.4)'
                    }}>
                        {['👋', '😂', '❤️', '🎉', '👍', '☕', '🔥', '💡'].map(emoji => (
                            <button
                                key={emoji}
                                onClick={() => triggerEmote(emoji)}
                                style={{
                                    border: 'none',
                                    background: 'none',
                                    fontSize: '22px',
                                    cursor: 'pointer',
                                    padding: '5px',
                                    transition: 'transform 0.1s ease',
                                }}
                                onMouseEnter={(e) => (e.currentTarget.style.transform = 'scale(1.3)')}
                                onMouseLeave={(e) => (e.currentTarget.style.transform = 'scale(1.0)')}
                            >
                                {emoji}
                            </button>
                        ))}
                    </div>
                )}

                {/* Bottom Center Glassmorphism Toolbar */}
                <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '16px',
                    backgroundColor: 'rgba(27, 27, 34, 0.85)',
                    backdropFilter: 'blur(12px)',
                    padding: '12px 24px',
                    borderRadius: '24px',
                    border: '1px solid rgba(255,255,255,0.1)',
                    pointerEvents: 'auto',
                    boxShadow: '0 12px 36px rgba(0,0,0,0.45)'
                }}>
                    <ToolbarButton icon={isMuted ? "🔇" : "🎙️"} label="Mic" active={!isMuted} onClick={toggleMute} />
                    <ToolbarButton icon={isVideoOff ? "❌📹" : "📹"} label="Video" active={!isVideoOff} onClick={toggleVideo} />
                    <ToolbarButton icon={isScreenSharing ? "🟥" : "🖥️"} label={isScreenSharing ? "Stop" : "Share"} active={isScreenSharing} onClick={toggleScreenShare} />
                    <ToolbarButton icon="😀" label="Emote" active={isEmotePickerOpen} onClick={() => setIsEmotePickerOpen(!isEmotePickerOpen)} />
                    <div style={{ position: 'relative' }}>
                        <ToolbarButton icon="💬" label="Chat" active={isChatOpen} onClick={() => { setIsChatOpen(!isChatOpen); setChatBadge(0); }} />
                        {chatBadge > 0 && (
                            <div style={{
                                position: 'absolute', top: 2, right: 2,
                                width: '18px', height: '18px', borderRadius: '50%',
                                backgroundColor: '#e53935', color: 'white',
                                fontSize: '10px', fontWeight: 'bold',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                pointerEvents: 'none'
                            }}>{chatBadge > 9 ? '9+' : chatBadge}</div>
                        )}
                    </div>
                    <ToolbarButton icon="📝" label="Notes" active={isWhiteboardOpen} onClick={() => setIsWhiteboardOpen(true)} />
                    <ToolbarButton icon="🗺️" label="Minimap" active={isMinimapOpen} onClick={() => setIsMinimapOpen(!isMinimapOpen)} />
                    <ToolbarButton icon="👥" label="People" active={isParticipantsOpen} onClick={() => setIsParticipantsOpen(!isParticipantsOpen)} />
                    <ToolbarButton icon="⚙️" label="Settings" active={isSettingsOpen} onClick={() => setIsSettingsOpen(true)} />
                </div>
            </div>
            {/* Map Zoom Controls */}
            <div style={{
                position: 'absolute',
                bottom: '100px',
                left: '20px',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
                pointerEvents: 'auto'
            }}>
                {/* Center on Avatar Button */}
                <button
                    onClick={() => window.dispatchEvent(new CustomEvent('center-avatar'))}
                    style={{
                        width: '40px', height: '40px', borderRadius: '12px',
                        backgroundColor: '#f5f5f7', color: '#111', 
                        border: '1px solid rgba(0,0,0,0.05)', cursor: 'pointer',
                        display: 'flex', justifyContent: 'center', alignItems: 'center',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
                    }}
                    title="Center on your avatar"
                >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="12" r="10"></circle>
                        <circle cx="12" cy="12" r="3"></circle>
                        <line x1="12" y1="2" x2="12" y2="5"></line>
                        <line x1="12" y1="19" x2="12" y2="22"></line>
                        <line x1="2" y1="12" x2="5" y2="12"></line>
                        <line x1="19" y1="12" x2="22" y2="12"></line>
                    </svg>
                </button>

                {/* Zoom Panel */}
                <div style={{
                    width: '40px',
                    backgroundColor: '#f5f5f7',
                    borderRadius: '20px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    padding: '8px 0',
                    gap: '4px',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                    border: '1px solid rgba(0,0,0,0.05)'
                }}>
                    <button 
                        onClick={() => window.dispatchEvent(new CustomEvent('zoom-game', { detail: { delta: 0.2 } }))}
                        style={{
                            background: 'none', border: 'none', color: '#111', fontSize: '20px', 
                            cursor: 'pointer', width: '30px', height: '30px',
                            display: 'flex', justifyContent: 'center', alignItems: 'center'
                        }}
                        title="Zoom In"
                    >＋</button>
                    
                    <div style={{
                        fontSize: '11px', color: '#111', fontWeight: 'bold',
                        padding: '4px 0', width: '100%', textAlign: 'center'
                    }}>
                        {Math.round(zoomLevel * 100)}%
                    </div>

                    <button 
                        onClick={() => window.dispatchEvent(new CustomEvent('zoom-game', { detail: { delta: -0.2 } }))}
                        style={{
                            background: 'none', border: 'none', color: '#111', fontSize: '20px', 
                            cursor: 'pointer', width: '30px', height: '30px',
                            display: 'flex', justifyContent: 'center', alignItems: 'center'
                        }}
                        title="Zoom Out"
                    >－</button>
                </div>
            </div>

            {/* Modals & Popups (Full Overlay) */}

            {/* Screen Share Fullscreen Overlay */}
            {(isScreenSharing || screenShareStream) && (
                <div style={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    width: '100vw',
                    height: '100vh',
                    backgroundColor: 'rgba(0,0,0,0.85)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    alignItems: 'center',
                    pointerEvents: 'auto',
                    zIndex: 3000
                }}>
                    <div style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        width: '90%',
                        maxWidth: '1200px',
                        marginBottom: '12px'
                    }}>
                        <div style={{
                            color: 'white',
                            fontSize: '16px',
                            fontWeight: 'bold',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px'
                        }}>
                            🖥️ {isScreenSharing ? 'You are sharing your screen' : `Screen shared by ${screenShareStream ? peers[screenShareStream.peerId]?.name || 'a peer' : ''}`}
                            <span style={{
                                display: 'inline-block',
                                width: '10px',
                                height: '10px',
                                borderRadius: '50%',
                                backgroundColor: '#f44336',
                                animation: 'pulse 1.5s infinite'
                            }} />
                        </div>
                        <button
                            onClick={() => {
                                if (isScreenSharing) {
                                    toggleScreenShare();
                                } else {
                                    setScreenShareStream(null);
                                }
                            }}
                            style={{
                                background: '#e53935',
                                border: 'none',
                                color: 'white',
                                padding: '8px 20px',
                                borderRadius: '10px',
                                cursor: 'pointer',
                                fontWeight: 'bold',
                                fontSize: '13px'
                            }}
                        >
                            {isScreenSharing ? '⬛ Stop Sharing' : '✕ Close'}
                        </button>
                    </div>
                    {isScreenSharing && screenStreamRef.current ? (
                        <ScreenShareVideo stream={screenStreamRef.current} />
                    ) : screenShareStream ? (
                        <ScreenShareVideo stream={screenShareStream.stream} />
                    ) : null}
                </div>
            )}

            {/* Shared Whiteboard Modal */}
            {isWhiteboardOpen && (
                <div style={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    width: '100vw',
                    height: '100vh',
                    backgroundColor: 'rgba(0,0,0,0.6)',
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    pointerEvents: 'auto',
                    zIndex: 2000
                }}>
                    <div style={{
                        width: '500px',
                        backgroundColor: '#1b1b22',
                        border: '2px solid rgba(255,255,255,0.1)',
                        borderRadius: '20px',
                        padding: '24px',
                        color: 'white',
                        boxShadow: '0 20px 40px rgba(0,0,0,0.5)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '16px'
                    }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <h3 style={{ margin: 0, fontSize: '18px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                📝 Shared Workgroup Whiteboard
                            </h3>
                            <button 
                                onClick={() => setIsWhiteboardOpen(false)}
                                style={{ background: 'none', border: 'none', color: '#aaa', cursor: 'pointer', fontSize: '16px' }}
                            >
                                ✕
                            </button>
                        </div>
                        <p style={{ margin: 0, color: '#aaa', fontSize: '12px' }}>
                            Interactive Board. Your changes are automatically saved to local workspace.
                        </p>
                        <textarea
                            value={notes}
                            onChange={(e) => saveNotes(e.target.value)}
                            placeholder="Type whiteboard ideas or team notes here..."
                            style={{
                                width: '100%',
                                height: '220px',
                                backgroundColor: '#101014',
                                color: '#eee',
                                border: '1px solid rgba(255,255,255,0.15)',
                                borderRadius: '8px',
                                padding: '12px',
                                fontSize: '14px',
                                boxSizing: 'border-box',
                                fontFamily: 'monospace',
                                resize: 'none'
                            }}
                        />
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                            <button
                                onClick={() => setIsWhiteboardOpen(false)}
                                style={{
                                    backgroundColor: '#00acc1',
                                    color: 'white',
                                    border: 'none',
                                    padding: '8px 16px',
                                    borderRadius: '8px',
                                    cursor: 'pointer',
                                    fontWeight: 'bold',
                                    fontSize: '13px'
                                }}
                            >
                                Done
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Participants List Panel */}
            {isParticipantsOpen && (
                <div style={{
                    position: 'absolute',
                    bottom: 90,
                    right: 20,
                    width: '260px',
                    backgroundColor: 'rgba(27, 27, 34, 0.9)',
                    backdropFilter: 'blur(10px)',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '16px',
                    padding: '16px',
                    color: 'white',
                    pointerEvents: 'auto',
                    boxShadow: '0 8px 24px rgba(0,0,0,0.35)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px'
                }}>
                    <h4 style={{ margin: 0, fontSize: '14px', display: 'flex', justifyContent: 'space-between' }}>
                        <span>👥 People Online</span>
                        <span style={{ color: '#00acc1', fontWeight: 'bold' }}>{Object.keys(peers).length + 1}</span>
                    </h4>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '180px', overflowY: 'auto' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px' }}>
                            <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#4caf50' }} />
                            <span>You (Host)</span>
                        </div>
                        {Object.entries(peers).map(([peerId, data]) => (
                            <RemoteVideoFrame key={peerId} stream={data.stream} name={data.name} />
                        ))}
                    </div>
                </div>
            )}

            {/* Settings Modal */}
            {isSettingsOpen && (
                <SettingsModal 
                    onClose={() => setIsSettingsOpen(false)}
                    currentName={localProfile.name}
                    currentShirtColor={localProfile.shirtColor}
                />
            )}

            {/* Chat Panel */}
            <ChatPanel
                isOpen={isChatOpen}
                onClose={() => setIsChatOpen(false)}
                onNewMessage={() => setChatBadge(b => b + 1)}
            />

        </div>
    );
};

// =============================================================================
// SUB-COMPONENTS
// =============================================================================

const ScreenShareVideo: React.FC<{ stream: MediaStream }> = ({ stream }) => {
    const videoRef = useRef<HTMLVideoElement>(null);

    useEffect(() => {
        if (videoRef.current) {
            videoRef.current.srcObject = stream;
        }
    }, [stream]);

    return (
        <div style={{
            width: '100%',
            height: 'calc(100% - 60px)',
            backgroundColor: '#000',
            borderRadius: '16px',
            overflow: 'hidden',
            boxShadow: '0 10px 30px rgba(0,0,0,0.5)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center'
        }}>
            <video 
                ref={videoRef} 
                autoPlay 
                playsInline 
                style={{ width: '100%', height: '100%', objectFit: 'contain' }} 
            />
        </div>
    );
};

const RemoteVideoFrame: React.FC<{ stream: MediaStream, name: string }> = ({ stream, name }) => {
    const videoRef = useRef<HTMLVideoElement>(null);

    useEffect(() => {
        if (videoRef.current) {
            videoRef.current.srcObject = stream;
        }
    }, [stream]);

    return (
        <div style={{
            width: '150px',
            height: '110px',
            backgroundColor: '#1b1b22',
            borderRadius: '12px',
            overflow: 'hidden',
            border: '3px solid #81c784',
            boxShadow: '0 8px 16px rgba(0,0,0,0.3)',
            position: 'relative'
        }}>
            <video 
                ref={videoRef} 
                autoPlay 
                playsInline 
                style={{ width: '100%', height: '100%', objectFit: 'cover' }} 
            />
            <div style={{
                position: 'absolute',
                bottom: 5,
                left: 5,
                color: 'white',
                fontSize: '10px',
                backgroundColor: 'rgba(0,0,0,0.6)',
                padding: '3px 6px',
                borderRadius: '4px',
                fontWeight: 'bold'
            }}>
                {name}
            </div>
        </div>
    );
};

const ToolbarButton: React.FC<{ icon: string, label: string, active: boolean, onClick: () => void }> = ({ icon, label, active, onClick }) => {
    return (
        <button
            onClick={onClick}
            style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                width: '60px',
                height: '56px',
                borderRadius: '16px',
                border: 'none',
                backgroundColor: active ? 'rgba(0, 172, 193, 0.25)' : 'transparent',
                color: active ? '#00e5ff' : '#aaaaaa',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
                gap: '4px'
            }}
            onMouseEnter={(e) => {
                if (!active) {
                    e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.06)';
                    e.currentTarget.style.color = '#ffffff';
                }
            }}
            onMouseLeave={(e) => {
                if (!active) {
                    e.currentTarget.style.backgroundColor = 'transparent';
                    e.currentTarget.style.color = '#aaaaaa';
                }
            }}
        >
            <span style={{ fontSize: '18px' }}>{icon}</span>
            <span style={{ fontSize: '10px', fontWeight: 'bold' }}>{label}</span>
        </button>
    );
};

const MinimapPanel: React.FC<{ localPos: { x: number, y: number }, remotePos: Array<{ id: string, x: number, y: number }> }> = ({ localPos, remotePos }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const cachedBaseMap = useRef<HTMLCanvasElement | null>(null);

    // Initial render of cached base map representation
    useEffect(() => {
        const offscreen = document.createElement('canvas');
        offscreen.width = MAP_WIDTH * 4;
        offscreen.height = MAP_HEIGHT * 4;
        const ctx = offscreen.getContext('2d');
        if (ctx) {
            const cellSize = 4;
            for (let y = 0; y < MAP_HEIGHT; y++) {
                for (let x = 0; x < MAP_WIDTH; x++) {
                    const floor = floorLayer[y][x];
                    let color = '#4a6741'; // grass green
                    if (floor === TILES.CARPET) color = '#d7ccc8'; // brown floor
                    else if (floor === TILES.CARPET_ALT) color = '#b0bec5'; // meeting floor
                    else if (floor === TILES.WOOD_DECK) color = '#a1887f'; // wood deck
                    else if (floor === TILES.BATH_TILE) color = '#b2ebf2';
                    else if (floor === TILES.WALL) color = '#455a64'; // wall gray
                    else if (floor === TILES.GLASS) color = '#80deea';
                    else if (floor === TILES.STAIRS) color = '#90a4ae';
                    else if (floor === TILES.VOID) color = '#1a1a24';
                    
                    ctx.fillStyle = color;
                    ctx.fillRect(x * cellSize, y * cellSize, cellSize, cellSize);
                }
            }
        }
        cachedBaseMap.current = offscreen;
    }, []);

    // Draw frame containing players
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Clear and draw cached base map
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        if (cachedBaseMap.current) {
            ctx.drawImage(cachedBaseMap.current, 0, 0);
        }

        const cellSize = 4;

        // Draw remote players (green dots)
        ctx.fillStyle = '#81c784';
        remotePos.forEach(p => {
            const tx = p.x / 32;
            const ty = p.y / 32;
            ctx.beginPath();
            ctx.arc(tx * cellSize + 2, ty * cellSize + 2, 3, 0, 2 * Math.PI);
            ctx.fill();
        });

        // Draw local player (yellow blinking dot)
        ctx.fillStyle = '#ffeb3b';
        const lx = localPos.x / 32;
        const ly = localPos.y / 32;
        ctx.beginPath();
        ctx.arc(lx * cellSize + 2, ly * cellSize + 2, 4, 0, 2 * Math.PI);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.stroke();

    }, [localPos, remotePos]);

    return (
        <div style={{
            width: '180px',
            backgroundColor: 'rgba(27, 27, 34, 0.9)',
            backdropFilter: 'blur(10px)',
            border: '2px solid rgba(255,255,255,0.12)',
            borderRadius: '16px',
            padding: '12px',
            pointerEvents: 'auto',
            boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px'
        }}>
            <div style={{ color: 'white', fontSize: '11px', fontWeight: 'bold', display: 'flex', justifyContent: 'space-between' }}>
                <span>🗺️ Live Minimap</span>
                <span style={{ color: '#aaa', fontSize: '10px' }}>40×36</span>
            </div>
            <div style={{ 
                borderRadius: '8px', 
                overflow: 'hidden', 
                border: '1px solid rgba(255,255,255,0.06)',
                width: '160px',
                height: '144px',
                alignSelf: 'center'
            }}>
                <canvas 
                    ref={canvasRef} 
                    width={MAP_WIDTH * 4} 
                    height={MAP_HEIGHT * 4} 
                    style={{ width: '100%', height: '100%', display: 'block' }}
                />
            </div>
        </div>
    );
};
