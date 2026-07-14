"""
Preview specific frames from Office_Furniture_32x32.png to identify useful sprites.
Creates a labeled preview image.
"""
from PIL import Image, ImageDraw, ImageFont
import os

base = os.path.join(
    r'c:\Users\DELL\OneDrive',
    '\u0e40\u0e14\u0e2a\u0e01\u0e4c\u0e17\u0e47\u0e2d\u0e1b',
    'techbiz', 'nex-space-v2', 'client', 'public', 'assets', 'tiles'
)

src = Image.open(os.path.join(base, 'Office_Furniture_32x32_Shadow.png')).convert('RGBA')
COLS = 20
ROWS = 16
T = 32

# Create preview: show each frame enlarged 3x with frame number
SCALE = 3
preview_cols = 20
preview_rows = 16
pw = preview_cols * T * SCALE + preview_cols * 2
ph = preview_rows * T * SCALE + preview_rows * 2

preview = Image.new('RGBA', (pw, ph), (40, 40, 45, 255))
draw = ImageDraw.Draw(preview)

for row in range(ROWS):
    for col in range(COLS):
        frame_idx = row * COLS + col
        tile = src.crop((col * T, row * T, (col+1) * T, (row+1) * T))
        tile_big = tile.resize((T * SCALE, T * SCALE), Image.NEAREST)
        
        px = col * (T * SCALE + 2)
        py = row * (T * SCALE + 2)
        
        preview.paste(tile_big, (px, py), tile_big)
        # Draw frame number
        draw.text((px + 2, py + 2), str(frame_idx), fill=(255, 255, 0, 200))

outpath = os.path.join(base, 'furniture_preview.png')
preview.save(outpath)
print("Furniture preview saved!")
print(f"Total frames: {COLS * ROWS}")
