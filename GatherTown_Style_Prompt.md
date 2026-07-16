# Prompt Configuration for Gather.Town Style Assets

เพื่อให้ได้ Asset ที่มีสไตล์เป็น **Pixel Art Top-Down (Gather.Town Style)** สำหรับนำไปใช้งานในโปรแกรม คุณสามารถใช้ Prompt ต่อไปนี้ในการสื่อสารกับ AI (เช่น Midjourney, DALL-E หรือเครื่องมือสร้างภาพอื่นๆ) เพื่อสร้าง Asset ได้อย่างแม่นยำ

## 1. การตั้งค่าสไตล์หลัก (Global Style Prompt)
ให้นำข้อความนี้ไปวางเป็นส่วนต้นของทุก Prompt เพื่อควบคุมสไตล์ภาพให้คงที่ (เน้นว่าเป็นมุมมองแบบ Top-Down JRPG หรือ Orthogonal ไม่ใช่ Isometric):

> "2D pixel art, strict top-down view (JRPG style orthogonal projection, NOT isometric), Gather.Town game style, 32x32 pixel grid basis, clean high-contrast palette, vibrant colors, clear dark outlines, flat game asset design, white background."

## 2. Prompt สำหรับการสร้าง Asset หมวดหมู่ต่างๆ

### 👤 ตัวละคร (Characters / Avatars)
* **Base Character:** `[Style Prompt], simple cute pixel art character base, standing facing forward (south), neutral pose`
* **Character Walking:** `[Style Prompt], sprite sheet of a cute pixel art character, walking animation frames`

### 🏢 โครงสร้างและพื้นฐาน (Floors & Walls)
* **Floor Tile:** `[Style Prompt], seamless tileable floor texture, modern office carpet, light grey pattern`
* **Interior Wall:** `[Style Prompt], seamless tileable interior office wall, clean design, facing forward`

### 💻 ออฟฟิศและโต๊ะทำงาน (Office Furniture)
* **Computer Desk:** `[Style Prompt], pixel art modern wooden office desk with a dual-monitor setup, keyboard, and mouse, facing down`
* **Office Chair:** `[Style Prompt], pixel art ergonomic office chair, dark grey, facing down`
* **Conference Table:** `[Style Prompt], pixel art large wooden conference table, surrounded by six chairs`
* **Whiteboard:** `[Style Prompt], pixel art office whiteboard with some colorful marker drawings on it`

### 🪴 สิ่งของประดับตกแต่ง (Decorations)
* **Potted Plant:** `[Style Prompt], pixel art small green indoor potted plant, lush detailed leaves`
* **Bookshelf:** `[Style Prompt], pixel art tall wooden bookshelf filled with colorful books and folders`
* **Water Cooler:** `[Style Prompt], pixel art office water cooler dispenser with a bright blue water jug`

### ☕ เครื่องใช้ไฟฟ้า (Pantry Appliances)
* **Refrigerator:** `[Style Prompt], pixel art modern stainless steel kitchen refrigerator, facing down`
* **Coffee Station:** `[Style Prompt], pixel art coffee maker machine resting on a small wooden counter`

## 3. การนำไปใช้ในโค้ด (Implementation Structure)

ในการกำหนด Metadata ให้กับวัตถุต่างๆ ในเกม แนะนำให้ใช้โครงสร้าง JSON ที่ระบุทั้งขนาด (Size) และการชน (Collision) ดังนี้:

```json
{
  "map_settings": {
    "grid_size": 32,
    "theme": "modern_office"
  },
  "assets": {
    "desk_v1": {
      "src": "assets/furniture/desk_v1.png",
      "grid_width": 2,
      "grid_height": 1,
      "collidable": true
    },
    "plant_v1": {
      "src": "assets/decor/plant_v1.png",
      "grid_width": 1,
      "grid_height": 1,
      "collidable": true
    },
    "carpet_floor": {
      "src": "assets/tiles/carpet.png",
      "type": "floor",
      "collidable": false
    }
  }
}
```