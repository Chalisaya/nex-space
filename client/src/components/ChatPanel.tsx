import React, { useState, useEffect, useRef } from 'react';
import { socket } from '../socket';

interface ChatMessage {
    id: string;
    name: string;
    text: string;
    timestamp: number;
}

interface ChatPanelProps {
    isOpen: boolean;
    onClose: () => void;
    onNewMessage: () => void;
}

const ChatPanel: React.FC<ChatPanelProps> = ({ isOpen, onClose, onNewMessage }) => {
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [input, setInput] = useState('');
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        socket.on('chatHistory', (history: ChatMessage[]) => {
            setMessages(history);
        });

        socket.on('chatMessage', (msg: ChatMessage) => {
            setMessages(prev => {
                const next = [...prev, msg];
                if (next.length > 50) next.shift();
                return next;
            });
            if (!isOpen) {
                onNewMessage();
            }
            // Dispatch to Phaser for speech bubble
            window.dispatchEvent(new CustomEvent('chat-bubble', {
                detail: { id: msg.id, text: msg.text }
            }));
        });

        return () => {
            socket.off('chatHistory');
            socket.off('chatMessage');
        };
    }, [isOpen]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    useEffect(() => {
        if (isOpen) {
            setTimeout(() => inputRef.current?.focus(), 100);
        }
    }, [isOpen]);

    const sendMessage = () => {
        const trimmed = input.trim();
        if (!trimmed) return;
        socket.emit('chatMessage', { text: trimmed });
        setInput('');
    };

    const formatTime = (ts: number) => {
        const d = new Date(ts);
        return `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
    };

    if (!isOpen) return null;

    return (
        <div
            style={{
                position: 'absolute',
                bottom: 90,
                left: 20,
                width: '300px',
                height: '380px',
                backgroundColor: 'rgba(18, 18, 26, 0.92)',
                backdropFilter: 'blur(14px)',
                border: '1px solid rgba(255,255,255,0.08)',
                borderRadius: '20px',
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden',
                boxShadow: '0 12px 36px rgba(0,0,0,0.4)',
                pointerEvents: 'auto',
                fontFamily: "'Inter', Arial, sans-serif",
            }}
            onClick={(e) => e.stopPropagation()}
        >
            {/* Header */}
            <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '14px 18px',
                borderBottom: '1px solid rgba(255,255,255,0.06)',
            }}>
                <span style={{ color: '#ffffff', fontSize: '14px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
                    💬 Chat
                    <span style={{ color: '#667788', fontSize: '11px', fontWeight: 400 }}>
                        ({messages.length})
                    </span>
                </span>
                <button
                    onClick={onClose}
                    style={{ background: 'none', border: 'none', color: '#667788', cursor: 'pointer', fontSize: '14px', padding: '4px' }}
                >
                    ✕
                </button>
            </div>

            {/* Messages */}
            <div style={{
                flex: 1,
                overflowY: 'auto',
                padding: '12px 16px',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
            }}>
                {messages.length === 0 && (
                    <div style={{ color: '#556677', fontSize: '12px', textAlign: 'center', marginTop: '40px' }}>
                        No messages yet. Say hello! 👋
                    </div>
                )}
                {messages.map((msg, i) => {
                    const isMine = msg.id === socket.id;
                    return (
                        <div key={`${msg.timestamp}-${i}`} style={{
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: isMine ? 'flex-end' : 'flex-start',
                        }}>
                            <div style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px',
                                marginBottom: '3px',
                            }}>
                                <span style={{ color: isMine ? '#00e5ff' : '#81c784', fontSize: '11px', fontWeight: 600 }}>
                                    {isMine ? 'You' : msg.name}
                                </span>
                                <span style={{ color: '#445566', fontSize: '10px' }}>
                                    {formatTime(msg.timestamp)}
                                </span>
                            </div>
                            <div style={{
                                backgroundColor: isMine ? 'rgba(0,172,193,0.15)' : 'rgba(255,255,255,0.05)',
                                color: '#e0e0e0',
                                padding: '8px 14px',
                                borderRadius: isMine ? '14px 14px 4px 14px' : '14px 14px 14px 4px',
                                fontSize: '13px',
                                lineHeight: '1.45',
                                maxWidth: '240px',
                                wordBreak: 'break-word',
                            }}>
                                {msg.text}
                            </div>
                        </div>
                    );
                })}
                <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div style={{
                display: 'flex',
                gap: '8px',
                padding: '12px 14px',
                borderTop: '1px solid rgba(255,255,255,0.06)',
            }}>
                <input
                    ref={inputRef}
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter') sendMessage();
                        e.stopPropagation(); // Prevent WASD from moving character while typing
                    }}
                    onKeyUp={(e) => e.stopPropagation()}
                    placeholder="Type a message..."
                    maxLength={200}
                    style={{
                        flex: 1,
                        padding: '10px 14px',
                        fontSize: '13px',
                        borderRadius: '12px',
                        border: '1px solid rgba(255,255,255,0.08)',
                        backgroundColor: 'rgba(255,255,255,0.04)',
                        color: '#ffffff',
                        outline: 'none',
                        fontFamily: 'inherit',
                        boxSizing: 'border-box',
                    }}
                    onFocus={(e) => { e.currentTarget.style.borderColor = 'rgba(0,172,193,0.4)'; }}
                    onBlur={(e) => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)'; }}
                />
                <button
                    onClick={sendMessage}
                    disabled={!input.trim()}
                    style={{
                        padding: '10px 16px',
                        borderRadius: '12px',
                        border: 'none',
                        backgroundColor: input.trim() ? '#00acc1' : 'rgba(255,255,255,0.06)',
                        color: input.trim() ? '#ffffff' : '#556677',
                        cursor: input.trim() ? 'pointer' : 'default',
                        fontWeight: 700,
                        fontSize: '13px',
                        transition: 'all 0.15s ease',
                        fontFamily: 'inherit',
                    }}
                >
                    Send
                </button>
            </div>
        </div>
    );
};

export default ChatPanel;
