import os
from PIL import Image

def remove_white_bg(img):
    img = img.convert("RGBA")
    data = img.getdata()
    new_data = []
    for item in data:
        # Check if the pixel is white or very close to white
        if item[0] > 240 and item[1] > 240 and item[2] > 240:
            new_data.append((255, 255, 255, 0)) # Transparent
        else:
            new_data.append(item)
    img.putdata(new_data)
    return img

def main():
    brain_dir = r"C:\Users\DELL\.gemini\antigravity-ide\brain\13379ff2-c09d-4635-8e6a-623f91930c9b"
    
    img_files = {
        'desks': os.path.join(brain_dir, 'office_desks_chairs_1783616109338.png'),
        'decor': os.path.join(brain_dir, 'office_decor_leisure_1783616118477.png'),
        'walls': os.path.join(brain_dir, 'office_walls_floors_1783616127782.png')
    }
    
    # Create a 1024x1024 blank canvas
    final_img = Image.new('RGBA', (1024, 1024), (0, 0, 0, 0))
    
    positions = {
        'walls': (0, 0),
        'desks': (512, 0),
        'decor': (0, 512)
    }
    
    for key, path in img_files.items():
        if os.path.exists(path):
            img = Image.open(path)
            img = remove_white_bg(img)
            img = img.resize((512, 512), Image.Resampling.NEAREST)
            final_img.paste(img, positions[key], img)
            print(f"Processed and pasted {key}")
        else:
            print(f"File not found: {path}")

    output_path = r'c:\Users\DELL\OneDrive\เดสก์ท็อป\techbiz\nex-space-v2\client\public\assets\tiles\custom_office_tileset_v2.png'
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    final_img.save(output_path)
    
    # Also save to artifacts directory for walkthrough
    artifact_path = os.path.join(brain_dir, 'custom_office_tileset_v2.png')
    final_img.save(artifact_path)
    
    print(f"Saved custom tileset to {output_path} and {artifact_path}")

if __name__ == '__main__':
    main()
