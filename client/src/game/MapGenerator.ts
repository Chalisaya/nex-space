// =============================================================================
// MapGenerator.ts — Procedural office map generator for different sizes
// Phase 7: Office Size Selection
// =============================================================================
import { TILES, TILE_SIZE, isWallTile as _isWallTile, convertMapToJSON, isBlockingObject, isAnimatedTile, isInteractiveObject } from './MapData';

export type OfficeSize = 'S' | 'M' | 'L' | 'XL';

export interface MapConfig {
    width: number;
    height: number;
    deskCols: number;
    deskRows: number;
    meetingRooms: number;
    label: string;
}

export const OFFICE_CONFIGS: Record<OfficeSize, MapConfig> = {
    S:  { width: 24, height: 20, deskCols: 2, deskRows: 3, meetingRooms: 1, label: 'เล็ก (1-10 คน)' },
    M:  { width: 40, height: 36, deskCols: 3, deskRows: 3, meetingRooms: 1, label: 'กลาง (11-25 คน)' },
    L:  { width: 56, height: 44, deskCols: 4, deskRows: 3, meetingRooms: 2, label: 'ใหญ่ (26-50 คน)' },
    XL: { width: 72, height: 56, deskCols: 6, deskRows: 3, meetingRooms: 3, label: 'ใหญ่สุด (50+ คน)' },
};

export interface GeneratedMap {
    width: number;
    height: number;
    floorLayer: any[][];
    decorationLayer: any[][];
    objectLayer: any[][];
    privateZoneLayer: any[][];
    deskZones: { id: string, x: number, y: number, w: number, h: number }[];
    getZone: (worldX: number, worldY: number) => string;
    json?: any; // To store the MapJSON equivalent
}

// Helper functions scoped to a specific map
function createLayer(w: number, h: number): any[][] {
    return Array.from({ length: h }, () => new Array(w).fill(null));
}

function fillFloor(layer: any[][], w: number, h: number, x1: number, y1: number, x2: number, y2: number, tile: any) {
    for (let y = y1; y <= y2; y++)
        for (let x = x1; x <= x2; x++)
            if (y >= 0 && y < h && x >= 0 && x < w)
                layer[y][x] = tile;
}

function place(layer: any[][], w: number, h: number, x: number, y: number, tile: any) {
    if (y >= 0 && y < h && x >= 0 && x < w)
        layer[y][x] = tile;
}

function decorate(layer: any[][], w: number, h: number, x: number, y: number, tile: any) {
    if (y >= 0 && y < h && x >= 0 && x < w)
        layer[y][x] = tile;
}

export function generateMap(size: OfficeSize): GeneratedMap {
    // For M, use the existing MapData (imported by MainScene)
    // For S, L, XL, generate procedurally
    const config = OFFICE_CONFIGS[size];
    const W = config.width;
    const H = config.height;

    const floor = createLayer(W, H);
    const deco = createLayer(W, H);
    const obj = createLayer(W, H);
    const priv = createLayer(W, H);
    const deskZones: { id: string, x: number, y: number, w: number, h: number }[] = [];

    // =========================================================================
    // 1. Main building envelope
    // =========================================================================
    fillFloor(floor, W, H, 0, 0, W - 1, H - 1, TILES.CARPET);

    // Outer walls
    for (let x = 0; x < W; x++) { floor[0][x] = TILES.WALL; floor[H - 1][x] = TILES.WALL; }
    for (let y = 0; y < H; y++) { floor[y][0] = TILES.WALL; floor[y][W - 1] = TILES.WALL; }

    // =========================================================================
    // 2. Balcony / Lounge (top-left)
    // =========================================================================
    const balconyW = Math.min(Math.floor(W * 0.35), 16);
    const balconyH = Math.min(7, Math.floor(H * 0.2));
    fillFloor(floor, W, H, 1, 1, balconyW, balconyH, TILES.WOOD_DECK);

    // Counter separator
    for (let x = 1; x < Math.floor(balconyW * 0.4); x++) floor[balconyH + 1][x] = TILES.COUNTER;
    for (let x = Math.floor(balconyW * 0.5) + 2; x <= balconyW; x++) floor[balconyH + 1][x] = TILES.COUNTER;
    // Wall between balcony and rest
    for (let y = 0; y <= balconyH + 1; y++) floor[y][balconyW + 1] = TILES.WALL;

    // Balcony furniture
    place(obj, W, H, 3, 3, TILES.ROUND_TABLE);
    place(obj, W, H, 4, 3, TILES.ROUND_TABLE);
    place(obj, W, H, 2, 3, TILES.OUTDOOR_CHAIR);
    place(obj, W, H, 5, 3, TILES.OUTDOOR_CHAIR);
    if (balconyW >= 10) {
        place(obj, W, H, 8, 3, TILES.SOFA);
        place(obj, W, H, 9, 3, TILES.SOFA);
    }
    place(obj, W, H, 1, 1, TILES.PLANT);
    place(obj, W, H, balconyW, 1, TILES.PLANT);

    // String lights
    for (let x = 1; x <= balconyW; x++) decorate(deco, W, H, x, 1, TILES.STRING_LIGHTS);

    // =========================================================================
    // 3. Bathroom (top-right area)
    // =========================================================================
    const bathX1 = W - 8;
    const bathX2 = W - 2;
    const bathY1 = 1;
    const bathY2 = 6;
    fillFloor(floor, W, H, bathX1, bathY1, bathX2, bathY2, TILES.BATH_TILE);
    for (let y = bathY1 - 1; y <= bathY2 + 1; y++) floor[y][bathX1 - 1] = TILES.WALL;
    for (let x = bathX1 - 1; x <= bathX2 + 1; x++) { floor[bathY1 - 1][x] = TILES.WALL; floor[bathY2 + 1][x] = TILES.WALL; }
    floor[bathY2 + 1][bathX1] = TILES.DOOR;
    floor[bathY2 + 1][bathX1 + 1] = TILES.DOOR;
    place(obj, W, H, bathX2 - 1, bathY1 + 1, TILES.TOILET);
    place(obj, W, H, bathX2 - 1, bathY1 + 3, TILES.TOILET);
    place(obj, W, H, bathX1 + 1, bathY1 + 1, TILES.SINK);
    place(obj, W, H, bathX1 + 1, bathY1 + 3, TILES.SINK);

    // =========================================================================
    // 4. Break Area (near bathroom)
    // =========================================================================
    const breakX = bathX1 - 4;
    const breakY = bathY1 + 1;
    place(obj, W, H, breakX, breakY, TILES.WATER_COOLER);
    place(obj, W, H, breakX + 1, breakY, TILES.COFFEE_MACHINE);
    place(obj, W, H, breakX, breakY + 2, TILES.MICROWAVE);
    place(obj, W, H, breakX, breakY + 3, TILES.SNACK_SHELF);

    // =========================================================================
    // 5. Desk Clusters (main work area)
    // =========================================================================
    const deskStartX = size === 'S' ? 15 : 3;
    const deskStartY = size === 'S' ? 10 : balconyH + 4;
    const deskCols = config.deskCols;
    const deskRows = config.deskRows;

    // Left cluster
    for (let row = 0; row < deskRows; row++) {
        for (let col = 0; col < Math.min(deskCols, 3); col++) {
            const dx = deskStartX + col * 3;
            const dy = deskStartY + row * 3;
            place(obj, W, H, dx, dy, TILES.DESK);
            place(obj, W, H, dx + 1, dy, TILES.CHAIR);
            if (col === Math.min(deskCols, 3) - 1) {
                place(obj, W, H, dx + 2, dy, TILES.DESK_LAMP);
            }
            // Rug under desk area
            decorate(deco, W, H, dx, dy, TILES.RUG);
            decorate(deco, W, H, dx + 1, dy, TILES.RUG);

            // Register desk zone
            const zoneId = `desk_L_${col}_${row}`;
            deskZones.push({ id: zoneId, x: dx - 1, y: dy - 1, w: 3, h: 3 });
        }
    }

    // Right cluster (if more than 3 cols)
    if (deskCols > 3) {
        const rightStartX = deskStartX + 12;
        const rightStartY = deskStartY + 4;
        const rightCols = deskCols - 3;
        for (let row = 0; row < deskRows; row++) {
            for (let col = 0; col < rightCols; col++) {
                const dx = rightStartX + col * 3;
                const dy = rightStartY + row * 3;
                place(obj, W, H, dx, dy, TILES.DESK);
                place(obj, W, H, dx + 1, dy, TILES.CHAIR);
                if (col === rightCols - 1) {
                    place(obj, W, H, dx + 2, dy, TILES.DESK_LAMP);
                }
                decorate(deco, W, H, dx, dy, TILES.RUG);
                decorate(deco, W, H, dx + 1, dy, TILES.RUG);

                const zoneId = `desk_R_${col}_${row}`;
                deskZones.push({ id: zoneId, x: dx - 1, y: dy - 1, w: 3, h: 3 });
            }
        }
    }

    // Additional clusters for XL
    if (deskCols >= 6) {
        const extraStartX = deskStartX + 24;
        const extraStartY = deskStartY;
        for (let row = 0; row < deskRows; row++) {
            for (let col = 0; col < 3; col++) {
                const dx = extraStartX + col * 3;
                const dy = extraStartY + row * 3;
                if (dx + 2 < W - 2 && dy < H - 5) {
                    place(obj, W, H, dx, dy, TILES.DESK);
                    place(obj, W, H, dx + 1, dy, TILES.CHAIR);
                    decorate(deco, W, H, dx, dy, TILES.RUG);

                    const zoneId = `desk_E_${col}_${row}`;
                    deskZones.push({ id: zoneId, x: dx - 1, y: dy - 1, w: 3, h: 3 });
                }
            }
        }
    }

    // =========================================================================
    // 6. Meeting Rooms (bottom area)
    // =========================================================================
    const meetingY = H - 10;

    for (let m = 0; m < config.meetingRooms; m++) {
        const mx1 = 1 + m * 14;
        const mx2 = mx1 + 12;
        const my1 = meetingY;
        const my2 = H - 2;

        if (mx2 >= W - 1) break;

        // Walls
        for (let x = mx1; x <= mx2; x++) floor[my1][x] = TILES.WALL;
        for (let y = my1; y <= my2; y++) { floor[y][mx1] = TILES.WALL; floor[y][mx2] = TILES.WALL; }
        // Door
        floor[my1][mx1 + 3] = TILES.DOOR;
        floor[my1][mx1 + 4] = TILES.DOOR;
        // Floor
        fillFloor(floor, W, H, mx1 + 1, my1 + 1, mx2 - 1, my2, TILES.CARPET_ALT);

        // Meeting table
        for (let x = mx1 + 2; x <= mx1 + 7; x++) {
            place(obj, W, H, x, my1 + 3, TILES.MEETING_TABLE);
        }
        // Chairs
        for (let x = mx1 + 2; x <= mx1 + 6; x++) {
            place(obj, W, H, x, my1 + 2, TILES.CHAIR);
            place(obj, W, H, x, my1 + 4, TILES.CHAIR);
        }
        // Extras
        place(obj, W, H, mx1 + 1, my1 + 1, TILES.PRES_SCREEN);
        place(obj, W, H, mx1 + 1, my1 + 3, TILES.WHITEBOARD);
        place(obj, W, H, mx2 - 1, my1 + 1, TILES.PLANT);
        place(obj, W, H, mx2 - 1, my2, TILES.PLANT);

        // Private zone
        for (let y = my1 + 1; y <= my2; y++)
            for (let x = mx1 + 1; x <= mx2 - 1; x++)
                priv[y][x] = true;
    }

    // =========================================================================
    // 7. Wall Decorations & Plants
    // =========================================================================
    // Bookshelves
    place(obj, W, H, 2, balconyH + 2, TILES.BOOKSHELF);
    place(obj, W, H, 3, balconyH + 2, TILES.BOOKSHELF);
    if (W > 30) {
        place(obj, W, H, 10, balconyH + 2, TILES.BOOKSHELF);
        place(obj, W, H, 11, balconyH + 2, TILES.BOOKSHELF);
    }

    // Whiteboards
    place(obj, W, H, Math.floor(W / 2) - 2, balconyH + 2, TILES.WHITEBOARD);
    place(obj, W, H, Math.floor(W / 2) - 1, balconyH + 2, TILES.WHITEBOARD);

    // Printers
    place(obj, W, H, breakX + 1, breakY + 2, TILES.PRINTER);

    // Scattered plants
    const plantPositions = [
        [1, H - 2], [W - 2, H - 2], [Math.floor(W / 2), balconyH + 2],
        [W - 2, Math.floor(H / 2)], [1, Math.floor(H / 2)]
    ];
    plantPositions.forEach(([px, py]) => {
        if (px > 0 && px < W - 1 && py > 0 && py < H - 1) {
            place(obj, W, H, px, py, TILES.PLANT);
        }
    });

    // Filing cabinets
    place(obj, W, H, 1, deskStartY, TILES.FILING_CABINET);
    place(obj, W, H, 1, deskStartY + 1, TILES.FILING_CABINET);

    // Clock
    place(obj, W, H, Math.floor(W / 2), 1, TILES.CLOCK);

    // Bulletin board
    place(obj, W, H, Math.floor(W * 0.6), balconyH + 2, TILES.BULLETIN_BOARD);

    // Trash cans
    place(obj, W, H, deskStartX + deskCols * 3, deskStartY + deskRows * 3 - 1, TILES.TRASH_CAN);

    // =========================================================================
    // 8. Balcony/Outdoor strip (right side)
    // =========================================================================
    if (W >= 40) {
        const bx1 = W - 8;
        const bx2 = W - 2;
        const by1 = bathY2 + 3;
        const by2 = H - 3;
        fillFloor(floor, W, H, bx1, by1, bx2, by2, TILES.WOOD_DECK);
        for (let y = by1; y <= by2; y++) { floor[y][bx1 - 1] = TILES.WALL; floor[y][bx2 + 1] = TILES.RAILING; }
        for (let x = bx1 - 1; x <= bx2 + 1; x++) { floor[by1 - 1][x] = TILES.WALL; floor[by2 + 1][x] = TILES.WALL; }
        // Door into balcony
        floor[by1 - 1][bx1] = TILES.DOOR;
        floor[by1 - 1][bx1 + 1] = TILES.DOOR;

        // Outdoor furniture
        place(obj, W, H, bx1 + 1, by1 + 2, TILES.OUTDOOR_CHAIR);
        place(obj, W, H, bx1 + 3, by1 + 2, TILES.OUTDOOR_CHAIR);
        place(obj, W, H, bx1 + 2, by1 + 3, TILES.ROUND_TABLE);
        place(obj, W, H, bx1 + 1, by1 + 5, TILES.PLANT);
        place(obj, W, H, bx1 + 4, by1 + 5, TILES.PLANT);
        place(obj, W, H, bx1 + 2, by1 + 7, TILES.UMBRELLA);
    }

    // =========================================================================
    // Build getZone function
    // =========================================================================
    const getZone = (worldX: number, worldY: number): string => {
        const tileX = Math.floor(worldX / TILE_SIZE);
        const tileY = Math.floor(worldY / TILE_SIZE);

        if (tileX < 0 || tileX >= W || tileY < 0 || tileY >= H) return 'public';

        // Check desk zones
        for (const dz of deskZones) {
            if (tileX >= dz.x && tileX < dz.x + dz.w && tileY >= dz.y && tileY < dz.y + dz.h) {
                return dz.id;
            }
        }

        // Private zone (meeting rooms)
        if (priv[tileY]?.[tileX]) return 'meeting_room';

        // Balcony
        if (tileX >= 1 && tileX <= balconyW && tileY >= 1 && tileY <= balconyH) return 'balcony';

        // Bathroom
        if (tileX >= bathX1 && tileX <= bathX2 && tileY >= bathY1 && tileY <= bathY2) return 'bathroom';

        return 'public';
    };

    const json = convertMapToJSON(
        `Office_Layout_${size}`,
        W,
        H,
        floor,
        deco,
        obj,
        isBlockingObject,
        _isWallTile,
        isInteractiveObject,
        (obj) => isAnimatedTile(obj) !== null
    );

    return {
        width: W,
        height: H,
        floorLayer: floor,
        decorationLayer: deco,
        objectLayer: obj,
        privateZoneLayer: priv,
        deskZones,
        getZone,
        json,
    };
}
