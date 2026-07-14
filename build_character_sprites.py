"""
build_character_sprites.py
Generates 3 chibi character walk spritesheets (char_1.png, char_2.png, char_3.png)
Each sheet is 96x128px (3 columns, 4 rows, 32x32px frames)
Directions: Down (row 0), Left (row 1), Right (row 2), Up (row 3)
Walk animation: 3 frames (Left foot step, Idle/Stand, Right foot step)
"""
import os
from PIL import Image, ImageDraw

T = 32

base_dir = os.path.join(
    r'c:\Users\DELL\OneDrive',
    '\u0e40\u0e14\u0e2a\u0e01\u0e4c\u0e17\u0e47\u0e2d\u0e1b',
    'techbiz', 'nex-space-v2', 'client', 'public', 'assets', 'characters'
)

def create_separated_character_sheet(hair_color, pants_color, skin_color=(255, 220, 185, 255)):
    base_sheet = Image.new('RGBA', (T * 3, T * 4), (0, 0, 0, 0))
    shirt_sheet = Image.new('RGBA', (T * 3, T * 4), (0, 0, 0, 0))
    
    # Directions: 0=Down, 1=Left, 2=Right, 3=Up
    for row in range(4):
        for col in range(3):
            base_frame = Image.new('RGBA', (T, T), (0, 0, 0, 0))
            shirt_frame = Image.new('RGBA', (T, T), (0, 0, 0, 0))
            draw_base = ImageDraw.Draw(base_frame)
            draw_shirt = ImageDraw.Draw(shirt_frame)
            
            # Walk phase offsets (y bounce, leg offsets)
            is_idle = (col == 1)
            bounce = 0 if is_idle else 1
            left_leg_y_off = 0
            right_leg_y_off = 0
            
            if col == 0:
                left_leg_y_off = -1
                right_leg_y_off = 1
            elif col == 2:
                left_leg_y_off = 1
                right_leg_y_off = -1
                
            # --- LEGS (Base) ---
            if row == 0:  # Down
                draw_base.rectangle([11, 26 + left_leg_y_off, 14, 30], fill=pants_color)
                draw_base.rectangle([17, 26 + right_leg_y_off, 20, 30], fill=pants_color)
                draw_base.rectangle([10, 29 + left_leg_y_off, 14, 31], fill=(50, 50, 50, 255))
                draw_base.rectangle([17, 29 + right_leg_y_off, 21, 31], fill=(50, 50, 50, 255))
            elif row == 1:  # Left
                if is_idle:
                    draw_base.rectangle([13, 26, 18, 30], fill=pants_color)
                    draw_base.rectangle([12, 29, 17, 31], fill=(50, 50, 50, 255))
                else:
                    draw_base.rectangle([11, 26 + left_leg_y_off, 15, 30], fill=pants_color)
                    draw_base.rectangle([15, 26 + right_leg_y_off, 19, 30], fill=pants_color)
                    draw_base.rectangle([10, 29 + left_leg_y_off, 14, 31], fill=(50, 50, 50, 255))
                    draw_base.rectangle([14, 29 + right_leg_y_off, 18, 31], fill=(50, 50, 50, 255))
            elif row == 2:  # Right
                if is_idle:
                    draw_base.rectangle([13, 26, 18, 30], fill=pants_color)
                    draw_base.rectangle([14, 29, 19, 31], fill=(50, 50, 50, 255))
                else:
                    draw_base.rectangle([12, 26 + left_leg_y_off, 16, 30], fill=pants_color)
                    draw_base.rectangle([16, 26 + right_leg_y_off, 20, 30], fill=pants_color)
                    draw_base.rectangle([13, 29 + left_leg_y_off, 17, 31], fill=(50, 50, 50, 255))
                    draw_base.rectangle([17, 29 + right_leg_y_off, 21, 31], fill=(50, 50, 50, 255))
            elif row == 3:  # Up
                draw_base.rectangle([11, 26 + left_leg_y_off, 14, 30], fill=pants_color)
                draw_base.rectangle([17, 26 + right_leg_y_off, 20, 30], fill=pants_color)
                draw_base.rectangle([10, 29 + left_leg_y_off, 14, 31], fill=(55, 55, 55, 255))
                draw_base.rectangle([17, 29 + right_leg_y_off, 21, 31], fill=(55, 55, 55, 255))

            # --- SHIRT / BODY (Shirt layer in white) ---
            shirt_y = 16 + bounce
            draw_shirt.rounded_rectangle([9, shirt_y, 22, 26], radius=2, fill=(255, 255, 255, 255))
            
            # --- HEAD (Base) ---
            head_y = 6 + bounce
            draw_base.rounded_rectangle([8, head_y, 23, 17], radius=3, fill=skin_color)
            
            if row == 0:  # Down
                draw_base.rectangle([11, head_y + 7, 13, head_y + 9], fill=(40, 30, 20, 255))
                draw_base.rectangle([18, head_y + 7, 20, head_y + 9], fill=(40, 30, 20, 255))
                draw_base.rectangle([9, head_y + 9, 11, head_y + 10], fill=(255, 150, 150, 150))
                draw_base.rectangle([20, head_y + 9, 22, head_y + 10], fill=(255, 150, 150, 150))
                draw_base.point((15, head_y + 10), fill=(220, 100, 100, 255))
                draw_base.point((16, head_y + 10), fill=(220, 100, 100, 255))
                draw_base.rounded_rectangle([7, head_y - 2, 24, head_y + 4], radius=3, fill=hair_color)
                draw_base.rectangle([7, head_y + 4, 9, head_y + 8], fill=hair_color)
                draw_base.rectangle([22, head_y + 4, 24, head_y + 8], fill=hair_color)
                draw_base.rectangle([9, head_y + 4, 22, head_y + 5], fill=hair_color)
                draw_base.point((11, head_y + 6), fill=hair_color)
                draw_base.point((20, head_y + 6), fill=hair_color)
            elif row == 1:  # Left
                draw_base.rectangle([11, head_y + 7, 13, head_y + 9], fill=(40, 30, 20, 255))
                draw_base.rounded_rectangle([7, head_y - 2, 23, head_y + 4], radius=3, fill=hair_color)
                draw_base.rectangle([7, head_y + 4, 13, head_y + 9], fill=hair_color)
                draw_base.rectangle([18, head_y + 4, 23, head_y + 11], fill=hair_color)
            elif row == 2:  # Right
                draw_base.rectangle([18, head_y + 7, 20, head_y + 9], fill=(40, 30, 20, 255))
                draw_base.rounded_rectangle([8, head_y - 2, 24, head_y + 4], radius=3, fill=hair_color)
                draw_base.rectangle([18, head_y + 4, 24, head_y + 9], fill=hair_color)
                draw_base.rectangle([8, head_y + 4, 13, head_y + 11], fill=hair_color)
            elif row == 3:  # Up
                draw_base.rounded_rectangle([7, head_y - 2, 24, head_y + 11], radius=3, fill=hair_color)

            # --- ARMS (Shirt layer + hands on Base) ---
            if row == 0 or row == 3:
                draw_shirt.rounded_rectangle([7, shirt_y + 1, 9, shirt_y + 6], radius=1, fill=(255, 255, 255, 255))
                draw_shirt.rounded_rectangle([22, shirt_y + 1, 24, shirt_y + 6], radius=1, fill=(255, 255, 255, 255))
                draw_base.point((8, shirt_y + 7), fill=skin_color)
                draw_base.point((23, shirt_y + 7), fill=skin_color)
            elif row == 1:
                draw_shirt.rounded_rectangle([11, shirt_y + 2, 14, shirt_y + 7], radius=1, fill=(255, 255, 255, 255))
                draw_base.point((12, shirt_y + 8), fill=skin_color)
            elif row == 2:
                draw_shirt.rounded_rectangle([17, shirt_y + 2, 20, shirt_y + 7], radius=1, fill=(255, 255, 255, 255))
                draw_base.point((18, shirt_y + 8), fill=skin_color)

            # Add shadow on the floor (Base only)
            shadow = Image.new('RGBA', (T, T), (0, 0, 0, 0))
            sd = ImageDraw.Draw(shadow)
            sd.ellipse([9, 28, 22, 31], fill=(0, 0, 0, 60))
            
            final_base = Image.new('RGBA', (T, T), (0, 0, 0, 0))
            final_base.paste(shadow, (0, 0), shadow)
            final_base.paste(base_frame, (0, 0), base_frame)
            
            base_sheet.paste(final_base, (col * T, row * T))
            shirt_sheet.paste(shirt_frame, (col * T, row * T))
            
    return base_sheet, shirt_sheet

os.makedirs(base_dir, exist_ok=True)

# Generate separated base and shirt layers (Base character has brown hair, dark pants)
char_base, char_shirt = create_separated_character_sheet(
    hair_color=(60, 40, 20, 255),
    pants_color=(45, 45, 50, 255)
)
char_base.save(os.path.join(base_dir, 'char_base.png'))
char_shirt.save(os.path.join(base_dir, 'char_shirt.png'))

print("Separated character base and shirt sheets generated successfully!")
