KinAraiDee - Firebase + Cloudinary

ไฟล์:
- menu_search.html: หน้า Menu Search ที่แก้แล้ว
- kinaraidee_script.js: ฟังก์ชันหน้าเว็บเดิมและตัวแสดงการ์ดจาก Firebase
- menu.js: อ่าน collection foods จาก Firestore server เมื่อเปิด/รีโหลด
- admin.html / admin.js: หน้า Admin เพิ่ม แก้ไข ลบอาหาร
- firebase.js: Firebase config เดิม

วิธีติดตั้ง:
1. สำรองไฟล์เดิมก่อน
2. วางไฟล์ทั้งหมดไว้ในโฟลเดอร์เดียวกับ CSS เดิม (style.css และ admin.css)
3. ใช้ admin.html และ admin.js สำหรับหน้า Admin
4. ใช้ menu_search.html, kinaraidee_script.js และ menu.js สำหรับหน้า Menu
5. เปิดผ่าน localhost หรือ hosting ที่รองรับ ES Modules ไม่เปิดด้วย file://
6. ตรวจสอบ Firestore Rules: ผู้ใช้ทั่วไปอ่าน foods ได้ ส่วนการเขียน/แก้ไข/ลบจำกัดเฉพาะ Admin
7. ตรวจสอบ Cloudinary Upload Preset ชื่อ kinaraidee ว่าเป็น Unsigned และ Cloud Name ตรงกับบัญชี

โครงสร้าง foods:
name, country, category, ingredients, recipe, imageUrl, createdAt, updatedAt

หมายเหตุ:
- Admin และ Menu ใช้ Firestore collection ชื่อ foods เดียวกัน
- รูปใน Menu ใช้ imageUrl จาก Cloudinary
- การเพิ่ม/แก้ไข/ลบใน Admin จะสะท้อนเมื่อโหลดหน้า Menu ใหม่
- การลบเอกสาร Firestore ไม่ได้ลบไฟล์ภาพเก่าบน Cloudinary อัตโนมัติ
