// =============================================================================
// MapData.ts — 2nd Floor Office Layout (40×36 grid, 32px tiles)
// Phase 2: Depth-layered rendering, rich decorations, decoration layer
// =============================================================================

export const MAP_WIDTH = 40;
export const MAP_HEIGHT = 36;
export const TILE_SIZE = 32;

export interface MapJSON {
    map_name: string;
    tile_size: number;
    dimensions: { width: number; height: number };
    layers: {
        background: any[][];
        collision: number[][];
        objects: Array<{
            id: string;
            x: number;
            y: number;
            type: string;
            collidable: boolean;
            texture?: string;
            frame?: number;
            animated?: boolean;
            interactable?: boolean;
        }>;
    };
}

// ---------------------------------------------------------------------------
// Conversion helper to generate MapJSON from 2D arrays
// ---------------------------------------------------------------------------
export const convertMapToJSON = (
    mapName: string,
    width: number,
    height: number,
    floorLayer: any[][],
    decorationLayer: any[][],
    objectLayer: any[][],
    isBlockingObject: (obj: any) => boolean,
    isWallTile: (tile: any) => boolean,
    isInteractiveObject: (obj: any) => boolean,
    isAnimatedTile: (obj: any) => boolean
): MapJSON => {
    const collision: number[][] = Array.from({ length: height }, () => Array(width).fill(0));
    const objects: any[] = [];
    
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const floor = floorLayer[y][x];
            const obj = objectLayer[y][x];
            const dec = decorationLayer[y][x];
            
            if ((floor && isWallTile(floor)) || (obj && isBlockingObject(obj))) {
                collision[y][x] = 1;
            }
            
            let objIdCount = 0;
            if (dec) {
                objects.push({
                    id: `dec_${x}_${y}_${objIdCount++}`,
                    x, y, type: 'decoration',
                    collidable: false,
                    texture: dec.texture,
                    frame: dec.frame,
                    animated: isAnimatedTile(dec),
                    interactable: false
                });
            }
            if (obj) {
                objects.push({
                    id: `obj_${x}_${y}_${objIdCount++}`,
                    x, y, type: 'furniture',
                    collidable: isBlockingObject(obj),
                    texture: obj.texture,
                    frame: obj.frame,
                    animated: isAnimatedTile(obj),
                    interactable: isInteractiveObject(obj)
                });
            }
        }
    }
    
    return {
        map_name: mapName,
        tile_size: TILE_SIZE,
        dimensions: { width, height },
        layers: {
            background: floorLayer,
            collision,
            objects
        }
    };
}

// ---------------------------------------------------------------------------
// Tile definitions — texture 'gather_tiles' from gather_office_tileset.png
// ---------------------------------------------------------------------------
export const TILES = {
    // Row 0: Floor + core furniture (0-15)
    CARPET:          { texture: 'ai_floor' },
    WOOD_DECK:       { texture: 'gather_tiles', frame: 1 },
    BATH_TILE:       { texture: 'gather_tiles', frame: 2 },
    WALL:            { texture: 'ai_wall' },
    GLASS:           { texture: 'gather_tiles', frame: 4 },
    DESK:            { texture: 'ai_desk' },
    CHAIR:           { texture: 'gather_tiles', frame: 6 },
    MEETING_TABLE:   { texture: 'gather_tiles', frame: 7 },
    COUNTER:         { texture: 'gather_tiles', frame: 8 },
    PLANT:           { texture: 'ai_plant' },
    STAIRS:          { texture: 'gather_tiles', frame: 10 },
    PORTAL:          { texture: 'gather_tiles', frame: 11 },
    TOILET:          { texture: 'gather_tiles', frame: 12 },
    SINK:            { texture: 'gather_tiles', frame: 13 },
    PRINTER:         { texture: 'gather_tiles', frame: 14 },
    SOFA:            { texture: 'gather_tiles', frame: 15 },

    // Row 1: More furniture (16-29)
    ROUND_TABLE:     { texture: 'gather_tiles', frame: 16 },
    RAILING:         { texture: 'gather_tiles', frame: 17 },
    VOID:            { texture: 'gather_tiles', frame: 18 },
    MONITOR:         { texture: 'gather_tiles', frame: 19 },
    BOOKSHELF:       { texture: 'gather_tiles', frame: 20 },
    WHITEBOARD:      { texture: 'gather_tiles', frame: 21 },
    WATER_COOLER:    { texture: 'ai_water_cooler' },
    RUG:             { texture: 'gather_tiles', frame: 23 },
    FILING_CABINET:  { texture: 'gather_tiles', frame: 24 },
    COFFEE_MACHINE:  { texture: 'ai_coffee' },
    CARPET_ALT:      { texture: 'gather_tiles', frame: 26 },
    WOOD_ALT:        { texture: 'gather_tiles', frame: 27 },
    TRASH_CAN:       { texture: 'gather_tiles', frame: 28 },
    DOOR:            { texture: 'gather_tiles', frame: 29 },

    // Row 2: Phase 2 decorative tiles (30-42)
    DESK_LAMP:       { texture: 'gather_tiles', frame: 30 },
    PRES_SCREEN:     { texture: 'gather_tiles', frame: 31 },
    CLOCK:           { texture: 'gather_tiles', frame: 32 },
    BULLETIN_BOARD:  { texture: 'gather_tiles', frame: 33 },
    UMBRELLA:        { texture: 'gather_tiles', frame: 34 },
    MIRROR:          { texture: 'gather_tiles', frame: 35 },
    OUTDOOR_CHAIR:   { texture: 'gather_tiles', frame: 36 },
    STRING_LIGHTS:   { texture: 'gather_tiles', frame: 37 },
    NOTEPAD:         { texture: 'gather_tiles', frame: 38 },
    MICROWAVE:       { texture: 'gather_tiles', frame: 39 },
    SNACK_SHELF:     { texture: 'gather_tiles', frame: 40 },
    PAPER_TOWEL:     { texture: 'gather_tiles', frame: 41 },
    PITCHER:         { texture: 'gather_tiles', frame: 42 },

    // Phase 8: AI Generated Assets
    AI_DESK:         { texture: 'ai_desk' },
    AI_WATER_COOLER: { texture: 'ai_water_cooler' },
    AI_COFFEE:       { texture: 'ai_coffee' },
    AI_PLANT:        { texture: 'ai_plant' },
};

// =============================================================================
// Helper functions for MainScene
// =============================================================================
export const isWallTile = (tile: any): boolean => {
    return tile === TILES.WALL || tile === TILES.GLASS || 
           tile === TILES.COUNTER || tile === TILES.RAILING || 
           tile === TILES.VOID;
};
// ---------------------------------------------------------------------------
// Object collision — these objects on objectLayer block movement
// ---------------------------------------------------------------------------
export const isBlockingObject = (tile: any): boolean => {
    return tile === TILES.DESK || tile === TILES.MEETING_TABLE ||
           tile === TILES.ROUND_TABLE || tile === TILES.BOOKSHELF ||
           tile === TILES.PRINTER || tile === TILES.FILING_CABINET ||
           tile === TILES.PRES_SCREEN || tile === TILES.SNACK_SHELF ||
           tile === TILES.SOFA || tile === TILES.TOILET || tile === TILES.SINK ||
           tile === TILES.WATER_COOLER || tile === TILES.COFFEE_MACHINE ||
           tile === TILES.MICROWAVE ||
           tile === TILES.AI_DESK || tile === TILES.AI_WATER_COOLER || 
           tile === TILES.AI_COFFEE || tile === TILES.AI_PLANT;
};

// ---------------------------------------------------------------------------
// Animated tile detection — these tiles get animations in MainScene
// ---------------------------------------------------------------------------
export const isAnimatedTile = (tile: any): string | null => {
    if (tile === TILES.MONITOR || tile === TILES.DESK) return 'monitor_blink';
    if (tile === TILES.PLANT) return 'plant_sway';
    if (tile === TILES.PORTAL) return 'portal_pulse';
    if (tile === TILES.WATER_COOLER) return 'water_bubble';
    return null;
};

// ---------------------------------------------------------------------------
// Interactive objects detection
// ---------------------------------------------------------------------------
export const isInteractiveObject = (tile: any): string | null => {
    if (tile === TILES.WHITEBOARD) return 'whiteboard';
    if (tile === TILES.PORTAL) return 'portal';
    if (tile === TILES.PRINTER) return 'printer';
    if (tile === TILES.COFFEE_MACHINE) return 'coffee_machine';
    if (tile === TILES.DESK) return 'desk';
    return null;
};

// ---------------------------------------------------------------------------
// 3 Layers: floor, decoration (non-blocking visual), objects (blocking)
// ---------------------------------------------------------------------------
export const floorLayer: any[][] = Array.from({ length: MAP_HEIGHT }, () =>
    new Array(MAP_WIDTH).fill(null)
);
export const decorationLayer: any[][] = Array.from({ length: MAP_HEIGHT }, () =>
    new Array(MAP_WIDTH).fill(null)
);
export const objectLayer: any[][] = Array.from({ length: MAP_HEIGHT }, () =>
    new Array(MAP_WIDTH).fill(null)
);

// --- Helpers ---
function fillFloor(x1: number, y1: number, x2: number, y2: number, tile: any) {
    for (let y = y1; y <= y2; y++)
        for (let x = x1; x <= x2; x++)
            if (y >= 0 && y < MAP_HEIGHT && x >= 0 && x < MAP_WIDTH)
                floorLayer[y][x] = tile;
}

function place(x: number, y: number, tile: any) {
    if (y >= 0 && y < MAP_HEIGHT && x >= 0 && x < MAP_WIDTH)
        objectLayer[y][x] = tile;
}

function decorate(x: number, y: number, tile: any) {
    if (y >= 0 && y < MAP_HEIGHT && x >= 0 && x < MAP_WIDTH)
        decorationLayer[y][x] = tile;
}

// =============================================================================
// STEP 1: Main building envelope  (x 0–32, y 0–35)
// =============================================================================
fillFloor(0, 0, 32, 35, TILES.CARPET);

for (let x = 0; x <= 32; x++) { floorLayer[0][x] = TILES.WALL; floorLayer[35][x] = TILES.WALL; }
for (let y = 0; y <= 35; y++) { floorLayer[y][0] = TILES.WALL; floorLayer[y][32] = TILES.WALL; }

// =============================================================================
// STEP 2: ระเบียง 4 — Balcony 4 (top-left outdoor lounge)
// =============================================================================
fillFloor(1, 1, 15, 7, TILES.WOOD_DECK);

for (let y = 0; y <= 8; y++) floorLayer[y][16] = TILES.WALL;

for (let x = 1; x <= 6; x++)  floorLayer[8][x] = TILES.COUNTER;
for (let x = 9; x <= 15; x++) floorLayer[8][x] = TILES.COUNTER;
// Gap at x 7–8 = passable entrance

// =============================================================================
// STEP 3: Structural wall between Balcony 4 and Stairs
// =============================================================================
fillFloor(17, 1, 19, 8, TILES.WALL);

// =============================================================================
// STEP 4: บันได — Stairs (top-right)
// =============================================================================
fillFloor(21, 1, 30, 9, TILES.STAIRS);

for (let y = 0; y <= 10; y++) { floorLayer[y][20] = TILES.WALL; floorLayer[y][31] = TILES.WALL; }
for (let x = 20; x <= 31; x++) floorLayer[10][x] = TILES.WALL;

floorLayer[10][25] = TILES.CARPET;
floorLayer[10][26] = TILES.CARPET;

floorLayer[5][25] = TILES.PORTAL;

// =============================================================================
// STEP 5: ห้องน้ำ 2 — Bathroom
// =============================================================================
fillFloor(25, 12, 30, 16, TILES.BATH_TILE);

for (let x = 24; x <= 31; x++) { floorLayer[11][x] = TILES.GLASS; floorLayer[17][x] = TILES.GLASS; }
for (let y = 11; y <= 17; y++) { floorLayer[y][24] = TILES.GLASS; floorLayer[y][31] = TILES.GLASS; }

floorLayer[11][31] = TILES.WALL;
floorLayer[17][31] = TILES.WALL;

floorLayer[14][24] = TILES.CARPET;

// =============================================================================
// STEP 6: ประชุม — Meeting Room (bottom-left, private)
// =============================================================================
for (let x = 0; x <= 13; x++) floorLayer[27][x] = TILES.WALL;
for (let y = 27; y <= 35; y++) floorLayer[y][13] = TILES.WALL;

floorLayer[27][7] = TILES.DOOR;
floorLayer[27][8] = TILES.DOOR;

// Use alt carpet in meeting room for distinct feel
fillFloor(1, 28, 12, 34, TILES.CARPET_ALT);

// =============================================================================
// STEP 7: มุมเว้า — Corner void
// =============================================================================
fillFloor(14, 27, 19, 34, TILES.VOID);

// =============================================================================
// STEP 8: ระเบียง 3 — Balcony 3 (right-side outdoor strip)
// =============================================================================
fillFloor(33, 16, 39, 34, TILES.WOOD_DECK);

for (let y = 16; y <= 34; y++) { floorLayer[y][33] = TILES.WALL; floorLayer[y][39] = TILES.RAILING; }
for (let x = 33; x <= 39; x++) { floorLayer[16][x] = TILES.WALL; floorLayer[34][x] = TILES.WALL; }

for (let y = 20; y <= 28; y++) {
    floorLayer[y][32] = TILES.CARPET;
    floorLayer[y][33] = TILES.WOOD_DECK;
}

// =============================================================================
// DECORATIONS — decorationLayer (non-blocking visual overlays)
// =============================================================================

// Rugs under desk clusters
for (let ry = 13; ry <= 19; ry++)
    for (let rx = 2; rx <= 9; rx++)
        decorate(rx, ry, TILES.RUG);

for (let ry = 19; ry <= 25; ry++)
    for (let rx = 14; rx <= 21; rx++)
        decorate(rx, ry, TILES.RUG);

// String lights on balcony 4
for (let sx = 1; sx <= 15; sx++)
    decorate(sx, 1, TILES.STRING_LIGHTS);

// Alt wood on balcony 3 perimeter
for (let sy = 17; sy <= 33; sy++) {
    decorate(34, sy, TILES.WOOD_ALT);
    decorate(38, sy, TILES.WOOD_ALT);
}

// =============================================================================
// FURNITURE — objectLayer (collision objects on top of floor)
// =============================================================================

// --- Balcony 4: Lounge area ---
place(5, 3, TILES.ROUND_TABLE); place(6, 3, TILES.ROUND_TABLE);
place(5, 4, TILES.ROUND_TABLE); place(6, 4, TILES.ROUND_TABLE);
place(4, 3, TILES.OUTDOOR_CHAIR);
place(7, 4, TILES.OUTDOOR_CHAIR);
place(5, 2, TILES.OUTDOOR_CHAIR);
place(6, 5, TILES.OUTDOOR_CHAIR);
place(12, 3, TILES.SOFA);
place(13, 3, TILES.SOFA);
place(12, 5, TILES.SOFA);
place(13, 5, TILES.SOFA);
place(12, 4, TILES.ROUND_TABLE);
place(1, 1, TILES.PLANT);
place(14, 1, TILES.PLANT);
place(3, 6, TILES.PLANT);
place(10, 6, TILES.PLANT);
place(15, 6, TILES.PLANT);
place(10, 2, TILES.UMBRELLA);

// --- Left desk cluster (3 cols × 3 rows = 9 workstations) ---
for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
        place(3 + col * 2, 14 + row * 2, TILES.DESK);
        place(4 + col * 2, 14 + row * 2, TILES.CHAIR);
    }
}
// Desk lamps at end of rows
place(9, 14, TILES.DESK_LAMP);
place(9, 16, TILES.DESK_LAMP);
place(9, 18, TILES.DESK_LAMP);

// --- Right desk cluster (3 cols × 3 rows = 9 workstations) ---
for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
        place(15 + col * 2, 20 + row * 2, TILES.DESK);
        place(16 + col * 2, 20 + row * 2, TILES.CHAIR);
    }
}
place(21, 20, TILES.DESK_LAMP);
place(21, 22, TILES.DESK_LAMP);

// --- Printers / Copy area near bathroom ---
place(22, 13, TILES.PRINTER);
place(22, 14, TILES.PRINTER);

// --- Meeting room: long table + chairs + extras ---
for (let x = 3; x <= 9; x++) {
    place(x, 30, TILES.MEETING_TABLE);
    place(x, 31, TILES.MEETING_TABLE);
}
for (let x = 3; x <= 7; x++) { place(x, 29, TILES.CHAIR); }
for (let x = 3; x <= 7; x++) { place(x, 32, TILES.CHAIR); }
// Meeting room extras
place(1, 29, TILES.PRES_SCREEN);      // presentation screen
place(1, 30, TILES.WHITEBOARD);       // whiteboard on wall
place(11, 29, TILES.PLANT);           // corner plant
place(11, 33, TILES.PLANT);           // another corner plant
place(10, 30, TILES.PITCHER);         // water pitcher on table
place(10, 31, TILES.NOTEPAD);         // notepad
place(2, 33, TILES.TRASH_CAN);        // trash can
place(12, 28, TILES.CLOCK);           // wall clock

// --- Bathroom fixtures ---
place(29, 13, TILES.TOILET);
place(29, 15, TILES.TOILET);
place(27, 13, TILES.SINK);
place(27, 15, TILES.SINK);
place(25, 13, TILES.MIRROR);          // mirror above sinks
place(25, 15, TILES.PAPER_TOWEL);     // paper towel dispenser

// --- Break area (near bathroom corridor) ---
place(22, 11, TILES.WATER_COOLER);
place(23, 11, TILES.COFFEE_MACHINE);
place(22, 15, TILES.MICROWAVE);
place(22, 16, TILES.SNACK_SHELF);

// --- Wall decorations ---
// Bookshelves along walls
place(2, 9, TILES.BOOKSHELF);
place(3, 9, TILES.BOOKSHELF);
place(10, 9, TILES.BOOKSHELF);
place(11, 9, TILES.BOOKSHELF);

// Whiteboards
place(13, 10, TILES.WHITEBOARD);
place(14, 10, TILES.WHITEBOARD);

// Bulletin boards
place(20, 18, TILES.BULLETIN_BOARD);
place(1, 20, TILES.BULLETIN_BOARD);

// Filing cabinets
place(1, 12, TILES.FILING_CABINET);
place(1, 13, TILES.FILING_CABINET);
place(10, 12, TILES.FILING_CABINET);

// Clocks
place(8, 9, TILES.CLOCK);

// Trash cans
place(10, 18, TILES.TRASH_CAN);
place(22, 20, TILES.TRASH_CAN);

// Decorative plants throughout
place(1, 25, TILES.PLANT);
place(31, 11, TILES.PLANT);
place(12, 20, TILES.PLANT);
place(31, 20, TILES.PLANT);
place(31, 25, TILES.PLANT);
place(12, 25, TILES.PLANT);

// --- Balcony 3: Outdoor furniture ---
place(35, 18, TILES.PLANT);
place(37, 18, TILES.PLANT);
place(35, 20, TILES.OUTDOOR_CHAIR);
place(37, 20, TILES.OUTDOOR_CHAIR);
place(36, 21, TILES.ROUND_TABLE);
place(36, 23, TILES.UMBRELLA);
place(35, 25, TILES.OUTDOOR_CHAIR);
place(37, 25, TILES.OUTDOOR_CHAIR);
place(36, 26, TILES.ROUND_TABLE);
place(35, 28, TILES.PLANT);
place(37, 28, TILES.PLANT);
place(35, 30, TILES.OUTDOOR_CHAIR);
place(37, 30, TILES.OUTDOOR_CHAIR);
place(36, 31, TILES.ROUND_TABLE);
place(37, 32, TILES.PLANT);

// =============================================================================
// PRIVATE ZONE LAYER — for proximity chat isolation
// =============================================================================
export const privateZoneLayer: any[][] = Array.from({ length: MAP_HEIGHT }, () =>
    new Array(MAP_WIDTH).fill(null)
);

for (let y = 28; y <= 34; y++)
    for (let x = 1; x <= 12; x++)
        privateZoneLayer[y][x] = true;

// =============================================================================
// ZONE DETECTION
// =============================================================================
export const getZone = (worldX: number, worldY: number): string => {
    const tileX = Math.floor(worldX / TILE_SIZE);
    const tileY = Math.floor(worldY / TILE_SIZE);

    if (tileY >= 0 && tileY < MAP_HEIGHT && tileX >= 0 && tileX < MAP_WIDTH) {
        // Phase 6: Desk Zones (Left Cluster)
        if (tileX >= 3 && tileX <= 9 && tileY >= 14 && tileY <= 19) {
            // Find which exact desk (each workstation is roughly 2x2 area)
            const col = Math.floor((tileX - 3) / 2);
            const row = Math.floor((tileY - 14) / 2);
            if (col >= 0 && col < 3 && row >= 0 && row < 3) {
                return `desk_L_${col}_${row}`;
            }
        }
        
        // Phase 6: Desk Zones (Right Cluster)
        if (tileX >= 15 && tileX <= 21 && tileY >= 20 && tileY <= 25) {
            const col = Math.floor((tileX - 15) / 2);
            const row = Math.floor((tileY - 20) / 2);
            if (col >= 0 && col < 3 && row >= 0 && row < 3) {
                return `desk_R_${col}_${row}`;
            }
        }

        if (privateZoneLayer[tileY][tileX]) return 'meeting_room';
        if (tileX >= 1  && tileX <= 15 && tileY >= 1  && tileY <= 7)  return 'balcony_4';
        if (tileX >= 21 && tileX <= 30 && tileY >= 1  && tileY <= 9)  return 'stairs';
        if (tileX >= 25 && tileX <= 30 && tileY >= 12 && tileY <= 16) return 'bathroom';
        if (tileX >= 34 && tileX <= 38 && tileY >= 17 && tileY <= 33) return 'balcony_3';
        if (tileX >= 20 && tileX <= 23 && tileY >= 11 && tileY <= 16) return 'break_area';
    }
    return 'public';
};

// =============================================================================
// Export JSON Map representations for new architecture
// =============================================================================
export const defaultMapJson = convertMapToJSON(
    'Office_Layout_M',
    MAP_WIDTH,
    MAP_HEIGHT,
    floorLayer,
    decorationLayer,
    objectLayer,
    isBlockingObject,
    isWallTile,
    (obj) => false, // interactive objects (simplified)
    (obj) => isAnimatedTile(obj) !== null
);
