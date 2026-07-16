# Prompt สำหรับสร้าง Asset และ Map สไตล์ Gather.town

เพื่อให้ได้ Asset และ Map ที่มีสไตล์สอดคล้องกับแผนที่ Gather.town เดิมของคุณ คุณควรใช้ Prompt ที่เน้นลักษณะเฉพาะของ Pixel Art แนว Isometric หรือ Top-down 2D ดังนี้ครับ

## 1. สูตร Prompt พื้นฐาน (General Template)

> **Prompt:** "A [ชื่อวัตถุหรือรายละเอียด Map เช่น Office Chair, Floor Tile, Wall Texture] for a 2D top-down RPG game, in the style of Gather.town, 8-bit pixel art, high quality, flat perspective, vibrant colors, simple shapes, transparent background, clean outlines, 32x32 or 64x64 grid-based style."

## 2. ตัวอย่าง Prompt ตามประเภทของ Asset และวิธีนำไปใช้งาน

| ประเภท Asset | ตัวอย่าง Prompt | วิธีนำไปใช้งาน (Implementation) | 
 | :--- | :--- | :--- | 
| **เฟอร์นิเจอร์** | "Top-down 2D pixel art wooden desk, Gather.town style..." | อัปโหลดเข้า Mapmaker > Object Picker > Create New Object > Upload Image | 
| **ของตกแต่ง** | "Small potted plant, top-down 2D pixel art..." | เช่นเดียวกับเฟอร์นิเจอร์ เหมาะสำหรับวางทับ Tile ปกติ เพื่อเพิ่มบรรยากาศ | 
| **แผ่นพื้น** | "Seamless top-down floor texture, light beige tiles..." | ไปที่ Mapmaker > Tile Effects > เลือก Floor > แล้วระบายพื้นที่ใน Map | 
| **กำแพง** | "Dark grey pixel art wall texture, 2D top-down view, Gather.town style, thick border, simple flat design, for RPG map construction." | ใช้เครื่องมือ Wall ใน Mapmaker วาดขอบเขต หรืออัปโหลดเป็น Custom Wall | 

## 3. การสร้าง Map และสภาพแวดล้อม (Map & Environment)

* **แผ่นพื้น (Floor Tiles):** "Seamless top-down pixel art floor texture, light beige tiles, Gather.town style, grid-based, 8-bit, simple and clean, top-down view."
* **กำแพง (Wall Structure):** "Dark grey pixel art wall texture, 2D top-down view, Gather.town style, thick border, simple flat design, for RPG map construction."
* **พื้นที่พรม (Carpet Area):** "A rectangular area rug, top-down pixel art, vibrant color, simple border, Gather.town style, isolated on white background."

## 4. ขั้นตอนการนำไปใช้จริงใน Gather.town

1. **การเตรียมไฟล์:** หลังจากเจนเนอเรตภาพด้วย AI ให้ใช้เครื่องมือลบพื้นหลัง (เช่น remove.bg) ให้เหลือแต่ตัว Object และบันทึกเป็นไฟล์ `.png` ที่โปร่งใส (Transparent Background)
2. **เข้าสู่โหมดแก้ไข:** ไปที่หน้า Workspace ของคุณ > คลิกที่เมนู Mapmaker ในแถบด้านข้าง
3. **การติดตั้ง Object:** อัปโหลดไฟล์ .png ผ่าน Object Picker และตั้งค่า Interaction
4. **การวาง Tile:** ใช้เครื่องมือ Stamp สำหรับ Tile หรืออัปโหลด Background Image สำหรับแผนที่ขนาดใหญ่

## 5. การพัฒนาโปรแกรมเลียนแบบ Map (For Developers)

### โครงสร้างข้อมูล JSON สำหรับ Map
```json
{
  "map_name": "Office_Layout_01",
  "tile_size": 32,
  "dimensions": { "width": 50, "height": 50 },
  "layers": {
    "background": [[0, 0, 1], [0, 1, 1]], 
    "collision": [[1, 0], [1, 1]], 
    "objects": [
      { "id": "desk_01", "x": 10, "y": 12, "type": "furniture", "collidable": true }
    ]
  }
}

การคำนวณตำแหน่ง Player บน Grid
การคำนวณพิกัดบนหน้าจอ (Screen Coordinates) จากพิกัดบน Grid (Grid Coordinates) สามารถทำได้ดังนี้:

Screen_X = Grid_X * Tile_Size

Screen_Y = Grid_Y * Tile_Size

การแปลงจากเมาส์คลิกกลับเป็น Grid:

Grid_X = Math.floor(Mouse_X / Tile_Size)

Grid_Y = Math.floor(Mouse_Y / Tile_Size)

6. คำแนะนำเพิ่มเติม (Tips)
ขนาดภาพ: ใช้พหุคูณของ 32x32 pixels

มุมมอง: Top-down/Orthographic เท่านั้น

การต่อกัน (Seamless): ใช้ Prompt คำว่า "Seamless" สำหรับ Tile พื้นและกำแพง

หวังว่าคู่มือนี้จะช่วยให้คุณออกแบบและพัฒนาโปรแกรมได้สะดวกขึ้นนะครับ!