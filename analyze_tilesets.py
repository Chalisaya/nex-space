"""
Analyze existing tileset image dimensions to plan frame extraction.
"""
from PIL import Image
import os

base = os.path.join(
    r'c:\Users\DELL\OneDrive',
    '\u0e40\u0e14\u0e2a\u0e01\u0e4c\u0e17\u0e47\u0e2d\u0e1b',
    'techbiz', 'nex-space-v2', 'client', 'public', 'assets', 'tiles'
)

files = [
    'Office_Terrain_32x32.png',
    'Office_Walls_32x32.png',
    'Office_Furniture_32x32.png',
    'Office_Furniture_32x32_Shadow.png',
    'custom_office_tileset_v2.png',
]

for f in files:
    path = os.path.join(base, f)
    if os.path.exists(path):
        img = Image.open(path)
        w, h = img.size
        cols = w // 32
        rows = h // 32
        print(f"{f}: {w}x{h}px  ({cols} cols x {rows} rows = {cols*rows} frames)")
    else:
        print(f"{f}: NOT FOUND")
