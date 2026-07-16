import os
from PIL import Image

artifacts_dir = r"C:\Users\N I C E T E C H N O\.gemini\antigravity-ide\brain\890e6d2e-d2ae-4f5b-abf8-c2a21fbc333a"
out_dir = r"c:\Users\N I C E T E C H N O\Desktop\techbiz\nex-space-v2\client\public\assets\tiles"

def remove_bg(img_path, out_path):
    print(f"Processing {img_path}")
    img = Image.open(img_path).convert("RGBA")
    datas = img.getdata()
    new_data = []
    for item in datas:
        # Remove white/light backgrounds
        if item[0] > 240 and item[1] > 240 and item[2] > 240:
            new_data.append((255, 255, 255, 0))
        else:
            new_data.append(item)
    img.putdata(new_data)
    
    bbox = img.getbbox()
    if bbox:
        img = img.crop(bbox)
    img.save(out_path, "PNG")
    print(f"Saved {out_path}")

try:
    # 1. Desk
    remove_bg(os.path.join(artifacts_dir, "media__1784152483468.png"), os.path.join(out_dir, "computer_desk_ai.png"))

    # 2. Plant
    remove_bg(os.path.join(artifacts_dir, "media__1784152127230.png"), os.path.join(out_dir, "potted_plant_ai.png"))

    # 3. Coffee
    remove_bg(os.path.join(artifacts_dir, "media__1784152557915.png"), os.path.join(out_dir, "coffee_station_ai.png"))

    # 4. Water Cooler
    remove_bg(os.path.join(artifacts_dir, "media__1784152561952.png"), os.path.join(out_dir, "water_cooler_ai.png"))

    # 5. Floor
    floor = Image.open(os.path.join(artifacts_dir, "media__1784153931838.jpg"))
    # Crop exactly one tile from the 5x5 grid (1024x1024)
    floor_tile = floor.crop((205, 205, 410, 410))
    floor_tile.save(os.path.join(out_dir, "floor_tile_ai.png"))
    print("Saved floor tile.")

    # 6. Wall
    # We crop the wall heavily to avoid the frame borders so it tiles nicely
    wall = Image.open(os.path.join(artifacts_dir, "media__1784154774059.png"))
    wall_inner = wall.crop((160, 160, 864, 864))
    wall_inner.save(os.path.join(out_dir, "wall_tile_ai.png"))
    print("Saved wall tile.")
except Exception as e:
    print(f"Error: {e}")
