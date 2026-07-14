import React, { useState } from 'react';
import { socket } from '../socket';

interface SettingsModalProps {
    onClose: () => void;
    currentName: string;
    currentShirtColor: string;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ onClose, currentName, currentShirtColor }) => {
    const [name, setName] = useState(currentName);
    const [shirtColor, setShirtColor] = useState(currentShirtColor);

    const handleSave = () => {
        if (name.trim()) {
            socket.emit('updateProfile', { name: name.trim(), shirtColor });
            onClose();
        }
    };

    return (
        <div style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
            backgroundColor: 'rgba(0,0,0,0.6)',
            backdropFilter: 'blur(4px)',
            display: 'flex', justifyContent: 'center', alignItems: 'center',
            zIndex: 100000
        }}>
            <div style={{
                backgroundColor: '#1e1e24',
                padding: '32px',
                borderRadius: '16px',
                width: '320px',
                border: '1px solid rgba(255,255,255,0.1)',
                boxShadow: '0 16px 40px rgba(0,0,0,0.4)',
                fontFamily: "'Inter', sans-serif",
                color: 'white'
            }}>
                <h2 style={{ margin: '0 0 24px 0', fontSize: '20px' }}>Settings</h2>
                
                <div style={{ marginBottom: '20px' }}>
                    <label style={{ display: 'block', marginBottom: '8px', fontSize: '12px', color: '#aaa' }}>DISPLAY NAME</label>
                    <input 
                        type="text" 
                        value={name}
                        onChange={e => setName(e.target.value)}
                        maxLength={20}
                        style={{
                            width: '100%', padding: '10px 14px', boxSizing: 'border-box',
                            backgroundColor: 'rgba(255,255,255,0.05)',
                            border: '1px solid rgba(255,255,255,0.1)',
                            borderRadius: '8px', color: 'white', fontSize: '14px'
                        }}
                    />
                </div>

                <div style={{ marginBottom: '28px' }}>
                    <label style={{ display: 'block', marginBottom: '8px', fontSize: '12px', color: '#aaa' }}>SHIRT COLOR</label>
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                        {['#1976d2', '#388e3c', '#d32f2f', '#8e24aa', '#ff9800', '#212121'].map(color => (
                            <button
                                key={color}
                                onClick={() => setShirtColor(color)}
                                style={{
                                    width: '28px', height: '28px', borderRadius: '50%',
                                    backgroundColor: color, border: 'none', cursor: 'pointer',
                                    outline: 'none', padding: 0,
                                    boxShadow: shirtColor === color ? `0 0 0 2px rgba(255,255,255,0.8)` : 'none',
                                    transform: shirtColor === color ? 'scale(1.1)' : 'scale(1)',
                                    transition: 'all 0.2s'
                                }}
                            />
                        ))}
                        <div style={{ width: '1px', height: '20px', backgroundColor: 'rgba(255,255,255,0.2)', margin: '0 4px' }} />
                        <input 
                            type="color" 
                            value={shirtColor}
                            onChange={(e) => setShirtColor(e.target.value)}
                            style={{
                                width: '30px', height: '30px', padding: '0', border: 'none',
                                borderRadius: '50%', cursor: 'pointer', background: 'transparent'
                            }}
                        />
                    </div>
                </div>

                <div style={{ display: 'flex', gap: '12px' }}>
                    <button onClick={onClose} style={{
                        flex: 1, padding: '10px', borderRadius: '8px',
                        backgroundColor: 'transparent', border: '1px solid rgba(255,255,255,0.2)',
                        color: 'white', cursor: 'pointer', fontWeight: 600
                    }}>
                        Cancel
                    </button>
                    <button onClick={handleSave} style={{
                        flex: 1, padding: '10px', borderRadius: '8px',
                        backgroundColor: '#00acc1', border: 'none',
                        color: 'white', cursor: 'pointer', fontWeight: 600
                    }}>
                        Save
                    </button>
                </div>
            </div>
        </div>
    );
};
