from PIL import Image
import os

files = [
    r'c:\Users\N I C E T E C H N O\Desktop\techbiz\nex-space-v2\client\public\assets\tiles\computer_desk_ai.png',
    r'c:\Users\N I C E T E C H N O\Desktop\techbiz\nex-space-v2\client\public\assets\tiles\water_cooler_ai.png',
    r'c:\Users\N I C E T E C H N O\Desktop\techbiz\nex-space-v2\client\public\assets\tiles\coffee_station_ai.png',
    r'c:\Users\N I C E T E C H N O\Desktop\techbiz\nex-space-v2\client\public\assets\tiles\potted_plant_ai.png'
]

for file in files:
    if os.path.exists(file):
        try:
            img = Image.open(file)
            img = img.convert("RGBA")
            datas = img.getdata()

            newData = []
            for item in datas:
                if item[0] > 240 and item[1] > 240 and item[2] > 240:
                    newData.append((255, 255, 255, 0))
                else:
                    newData.append(item)

            img.putdata(newData)
            bbox = img.getbbox()
            if bbox:
                img = img.crop(bbox)
            img.save(file, "PNG")
            print(f"Processed {file}")
        except Exception as e:
            print(f"Error processing {file}: {e}")
    else:
        print(f"File not found: {file}")
