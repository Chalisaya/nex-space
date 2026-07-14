"""
Generate a simple colored tileset for the 2F office floor plan.
Each tile is 32x32 pixels, arranged in a 16x2 grid (512x64).
"""
import os
from PIL import Image, ImageDraw

T = 32  # tile size
COLS, ROWS = 16, 2

img = Image.new('RGBA', (COLS * T, ROWS * T), (0, 0, 0, 0))
draw = ImageDraw.Draw(img)

# (base_color_rgb, detail_type)
tile_defs = [
    ((222, 209, 193), 'carpet'),       # 0  - Office carpet
    ((167, 130, 86),  'wood'),         # 1  - Wood deck (balcony)
    ((180, 215, 230), 'tile'),         # 2  - Bathroom tile
    ((55, 55, 60),    'wall'),         # 3  - Wall
    ((130, 175, 205), 'glass'),        # 4  - Glass wall
    ((120, 80, 40),   'desk'),         # 5  - Desk
    ((70, 70, 80),    'chair'),        # 6  - Chair
    ((100, 65, 30),   'table'),        # 7  - Meeting table
    ((150, 120, 80),  'counter'),      # 8  - Counter bar
    ((50, 130, 50),   'plant'),        # 9  - Plant
    ((155, 155, 160), 'stairs'),       # 10 - Stairs
    ((100, 60, 180),  'portal'),       # 11 - Portal (teleport)
    ((230, 230, 235), 'toilet'),       # 12 - Toilet
    ((195, 205, 215), 'sink'),         # 13 - Sink
    ((100, 100, 105), 'printer'),      # 14 - Printer
    ((140, 90, 50),   'sofa'),         # 15 - Sofa
    ((175, 145, 105), 'roundtable'),   # 16 - Round table
    ((80, 80, 90),    'railing'),      # 17 - Railing
    ((30, 30, 35),    'void'),         # 18 - Void (impassable)
    ((35, 40, 55),    'monitor'),      # 19 - Monitor
]

for i, (color, detail) in enumerate(tile_defs):
    col = i % COLS
    row = i // COLS
    x0 = col * T
    y0 = row * T
    r, g, b = color

    # Fill base color
    draw.rectangle([x0, y0, x0 + T - 1, y0 + T - 1], fill=(r, g, b, 255))

    # Grid outline for visibility
    draw.rectangle([x0, y0, x0 + T - 1, y0 + T - 1], outline=(40, 40, 45, 80))

    # --- Tile-specific details ---
    if detail == 'carpet':
        for py in range(2, T, 4):
            for px in range(2, T, 4):
                if (px + py) % 8 < 4:
                    draw.point((x0 + px, y0 + py), fill=(210, 197, 181, 255))

    elif detail == 'wood':
        for py in range(0, T, 5):
            draw.line([(x0, y0 + py), (x0 + T - 1, y0 + py)], fill=(147, 110, 66, 255))

    elif detail == 'tile':
        for py in range(0, T, 8):
            draw.line([(x0, y0 + py), (x0 + T - 1, y0 + py)], fill=(160, 195, 210, 255))
        for px in range(0, T, 8):
            draw.line([(x0 + px, y0), (x0 + px, y0 + T - 1)], fill=(160, 195, 210, 255))

    elif detail == 'wall':
        draw.rectangle([x0 + 1, y0 + 1, x0 + T - 2, y0 + T - 2], fill=(50, 50, 55, 255))

    elif detail == 'glass':
        draw.rectangle([x0 + 3, y0 + 3, x0 + T - 4, y0 + T - 4], fill=(155, 195, 220, 180))
        draw.line([(x0 + 6, y0 + 6), (x0 + T - 7, y0 + T - 7)], fill=(195, 225, 240, 140), width=1)
        draw.line([(x0 + 10, y0 + 6), (x0 + T - 3, y0 + T - 7)], fill=(195, 225, 240, 100), width=1)

    elif detail == 'desk':
        draw.rectangle([x0 + 2, y0 + 5, x0 + 30, y0 + 22], fill=(110, 70, 35, 255))
        draw.rectangle([x0 + 2, y0 + 5, x0 + 30, y0 + 22], outline=(80, 50, 20, 255))
        # monitor
        draw.rectangle([x0 + 10, y0 + 7, x0 + 22, y0 + 15], fill=(40, 45, 55, 255))
        draw.rectangle([x0 + 11, y0 + 8, x0 + 21, y0 + 14], fill=(70, 130, 200, 255))

    elif detail == 'chair':
        draw.ellipse([x0 + 7, y0 + 7, x0 + 25, y0 + 25], fill=(60, 60, 70, 255))
        draw.ellipse([x0 + 10, y0 + 10, x0 + 22, y0 + 22], fill=(75, 75, 85, 255))

    elif detail == 'table':
        draw.rectangle([x0 + 2, y0 + 5, x0 + 30, y0 + 27], fill=(90, 55, 20, 255))
        draw.rectangle([x0 + 2, y0 + 5, x0 + 30, y0 + 27], outline=(70, 40, 15, 255))

    elif detail == 'counter':
        draw.rectangle([x0 + 1, y0 + 8, x0 + 31, y0 + 24], fill=(140, 110, 70, 255))
        draw.rectangle([x0 + 1, y0 + 8, x0 + 31, y0 + 24], outline=(110, 85, 50, 255))

    elif detail == 'plant':
        draw.ellipse([x0 + 7, y0 + 2, x0 + 25, y0 + 18], fill=(40, 120, 40, 255))
        draw.ellipse([x0 + 4, y0 + 5, x0 + 15, y0 + 15], fill=(55, 140, 50, 255))
        draw.rectangle([x0 + 12, y0 + 18, x0 + 20, y0 + 29], fill=(90, 65, 28, 255))

    elif detail == 'stairs':
        for py in range(3, T, 5):
            shade = 145 + (py % 10)
            draw.line([(x0 + 3, y0 + py), (x0 + T - 4, y0 + py)], fill=(shade, shade, shade + 5, 255), width=2)

    elif detail == 'portal':
        draw.ellipse([x0 + 3, y0 + 3, x0 + 29, y0 + 29], fill=(120, 70, 210, 255))
        draw.ellipse([x0 + 8, y0 + 8, x0 + 24, y0 + 24], fill=(80, 40, 170, 255))
        draw.ellipse([x0 + 12, y0 + 12, x0 + 20, y0 + 20], fill=(140, 100, 230, 255))

    elif detail == 'toilet':
        draw.rounded_rectangle([x0 + 6, y0 + 4, x0 + 26, y0 + 28], radius=6, fill=(220, 220, 225, 255))
        draw.ellipse([x0 + 10, y0 + 8, x0 + 22, y0 + 20], fill=(200, 200, 210, 255))

    elif detail == 'sink':
        draw.rectangle([x0 + 5, y0 + 6, x0 + 27, y0 + 26], fill=(185, 195, 210, 255))
        draw.ellipse([x0 + 9, y0 + 10, x0 + 23, y0 + 22], fill=(155, 175, 195, 255))
        draw.rectangle([x0 + 14, y0 + 3, x0 + 18, y0 + 8], fill=(170, 175, 180, 255))

    elif detail == 'printer':
        draw.rectangle([x0 + 4, y0 + 6, x0 + 28, y0 + 26], fill=(90, 90, 95, 255))
        draw.rectangle([x0 + 6, y0 + 8, x0 + 26, y0 + 16], fill=(200, 200, 200, 255))
        draw.rectangle([x0 + 8, y0 + 20, x0 + 24, y0 + 24], fill=(70, 70, 75, 255))

    elif detail == 'sofa':
        draw.rounded_rectangle([x0 + 2, y0 + 6, x0 + 30, y0 + 26], radius=5, fill=(130, 80, 40, 255))
        draw.rounded_rectangle([x0 + 5, y0 + 9, x0 + 27, y0 + 23], radius=3, fill=(160, 110, 60, 255))

    elif detail == 'roundtable':
        draw.ellipse([x0 + 4, y0 + 4, x0 + 28, y0 + 28], fill=(165, 135, 95, 255))
        draw.ellipse([x0 + 4, y0 + 4, x0 + 28, y0 + 28], outline=(135, 105, 65, 255))

    elif detail == 'railing':
        for px in range(3, T, 7):
            draw.line([(x0 + px, y0 + 2), (x0 + px, y0 + T - 3)], fill=(65, 65, 75, 255), width=2)
        draw.line([(x0 + 1, y0 + T // 2), (x0 + T - 2, y0 + T // 2)], fill=(70, 70, 80, 255), width=2)

    elif detail == 'void':
        # Dark crosshatch
        for py in range(0, T, 4):
            for px in range(0, T, 4):
                if (px + py) % 8 < 4:
                    draw.point((x0 + px, y0 + py), fill=(25, 25, 28, 255))

    elif detail == 'monitor':
        draw.rectangle([x0 + 4, y0 + 4, x0 + 28, y0 + 22], fill=(30, 35, 45, 255))
        draw.rectangle([x0 + 6, y0 + 6, x0 + 26, y0 + 20], fill=(60, 120, 200, 255))
        draw.rectangle([x0 + 12, y0 + 22, x0 + 20, y0 + 28], fill=(40, 40, 50, 255))

output = os.path.join(
    r'c:\Users\DELL\OneDrive',
    '\u0e40\u0e14\u0e2a\u0e01\u0e4c\u0e17\u0e47\u0e2d\u0e1b',
    'techbiz', 'nex-space-v2', 'client', 'public', 'assets', 'tiles',
    'office_floor2.png'
)
os.makedirs(os.path.dirname(output), exist_ok=True)
img.save(output)
print("Tileset saved successfully")
