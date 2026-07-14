import { useState, useEffect } from 'react';
import Game from './components/Game';
import { VideoUI } from './components/VideoUI';
import LobbyScreen from './components/LobbyScreen';
import { socket } from './socket';
import './App.css';

type OfficeSize = 'S' | 'M' | 'L' | 'XL';

function App() {
  const [inGame, setInGame] = useState(false);
  const [officeSize, setOfficeSize] = useState<OfficeSize>('M');
  const [roomId, setRoomId] = useState('');

  // Check URL for room code (e.g., ?room=abc123)
  const urlParams = new URLSearchParams(window.location.search);
  const initialRoomId = urlParams.get('room') || '';

  // Listen for create-room events from LobbyScreen
  useEffect(() => {
    const handleCreateRoom = (e: any) => {
      socket.emit('createRoom', { size: e.detail?.size || 'M' });
    };
    window.addEventListener('create-room', handleCreateRoom);

    // Listen for roomCreated from server
    socket.on('roomCreated', (data: { roomId: string; officeSize: OfficeSize }) => {
      // Forward to LobbyScreen
      window.dispatchEvent(new CustomEvent('room-created', { detail: data }));
    });

    // Listen for room errors
    socket.on('roomError', (data: { message: string }) => {
      window.dispatchEvent(new CustomEvent('room-error', { detail: data }));
    });

    // Listen for roomJoined
    socket.on('roomJoined', (data: { roomId: string; officeSize: OfficeSize }) => {
      setOfficeSize(data.officeSize);
      setRoomId(data.roomId);
      // Update URL without reload
      const url = new URL(window.location.href);
      url.searchParams.set('room', data.roomId);
      window.history.replaceState({}, '', url.toString());
    });

    return () => {
      window.removeEventListener('create-room', handleCreateRoom);
      socket.off('roomCreated');
      socket.off('roomError');
      socket.off('roomJoined');
    };
  }, []);

  const handleJoin = (name: string, shirtColor: string, roomCode: string, size: OfficeSize) => {
    setOfficeSize(size);
    socket.emit('joinRoom', { roomId: roomCode, name, shirtColor });
    setInGame(true);
  };

  return (
    <div className="App" style={{ width: '100vw', height: '100vh', margin: 0, padding: 0, position: 'relative', overflow: 'hidden' }}>
      {!inGame ? (
        <LobbyScreen onJoin={handleJoin} initialRoomId={initialRoomId} />
      ) : (
        <>
          <VideoUI roomId={roomId} />
          <Game officeSize={officeSize} />
        </>
      )}
    </div>
  );
}

export default App;
