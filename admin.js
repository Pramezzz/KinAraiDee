
import { auth, db } from "./firebase.js";

import {
    onAuthStateChanged,
    signOut
} from "https://www.gstatic.com/firebasejs/12.0.0/firebase-auth.js";

import {
    collection,
    addDoc,
    getDocs,
    doc,
    getDoc,
    updateDoc,
    deleteDoc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.0.0/firebase-firestore.js";

// =================================
// ตั้งค่า Cloudinary
// =================================

const CLOUD_NAME = "rjoo2o3l";
const UPLOAD_PRESET = "kinaraidee";

// =================================
// ตัวแปร
// =================================

const form = document.getElementById("foodForm");
const imageInput = document.getElementById("foodImage");
const preview = document.getElementById("imagePreview");
const foodList = document.getElementById("foodList");
const statusText = document.getElementById("status");

let currentAdmin = null;
let editingId = null;
let oldImageUrl = "";

// =================================
// ตรวจสอบสิทธิ์ Admin
// =================================

onAuthStateChanged(auth, async (user) => {
    if (!user) {
        location.href = "login.html";
        return;
    }

    try {
        const userRef = doc(db, "users", user.uid);
        const userSnap = await getDoc(userRef);

        if (!userSnap.exists() ||
            userSnap.data().role !== "admin") {
            alert("คุณไม่มีสิทธิ์เข้าหน้านี้");
            location.href = "index.html";
            return;
        }

        currentAdmin = user;
        loadFoods();

    } catch (error) {
        console.error(error);
        alert("ตรวจสอบสิทธิ์ไม่สำเร็จ");
        location.href = "index.html";
    }
});

// =================================
// Preview รูปภาพ
// =================================

imageInput.addEventListener("change", () => {
    const file = imageInput.files[0];

    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
        alert("รองรับเฉพาะ JPG, PNG และ WEBP");
        imageInput.value = "";
        return;
    }

    if (file.size > 5 * 1024 * 1024) {
        alert("รูปภาพต้องมีขนาดไม่เกิน 5 MB");
        imageInput.value = "";
        return;
    }

    preview.src = URL.createObjectURL(file);
    preview.style.display = "block";
});

// =================================
// อัปโหลดรูปไป Cloudinary
// =================================

async function uploadImage(file) {
    if (!CLOUD_NAME || !UPLOAD_PRESET ||
        CLOUD_NAME === "ใส่_CLOUD_NAME" ||
        UPLOAD_PRESET === "ใส่_UNSIGNED_PRESET") {
        throw new Error("กรุณาตั้งค่า Cloudinary ก่อน");
    }

    const data = new FormData();

    data.append("file", file);
    data.append("upload_preset", UPLOAD_PRESET);

    const response = await fetch(
        `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`,
        {
            method: "POST",
            body: data
        }
    );

    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.error?.message || "อัปโหลดรูปไม่สำเร็จ");
    }

    return result.secure_url;
}

// =================================
// บันทึก / แก้ไขเมนู
// =================================

form.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!currentAdmin) return;

    const saveBtn = document.getElementById("saveBtn");
    saveBtn.disabled = true;

    try {
        statusText.textContent = "กำลังบันทึก...";

        const file = imageInput.files[0];
        let imageUrl = oldImageUrl;

        if (file) {
            imageUrl = await uploadImage(file);
        }

        if (!imageUrl) {
            throw new Error("กรุณาเลือกรูปอาหาร");
        }

        const foodData = {
            name: document.getElementById("foodName").value.trim(),
            country: document.getElementById("foodCountry").value.trim(),
            category: document.getElementById("foodCategory").value,
            ingredients: document.getElementById("foodIngredients").value.trim(),
            recipe: document.getElementById("foodRecipe").value.trim(),
            imageUrl,
            updatedAt: serverTimestamp()
        };

        if (!foodData.name || !foodData.country ||
            !foodData.category || !foodData.ingredients) {
            throw new Error("กรุณากรอกข้อมูลให้ครบ");
        }

        if (editingId) {
            await updateDoc(
                doc(db, "foods", editingId),
                foodData
            );
        } else {
            await addDoc(collection(db, "foods"), {
                ...foodData,
                createdAt: serverTimestamp()
            });
        }

        statusText.textContent = "บันทึกสำเร็จแล้ว!";
        resetForm();
        await loadFoods();

    } catch (error) {
        console.error(error);
        statusText.textContent = "เกิดข้อผิดพลาด: " + error.message;

    } finally {
        saveBtn.disabled = false;
    }
});

// =================================
// โหลดเมนูทั้งหมด
// =================================

async function loadFoods() {
    foodList.textContent = "กำลังโหลดข้อมูล...";

    try {
        const snapshot = await getDocs(collection(db, "foods"));

        foodList.innerHTML = "";

        if (snapshot.empty) {
            foodList.textContent = "ยังไม่มีเมนูอาหาร";
            return;
        }

        snapshot.forEach((item) => {
            const food = item.data();

            const card = document.createElement("article");
            card.className = "food-item";

            const img = document.createElement("img");
            img.src = food.imageUrl || "food/default.jpg";
            img.alt = food.name || "อาหาร";
            img.onerror = () => {
                img.src = "food/default.jpg";
            };

            const info = document.createElement("div");
            info.className = "food-info";

            const title = document.createElement("h3");
            title.textContent = food.name || "";

            const category = document.createElement("p");
            category.textContent = food.category || "";

            const country = document.createElement("p");
            country.textContent = food.country || "";

            const actions = document.createElement("div");
            actions.className = "food-actions";

            const editBtn = document.createElement("button");
            editBtn.className = "edit-btn";
            editBtn.textContent = "แก้ไข";
            editBtn.addEventListener("click", () => {
                editFood(item.id, food);
            });

            const deleteBtn = document.createElement("button");
            deleteBtn.className = "delete-btn";
            deleteBtn.textContent = "ลบ";
            deleteBtn.addEventListener("click", () => {
                removeFood(item.id);
            });

            actions.append(editBtn, deleteBtn);
            info.append(title, category, country, actions);
            card.append(img, info);
            foodList.appendChild(card);
        });

    } catch (error) {
        console.error(error);
        foodList.textContent = "โหลดข้อมูลไม่สำเร็จ: " + error.message;
    }
}

// =================================
// แก้ไขเมนู
// =================================

function editFood(id, food) {
    editingId = id;
    oldImageUrl = food.imageUrl || "";

    document.getElementById("formTitle").textContent = "แก้ไขเมนูอาหาร";
    document.getElementById("foodName").value = food.name || "";
    document.getElementById("foodCountry").value = food.country || "";
    document.getElementById("foodCategory").value = food.category || "";
    document.getElementById("foodIngredients").value = food.ingredients || "";
    document.getElementById("foodRecipe").value = food.recipe || "";

    imageInput.value = "";

    if (oldImageUrl) {
        preview.src = oldImageUrl;
        preview.style.display = "block";
    }

    document.getElementById("saveBtn").textContent = "บันทึกการแก้ไข";
    document.getElementById("cancelEditBtn").hidden = false;

    window.scrollTo({ top: 0, behavior: "smooth" });
}

// =================================
// ลบเมนู
// =================================

async function removeFood(id) {
    if (!confirm("ยืนยันลบเมนูนี้หรือไม่?")) return;

    try {
        await deleteDoc(doc(db, "foods", id));
        await loadFoods();
    } catch (error) {
        console.error(error);
        alert("ลบเมนูไม่สำเร็จ: " + error.message);
    }
}

// =================================
// Reset Form
// =================================

function resetForm() {
    form.reset();

    editingId = null;
    oldImageUrl = "";

    preview.src = "";
    preview.style.display = "none";

    document.getElementById("formTitle").textContent = "เพิ่มเมนูอาหาร";
    document.getElementById("saveBtn").textContent = "＋ บันทึกเมนู";
    document.getElementById("cancelEditBtn").hidden = true;
}

document.getElementById("cancelEditBtn").addEventListener("click", resetForm);

// =================================
// Logout
// =================================

document.getElementById("logoutBtn").addEventListener("click", async () => {
    await signOut(auth);
    location.href = "login.html";
});
