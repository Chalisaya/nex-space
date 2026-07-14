"""
Phase 2: Gather Town-style tileset with DROP SHADOWS + improved depth.
Generates gather_office_tileset.png (16×4 = 64 tile slots, 32px each)
"""
from PIL import Image, ImageDraw, ImageFilter
import os

T = 32
base = os.path.join(
    r'c:\Users\DELL\OneDrive',
    '\u0e40\u0e14\u0e2a\u0e01\u0e4c\u0e17\u0e47\u0e2d\u0e1b',
    'techbiz', 'nex-space-v2', 'client', 'public', 'assets', 'tiles'
)

custom = Image.open(os.path.join(base, 'custom_office_tileset_v2.png')).convert('RGBA')

def custom_crop(x, y, w, h):
    return custom.crop((x, y, x+w, y+h)).resize((T, T), Image.NEAREST)

# ===========================================================================
# SHADOW HELPER — adds drop shadow underneath a sprite
# ===========================================================================
def add_shadow(sprite, offset_x=1, offset_y=2, blur=1, opacity=60):
    """Add a drop shadow to a sprite, returns new image with shadow."""
    result = Image.new('RGBA', (T, T), (0, 0, 0, 0))
    # Create shadow mask from sprite alpha
    shadow = Image.new('RGBA', (T, T), (0, 0, 0, 0))
    alpha = sprite.getchannel('A')
    shadow_color = Image.new('RGBA', (T, T), (0, 0, 0, opacity))
    shadow.paste(shadow_color, mask=alpha)
    # Offset the shadow
    shadow_shifted = Image.new('RGBA', (T, T), (0, 0, 0, 0))
    shadow_shifted.paste(shadow, (offset_x, offset_y))
    # Slight blur for softness
    if blur > 0:
        shadow_shifted = shadow_shifted.filter(ImageFilter.GaussianBlur(blur))
    # Composite: shadow first, then sprite on top
    result = Image.alpha_composite(result, shadow_shifted)
    result = Image.alpha_composite(result, sprite)
    return result

# ===========================================================================
# TILE DRAWING FUNCTIONS
# ===========================================================================

def make_carpet():
    tile = Image.new('RGBA', (T, T), (220, 210, 195, 255))
    d = ImageDraw.Draw(tile)
    # Woven texture pattern
    for py in range(0, T, 2):
        for px in range(0, T, 2):
            offset = ((px // 2) + (py // 2)) % 3
            dr = offset * 4 - 4
            d.point((px, py), fill=(220+dr, 210+dr, 195+dr, 255))
    # Subtle grid lines (Gather Town carpet tile feel)
    d.line([(0, 0), (T-1, 0)], fill=(210, 200, 185, 80))
    d.line([(0, 0), (0, T-1)], fill=(210, 200, 185, 80))
    return tile

def make_carpet_alt():
    tile = Image.new('RGBA', (T, T), (205, 195, 178, 255))
    d = ImageDraw.Draw(tile)
    for py in range(0, T, 2):
        for px in range(0, T, 2):
            offset = ((px // 2) + (py // 2 + 1)) % 3
            dr = offset * 3 - 3
            d.point((px, py), fill=(205+dr, 195+dr, 178+dr, 255))
    d.line([(0, 0), (T-1, 0)], fill=(195, 185, 168, 80))
    d.line([(0, 0), (0, T-1)], fill=(195, 185, 168, 80))
    return tile

def make_wood():
    tile = Image.new('RGBA', (T, T), (185, 155, 110, 255))
    d = ImageDraw.Draw(tile)
    # Wood planks with grain
    for py in range(0, T, 8):
        plank_shade = ((py // 8) % 2) * 8 - 4
        d.rectangle([0, py, T-1, py+7], fill=(185+plank_shade, 155+plank_shade, 110+plank_shade, 255))
        # Grain lines
        for gy in range(py+2, min(py+7, T), 3):
            d.line([(0, gy), (T-1, gy)], fill=(175+plank_shade, 145+plank_shade, 100+plank_shade, 100))
        # Plank gap
        d.line([(0, py), (T-1, py)], fill=(155, 125, 80, 180))
    return tile

def make_bath_tile():
    tile = Image.new('RGBA', (T, T), (210, 225, 235, 255))
    d = ImageDraw.Draw(tile)
    # Grid pattern
    for py in range(0, T, 16):
        d.line([(0, py), (T-1, py)], fill=(190, 205, 218, 255))
    for px in range(0, T, 16):
        d.line([(px, 0), (px, T-1)], fill=(190, 205, 218, 255))
    # Subtle shine
    d.rectangle([2, 2, 14, 14], fill=(215, 230, 240, 255))
    return tile

def make_wall():
    """Improved wall with 3D extrusion: top highlight, face, bottom shadow."""
    tile = Image.new('RGBA', (T, T), (0, 0, 0, 0))
    d = ImageDraw.Draw(tile)
    # Top highlight
    d.rectangle([0, 0, T-1, 3], fill=(165, 170, 180, 255))
    # Top face (lighter)
    d.rectangle([0, 4, T-1, 12], fill=(140, 145, 155, 255))
    # Front face (darker, gives depth)
    d.rectangle([0, 13, T-1, T-1], fill=(95, 98, 108, 255))
    # Edge lines
    d.line([(0, 3), (T-1, 3)], fill=(150, 155, 165, 255))
    d.line([(0, 12), (T-1, 12)], fill=(75, 78, 85, 255))
    # Subtle brick pattern on front face
    for bx in range(0, T, 16):
        d.line([(bx, 13), (bx, T-1)], fill=(85, 88, 98, 200))
    d.line([(8, 20), (8, 20)], fill=(85, 88, 98, 200))  # offset brick
    return tile

def make_glass():
    """Glass wall with reflection streak and transparency."""
    tile = Image.new('RGBA', (T, T), (0, 0, 0, 0))
    d = ImageDraw.Draw(tile)
    # Frame top/bottom
    d.rectangle([0, 0, T-1, 4], fill=(120, 130, 145, 255))
    d.rectangle([0, T-4, T-1, T-1], fill=(120, 130, 145, 255))
    # Glass pane
    d.rectangle([0, 5, T-1, T-5], fill=(175, 210, 235, 160))
    # Reflection streaks
    d.line([(6, 8), (14, 20)], fill=(220, 240, 255, 100), width=2)
    d.line([(10, 8), (18, 20)], fill=(220, 240, 255, 60))
    # Frame sides (thin)
    d.line([(0, 0), (0, T-1)], fill=(110, 120, 135, 255))
    d.line([(T-1, 0), (T-1, T-1)], fill=(110, 120, 135, 255))
    return tile

def make_counter():
    tile = Image.new('RGBA', (T, T), (0, 0, 0, 0))
    d = ImageDraw.Draw(tile)
    # Counter top surface
    d.rectangle([0, 4, T-1, 12], fill=(195, 160, 110, 255))
    d.line([(0, 4), (T-1, 4)], fill=(210, 175, 125, 255))  # top highlight
    # Front panel
    d.rectangle([0, 13, T-1, T-1], fill=(160, 125, 80, 255))
    d.line([(0, T-1), (T-1, T-1)], fill=(135, 100, 55, 255))
    # Drawer handles
    d.rectangle([6, 18, 10, 20], fill=(180, 145, 100, 255))
    d.rectangle([22, 18, 26, 20], fill=(180, 145, 100, 255))
    return tile

def make_railing():
    tile = Image.new('RGBA', (T, T), (0, 0, 0, 0))
    d = ImageDraw.Draw(tile)
    # Horizontal bar
    d.rectangle([0, T//2-2, T-1, T//2+2], fill=(160, 165, 175, 255))
    d.line([(0, T//2-2), (T-1, T//2-2)], fill=(180, 185, 195, 255))  # top highlight
    # Vertical posts
    for px in range(4, T, 8):
        d.rectangle([px, 4, px+2, T-5], fill=(150, 155, 165, 255))
        d.line([(px, 4), (px+2, 4)], fill=(175, 180, 190, 255))  # post top
    return tile

# ===========================================================================
# FURNITURE — all with drop shadows
# ===========================================================================

def make_desk():
    s = Image.new('RGBA', (T, T), (0, 0, 0, 0))
    d = ImageDraw.Draw(s)
    d.rectangle([2, 4, 30, 28], fill=(165, 125, 80, 255))
    d.rectangle([2, 4, 30, 28], outline=(135, 95, 55, 255))
    d.rectangle([4, 6, 13, 10], fill=(150, 110, 65, 255))    # drawer L
    d.rectangle([19, 6, 28, 10], fill=(150, 110, 65, 255))   # drawer R
    # Monitor on desk
    d.rectangle([8, 13, 24, 22], fill=(40, 45, 55, 255))
    d.rectangle([9, 14, 23, 21], fill=(85, 155, 220, 255))   # screen
    d.rectangle([14, 22, 18, 25], fill=(50, 55, 65, 255))    # stand
    # Keyboard
    d.rectangle([10, 25, 22, 27], fill=(90, 92, 100, 255))
    return add_shadow(s)

def make_chair():
    s = Image.new('RGBA', (T, T), (0, 0, 0, 0))
    d = ImageDraw.Draw(s)
    # Star base wheels
    for pos in [(8, 25), (24, 25), (16, 28), (5, 19), (27, 19)]:
        d.ellipse([pos[0]-2, pos[1]-2, pos[0]+2, pos[1]+2], fill=(55, 55, 60, 255))
    # Column
    d.rectangle([14, 15, 18, 25], fill=(65, 65, 70, 255))
    # Seat
    d.ellipse([6, 6, 26, 22], fill=(80, 85, 100, 255))
    d.ellipse([7, 7, 25, 21], fill=(95, 100, 118, 255))
    # Backrest
    d.rounded_rectangle([8, 3, 24, 9], radius=2, fill=(75, 80, 95, 255))
    d.rounded_rectangle([8, 3, 24, 9], radius=2, outline=(60, 65, 78, 255))
    return add_shadow(s, opacity=40)

def make_meeting_table():
    s = Image.new('RGBA', (T, T), (0, 0, 0, 0))
    d = ImageDraw.Draw(s)
    d.rounded_rectangle([2, 4, 30, 28], radius=3, fill=(150, 110, 60, 255))
    d.rounded_rectangle([2, 4, 30, 28], radius=3, outline=(120, 80, 40, 255))
    for gy in range(7, 27, 4):
        d.line([(4, gy), (28, gy)], fill=(140, 100, 50, 180))
    # Center line decoration
    d.line([(16, 6), (16, 26)], fill=(135, 95, 45, 100))
    return add_shadow(s)

def make_plant():
    s = Image.new('RGBA', (T, T), (0, 0, 0, 0))
    d = ImageDraw.Draw(s)
    # Pot
    d.ellipse([10, 21, 22, 30], fill=(180, 115, 65, 255))
    d.ellipse([10, 21, 22, 30], outline=(150, 90, 45, 255))
    d.ellipse([10, 19, 22, 23], fill=(190, 125, 75, 255))  # pot rim
    # Foliage (overlapping green circles)
    d.ellipse([4, 1, 18, 16], fill=(60, 145, 60, 255))
    d.ellipse([14, 3, 28, 18], fill=(50, 135, 50, 255))
    d.ellipse([7, 7, 25, 22], fill=(70, 160, 65, 255))
    d.ellipse([9, 0, 23, 12], fill=(55, 150, 55, 255))
    # Highlight dots (leaf shine)
    d.ellipse([11, 5, 13, 7], fill=(90, 180, 85, 255))
    d.ellipse([18, 9, 20, 11], fill=(85, 175, 80, 255))
    return add_shadow(s, opacity=35)

def make_toilet():
    s = Image.new('RGBA', (T, T), (210, 225, 235, 255))
    d = ImageDraw.Draw(s)
    d.rounded_rectangle([7, 6, 25, 28], radius=5, fill=(242, 242, 248, 255))
    d.rounded_rectangle([7, 6, 25, 28], radius=5, outline=(215, 215, 225, 255))
    d.ellipse([10, 11, 22, 23], fill=(228, 230, 238, 255))
    d.rectangle([12, 4, 20, 9], fill=(225, 228, 235, 255))
    d.rectangle([14, 5, 18, 7], fill=(200, 205, 215, 255))  # handle
    return s  # no shadow on bathroom items (they're on the floor)

def make_sink():
    s = Image.new('RGBA', (T, T), (210, 225, 235, 255))
    d = ImageDraw.Draw(s)
    d.rounded_rectangle([5, 8, 27, 27], radius=4, fill=(235, 238, 248, 255))
    d.rounded_rectangle([5, 8, 27, 27], radius=4, outline=(205, 210, 220, 255))
    d.ellipse([9, 12, 23, 23], fill=(195, 210, 228, 255))  # basin
    d.rectangle([14, 3, 18, 10], fill=(185, 190, 200, 255))
    d.ellipse([13, 2, 19, 5], fill=(195, 200, 210, 255))
    # Water drop
    d.ellipse([15, 19, 17, 21], fill=(150, 195, 235, 200))
    return s

def make_printer():
    s = Image.new('RGBA', (T, T), (0, 0, 0, 0))
    d = ImageDraw.Draw(s)
    d.rounded_rectangle([3, 5, 29, 28], radius=2, fill=(115, 120, 128, 255))
    d.rounded_rectangle([3, 5, 29, 28], radius=2, outline=(88, 93, 100, 255))
    d.rectangle([7, 8, 25, 16], fill=(238, 238, 242, 255))
    d.rectangle([9, 10, 23, 14], fill=(218, 218, 225, 255))
    # Buttons + LED
    d.rectangle([7, 21, 11, 25], fill=(75, 185, 75, 255))
    d.ellipse([24, 22, 27, 25], fill=(255, 80, 80, 255))
    return add_shadow(s)

def make_sofa():
    s = Image.new('RGBA', (T, T), (0, 0, 0, 0))
    d = ImageDraw.Draw(s)
    # Frame
    d.rounded_rectangle([1, 5, 31, 28], radius=4, fill=(170, 140, 105, 255))
    d.rounded_rectangle([1, 5, 31, 28], radius=4, outline=(140, 110, 75, 255))
    # Cushions
    d.rounded_rectangle([4, 9, 15, 25], radius=3, fill=(190, 162, 128, 255))
    d.rounded_rectangle([17, 9, 28, 25], radius=3, fill=(190, 162, 128, 255))
    # Armrests
    d.rounded_rectangle([1, 5, 4, 28], radius=2, fill=(155, 125, 88, 255))
    d.rounded_rectangle([28, 5, 31, 28], radius=2, fill=(155, 125, 88, 255))
    return add_shadow(s)

def make_round_table():
    s = Image.new('RGBA', (T, T), (0, 0, 0, 0))
    d = ImageDraw.Draw(s)
    d.ellipse([3, 3, 29, 27], fill=(190, 158, 118, 255))
    d.ellipse([3, 3, 29, 27], outline=(160, 128, 88, 255))
    d.ellipse([10, 9, 22, 19], fill=(200, 168, 128, 60))  # shine
    return add_shadow(s)

def make_monitor():
    s = Image.new('RGBA', (T, T), (0, 0, 0, 0))
    d = ImageDraw.Draw(s)
    d.rectangle([4, 5, 28, 21], fill=(35, 40, 50, 255))
    d.rectangle([5, 6, 27, 20], fill=(75, 140, 210, 255))
    # Screen content
    d.rectangle([7, 8, 15, 10], fill=(100, 165, 235, 255))
    d.rectangle([7, 12, 25, 13], fill=(90, 155, 225, 255))
    d.rectangle([7, 15, 20, 16], fill=(90, 155, 225, 255))
    d.rectangle([13, 21, 19, 25], fill=(45, 50, 60, 255))  # stand
    d.rectangle([8, 25, 24, 27], fill=(50, 55, 65, 255))   # base
    return add_shadow(s)

def make_bookshelf():
    s = Image.new('RGBA', (T, T), (0, 0, 0, 0))
    d = ImageDraw.Draw(s)
    d.rectangle([2, 2, 30, 30], fill=(135, 100, 58, 255))
    d.rectangle([2, 2, 30, 30], outline=(105, 72, 38, 255))
    colors = [(205, 60, 60), (60, 115, 205), (60, 175, 75), (225, 185, 45), (185, 75, 185)]
    for i, c in enumerate(colors):
        d.rectangle([4+i*5, 4, 7+i*5, 14], fill=c)
    for i, c in enumerate(colors[::-1]):
        d.rectangle([4+i*5, 18, 7+i*5, 28], fill=c)
    d.line([(2, 16), (30, 16)], fill=(105, 72, 38, 255), width=2)
    return add_shadow(s)

def make_whiteboard():
    s = Image.new('RGBA', (T, T), (0, 0, 0, 0))
    d = ImageDraw.Draw(s)
    d.rectangle([2, 3, 30, 29], fill=(248, 248, 252, 255))
    d.rectangle([2, 3, 30, 29], outline=(185, 190, 198, 255))
    d.line([(6, 9), (20, 9)], fill=(45, 45, 200, 255))
    d.line([(6, 13), (24, 13)], fill=(45, 45, 200, 255))
    d.line([(6, 17), (16, 17)], fill=(200, 45, 45, 255))
    d.rectangle([22, 22, 28, 27], fill=(255, 225, 55, 255))
    # Marker tray
    d.rectangle([4, 27, 28, 29], fill=(170, 175, 182, 255))
    return add_shadow(s)

def make_water_cooler():
    s = Image.new('RGBA', (T, T), (0, 0, 0, 0))
    d = ImageDraw.Draw(s)
    d.rectangle([8, 10, 24, 29], fill=(235, 238, 242, 255))
    d.rectangle([8, 10, 24, 29], outline=(205, 208, 215, 255))
    d.ellipse([10, 1, 22, 12], fill=(175, 218, 240, 170))
    d.ellipse([10, 1, 22, 12], outline=(145, 188, 215, 190))
    d.rectangle([10, 22, 14, 27], fill=(95, 175, 230, 255))
    d.rectangle([18, 22, 22, 27], fill=(230, 95, 95, 255))
    # Bubbles in jug
    d.ellipse([13, 4, 15, 6], fill=(200, 235, 255, 150))
    d.ellipse([16, 6, 18, 8], fill=(200, 235, 255, 120))
    return add_shadow(s)

def make_filing_cabinet():
    s = Image.new('RGBA', (T, T), (0, 0, 0, 0))
    d = ImageDraw.Draw(s)
    d.rectangle([4, 3, 28, 29], fill=(160, 165, 175, 255))
    d.rectangle([4, 3, 28, 29], outline=(135, 140, 150, 255))
    for dy in [7, 14, 21]:
        d.rectangle([6, dy, 26, dy+5], fill=(150, 155, 165, 255))
        d.rectangle([6, dy, 26, dy+5], outline=(135, 140, 150, 255))
        d.rectangle([13, dy+1, 19, dy+3], fill=(185, 190, 200, 255))
    return add_shadow(s)

def make_coffee_machine():
    s = Image.new('RGBA', (T, T), (0, 0, 0, 0))
    d = ImageDraw.Draw(s)
    d.rectangle([6, 3, 26, 29], fill=(50, 52, 58, 255))
    d.rectangle([6, 3, 26, 29], outline=(35, 37, 42, 255))
    d.rectangle([9, 6, 23, 13], fill=(38, 40, 46, 255))
    d.ellipse([11, 16, 21, 25], fill=(95, 65, 30, 255))
    d.rectangle([8, 27, 12, 29], fill=(215, 45, 45, 255))
    d.rectangle([15, 27, 19, 29], fill=(45, 215, 45, 255))
    # Steam lines
    d.line([(14, 2), (14, 0)], fill=(200, 200, 210, 100))
    d.line([(18, 2), (18, 0)], fill=(200, 200, 210, 80))
    return add_shadow(s)

def make_trash_can():
    s = Image.new('RGBA', (T, T), (0, 0, 0, 0))
    d = ImageDraw.Draw(s)
    d.ellipse([8, 9, 24, 27], fill=(160, 165, 175, 255))
    d.ellipse([8, 9, 24, 27], outline=(135, 140, 150, 255))
    d.ellipse([7, 6, 25, 13], fill=(170, 175, 185, 255))
    d.line([(12, 14), (12, 23)], fill=(145, 150, 160, 255))
    d.line([(16, 14), (16, 23)], fill=(145, 150, 160, 255))
    d.line([(20, 14), (20, 23)], fill=(145, 150, 160, 255))
    return add_shadow(s, opacity=30)

def make_rug():
    s = Image.new('RGBA', (T, T), (0, 0, 0, 0))
    d = ImageDraw.Draw(s)
    d.rounded_rectangle([0, 0, T-1, T-1], radius=2, fill=(165, 130, 100, 140))
    d.rounded_rectangle([2, 2, T-3, T-3], radius=1, fill=(178, 145, 115, 120))
    # Border pattern
    d.rounded_rectangle([1, 1, T-2, T-2], radius=2, outline=(150, 115, 85, 100))
    return s

def make_door():
    s = Image.new('RGBA', (T, T), (0, 0, 0, 0))
    d = ImageDraw.Draw(s)
    d.rectangle([0, 0, T-1, T-1], fill=(225, 212, 195, 255))
    d.rectangle([0, 0, 3, T-1], fill=(130, 100, 62, 255))
    d.rectangle([T-4, 0, T-1, T-1], fill=(130, 100, 62, 255))
    d.rectangle([0, 0, T-1, 2], fill=(145, 112, 72, 255))
    # Door panels
    d.rectangle([6, 5, 26, 14], fill=(215, 202, 185, 255))
    d.rectangle([6, 5, 26, 14], outline=(195, 182, 165, 255))
    d.rectangle([6, 18, 26, 27], fill=(215, 202, 185, 255))
    d.rectangle([6, 18, 26, 27], outline=(195, 182, 165, 255))
    # Handle
    d.ellipse([22, 15, 25, 18], fill=(200, 175, 100, 255))
    return s

# --- New Phase 2 tiles ---

def make_desk_lamp():
    s = Image.new('RGBA', (T, T), (0, 0, 0, 0))
    d = ImageDraw.Draw(s)
    # Base
    d.ellipse([11, 24, 21, 30], fill=(50, 52, 58, 255))
    # Arm
    d.line([(16, 24), (16, 10)], fill=(60, 62, 68, 255), width=2)
    d.line([(16, 10), (22, 6)], fill=(60, 62, 68, 255), width=2)
    # Shade
    d.polygon([(18, 2), (28, 8), (16, 8)], fill=(255, 225, 100, 255))
    d.polygon([(18, 2), (28, 8), (16, 8)], outline=(230, 200, 75, 255))
    # Light glow
    d.ellipse([18, 5, 26, 12], fill=(255, 248, 200, 50))
    return add_shadow(s, opacity=25)

def make_presentation_screen():
    s = Image.new('RGBA', (T, T), (0, 0, 0, 0))
    d = ImageDraw.Draw(s)
    # Stand
    d.rectangle([14, 26, 18, 30], fill=(80, 82, 88, 255))
    d.rectangle([8, 28, 24, 30], fill=(85, 87, 93, 255))
    # Screen
    d.rectangle([2, 2, 30, 25], fill=(30, 35, 45, 255))
    d.rectangle([3, 3, 29, 24], fill=(55, 100, 165, 255))
    # Chart on screen
    d.rectangle([6, 6, 10, 20], fill=(75, 195, 120, 255))
    d.rectangle([12, 10, 16, 20], fill=(255, 175, 65, 255))
    d.rectangle([18, 8, 22, 20], fill=(95, 145, 225, 255))
    d.rectangle([24, 14, 28, 20], fill=(230, 85, 85, 255))
    return add_shadow(s)

def make_clock():
    s = Image.new('RGBA', (T, T), (0, 0, 0, 0))
    d = ImageDraw.Draw(s)
    # Clock face
    d.ellipse([6, 6, 26, 26], fill=(248, 248, 252, 255))
    d.ellipse([6, 6, 26, 26], outline=(140, 145, 155, 255), width=2)
    # Hour markers
    for i in range(12):
        import math
        angle = math.radians(i * 30 - 90)
        x1 = 16 + int(8 * math.cos(angle))
        y1 = 16 + int(8 * math.sin(angle))
        d.ellipse([x1-1, y1-1, x1+1, y1+1], fill=(100, 105, 115, 255))
    # Hands
    d.line([(16, 16), (16, 9)], fill=(40, 42, 48, 255), width=2)   # hour
    d.line([(16, 16), (22, 14)], fill=(40, 42, 48, 255))            # minute
    d.ellipse([15, 15, 17, 17], fill=(210, 60, 60, 255))           # center dot
    return add_shadow(s, opacity=20)

def make_bulletin_board():
    s = Image.new('RGBA', (T, T), (0, 0, 0, 0))
    d = ImageDraw.Draw(s)
    d.rectangle([2, 2, 30, 30], fill=(180, 140, 90, 255))
    d.rectangle([2, 2, 30, 30], outline=(150, 110, 60, 255))
    # Pinned notes
    d.rectangle([5, 5, 13, 12], fill=(255, 255, 150, 255))
    d.rectangle([15, 4, 22, 10], fill=(150, 220, 255, 255))
    d.rectangle([6, 15, 14, 22], fill=(255, 180, 180, 255))
    d.rectangle([16, 14, 28, 20], fill=(180, 255, 180, 255))
    d.rectangle([8, 24, 18, 28], fill=(255, 210, 150, 255))
    # Push pins
    d.ellipse([8, 4, 10, 6], fill=(255, 60, 60, 255))
    d.ellipse([17, 3, 19, 5], fill=(60, 60, 255, 255))
    d.ellipse([9, 14, 11, 16], fill=(60, 200, 60, 255))
    return add_shadow(s)

def make_umbrella():
    """Outdoor umbrella for balcony."""
    s = Image.new('RGBA', (T, T), (0, 0, 0, 0))
    d = ImageDraw.Draw(s)
    # Pole
    d.rectangle([15, 12, 17, 30], fill=(165, 130, 80, 255))
    # Umbrella top (octagonal-ish)
    d.ellipse([2, 2, 30, 22], fill=(230, 90, 85, 255))
    d.ellipse([2, 2, 30, 22], outline=(200, 65, 60, 255))
    # Spoke lines
    d.line([(16, 4), (16, 20)], fill=(210, 75, 70, 200))
    d.line([(4, 12), (28, 12)], fill=(210, 75, 70, 200))
    d.line([(7, 5), (25, 19)], fill=(210, 75, 70, 200))
    d.line([(25, 5), (7, 19)], fill=(210, 75, 70, 200))
    # Center cap
    d.ellipse([14, 10, 18, 14], fill=(245, 240, 220, 255))
    return add_shadow(s, opacity=45)

def make_mirror():
    s = Image.new('RGBA', (T, T), (210, 225, 235, 255))
    d = ImageDraw.Draw(s)
    d.rounded_rectangle([4, 3, 28, 29], radius=3, fill=(200, 215, 230, 255))
    d.rounded_rectangle([4, 3, 28, 29], radius=3, outline=(165, 175, 190, 255))
    # Reflection effect
    d.line([(8, 8), (14, 18)], fill=(225, 240, 255, 120), width=2)
    d.line([(12, 7), (18, 17)], fill=(225, 240, 255, 70))
    return s

def make_outdoor_chair():
    s = Image.new('RGBA', (T, T), (0, 0, 0, 0))
    d = ImageDraw.Draw(s)
    # Legs
    d.rectangle([6, 24, 8, 28], fill=(130, 95, 55, 255))
    d.rectangle([24, 24, 26, 28], fill=(130, 95, 55, 255))
    # Seat
    d.rectangle([4, 10, 28, 24], fill=(145, 110, 65, 255))
    d.rectangle([4, 10, 28, 24], outline=(115, 80, 40, 255))
    # Slats
    for sx in range(6, 27, 5):
        d.line([(sx, 12), (sx, 22)], fill=(130, 95, 55, 255))
    # Backrest
    d.rectangle([4, 4, 28, 10], fill=(145, 110, 65, 255))
    d.rectangle([4, 4, 28, 10], outline=(115, 80, 40, 255))
    return add_shadow(s)

# ===========================================================================
# ASSEMBLE TILESET — 16 columns × 4 rows = 64 slots
# ===========================================================================
COLS = 16
ROWS = 4
output = Image.new('RGBA', (COLS*T, ROWS*T), (0, 0, 0, 0))
tiles = []

def add_tile(img, name):
    idx = len(tiles)
    col = idx % COLS
    row = idx // COLS
    output.paste(img, (col*T, row*T), img)
    tiles.append(name)
    return idx

# Row 0: Floor + Walls (0-15)
add_tile(make_carpet(), 'carpet')                    # 0
add_tile(make_wood(), 'wood_deck')                   # 1
add_tile(make_bath_tile(), 'bath_tile')              # 2
add_tile(make_wall(), 'wall')                        # 3
add_tile(make_glass(), 'glass')                      # 4
add_tile(make_desk(), 'desk')                        # 5
add_tile(make_chair(), 'chair')                      # 6
add_tile(make_meeting_table(), 'meeting_table')      # 7
add_tile(make_counter(), 'counter')                  # 8
add_tile(make_plant(), 'plant')                      # 9
stairs = Image.new('RGBA', (T, T), (178, 182, 190, 255))
d = ImageDraw.Draw(stairs)
for i in range(5):
    y = 3 + i * 6
    shade = 10 * (i % 2)
    d.rectangle([2, y, T-3, y+4], fill=(178+shade, 182+shade, 190+shade, 255))
    d.line([(2, y), (T-3, y)], fill=(158, 162, 175, 255))
add_tile(stairs, 'stairs')                           # 10
# Portal
portal = Image.new('RGBA', (T, T), (0, 0, 0, 0))
d = ImageDraw.Draw(portal)
for r_sz in range(14, 2, -2):
    alpha = 200 - r_sz * 10
    shade = 120 + r_sz * 5
    d.ellipse([T//2-r_sz, T//2-r_sz, T//2+r_sz, T//2+r_sz],
              fill=(shade, 70, 220, max(alpha, 60)))
d.ellipse([T//2-3, T//2-3, T//2+3, T//2+3], fill=(200, 160, 255, 255))
add_tile(portal, 'portal')                           # 11
add_tile(make_toilet(), 'toilet')                    # 12
add_tile(make_sink(), 'sink')                        # 13
add_tile(make_printer(), 'printer')                  # 14
add_tile(make_sofa(), 'sofa')                        # 15

# Row 1: More furniture (16-31)
add_tile(make_round_table(), 'round_table')          # 16
add_tile(make_railing(), 'railing')                  # 17
# Void
void = Image.new('RGBA', (T, T), (25, 28, 32, 255))
d = ImageDraw.Draw(void)
for py in range(0, T, 6):
    for px in range(0, T, 6):
        d.point((px, py), fill=(35, 38, 42, 255))
add_tile(void, 'void')                               # 18
add_tile(make_monitor(), 'monitor')                  # 19
add_tile(make_bookshelf(), 'bookshelf')              # 20
add_tile(make_whiteboard(), 'whiteboard')            # 21
add_tile(make_water_cooler(), 'water_cooler')        # 22
add_tile(make_rug(), 'rug')                          # 23
add_tile(make_filing_cabinet(), 'filing_cabinet')    # 24
add_tile(make_coffee_machine(), 'coffee_machine')    # 25
add_tile(make_carpet_alt(), 'carpet_alt')            # 26
# Wood alt
wood_alt = Image.new('RGBA', (T, T), (175, 140, 95, 255))
d = ImageDraw.Draw(wood_alt)
for py in range(0, T, 4):
    shade = (py * 3) % 15 - 7
    d.line([(0, py), (T-1, py)], fill=(175+shade, 140+shade, 95+shade-3, 255))
add_tile(wood_alt, 'wood_alt')                       # 27
add_tile(make_trash_can(), 'trash_can')              # 28
add_tile(make_door(), 'door')                        # 29

# Row 2: New Phase 2 decorative tiles (30-45)
add_tile(make_desk_lamp(), 'desk_lamp')              # 30
add_tile(make_presentation_screen(), 'pres_screen')  # 31
add_tile(make_clock(), 'clock')                      # 32
add_tile(make_bulletin_board(), 'bulletin_board')    # 33
add_tile(make_umbrella(), 'umbrella')                # 34
add_tile(make_mirror(), 'mirror')                    # 35
add_tile(make_outdoor_chair(), 'outdoor_chair')      # 36

# String lights (floor decoration for balcony)
string_lights = Image.new('RGBA', (T, T), (0, 0, 0, 0))
d = ImageDraw.Draw(string_lights)
d.line([(0, 16), (T-1, 16)], fill=(60, 55, 50, 180))
for lx in range(4, T, 8):
    colors_l = [(255, 240, 120), (120, 220, 255), (255, 150, 150), (150, 255, 150)]
    c = colors_l[(lx // 8) % 4]
    d.ellipse([lx-2, 14, lx+2, 20], fill=c)
    d.ellipse([lx-1, 15, lx+1, 19], fill=(255, 255, 255, 100))
add_tile(string_lights, 'string_lights')             # 37

# Notepad (small floor/table item)
notepad = Image.new('RGBA', (T, T), (0, 0, 0, 0))
d = ImageDraw.Draw(notepad)
d.rectangle([8, 6, 24, 26], fill=(255, 255, 230, 255))
d.rectangle([8, 6, 24, 26], outline=(220, 218, 195, 255))
for ly in range(10, 24, 3):
    d.line([(10, ly), (22, ly)], fill=(200, 198, 180, 255))
d.rectangle([8, 6, 24, 8], fill=(255, 60, 60, 255))  # red binding
add_tile(add_shadow(notepad, opacity=20), 'notepad')  # 38

# Microwave (for break area)
microwave = Image.new('RGBA', (T, T), (0, 0, 0, 0))
d = ImageDraw.Draw(microwave)
d.rectangle([3, 6, 29, 26], fill=(225, 225, 230, 255))
d.rectangle([3, 6, 29, 26], outline=(195, 195, 200, 255))
d.rectangle([5, 8, 21, 22], fill=(40, 45, 55, 255))  # window
d.rectangle([6, 9, 20, 21], fill=(55, 60, 72, 255))
d.rectangle([23, 10, 27, 14], fill=(200, 200, 205, 255))  # button area
d.ellipse([24, 16, 26, 18], fill=(80, 200, 80, 255))  # green LED
add_tile(add_shadow(microwave, opacity=30), 'microwave')  # 39

# Snack shelf
snack_shelf = Image.new('RGBA', (T, T), (0, 0, 0, 0))
d = ImageDraw.Draw(snack_shelf)
d.rectangle([3, 3, 29, 29], fill=(175, 140, 95, 255))
d.rectangle([3, 3, 29, 29], outline=(145, 110, 65, 255))
# Snack items
d.rectangle([5, 5, 9, 13], fill=(255, 200, 60, 255))   # chips bag
d.rectangle([11, 5, 15, 13], fill=(60, 180, 60, 255))   # green snack
d.rectangle([17, 5, 21, 13], fill=(60, 60, 200, 255))   # blue box
d.rectangle([23, 5, 27, 13], fill=(230, 80, 80, 255))   # red item
d.line([(3, 15), (29, 15)], fill=(145, 110, 65, 255))   # shelf divider
d.rectangle([5, 17, 11, 27], fill=(220, 140, 50, 255))  # jar
d.rectangle([13, 17, 19, 27], fill=(180, 220, 255, 255))# water bottle
d.rectangle([21, 19, 27, 27], fill=(255, 180, 200, 255))# small box
add_tile(add_shadow(snack_shelf, opacity=30), 'snack_shelf')  # 40

# Paper towel dispenser (bathroom)
paper_towel = Image.new('RGBA', (T, T), (210, 225, 235, 255))
d = ImageDraw.Draw(paper_towel)
d.rectangle([6, 6, 26, 22], fill=(230, 232, 238, 255))
d.rectangle([6, 6, 26, 22], outline=(200, 205, 215, 255))
d.rectangle([10, 22, 22, 26], fill=(245, 245, 250, 255))  # paper hanging
d.rectangle([10, 22, 22, 26], outline=(225, 228, 235, 255))
add_tile(paper_towel, 'paper_towel')                  # 41

# Water pitcher (meeting room)
pitcher = Image.new('RGBA', (T, T), (0, 0, 0, 0))
d = ImageDraw.Draw(pitcher)
d.ellipse([8, 10, 24, 28], fill=(200, 225, 245, 180))
d.ellipse([8, 10, 24, 28], outline=(170, 195, 220, 200))
d.ellipse([8, 8, 24, 14], fill=(210, 232, 250, 190))
d.rectangle([22, 14, 28, 18], fill=(200, 225, 245, 160))  # handle
# Water shine
d.line([(12, 14), (14, 22)], fill=(230, 245, 255, 100), width=2)
add_tile(add_shadow(pitcher, opacity=20), 'pitcher')  # 42

# Save
output_path = os.path.join(base, 'gather_office_tileset.png')
output.save(output_path)
print("Phase 2 tileset saved!")
print(f"Total: {len(tiles)} tiles, {COLS}x{ROWS} grid ({COLS*T}x{ROWS*T}px)")
for i, name in enumerate(tiles):
    print(f"  {i:2d}: {name}")
