from PIL import Image

def crop_center(image_path, output_path, crop_width, crop_height):
    try:
        img = Image.open(image_path)
        img_width, img_height = img.size
        left = (img_width - crop_width) // 2
        top = (img_height - crop_height) // 2
        right = (img_width + crop_width) // 2
        bottom = (img_height + crop_height) // 2
        img = img.crop((left, top, right, bottom))
        img.save(output_path, "PNG")
        print(f"Cropped {image_path} to {crop_width}x{crop_height}")
    except Exception as e:
        print(f"Error cropping {image_path}: {e}")

# 1. Crop the wall to remove the outer frame border.
# The original is 1024x1024. The frame looks to be about 10-15% of the image.
# Let's crop the center 768x768 to ensure we only get the brick pattern.
crop_center(
    r'c:\Users\N I C E T E C H N O\Desktop\techbiz\nex-space-v2\client\public\assets\tiles\wall_tile_ai.png',
    r'c:\Users\N I C E T E C H N O\Desktop\techbiz\nex-space-v2\client\public\assets\tiles\wall_tile_ai.png',
    768, 768
)

# 2. Crop the floor tile. It's a 5x5 grid on a 1024x1024 image.
# One tile is roughly 204x204. We will crop the center tile.
crop_center(
    r'c:\Users\N I C E T E C H N O\Desktop\techbiz\nex-space-v2\client\public\assets\tiles\floor_tile_ai.png',
    r'c:\Users\N I C E T E C H N O\Desktop\techbiz\nex-space-v2\client\public\assets\tiles\floor_tile_ai.png',
    200, 200
)
