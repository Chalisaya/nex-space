import React, { useState, useEffect, useRef } from 'react';

type OfficeSize = 'S' | 'M' | 'L' | 'XL';

interface LobbyScreenProps {
    onJoin: (name: string, shirtColor: string, roomId: string, officeSize: OfficeSize) => void;
    initialRoomId?: string;
}

const SIZE_OPTIONS: { key: OfficeSize; emoji: string; label: string; desc: string; color: string }[] = [
    { key: 'S',  emoji: '🏠', label: 'Small',       desc: '1–10 คน',   color: '#4caf50' },
    { key: 'M',  emoji: '🏢', label: 'Medium',      desc: '11–25 คน',  color: '#2196f3' },
    { key: 'L',  emoji: '🏗️', label: 'Large',       desc: '26–50 คน',  color: '#ff9800' },
    { key: 'XL', emoji: '🌆', label: 'Extra-Large', desc: '50+ คน',    color: '#e91e63' },
];

const LobbyScreen: React.FC<LobbyScreenProps> = ({ onJoin, initialRoomId }) => {
    const [name, setName] = useState('');
    const [shirtColor, setShirtColor] = useState('#1976d2');
    const [isEntering, setIsEntering] = useState(false);
    const [mode, setMode] = useState<'choose' | 'create' | 'join'>(initialRoomId ? 'join' : 'choose');
    const [selectedSize, setSelectedSize] = useState<OfficeSize>('M');
    const [roomCode, setRoomCode] = useState(initialRoomId || '');
    const [error, setError] = useState('');
    const [createdRoomId, setCreatedRoomId] = useState('');
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        inputRef.current?.focus();
    }, [mode]);

    // Listen for socket errors
    useEffect(() => {
        const handleError = (e: any) => setError(e.detail?.message || 'Error');
        window.addEventListener('room-error', handleError);
        return () => window.removeEventListener('room-error', handleError);
    }, []);

    // Listen for room created
    useEffect(() => {
        const handleCreated = (e: any) => {
            setCreatedRoomId(e.detail?.roomId || '');
        };
        window.addEventListener('room-created', handleCreated);
        return () => window.removeEventListener('room-created', handleCreated);
    }, []);

    const handleCreate = () => {
        if (!name.trim()) { setError('Please enter your name'); return; }
        setError('');
        // Dispatch to App to create room via socket
        window.dispatchEvent(new CustomEvent('create-room', { detail: { size: selectedSize } }));
    };

    const handleJoinRoom = () => {
        if (!name.trim()) { setError('Please enter your name'); return; }
        if (!roomCode.trim()) { setError('Please enter a room code'); return; }
        setError('');
        setIsEntering(true);
        setTimeout(() => {
            onJoin(name.trim(), shirtColor, roomCode.trim().toLowerCase(), selectedSize);
        }, 600);
    };

    // Once room is created, auto-join
    useEffect(() => {
        if (createdRoomId && name.trim()) {
            setIsEntering(true);
            setTimeout(() => {
                onJoin(name.trim(), shirtColor, createdRoomId, selectedSize);
            }, 600);
        }
    }, [createdRoomId]);

    const cardStyle = (active: boolean, color: string): React.CSSProperties => ({
        flex: 1,
        minWidth: '100px',
        padding: '16px 10px',
        borderRadius: '16px',
        border: active ? `2px solid ${color}` : '2px solid rgba(255,255,255,0.08)',
        backgroundColor: active ? `${color}18` : 'rgba(255,255,255,0.03)',
        cursor: 'pointer',
        textAlign: 'center',
        transition: 'all 0.2s ease',
        boxShadow: active ? `0 0 20px ${color}30` : 'none',
        transform: active ? 'scale(1.02)' : 'scale(1)',
    });

    return (
        <div style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
            background: 'linear-gradient(135deg, #0f2027 0%, #203a43 40%, #2c5364 100%)',
            display: 'flex', justifyContent: 'center', alignItems: 'center',
            zIndex: 9999, fontFamily: "'Inter', 'Segoe UI', Arial, sans-serif",
            opacity: isEntering ? 0 : 1, transform: isEntering ? 'scale(1.05)' : 'scale(1)',
            transition: 'opacity 0.5s ease, transform 0.5s ease',
        }}>
            {/* Particles */}
            <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, overflow: 'hidden', pointerEvents: 'none' }}>
                {[...Array(12)].map((_, i) => (
                    <div key={i} style={{
                        position: 'absolute', width: `${4 + Math.random() * 8}px`, height: `${4 + Math.random() * 8}px`,
                        borderRadius: '50%', backgroundColor: `rgba(0, 172, 193, ${0.1 + Math.random() * 0.15})`,
                        top: `${Math.random() * 100}%`, left: `${Math.random() * 100}%`,
                        animation: `float ${3 + Math.random() * 4}s ease-in-out infinite alternate`,
                        animationDelay: `${Math.random() * 3}s`,
                    }} />
                ))}
            </div>

            <style>{`
                @keyframes float { 0% { transform: translateY(0px) scale(1); } 100% { transform: translateY(-20px) scale(1.2); } }
            `}</style>

            <div style={{
                backgroundColor: 'rgba(20, 20, 30, 0.88)', backdropFilter: 'blur(20px)',
                border: '1px solid rgba(255,255,255,0.08)', borderRadius: '28px',
                padding: '40px 36px', width: '520px', maxWidth: '92vw',
                boxShadow: '0 24px 60px rgba(0,0,0,0.5), 0 0 80px rgba(0,172,193,0.06)',
                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '24px',
            }}>
                {/* Header */}
                <div style={{ textAlign: 'center' }}>
                    <h1 style={{
                        margin: 0, fontSize: '28px', fontWeight: 800,
                        background: 'linear-gradient(135deg, #00e5ff, #00acc1)',
                        WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
                        letterSpacing: '-0.5px',
                    }}>NexSpace</h1>
                    <p style={{ margin: '6px 0 0', color: '#8899aa', fontSize: '13px', letterSpacing: '0.5px' }}>
                        Virtual Office Workspace
                    </p>
                </div>

                {/* Name + Color (always visible) */}
                <div style={{ width: '100%' }}>
                    <label style={{ color: '#aabbcc', fontSize: '11px', fontWeight: 600, marginBottom: '6px', display: 'block', letterSpacing: '0.5px' }}>YOUR NAME</label>
                    <input
                        ref={inputRef}
                        type="text" value={name}
                        onChange={(e) => setName(e.target.value)}
                        onKeyDown={(e) => { if (e.key === 'Enter' && mode === 'join') handleJoinRoom(); }}
                        placeholder="Enter your display name..."
                        maxLength={24}
                        style={{
                            width: '100%', padding: '12px 16px', fontSize: '14px', borderRadius: '12px',
                            border: '2px solid rgba(255,255,255,0.08)', backgroundColor: 'rgba(255,255,255,0.04)',
                            color: '#ffffff', outline: 'none', transition: 'border-color 0.2s ease',
                            boxSizing: 'border-box', fontFamily: 'inherit',
                        }}
                        onFocus={(e) => { e.currentTarget.style.borderColor = 'rgba(0,172,193,0.5)'; }}
                        onBlur={(e) => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)'; }}
                    />
                </div>

                <div style={{ width: '100%' }}>
                    <label style={{ display: 'block', color: 'rgba(255,255,255,0.6)', fontSize: '11px', fontWeight: 600, letterSpacing: '1px', marginBottom: '8px' }}>SHIRT COLOR</label>
                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                        {['#1976d2', '#388e3c', '#d32f2f', '#8e24aa', '#ff9800', '#212121'].map(color => (
                            <button key={color} onClick={() => setShirtColor(color)} style={{
                                width: '28px', height: '28px', borderRadius: '50%', backgroundColor: color,
                                border: 'none', cursor: 'pointer', outline: 'none', padding: 0,
                                boxShadow: shirtColor === color ? '0 0 0 3px rgba(255,255,255,0.8)' : 'none',
                                transform: shirtColor === color ? 'scale(1.1)' : 'scale(1)', transition: 'all 0.2s'
                            }} />
                        ))}
                        <div style={{ width: '1px', height: '20px', backgroundColor: 'rgba(255,255,255,0.2)', margin: '0 2px' }} />
                        <input type="color" value={shirtColor} onChange={(e) => setShirtColor(e.target.value)} style={{
                            width: '32px', height: '32px', padding: 0, border: 'none', borderRadius: '50%',
                            cursor: 'pointer', background: 'transparent', overflow: 'hidden'
                        }} />
                    </div>
                </div>

                {/* Divider */}
                <div style={{ width: '100%', height: '1px', backgroundColor: 'rgba(255,255,255,0.08)' }} />

                {/* Mode Selection */}
                {mode === 'choose' && (
                    <div style={{ display: 'flex', gap: '12px', width: '100%' }}>
                        <button onClick={() => setMode('create')} style={{
                            flex: 1, padding: '16px', fontSize: '15px', fontWeight: 700, borderRadius: '16px',
                            border: 'none', cursor: 'pointer',
                            background: 'linear-gradient(135deg, #00acc1, #00897b)', color: '#ffffff',
                            boxShadow: '0 8px 24px rgba(0,172,193,0.25)', fontFamily: 'inherit',
                        }}>
                            🏢 Create Workspace
                        </button>
                        <button onClick={() => setMode('join')} style={{
                            flex: 1, padding: '16px', fontSize: '15px', fontWeight: 700, borderRadius: '16px',
                            border: '2px solid rgba(255,255,255,0.15)', cursor: 'pointer',
                            background: 'rgba(255,255,255,0.05)', color: '#ffffff', fontFamily: 'inherit',
                        }}>
                            🔗 Join with Code
                        </button>
                    </div>
                )}

                {/* Create Workspace */}
                {mode === 'create' && (
                    <>
                        <div style={{ width: '100%' }}>
                            <label style={{ display: 'block', color: 'rgba(255,255,255,0.6)', fontSize: '11px', fontWeight: 600, letterSpacing: '1px', marginBottom: '10px' }}>
                                SELECT OFFICE SIZE
                            </label>
                            <div style={{ display: 'flex', gap: '8px' }}>
                                {SIZE_OPTIONS.map(opt => (
                                    <div
                                        key={opt.key}
                                        onClick={() => setSelectedSize(opt.key)}
                                        style={cardStyle(selectedSize === opt.key, opt.color)}
                                    >
                                        <div style={{ fontSize: '24px', marginBottom: '4px' }}>{opt.emoji}</div>
                                        <div style={{ color: '#ffffff', fontSize: '13px', fontWeight: 700 }}>{opt.label}</div>
                                        <div style={{ color: '#8899aa', fontSize: '11px', marginTop: '2px' }}>{opt.desc}</div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div style={{ display: 'flex', gap: '10px', width: '100%' }}>
                            <button onClick={() => setMode('choose')} style={{
                                padding: '14px 20px', fontSize: '14px', fontWeight: 600, borderRadius: '14px',
                                border: '1px solid rgba(255,255,255,0.1)', cursor: 'pointer',
                                background: 'rgba(255,255,255,0.05)', color: '#aaa', fontFamily: 'inherit',
                            }}>← Back</button>
                            <button onClick={handleCreate} disabled={!name.trim()} style={{
                                flex: 1, padding: '14px', fontSize: '15px', fontWeight: 700, borderRadius: '14px',
                                border: 'none', cursor: name.trim() ? 'pointer' : 'not-allowed',
                                background: name.trim() ? 'linear-gradient(135deg, #00acc1, #00897b)' : 'rgba(255,255,255,0.06)',
                                color: name.trim() ? '#ffffff' : '#556677', fontFamily: 'inherit',
                                boxShadow: name.trim() ? '0 8px 24px rgba(0,172,193,0.25)' : 'none',
                            }}>
                                Create & Enter →
                            </button>
                        </div>
                    </>
                )}

                {/* Join with Code */}
                {mode === 'join' && (
                    <>
                        <div style={{ width: '100%' }}>
                            <label style={{ color: '#aabbcc', fontSize: '11px', fontWeight: 600, marginBottom: '6px', display: 'block', letterSpacing: '0.5px' }}>ROOM CODE</label>
                            <input
                                type="text" value={roomCode}
                                onChange={(e) => { setRoomCode(e.target.value); setError(''); }}
                                onKeyDown={(e) => { if (e.key === 'Enter') handleJoinRoom(); }}
                                placeholder="Enter 6-character room code..."
                                maxLength={10}
                                style={{
                                    width: '100%', padding: '14px 18px', fontSize: '18px', borderRadius: '14px',
                                    border: '2px solid rgba(255,255,255,0.08)', backgroundColor: 'rgba(255,255,255,0.04)',
                                    color: '#ffffff', outline: 'none', boxSizing: 'border-box', fontFamily: 'monospace',
                                    textAlign: 'center', letterSpacing: '4px', textTransform: 'lowercase',
                                }}
                                onFocus={(e) => { e.currentTarget.style.borderColor = 'rgba(0,172,193,0.5)'; }}
                                onBlur={(e) => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)'; }}
                            />
                        </div>

                        <div style={{ display: 'flex', gap: '10px', width: '100%' }}>
                            <button onClick={() => {
                                // Clear room code from URL and input, and return to choose screen
                                const url = new URL(window.location.href);
                                url.searchParams.delete('room');
                                window.history.replaceState({}, '', url.toString());
                                setRoomCode('');
                                setMode('choose');
                            }} style={{
                                padding: '14px 20px', fontSize: '14px', fontWeight: 600, borderRadius: '14px',
                                border: '1px solid rgba(255,255,255,0.1)', cursor: 'pointer',
                                background: 'rgba(255,255,255,0.05)', color: '#aaa', fontFamily: 'inherit',
                            }}>← Back</button>
                            <button onClick={handleJoinRoom} disabled={!name.trim() || !roomCode.trim()} style={{
                                flex: 1, padding: '14px', fontSize: '15px', fontWeight: 700, borderRadius: '14px',
                                border: 'none', cursor: (name.trim() && roomCode.trim()) ? 'pointer' : 'not-allowed',
                                background: (name.trim() && roomCode.trim()) ? 'linear-gradient(135deg, #00acc1, #00897b)' : 'rgba(255,255,255,0.06)',
                                color: (name.trim() && roomCode.trim()) ? '#ffffff' : '#556677', fontFamily: 'inherit',
                                boxShadow: (name.trim() && roomCode.trim()) ? '0 8px 24px rgba(0,172,193,0.25)' : 'none',
                            }}>
                                Join Workspace →
                            </button>
                        </div>
                    </>
                )}

                {/* Error */}
                {error && (
                    <div style={{
                        padding: '10px 16px', borderRadius: '10px', backgroundColor: 'rgba(244,67,54,0.15)',
                        border: '1px solid rgba(244,67,54,0.3)', color: '#ef5350', fontSize: '13px', width: '100%',
                        textAlign: 'center', boxSizing: 'border-box'
                    }}>
                        {error}
                    </div>
                )}

                <p style={{ margin: 0, color: '#556677', fontSize: '11px', textAlign: 'center' }}>
                    Use WASD or Arrow keys to move • Press X to interact
                </p>
            </div>
        </div>
    );
};

export default LobbyScreen;
