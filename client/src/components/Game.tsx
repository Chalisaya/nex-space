import React, { useEffect, useRef } from 'react';
import Phaser from 'phaser';
import MainScene from '../game/MainScene';

type OfficeSize = 'S' | 'M' | 'L' | 'XL';

interface GameProps {
    officeSize: OfficeSize;
}

const Game: React.FC<GameProps> = ({ officeSize }) => {
    const gameContainerRef = useRef<HTMLDivElement>(null);
    const gameRef = useRef<Phaser.Game | null>(null);

    useEffect(() => {
        if (!gameContainerRef.current) return;

        // Pass officeSize to MainScene via registry
        const config: Phaser.Types.Core.GameConfig = {
            type: Phaser.AUTO,
            width: window.innerWidth,
            height: window.innerHeight,
            parent: gameContainerRef.current,
            pixelArt: true,
            backgroundColor: '#4a6741',
            scale: {
                mode: Phaser.Scale.RESIZE,
                autoCenter: Phaser.Scale.CENTER_BOTH,
            },
            physics: {
                default: 'arcade',
                arcade: {
                    gravity: { y: 0, x: 0 },
                    debug: false
                }
            },
            scene: [MainScene],
            callbacks: {
                preBoot: (game) => {
                    game.registry.set('officeSize', officeSize);
                }
            }
        };

        gameRef.current = new Phaser.Game(config);

        return () => {
            if (gameRef.current) {
                gameRef.current.destroy(true);
                gameRef.current = null;
            }
        };
    }, [officeSize]);

    return (
        <div 
            ref={gameContainerRef} 
            style={{ 
                width: '100%', 
                height: '100%', 
                display: 'flex', 
                justifyContent: 'center', 
                alignItems: 'center',
                backgroundColor: '#4a6741'
            }} 
        />
    );
};

export default Game;
