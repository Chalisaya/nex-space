const fs = require('fs');
const path = require('path');

const ASSETS_DIR = path.join(__dirname, 'client', 'public', 'assets');
const TILES_DIR = path.join(ASSETS_DIR, 'tiles');
const CHARACTERS_DIR = path.join(ASSETS_DIR, 'characters');

// Create directories if they don't exist
[ASSETS_DIR, TILES_DIR, CHARACTERS_DIR].forEach(dir => {
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
});

// Helper to generate SVG wrapper
const wrapSVG = (width, height, content) => `
<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <style>
      .outline { stroke: #000; stroke-width: 1; }
    </style>
  </defs>
  ${content}
</svg>`;

// --- TILESET GENERATION ---
const generateTileset = () => {
    // 4 columns, 4 rows = 128x128
    const content = `
        <!-- ROW 0: Floors -->
        <!-- 0,0: Carpet -->
        <rect x="0" y="0" width="32" height="32" fill="#78909c" />
        <rect x="2" y="2" width="28" height="28" fill="#546e7a" />
        
        <!-- 32,0: Wood -->
        <rect x="32" y="0" width="32" height="32" fill="#8d6e63" />
        <line x1="42" y1="0" x2="42" y2="32" stroke="#5d4037" />
        <line x1="52" y1="0" x2="52" y2="32" stroke="#5d4037" />
        
        <!-- 64,0: Tile -->
        <rect x="64" y="0" width="32" height="32" fill="#eceff1" />
        <line x1="64" y1="16" x2="96" y2="16" stroke="#b0bec5" />
        <line x1="80" y1="0" x2="80" y2="32" stroke="#b0bec5" />
        
        <!-- 96,0: Grass/Outdoor -->
        <rect x="96" y="0" width="32" height="32" fill="#81c784" />

        <!-- ROW 1: Walls and Doors -->
        <!-- 0,32: Solid Wall -->
        <rect x="0" y="32" width="32" height="32" fill="#37474f" />
        <rect x="4" y="36" width="24" height="24" fill="#263238" />
        
        <!-- 32,32: Glass Wall -->
        <rect x="32" y="32" width="32" height="32" fill="#e0f7fa" opacity="0.7" />
        <line x1="32" y1="32" x2="64" y2="64" stroke="#ffffff" stroke-width="2" />
        <rect x="32" y="32" width="32" height="32" fill="none" stroke="#00acc1" stroke-width="2" />

        <!-- 64,32: Door Closed -->
        <rect x="64" y="32" width="32" height="32" fill="#8d6e63" />
        <circle cx="88" cy="48" r="3" fill="#ffca28" />

        <!-- 96,32: Door Open -->
        <rect x="96" y="32" width="10" height="32" fill="#8d6e63" />
        <rect x="106" y="32" width="22" height="32" fill="#cfd8dc" opacity="0.3" />

        <!-- ROW 2: Furniture -->
        <!-- 0,64: Desk Left -->
        <rect x="0" y="64" width="32" height="32" fill="#ffcc80" />
        <rect x="4" y="70" width="12" height="20" fill="#424242" /> <!-- Laptop -->
        
        <!-- 32,64: Desk Right -->
        <rect x="32" y="64" width="32" height="32" fill="#ffcc80" />
        <circle cx="56" cy="74" r="5" fill="#cfd8dc" /> <!-- Coffee mug -->
        
        <!-- 64,64: Meeting Table Center -->
        <rect x="64" y="70" width="32" height="20" rx="4" fill="#9e9e9e" />
        
        <!-- 96,64: Sofa -->
        <rect x="96" y="68" width="32" height="24" rx="5" fill="#f48fb1" />
        <rect x="100" y="72" width="10" height="16" rx="2" fill="#ec407a" />
        <rect x="114" y="72" width="10" height="16" rx="2" fill="#ec407a" />

        <!-- ROW 3: Objects -->
        <!-- 0,96: Potted Plant -->
        <circle cx="16" cy="112" r="10" fill="#388e3c" />
        <circle cx="16" cy="112" r="5" fill="#1b5e20" />
        <rect x="12" y="118" width="8" height="10" fill="#795548" />

        <!-- 32,96: Fridge -->
        <rect x="36" y="96" width="24" height="32" rx="2" fill="#eeeeee" />
        <line x1="56" y1="102" x2="56" y2="114" stroke="#bdbdbd" stroke-width="2" />
        
        <!-- 64,96: Coffee Machine -->
        <rect x="68" y="100" width="24" height="24" rx="2" fill="#212121" />
        <circle cx="80" cy="114" r="6" fill="#e0e0e0" />
        <rect x="74" y="100" width="12" height="6" fill="#616161" />

        <!-- 96,96: Floor Marker / Private Zone base -->
        <rect x="96" y="96" width="32" height="32" fill="#fff9c4" opacity="0.3" stroke="#fbc02d" stroke-dasharray="4" />
    `;
    fs.writeFileSync(path.join(TILES_DIR, 'tileset.svg'), wrapSVG(128, 128, content));
};

// --- CHARACTERS GENERATION ---
const generateCharacter = (name, primaryColor, hairColor, skinColor) => {
    // 3 cols (frames: stand, walk1, walk2) x 4 rows (down, left, right, up)
    // Size: 96 x 128
    let content = '';

    const drawFrame = (ox, oy, dir, frameNum) => {
        let frameSVG = '';
        
        // Base sizes
        const bodyW = 16, bodyH = 14;
        const headW = 14, headH = 14;
        
        // Bobbing for walking
        const isWalking = frameNum !== 0;
        const bob = isWalking ? -1 : 0;
        const cx = 16; 
        const cy = 20 + bob;

        // Draw body
        frameSVG += `<rect x="${cx - bodyW/2}" y="${cy}" width="${bodyW}" height="${bodyH}" rx="3" fill="${primaryColor}" />`;
        
        // Draw head
        frameSVG += `<rect x="${cx - headW/2}" y="${cy - headH + 2}" width="${headW}" height="${headH}" rx="5" fill="${skinColor}" />`;
        
        // Draw hair
        if (dir === 'down' || dir === 'left' || dir === 'right') {
             frameSVG += `<rect x="${cx - headW/2 - 1}" y="${cy - headH}" width="${headW + 2}" height="6" rx="2" fill="${hairColor}" />`;
        } else {
             // Up: show full hair
             frameSVG += `<rect x="${cx - headW/2 - 1}" y="${cy - headH}" width="${headW + 2}" height="${headH}" rx="4" fill="${hairColor}" />`;
        }

        // Draw eyes
        if (dir === 'down') {
            frameSVG += `<circle cx="${cx - 3}" cy="${cy - 6}" r="1.5" fill="#000" />`;
            frameSVG += `<circle cx="${cx + 3}" cy="${cy - 6}" r="1.5" fill="#000" />`;
        } else if (dir === 'left') {
            frameSVG += `<circle cx="${cx - 4}" cy="${cy - 6}" r="1.5" fill="#000" />`;
        } else if (dir === 'right') {
            frameSVG += `<circle cx="${cx + 4}" cy="${cy - 6}" r="1.5" fill="#000" />`;
        }

        // Legs (animation)
        let legLY = cy + bodyH;
        let legRY = cy + bodyH;
        
        if (frameNum === 1) legLY -= 2; // Walk 1: Left leg up
        if (frameNum === 2) legRY -= 2; // Walk 2: Right leg up

        if (dir === 'left') {
            // side profile
            frameSVG += `<rect x="${cx - 2}" y="${frameNum === 1 || frameNum === 2 ? legLY - 2 : legLY}" width="4" height="6" fill="#37474f" />`;
        } else if (dir === 'right') {
            frameSVG += `<rect x="${cx - 2}" y="${frameNum === 1 || frameNum === 2 ? legLY - 2 : legLY}" width="4" height="6" fill="#37474f" />`;
        } else {
            frameSVG += `<rect x="${cx - 6}" y="${legLY}" width="4" height="6" fill="#37474f" />`;
            frameSVG += `<rect x="${cx + 2}" y="${legRY}" width="4" height="6" fill="#37474f" />`;
        }

        return `<g transform="translate(${ox}, ${oy})">${frameSVG}</g>`;
    };

    const directions = ['down', 'left', 'right', 'up'];
    directions.forEach((dir, row) => {
        for (let col = 0; col < 3; col++) {
            content += drawFrame(col * 32, row * 32, dir, col);
        }
    });

    fs.writeFileSync(path.join(CHARACTERS_DIR, `${name}.svg`), wrapSVG(96, 128, content));
};

generateTileset();
generateCharacter('char_1', '#1976d2', '#212121', '#ffcc80'); // Blue shirt, black hair
generateCharacter('char_2', '#d32f2f', '#795548', '#ffb74d'); // Red shirt, brown hair
generateCharacter('char_3', '#388e3c', '#ffeb3b', '#8d6e63'); // Green shirt, blonde hair

console.log('Assets generated successfully!');
