import os
try:
    from PIL import Image, ImageDraw
except ImportError:
    import subprocess
    import sys
    subprocess.check_call([sys.executable, "-m", "pip", "install", "Pillow"])
    from PIL import Image, ImageDraw

PALETTE = {
    'c': (253, 251, 247, 255), # Cream Light
    'C': (234, 224, 213, 255), # Cream Dark
    'w': (200, 159, 124, 255), # Wood Light
    'W': (139,  90,  43, 255), # Wood Dark
    'm': (167, 243, 208, 255), # Mint Light
    'M': ( 52, 211, 153, 255), # Mint Dark
    'b': (186, 230, 253, 255), # Blue Light
    'B': ( 56, 189, 248, 255), # Blue Dark
    'r': (252, 165, 165, 255), # Red Light
    'R': (239,  68,  68, 255), # Red Dark
    's': (226, 232, 240, 255), # Silver Light
    'S': (148, 163, 184, 255), # Silver Dark
    'd': ( 51,  65,  85, 255), # Dark Outline
    'x': ( 15,  23,  42, 255), # Very Dark (Screen)
    'g': ( 34, 197,  94, 255), # Green Light
    '.': (  0,   0,   0,   0)  # Transparent
}

tiles = {}

tiles['carpet'] = [
    "CccCccCccCccCccC",
    "ccCccCccCccCccCc",
    "cCccCccCccCccCcc",
    "CccCccCccCccCccC",
    "ccCccCccCccCccCc",
    "cCccCccCccCccCcc",
    "CccCccCccCccCccC",
    "ccCccCccCccCccCc",
    "cCccCccCccCccCcc",
    "CccCccCccCccCccC",
    "ccCccCccCccCccCc",
    "cCccCccCccCccCcc",
    "CccCccCccCccCccC",
    "ccCccCccCccCccCc",
    "cCccCccCccCccCcc",
    "CccCccCccCccCccC"
]

tiles['wood'] = [
    "WwWwWwWwWwWwWwWw",
    "wwwwwwwwwwwwwwww",
    "WwWwWwWwWwWwWwWw",
    "wwwwwwwwwwwwwwww",
    "WwWwWwWwWwWwWwWw",
    "wwwwwwwwwwwwwwww",
    "WwWwWwWwWwWwWwWw",
    "wwwwwwwwwwwwwwww",
    "WwWwWwWwWwWwWwWw",
    "wwwwwwwwwwwwwwww",
    "WwWwWwWwWwWwWwWw",
    "wwwwwwwwwwwwwwww",
    "WwWwWwWwWwWwWwWw",
    "wwwwwwwwwwwwwwww",
    "WwWwWwWwWwWwWwWw",
    "wwwwwwwwwwwwwwww"
]

tiles['tile'] = [
    "cBcBcBcBcBcBcBcB",
    "BcBcBcBcBcBcBcBc",
    "cBcBcBcBcBcBcBcB",
    "BcBcBcBcBcBcBcBc",
    "cBcBcBcBcBcBcBcB",
    "BcBcBcBcBcBcBcBc",
    "cBcBcBcBcBcBcBcB",
    "BcBcBcBcBcBcBcBc",
    "cBcBcBcBcBcBcBcB",
    "BcBcBcBcBcBcBcBc",
    "cBcBcBcBcBcBcBcB",
    "BcBcBcBcBcBcBcBc",
    "cBcBcBcBcBcBcBcB",
    "BcBcBcBcBcBcBcBc",
    "cBcBcBcBcBcBcBcB",
    "BcBcBcBcBcBcBcBc"
]

tiles['solid_wall'] = [
    "dddddddddddddddd",
    "dCCCCCCCCCCCCCCd",
    "dCCCCCCCCCCCCCCd",
    "dccccccccccccccd",
    "dccccccccccccccd",
    "dccccccccccccccd",
    "dccccccccccccccd",
    "dccccccccccccccd",
    "dccccccccccccccd",
    "dccccccccccccccd",
    "dccccccccccccccd",
    "dccccccccccccccd",
    "dccccccccccccccd",
    "dccccccccccccccd",
    "dddddddddddddddd",
    "dddddddddddddddd"
]

tiles['glass_wall'] = [
    "dddddddddddddddd",
    "dBBBBBBBBBBBBBBd",
    "dBbBBBBBBBBBBBBd",
    "dBBbBBBBBBBBBBBd",
    "dBBB........BBBd",
    "dBBB........BBBd",
    "dBBB........BBBd",
    "dBBB........BBBd",
    "dBBB........BBBd",
    "dBBB........BBBd",
    "dBBB........BBBd",
    "dBBB........BBBd",
    "dBBBBBBBBBBbBBBd",
    "dBBBBBBBBBBBbBBd",
    "dddddddddddddddd",
    "dddddddddddddddd"
]

tiles['door'] = [
    "dddddddddddddddd",
    "dSSSSSSSSSSSSSSd",
    "dSSSSSSSSSSSSSSd",
    "dSSSSddddddSSSSd",
    "dSSSd......dSSSd",
    "dSSSd......dSSSd",
    "dSSSd......dSSSd",
    "dSSSd......dSSSd",
    "dSSSd......dSSSd",
    "dSSSd......dSSSd",
    "dSSSd......dSSSd",
    "dSSSd......dSSSd",
    "dSSSddddddddSSSd",
    "dSSSSSSSSSSSSSSd",
    "dddddddddddddddd",
    "dddddddddddddddd"
]

tiles['desk'] = [
    "................",
    "................",
    ".dddddddddddddd.",
    ".dWWWWWWWWWWWWd.",
    ".dWWWWWWWWWWWWd.",
    ".dWWWWWWWWWWWWd.",
    ".dWddddddddddWd.",
    ".dWdxxxxxxxxdWd.",
    ".dWdxxxxxxxxdWd.",
    ".dWdxxddddxxdWd.",
    ".dWddddddddddWd.",
    ".dWWWWWWWWWWWWd.",
    ".dWWWWddddWWWWd.",
    ".dddd......dddd.",
    "................",
    "................"
]

tiles['chair'] = [
    "................",
    "................",
    "...dddddddddd...",
    "...dMMMMMMMMd...",
    "...dMMMMMMMMd...",
    "...dMMMMMMMMd...",
    "...dddddddddd...",
    "...d..dddd..d...",
    "......dSSd......",
    "......dSSd......",
    ".....ddSSdd.....",
    "....dSdSSdSd....",
    "...dSd.SS.dSd...",
    "..dd...dd...dd..",
    "................",
    "................"
]

tiles['reception_left'] = [
    ".ddddddddddddddd",
    ".dWWWWWWWWWWWWWd",
    ".dWWWWWWWWWWWWWd",
    ".dWWWWWWWWWWWWWd",
    ".dWWWWddddWWWWWd",
    ".dWWWdxxxxdWWWWd",
    ".dWWWdxxxxdWWWWd",
    ".dWWWddddddWWWWd",
    ".dWWWWWWWWWWWWWd",
    ".ddddddddddddddd",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................"
]

tiles['fridge'] = [
    "....dddddddd....",
    "....dssssssd....",
    "....dssssssd....",
    "....dssssssd....",
    "....dssssssd....",
    "....dssssssd....",
    "....dddddddd....",
    "....dssssssd....",
    "....dssddssd....",
    "....dssddssd....",
    "....dssssssd....",
    "....dssssssd....",
    "....dssssssd....",
    "....dddddddd....",
    "................",
    "................"
]

tiles['coffee'] = [
    "................",
    "................",
    ".....dddddd.....",
    ".....dxxxxd.....",
    ".....dxgrxd.....",
    ".....dxxxxd.....",
    ".....dsddsd.....",
    ".....dxxxxd.....",
    ".....dsWWsd.....",
    ".....dssssd.....",
    ".....dddddd.....",
    "................",
    "................",
    "................",
    "................",
    "................"
]

tiles['plant'] = [
    ".......dd.......",
    "......dMMd......",
    ".....dMMMMd.....",
    "....dMMMMMMd....",
    "...dMMMMMMMMd...",
    "...dMMMMMMMMd...",
    "....dMMMMMMd....",
    ".....dMMMMd.....",
    "......dWWd......",
    ".....dwwwwd.....",
    ".....dwwwwd.....",
    ".....dwwwwd.....",
    "......dddd......",
    "................",
    "................",
    "................"
]

tiles['sofa_left'] = [
    "................",
    "...ddddddddddddd",
    "...dMMMMMMMMMMMd",
    "...dMMMMMMMMMMMd",
    "...dMMMMMMMMMMMd",
    "...dMMMMdddddddd",
    "...dMMMMd.......",
    "...dMMMMd.......",
    "...dMMMMd.......",
    "...dMMMMd.......",
    "...dMMMMd.......",
    "...dddddd.......",
    "................",
    "................",
    "................",
    "................"
]

tiles['sofa_right'] = [
    "................",
    "ddddddddddddd...",
    "dMMMMMMMMMMMd...",
    "dMMMMMMMMMMMd...",
    "dMMMMMMMMMMMd...",
    "ddddddddMMMMd...",
    ".......dMMMMd...",
    ".......dMMMMd...",
    ".......dMMMMd...",
    ".......dMMMMd...",
    ".......dMMMMd...",
    ".......dddddd...",
    "................",
    "................",
    "................",
    "................"
]

tiles['phone_booth'] = [
    "..dddddddddddd..",
    "..dRRRRRRRRRRd..",
    "..dRRRRRRRRRRd..",
    "..dRRRRRRRRRRd..",
    "..dRRddddddRRd..",
    "..dRRd....dRRd..",
    "..dRRd.ss.dRRd..",
    "..dRRd.ss.dRRd..",
    "..dRRd....dRRd..",
    "..dRRd....dRRd..",
    "..dRRddddddRRd..",
    "..dRRRRRRRRRRd..",
    "..dRRRRRRRRRRd..",
    "..dddddddddddd..",
    "................",
    "................"
]

tiles['arcade'] = [
    "...dddddddddd...",
    "...dBBBBBBBBd...",
    "...dBddddddBd...",
    "...dBdxxxxxdB...",
    "...dBdxxgxxdB...",
    "...dBdxxxxxdB...",
    "...dBddddddBd...",
    "...dBBdRRdBBd...",
    "...dBBddddBBd...",
    "...dBBBBBBBBd...",
    "...dBBBBBBBBd...",
    "...dBBBBBBBBd...",
    "...dddddddddd...",
    "................",
    "................",
    "................"
]

layout = [
    ['carpet', 'wood', 'tile', None, None],
    ['solid_wall', 'glass_wall', 'door', None, None],
    ['desk', 'chair', 'reception_left', None, None],
    ['fridge', 'coffee', 'plant', None, None],
    ['sofa_left', 'sofa_right', 'phone_booth', 'arcade', None]
]

TILE_SIZE = 16
SCALE = 2
FINAL_TILE_SIZE = TILE_SIZE * SCALE

img_size = 512
img = Image.new('RGBA', (img_size, img_size), (0,0,0,0))
draw = ImageDraw.Draw(img)

for row_idx, row in enumerate(layout):
    for col_idx, tile_name in enumerate(row):
        if not tile_name:
            continue
        
        tile_data = tiles.get(tile_name)
        if not tile_data:
            continue
            
        start_x = col_idx * FINAL_TILE_SIZE
        start_y = row_idx * FINAL_TILE_SIZE
        
        for y, row_str in enumerate(tile_data):
            for x, char in enumerate(row_str):
                color = PALETTE.get(char, (0,0,0,0))
                px_start_x = start_x + (x * SCALE)
                px_start_y = start_y + (y * SCALE)
                draw.rectangle([px_start_x, px_start_y, px_start_x + SCALE - 1, px_start_y + SCALE - 1], fill=color)

output_path = 'c:/Users/DELL/OneDrive/เดสก์ท็อป/techbiz/nex-space-v2/client/public/assets/tiles/custom_office_tileset.png'
os.makedirs(os.path.dirname(output_path), exist_ok=True)
img.save(output_path)
print(f"Saved custom tileset to {output_path}")
