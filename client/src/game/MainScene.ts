import Phaser from 'phaser';
import { socket } from '../socket';
import {
    floorLayer as defaultFloorLayer, decorationLayer as defaultDecorationLayer, objectLayer as defaultObjectLayer,
    TILE_SIZE, MAP_WIDTH as DEFAULT_MAP_WIDTH, MAP_HEIGHT as DEFAULT_MAP_HEIGHT,
    getZone as defaultGetZone, isWallTile, isBlockingObject, isAnimatedTile, isInteractiveObject,
    defaultMapJson, type MapJSON
} from './MapData';
import { generateMap, type OfficeSize, type GeneratedMap } from './MapGenerator';

export default class MainScene extends Phaser.Scene {
    private player!: Phaser.Physics.Arcade.Sprite;
    private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
    private otherPlayers!: Phaser.GameObjects.Group;
    private walls!: Phaser.Physics.Arcade.StaticGroup;
    private zoneText!: Phaser.GameObjects.Text;
    private playerNameText!: Phaser.GameObjects.Text;
    private localGlowRing: Phaser.GameObjects.Graphics | null = null;
    private interactionPrompt!: Phaser.GameObjects.Text;
    private animatedSprites: Phaser.GameObjects.Sprite[] = [];
    private privateZoneOverlay!: Phaser.GameObjects.Rectangle;
    private lastPlayerState = { x: 0, y: 0, direction: '', zoneId: 'public' };
    private lastZoneId: string = 'public';

    // Phase 6: Desk tracking
    private desks: Record<string, string> = {};
    private deskLabels: Record<string, Phaser.GameObjects.Text> = {};
    private deskZonesData: { id: string, x: number, y: number, w: number, h: number }[] = [];

    // Phase 7/8: Dynamic JSON-based map data
    private mapWidth = DEFAULT_MAP_WIDTH;
    private mapHeight = DEFAULT_MAP_HEIGHT;
    private mapJson!: MapJSON;
    private currentGetZone = defaultGetZone;

    constructor() {
        super('MainScene');
    }

    preload() {
        this.load.spritesheet('gather_tiles', '/assets/tiles/gather_office_tileset.png', {
            frameWidth: 32, frameHeight: 32
        });
        // Phase 5: Custom Character Sprites
        this.load.spritesheet('char_base', '/assets/characters/char_base.png', { frameWidth: 32, frameHeight: 32 });
        this.load.spritesheet('char_shirt', '/assets/characters/char_shirt.png', { frameWidth: 32, frameHeight: 32 });

        // Phase 8: AI Generated Assets
        this.load.image('ai_desk', '/assets/tiles/computer_desk_ai.png');
        this.load.image('ai_water_cooler', '/assets/tiles/water_cooler_ai.png');
        this.load.image('ai_coffee', '/assets/tiles/coffee_station_ai.png');
        this.load.image('ai_plant', '/assets/tiles/potted_plant_ai.png');
        this.load.image('ai_floor', '/assets/tiles/floor_tile_ai.png');
        this.load.image('ai_wall', '/assets/tiles/wall_tile_ai.png');
    }

    create() {
        this.cameras.main.setBackgroundColor('#4a6741');
        this.walls = this.physics.add.staticGroup();

        // Phase 7/8: Read officeSize from registry and load JSON map
        const officeSize: OfficeSize = this.registry.get('officeSize') || 'M';
        if (officeSize !== 'M') {
            const gen: GeneratedMap = generateMap(officeSize);
            this.mapJson = gen.json;
            this.currentGetZone = gen.getZone;
            this.deskZonesData = gen.deskZones;
        } else {
            this.mapJson = defaultMapJson;
            this.currentGetZone = defaultGetZone;
            // Build default deskZones for M-size map
            this.deskZonesData = [];
            for (let row = 0; row < 3; row++) {
                for (let col = 0; col < 3; col++) {
                    this.deskZonesData.push({ id: `desk_L_${col}_${row}`, x: 3 + col * 2 - 1, y: 14 + row * 2 - 1, w: 3, h: 3 });
                }
            }
            for (let row = 0; row < 3; row++) {
                for (let col = 0; col < 3; col++) {
                    this.deskZonesData.push({ id: `desk_R_${col}_${row}`, x: 15 + col * 2 - 1, y: 20 + row * 2 - 1, w: 3, h: 3 });
                }
            }
        }
        this.mapWidth = this.mapJson.dimensions.width;
        this.mapHeight = this.mapJson.dimensions.height;

        // Phase 5: Private Zone Overlay
        this.privateZoneOverlay = this.add.rectangle(
            0, 0, 
            this.cameras.main.width * 2, this.cameras.main.height * 2, 
            0x000000, 0.45
        ).setScrollFactor(0).setDepth(15000).setAlpha(0);

        // Listen for zoom events from React UI
        const zoomHandler = (e: any) => {
            if (!this.cameras || !this.cameras.main) return;
            const currentZoom = this.cameras.main.zoom;
            let newZoom = currentZoom;
            if (e.detail?.set !== undefined) {
                newZoom = e.detail.set;
            } else {
                newZoom += (e.detail?.delta || 0);
            }
            newZoom = Phaser.Math.Clamp(newZoom, 0.5, 4);
            this.cameras.main.setZoom(newZoom);
            window.dispatchEvent(new CustomEvent('zoom-changed', { detail: { zoom: newZoom } }));
        };
        window.addEventListener('zoom-game', zoomHandler);

        // Listen for center-avatar from React UI
        const centerAvatarHandler = () => {
            if (!this.cameras || !this.cameras.main || !this.player) return;
            this.cameras.main.setZoom(2);
            this.cameras.main.startFollow(this.player, true, 0.08, 0.08);
            window.dispatchEvent(new CustomEvent('zoom-changed', { detail: { zoom: 2 } }));
        };
        window.addEventListener('center-avatar', centerAvatarHandler);

        this.events.on('shutdown', () => {
            window.removeEventListener('zoom-game', zoomHandler);
            window.removeEventListener('center-avatar', centerAvatarHandler);
        });

        // Zoom functionality (Scroll wheel)
        this.input.on('wheel', (_pointer: Phaser.Input.Pointer, _gameObjects: any[], _deltaX: number, deltaY: number, _deltaZ: number) => {
            if (!this.cameras || !this.cameras.main) return;
            const currentZoom = this.cameras.main.zoom;
            // Scroll up (negative deltaY) = zoom in, Scroll down = zoom out
            let newZoom = currentZoom - deltaY * 0.002;
            // Clamp zoom between 0.5x and 4x
            newZoom = Phaser.Math.Clamp(newZoom, 0.5, 4);
            this.cameras.main.setZoom(newZoom);
            window.dispatchEvent(new CustomEvent('zoom-changed', { detail: { zoom: newZoom } }));
        });

        // Phase 8: Click to log grid coordinates
        this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
            // Get world coordinates (taking camera zoom/pan into account)
            const worldX = this.cameras.main.getWorldPoint(pointer.x, pointer.y).x;
            const worldY = this.cameras.main.getWorldPoint(pointer.x, pointer.y).y;
            
            const gridX = Math.floor(worldX / TILE_SIZE);
            const gridY = Math.floor(worldY / TILE_SIZE);
            
            console.log(`[Map Click] Screen: (${pointer.x}, ${pointer.y}) => Grid: (${gridX}, ${gridY})`);
        });

        // =====================================================================
        // LAYER 0: Floor tiles (depth 0)
        // =====================================================================
        for (let y = 0; y < this.mapHeight; y++) {
            for (let x = 0; x < this.mapWidth; x++) {
                const tileX = x * TILE_SIZE + TILE_SIZE / 2;
                const tileY = y * TILE_SIZE + TILE_SIZE / 2;

                const floorTile = this.mapJson.layers.background[y][x];
                if (floorTile) {
                    if (isWallTile(floorTile)) {
                        const wall = this.walls.create(tileX, tileY, floorTile.texture, floorTile.frame);
                        wall.setDepth(1);
                        if (floorTile.texture.startsWith('ai_')) {
                            wall.setDisplaySize(32, 32);
                        }
                        wall.refreshBody();
                    } else {
                        const sprite = this.add.sprite(tileX, tileY, floorTile.texture, floorTile.frame);
                        sprite.setDepth(0);
                        if (floorTile.texture.startsWith('ai_')) {
                            sprite.setDisplaySize(32, 32);
                        }
                    }
                }
            }
        }

        // =====================================================================
        // LAYER 1 & 2: Decorations and Objects from JSON
        // =====================================================================
        for (const obj of this.mapJson.layers.objects) {
            const tileX = obj.x * TILE_SIZE + TILE_SIZE / 2;
            const tileY = obj.y * TILE_SIZE + TILE_SIZE / 2;

            if (obj.type === 'decoration') {
                const sprite = this.add.sprite(tileX, tileY, obj.texture as string, obj.frame);
                sprite.setDepth(1);
                sprite.setAlpha(0.85);
            } else {
                if (obj.collidable) {
                    // Blocking objects: add to physics group
                    const wallObj = this.walls.create(tileX, tileY, obj.texture as string, obj.frame);
                    wallObj.setDepth(tileY);  // Y-sorted depth
                    
                    if (obj.texture === 'ai_desk') {
                        wallObj.setDisplaySize(64, 64);
                    } else if (obj.texture?.startsWith('ai_')) {
                        wallObj.setDisplaySize(32, 32);
                    }
                    wallObj.refreshBody();
                } else {
                    // Non-blocking decorative objects (chairs, plants, lamps, etc.)
                    const sprite = this.add.sprite(tileX, tileY, obj.texture as string, obj.frame);
                    sprite.setDepth(tileY);  // Y-sorted depth
                    
                    if (obj.texture === 'ai_desk') {
                        sprite.setDisplaySize(64, 64);
                    } else if (obj.texture?.startsWith('ai_')) {
                        sprite.setDisplaySize(32, 32);
                    }
                }

                // Track animated tiles
                if (obj.animated) {
                    const animSprite = this.add.sprite(tileX, tileY, obj.texture as string, obj.frame);
                    animSprite.setDepth(tileY + 0.1);  // Just above the base sprite
                    
                    if (obj.texture === 'ai_desk') {
                        animSprite.setDisplaySize(64, 64);
                    } else if (obj.texture?.startsWith('ai_')) {
                        animSprite.setDisplaySize(32, 32);
                    }
                    
                    animSprite.setAlpha(0);
                    // MapData's isAnimatedTile determines the animType logic. 
                    // To keep it simple, we check it here:
                    const tileObj = { texture: obj.texture, frame: obj.frame };
                    animSprite.setData('animType', isAnimatedTile(tileObj));
                    animSprite.setData('baseX', tileX);
                    animSprite.setData('baseY', tileY);
                    this.animatedSprites.push(animSprite);
                }
            }
        }

        // =====================================================================
        // ANIMATIONS SETUP
        // =====================================================================
        this.setupTileAnimations();

        // =====================================================================
        // Character animations (Set up animations for base and shirt)
        // =====================================================================
        ['char_base', 'char_shirt'].forEach(charKey => {
            this.anims.create({ key: `${charKey}_down`, frames: this.anims.generateFrameNumbers(charKey, { start: 0, end: 2 }), frameRate: 8, repeat: -1 });
            this.anims.create({ key: `${charKey}_left`, frames: this.anims.generateFrameNumbers(charKey, { start: 3, end: 5 }), frameRate: 8, repeat: -1 });
            this.anims.create({ key: `${charKey}_right`, frames: this.anims.generateFrameNumbers(charKey, { start: 6, end: 8 }), frameRate: 8, repeat: -1 });
            this.anims.create({ key: `${charKey}_up`, frames: this.anims.generateFrameNumbers(charKey, { start: 9, end: 11 }), frameRate: 8, repeat: -1 });
        });

        // Restore missing cursor and bounds setup
        if (this.input.keyboard) {
            this.cursors = this.input.keyboard.createCursorKeys();
        }
        this.cameras.main.setBounds(0, 0, this.mapWidth * TILE_SIZE, this.mapHeight * TILE_SIZE);
        this.physics.world.setBounds(0, 0, this.mapWidth * TILE_SIZE, this.mapHeight * TILE_SIZE);

        this.otherPlayers = this.add.group();

        // =====================================================================
        // Multiplayer socket events
        // =====================================================================
        socket.on('currentPlayers', (players: any) => {
            Object.keys(players).forEach((id) => {
                if (players[id].id === socket.id) {
                    if (!this.player) this.addPlayer(players[id]);
                } else {
                    let exists = false;
                    this.otherPlayers.getChildren().forEach((p: any) => { if (p.playerId === id) exists = true; });
                    if (!exists) this.addOtherPlayer(players[id]);
                }
            });
        });

        socket.emit('requestCurrentPlayers');

        socket.on('newPlayer', (playerInfo: any) => {
            this.addOtherPlayer(playerInfo);
        });

        // Phase 6: Sync desks
        socket.on('desksUpdated', (desks: Record<string, string>) => {
            this.desks = desks;
            this.updateDeskLabels();
        });

        socket.on('playerDisconnected', (playerId: string) => {
            this.otherPlayers.getChildren().forEach((otherPlayer: any) => {
                if (playerId === otherPlayer.playerId) {
                    if (otherPlayer.nameText) otherPlayer.nameText.destroy();
                    if (otherPlayer.glowRing) otherPlayer.glowRing.destroy();
                    if (otherPlayer.shirtSprite) otherPlayer.shirtSprite.destroy();
                    if (otherPlayer.baseSprite) otherPlayer.baseSprite.destroy();
                    otherPlayer.destroy();
                }
            });
            this.updateLocalGlow();
        });

        socket.on('playerMoved', (playerInfo: any) => {
            this.otherPlayers.getChildren().forEach((otherPlayer: any) => {
                if (playerInfo.id === otherPlayer.playerId) {
                    otherPlayer.setPosition(playerInfo.x, playerInfo.y);
                    otherPlayer.setDepth(playerInfo.y);

                    if (otherPlayer.nameText) {
                        otherPlayer.nameText.setPosition(playerInfo.x, playerInfo.y - 22);
                    }
                    if (otherPlayer.glowRing) {
                        otherPlayer.glowRing.setPosition(playerInfo.x, playerInfo.y);
                    }
                    if (otherPlayer.chatBubble) {
                        otherPlayer.chatBubble.updatePosition(playerInfo.x, playerInfo.y);
                    }
                    if (playerInfo.direction) {
                        otherPlayer.baseSprite.anims.play(`char_base_${playerInfo.direction}`, true);
                        if (otherPlayer.shirtSprite) {
                            otherPlayer.shirtSprite.anims.play(`char_shirt_${playerInfo.direction}`, true);
                        }
                    } else {
                        otherPlayer.baseSprite.anims.stop();
                        if (otherPlayer.shirtSprite) otherPlayer.shirtSprite.anims.stop();
                    }
                }
            });
        });

        socket.on('profileUpdated', (playerInfo: any) => {
            if (playerInfo.id === socket.id && this.player) {
                // Update local player
                if (this.playerNameText) this.playerNameText.setText(playerInfo.name);
                if ((this.player as any).shirtSprite && playerInfo.shirtColor) {
                    (this.player as any).shirtSprite.setTint(parseInt(playerInfo.shirtColor.replace('#', '0x')));
                }
            } else {
                // Update remote player
                this.otherPlayers.getChildren().forEach((otherPlayer: any) => {
                    if (playerInfo.id === otherPlayer.playerId) {
                        if (otherPlayer.nameText) otherPlayer.nameText.setText(playerInfo.name);
                        if (otherPlayer.shirtSprite && playerInfo.shirtColor) {
                            otherPlayer.shirtSprite.setTint(parseInt(playerInfo.shirtColor.replace('#', '0x')));
                        }
                    }
                });
            }
        });

        // Proximity chat indicator events
        socket.on('peerConnect', (peerId: string) => {
            this.otherPlayers.getChildren().forEach((otherPlayer: any) => {
                if (otherPlayer.playerId === peerId) {
                    if (!otherPlayer.glowRing) {
                        const glow = this.add.graphics();
                        glow.fillStyle(0x81c784, 0.12);
                        glow.fillCircle(0, 0, 36);
                        glow.lineStyle(1.5, 0x81c784, 0.35);
                        glow.strokeCircle(0, 0, 36);
                        glow.setDepth(1.2); // Just above floor, under character
                        glow.setPosition(otherPlayer.x, otherPlayer.y);
                        otherPlayer.glowRing = glow;

                        this.tweens.add({
                            targets: glow,
                            alpha: { from: 0.12, to: 0.28 },
                            scaleX: { from: 0.9, to: 1.1 },
                            scaleY: { from: 0.9, to: 1.1 },
                            duration: 1500,
                            yoyo: true,
                            repeat: -1
                        });
                    }
                }
            });

            if (!this.localGlowRing) {
                const glow = this.add.graphics();
                glow.fillStyle(0x81c784, 0.12);
                glow.fillCircle(0, 0, 36);
                glow.lineStyle(1.5, 0x81c784, 0.35);
                glow.strokeCircle(0, 0, 36);
                glow.setDepth(1.2);
                glow.setPosition(this.player.x, this.player.y);
                this.localGlowRing = glow;

                this.tweens.add({
                    targets: glow,
                    alpha: { from: 0.12, to: 0.28 },
                    scaleX: { from: 0.9, to: 1.1 },
                    scaleY: { from: 0.9, to: 1.1 },
                    duration: 1500,
                    yoyo: true,
                    repeat: -1
                });
            }
        });

        socket.on('peerDisconnect', (peerId: string) => {
            this.otherPlayers.getChildren().forEach((otherPlayer: any) => {
                if (otherPlayer.playerId === peerId) {
                    if (otherPlayer.glowRing) {
                        otherPlayer.glowRing.destroy();
                        otherPlayer.glowRing = null;
                    }
                }
            });
            this.updateLocalGlow();
        });

        // Emote display event
        socket.on('playerEmote', (data: { id: string, emote: string }) => {
            this.otherPlayers.getChildren().forEach((otherPlayer: any) => {
                if (otherPlayer.playerId === data.id) {
                    this.showEmoteAbovePlayer(data.emote, otherPlayer);
                }
            });
        });

        window.addEventListener('my-emote', (e: any) => {
            this.showEmoteAbovePlayer(e.detail);
        });

        // Chat bubble event from VideoUI
        window.addEventListener('chat-bubble', (e: any) => {
            const { id, text } = e.detail;
            if (id === socket.id) {
                this.showChatBubble(text, this.player);
            } else {
                this.otherPlayers.getChildren().forEach((otherPlayer: any) => {
                    if (otherPlayer.playerId === id) {
                        this.showChatBubble(text, otherPlayer);
                    }
                });
            }
        });

        if (this.input.keyboard) {
            this.cursors = this.input.keyboard.createCursorKeys();
            this.cursors = {
                ...this.cursors,
                ...this.input.keyboard.addKeys({
                    up: Phaser.Input.Keyboard.KeyCodes.W,
                    down: Phaser.Input.Keyboard.KeyCodes.S,
                    left: Phaser.Input.Keyboard.KeyCodes.A,
                    right: Phaser.Input.Keyboard.KeyCodes.D
                }) as any
            };

            // Phase 3: Interact key listener
            this.input.keyboard.on('keydown-X', () => {
                const activeTile = this.getAdjacentInteractiveTile();
                if (activeTile) {
                    this.handleInteraction(activeTile);
                }
            });
        }

        this.physics.add.collider(this.otherPlayers, this.walls);
    }

    private updateLocalGlow() {
        let hasActivePeers = false;
        this.otherPlayers.getChildren().forEach((otherPlayer: any) => {
            if (otherPlayer.glowRing) hasActivePeers = true;
        });
        if (!hasActivePeers && this.localGlowRing) {
            this.localGlowRing.destroy();
            this.localGlowRing = null;
        }
    }

    // Phase 6: Render desk labels
    private updateDeskLabels() {
        // Clear old labels
        Object.values(this.deskLabels).forEach(label => label.destroy());
        this.deskLabels = {};

        // Create new labels for claimed desks using deskZonesData for positioning
        Object.entries(this.desks).forEach(([deskId, ownerName]) => {
            const zone = this.deskZonesData.find(z => z.id === deskId);
            if (zone) {
                // Center of the desk zone
                const x = (zone.x + zone.w / 2) * TILE_SIZE;
                const y = zone.y * TILE_SIZE - 2;
                
                const label = this.add.text(x, y, `${ownerName}'s Desk`, {
                    fontSize: '9px',
                    fontFamily: 'monospace',
                    color: '#64ffda',
                    backgroundColor: '#1b1b22dd',
                    padding: { x: 4, y: 2 }
                }).setOrigin(0.5).setDepth(20000);
                this.deskLabels[deskId] = label;
            }
        });
    }

    // =========================================================================
    // INTERACTION HANDLING
    // =========================================================================
    private getAdjacentInteractiveTile(): { x: number, y: number, type: string } | null {
        if (!this.player) return null;
        const playerTileX = Math.floor(this.player.x / TILE_SIZE);
        const playerTileY = Math.floor(this.player.y / TILE_SIZE);

        const dirs = [
            { dx: 0, dy: 0 },
            { dx: 0, dy: -1 },
            { dx: 0, dy: 1 },
            { dx: -1, dy: 0 },
            { dx: 1, dy: 0 }
        ];

        for (const dir of dirs) {
            const tx = playerTileX + dir.dx;
            const ty = playerTileY + dir.dy;
            if (tx >= 0 && tx < this.mapWidth && ty >= 0 && ty < this.mapHeight) {
                // Check JSON objects
                const obj = this.mapJson.layers.objects.find(o => o.x === tx && o.y === ty);
                if (obj) {
                    const tileObj = { texture: obj.texture, frame: obj.frame };
                    const interactType = isInteractiveObject(tileObj);
                    if (interactType) {
                        return { x: tx, y: ty, type: interactType };
                    }
                }
                // Check background layer
                const floorTile = this.mapJson.layers.background[ty][tx];
                if (floorTile) {
                    const interactType = isInteractiveObject(floorTile);
                    if (interactType) {
                        return { x: tx, y: ty, type: interactType };
                    }
                }
            }
        }
        return null;
    }

    private handleInteraction(tileInfo: { x: number, y: number, type: string }) {
        if (tileInfo.type === 'whiteboard') {
            window.dispatchEvent(new CustomEvent('open-whiteboard'));
        } else if (tileInfo.type === 'portal') {
            this.player.setPosition(12 * 32, 12 * 32);
            this.showToast('🌀 Teleported to office spawn!');
        } else if (tileInfo.type === 'printer') {
            this.showToast('🖨️ Printing document... Page 1/3');
            this.time.delayedCall(1000, () => {
                this.showToast('🖨️ Page 2/3...');
            });
            this.time.delayedCall(2000, () => {
                this.showToast('🖨️ Document printed successfully!');
            });
        } else if (tileInfo.type === 'coffee_machine') {
            this.showToast('☕ Brewing fresh coffee...');
            this.showEmoteAbovePlayer('☕');
        } else if (tileInfo.type === 'desk') {
            const deskZone = this.currentGetZone(tileInfo.x * TILE_SIZE, tileInfo.y * TILE_SIZE);
            if (deskZone.startsWith('desk_')) {
                if (this.desks[deskZone]) {
                    this.showToast(`📌 This desk is permanently owned by ${this.desks[deskZone]}`);
                } else {
                    socket.emit('claimDesk', deskZone);
                    this.showToast('🎉 You have claimed this desk!');
                }
            }
        }
    }

    private showToast(msg: string) {
        const toast = this.add.text(this.cameras.main.centerX, 80, msg, {
            fontSize: '11px',
            fontFamily: 'Arial',
            color: '#ffffff',
            backgroundColor: '#333333dd',
            padding: { x: 10, y: 6 }
        }).setOrigin(0.5).setScrollFactor(0).setDepth(50000);
        
        toast.x = this.cameras.main.width / 2;

        this.tweens.add({
            targets: toast,
            alpha: { from: 1, to: 0 },
            y: 50,
            delay: 2000,
            duration: 500,
            onComplete: () => { toast.destroy(); }
        });
    }

    public showEmoteAbovePlayer(emoji: string, targetPlayer: any = this.player) {
        if (!targetPlayer) return;
        const emote = this.add.text(targetPlayer.x, targetPlayer.y - 32, emoji, {
            fontSize: '20px',
            fontFamily: 'Arial'
        }).setOrigin(0.5).setDepth(40000);

        this.tweens.add({
            targets: emote,
            y: targetPlayer.y - 56,
            alpha: { from: 1, to: 0 },
            scaleX: { from: 0.5, to: 1.3 },
            scaleY: { from: 0.5, to: 1.3 },
            duration: 1500,
            onComplete: () => { emote.destroy(); }
        });
    }

    public showChatBubble(text: string, targetPlayer: any = this.player) {
        if (!targetPlayer) return;
        
        // Remove existing bubble if any
        if (targetPlayer.chatBubble) {
            targetPlayer.chatBubble.destroy();
        }

        const displayStr = text.length > 30 ? text.slice(0, 30) + '...' : text;
        const bubble = this.add.text(targetPlayer.x, targetPlayer.y - 40, displayStr, {
            fontSize: '11px',
            fontFamily: 'Arial',
            color: '#333333',
            backgroundColor: '#ffffff',
            padding: { x: 8, y: 6 },
            wordWrap: { width: 120, useAdvancedWrap: true }
        }).setOrigin(0.5, 1).setDepth(45000);

        // Add a small tail to the bubble using graphics
        const graphics = this.add.graphics();
        graphics.fillStyle(0xffffff, 1);
        graphics.fillTriangle(targetPlayer.x - 4, targetPlayer.y - 40, targetPlayer.x + 4, targetPlayer.y - 40, targetPlayer.x, targetPlayer.y - 34);
        graphics.setDepth(44999);

        // Group bubble and tail for easy deletion and updating
        targetPlayer.chatBubble = {
            destroy: () => {
                bubble.destroy();
                graphics.destroy();
                targetPlayer.chatBubble = null;
            },
            updatePosition: (x: number, y: number) => {
                bubble.setPosition(x, y - 40);
                graphics.clear();
                graphics.fillStyle(0xffffff, 1);
                graphics.fillTriangle(x - 4, y - 40, x + 4, y - 40, x, y - 34);
            }
        };

        // Pop in animation
        bubble.setScale(0.8);
        this.tweens.add({
            targets: bubble,
            scaleX: 1, scaleY: 1,
            duration: 150, ease: 'Back.out'
        });

        // Destroy after 4 seconds
        this.time.delayedCall(4000, () => {
            if (targetPlayer.chatBubble) {
                targetPlayer.chatBubble.destroy();
            }
        });
    }

    // =========================================================================
    // ZONE TRANSITIONS
    // =========================================================================
    private handleZoneTransition(newZone: string) {
        if (newZone === this.lastZoneId) return;
        this.lastZoneId = newZone;

        // Phase 5: Visual isolation effect
        if (newZone === 'public') {
            this.tweens.add({ targets: this.privateZoneOverlay, alpha: 0, duration: 500 });
        } else {
            this.tweens.add({ targets: this.privateZoneOverlay, alpha: 1, duration: 500 });
        }

        const prettyName = newZone.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase());
        const zoneMsg = newZone === 'public'
            ? '🌳 Entering Public Area'
            : `🏢 Entering Private Zone: ${prettyName}`;

        const text = this.add.text(this.cameras.main.width / 2, 130, zoneMsg, {
            fontSize: '14px',
            fontFamily: 'Arial, sans-serif',
            color: newZone === 'public' ? '#a5d6a7' : '#ffcc80',
            backgroundColor: '#1e1e24cc',
            padding: { x: 16, y: 8 }
        }).setOrigin(0.5).setScrollFactor(0).setDepth(45000).setAlpha(0);

        text.x = this.cameras.main.width / 2;

        this.tweens.add({
            targets: text,
            alpha: 1,
            duration: 300,
            onComplete: () => {
                this.time.delayedCall(1500, () => {
                    if (text.scene) {
                        this.tweens.add({
                            targets: text,
                            alpha: 0,
                            y: 100,
                            duration: 350,
                            onComplete: () => { text.destroy(); }
                        });
                    }
                });
            }
        });
    }

    // =========================================================================
    // TILE ANIMATIONS — subtle micro-animations for living office feel
    // =========================================================================
    private setupTileAnimations() {
        this.animatedSprites.forEach((sprite) => {
            const animType = sprite.getData('animType');
            const baseX = sprite.getData('baseX');
            const baseY = sprite.getData('baseY');

            switch (animType) {
                case 'monitor_blink':
                    sprite.setAlpha(0);
                    this.time.addEvent({
                        delay: 3000 + Math.random() * 2000,
                        callback: () => {
                            this.tweens.add({
                                targets: sprite,
                                alpha: { from: 0.3, to: 0 },
                                duration: 200,
                                yoyo: false,
                            });
                        },
                        loop: true,
                    });
                    break;

                case 'plant_sway':
                    this.tweens.add({
                        targets: sprite,
                        x: baseX + 1,
                        duration: 2000 + Math.random() * 1000,
                        yoyo: true,
                        repeat: -1,
                        ease: 'Sine.easeInOut',
                        alpha: { from: 0.15, to: 0.15 },
                    });
                    break;

                case 'portal_pulse':
                    sprite.setAlpha(0.4);
                    sprite.setTint(0xcc66ff);
                    this.tweens.add({
                        targets: sprite,
                        alpha: { from: 0.2, to: 0.6 },
                        scaleX: { from: 0.9, to: 1.1 },
                        scaleY: { from: 0.9, to: 1.1 },
                        duration: 1500,
                        yoyo: true,
                        repeat: -1,
                        ease: 'Sine.easeInOut',
                    });
                    break;

                case 'water_bubble':
                    sprite.setAlpha(0);
                    this.time.addEvent({
                        delay: 4000 + Math.random() * 3000,
                        callback: () => {
                            this.tweens.add({
                                targets: sprite,
                                y: baseY - 4,
                                alpha: { from: 0.25, to: 0 },
                                duration: 800,
                                onComplete: () => { sprite.y = baseY; },
                            });
                        },
                        loop: true,
                    });
                    break;
            }
        });
    }

    addPlayer(playerInfo: any) {
        // Base character sprite
        this.player = this.physics.add.sprite(playerInfo.x, playerInfo.y, 'char_base', 1);
        this.player.setCollideWorldBounds(true);
        this.player.body?.setSize(14, 14);
        this.player.body?.setOffset(9, 18);
        this.player.setDepth(playerInfo.y);  // Y-sorted depth

        // Shirt sprite overlay
        (this.player as any).shirtSprite = this.add.sprite(playerInfo.x, playerInfo.y, 'char_shirt', 1);
        (this.player as any).shirtSprite.setDepth(playerInfo.y + 0.01);
        if (playerInfo.shirtColor) {
            (this.player as any).shirtSprite.setTint(parseInt(playerInfo.shirtColor.replace('#', '0x')));
        }

        this.physics.add.collider(this.player, this.walls);

        this.cameras.main.startFollow(this.player, true, 0.08, 0.08);
        this.cameras.main.setZoom(2);  // Default 2x zoom for Gather Town-style close-up
        this.physics.world.setBounds(0, 0, this.mapWidth * TILE_SIZE, this.mapHeight * TILE_SIZE);
        
        // Name tag
        const name = playerInfo.name || `Guest-${playerInfo.id.slice(0, 4)}`;
        this.playerNameText = this.add.text(playerInfo.x, playerInfo.y - 22, name, {
            fontSize: '9px',
            fontFamily: 'Arial',
            color: '#ffffff',
            backgroundColor: '#00000077',
            padding: { x: 5, y: 2 }
        }).setOrigin(0.5).setDepth(20000);

        // Interaction Prompt
        this.interactionPrompt = this.add.text(0, 0, '', {
            fontSize: '9px',
            fontFamily: 'monospace',
            color: '#ffe082',
            backgroundColor: '#1b1b22dd',
            padding: { x: 6, y: 4 }
        }).setOrigin(0.5).setDepth(30000).setVisible(false);

        // Debug zone label (fixed to camera)
        this.zoneText = this.add.text(10, 10, 'Zone: public', {
            fontFamily: 'monospace', fontSize: '11px',
            color: '#ffffff', backgroundColor: '#00000077',
            padding: { x: 5, y: 3 }
        }).setScrollFactor(0).setDepth(10000);
    }

    addOtherPlayer(playerInfo: any) {
        const otherPlayer = this.add.container(playerInfo.x, playerInfo.y) as any;
        otherPlayer.playerId = playerInfo.id;
        
        const baseSprite = this.add.sprite(0, 0, 'char_base', 1);
        const shirtSprite = this.add.sprite(0, 0, 'char_shirt', 1);
        
        otherPlayer.add([baseSprite, shirtSprite]);
        otherPlayer.baseSprite = baseSprite;
        otherPlayer.shirtSprite = shirtSprite;
        otherPlayer.setDepth(playerInfo.y);

        if (playerInfo.shirtColor) {
            shirtSprite.setTint(parseInt(playerInfo.shirtColor.replace('#', '0x')));
        }

        const name = playerInfo.name || `Guest-${playerInfo.id.slice(0, 4)}`;
        otherPlayer.nameText = this.add.text(playerInfo.x, playerInfo.y - 22, name, {
            fontSize: '9px',
            fontFamily: 'Arial',
            color: '#ffffff',
            backgroundColor: '#00000077',
            padding: { x: 5, y: 2 }
        }).setOrigin(0.5).setDepth(20000);

        this.otherPlayers.add(otherPlayer);
    }

    update() {
        if (!this.player || !this.cursors) return;

        const speed = 140;
        this.player.setVelocity(0);
        let direction = '';

        if (this.cursors.left.isDown) {
            this.player.setVelocityX(-speed);
            this.player.anims.play('char_base_left', true);
            (this.player as any).shirtSprite?.anims.play('char_shirt_left', true);
            direction = 'left';
        } else if (this.cursors.right.isDown) {
            this.player.setVelocityX(speed);
            this.player.anims.play('char_base_right', true);
            (this.player as any).shirtSprite?.anims.play('char_shirt_right', true);
            direction = 'right';
        } else if (this.cursors.up.isDown) {
            this.player.setVelocityY(-speed);
            this.player.anims.play('char_base_up', true);
            (this.player as any).shirtSprite?.anims.play('char_shirt_up', true);
            direction = 'up';
        } else if (this.cursors.down.isDown) {
            this.player.setVelocityY(speed);
            this.player.anims.play('char_base_down', true);
            (this.player as any).shirtSprite?.anims.play('char_shirt_down', true);
            direction = 'down';
        } else {
            this.player.anims.stop();
            (this.player as any).shirtSprite?.anims.stop();
        }

        // Keep shirt attached
        if ((this.player as any).shirtSprite) {
            (this.player as any).shirtSprite.setPosition(this.player.x, this.player.y);
            (this.player as any).shirtSprite.setDepth(this.player.y + 0.01);
        }

        this.player.setDepth(this.player.y);

        if (this.playerNameText) {
            this.playerNameText.setPosition(this.player.x, this.player.y - 22);
        }
        if (this.localGlowRing) {
            this.localGlowRing.setPosition(this.player.x, this.player.y);
        }
        if ((this.player as any).chatBubble) {
            (this.player as any).chatBubble.updatePosition(this.player.x, this.player.y);
        }

        this.otherPlayers.getChildren().forEach((p: any) => {
            p.nameText.setPosition(p.x, p.y - 22);
            p.setDepth(p.y);
            if (p.glowRing) {
                p.glowRing.setPosition(p.x, p.y);
            }
        });

        const activeTile = this.getAdjacentInteractiveTile();
        if (activeTile && this.interactionPrompt) {
            let label = activeTile.type.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase());
            if (activeTile.type === 'desk') {
                const deskZone = this.currentGetZone(activeTile.x * TILE_SIZE, activeTile.y * TILE_SIZE);
                if (this.desks[deskZone]) {
                    label = `Desk (${this.desks[deskZone]})`;
                } else {
                    label = 'Claim Desk';
                }
            }
            this.interactionPrompt.setText(`Press X to use ${label}`);
            this.interactionPrompt.setPosition(this.player.x, this.player.y + 20);
            this.interactionPrompt.setVisible(true);
        } else if (this.interactionPrompt) {
            this.interactionPrompt.setVisible(false);
        }

        // Only emit if state changed
        const x = this.player.x;
        const y = this.player.y;
        const zoneId = this.currentGetZone(x, y);
        
        // Dispatch local event for minimap position updates
        window.dispatchEvent(new CustomEvent('player-local-moved', { detail: { x, y } }));
        
        // Also dispatch other players positions
        const remotePositions = this.otherPlayers.getChildren().map((p: any) => ({
            id: p.playerId,
            x: p.x,
            y: p.y
        }));
        window.dispatchEvent(new CustomEvent('player-remote-moved', { detail: remotePositions }));
        
        // Zone transition message triggering
        this.handleZoneTransition(zoneId);

        if (this.lastPlayerState.x !== x || this.lastPlayerState.y !== y || this.lastPlayerState.direction !== direction || this.lastPlayerState.zoneId !== zoneId) {
            socket.emit('playerMovement', { x, y, direction, zoneId });
            this.lastPlayerState = { x, y, direction, zoneId };
        }

        // Update debug zone label
        if (this.zoneText) {
            const tileX = Math.floor(x / TILE_SIZE);
            const tileY = Math.floor(y / TILE_SIZE);
            this.zoneText.setText(`Zone: ${zoneId} | Tile: (${tileX}, ${tileY})`);
        }
    }
}
