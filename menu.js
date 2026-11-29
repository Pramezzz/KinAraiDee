import { db } from "./firebase.js";
import {
    collection,
    getDocsFromServer
} from "https://www.gstatic.com/firebasejs/12.0.0/firebase-firestore.js";

async function loadMenu() {
    try {
        // อ่านจาก Firestore server ทุกครั้งที่เปิด/รีโหลดหน้า
        const snapshot = await getDocsFromServer(collection(db, "foods"));
        const foods = snapshot.docs.map((foodDoc) => {
            const food = foodDoc.data();
            return {
                id: foodDoc.id,
                "ชื่ออาหาร": food.name || "",
                "ประเทศ": food.country || "",
                "หมวดหมู่": food.category || "",
                "วัตถุดิบ": food.ingredients || "-",
                "วิธีทำ": food.recipe || "",
                "รูปภาพ": food.imageUrl || "food/default.jpg"
            };
        });

        if (typeof window.setMenuFoods !== "function") {
            throw new Error("ไม่พบ setMenuFoods กรุณาตรวจสอบการโหลด kinaraidee_script.js");
        }
        window.setMenuFoods(foods);

        const sectionMap = {
            food1Cards:"food1", food2Cards:"food2", food3Cards:"food3",
            food4Cards:"food4", food5Cards:"food5"
        };
        Object.entries(sectionMap).forEach(([cardsId, sectionId]) => {
            const cards = document.getElementById(cardsId);
            const section = document.getElementById(sectionId);
            if (cards && section) section.hidden = cards.children.length === 0;
        });
    } catch (error) {
        console.error("โหลดเมนูจาก Firebase ไม่สำเร็จ:", error);
        const firstSection = document.querySelector(".menu-container");
        if (firstSection) {
            const message = document.createElement("p");
            message.textContent = "โหลดเมนูไม่สำเร็จ กรุณาลองโหลดหน้าเว็บใหม่";
            message.className = "menu-load-error";
            firstSection.prepend(message);
        }
    }
}
loadMenu();
