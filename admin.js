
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
let selectedRating = 0;
function safeQuery(selector){
    return document.querySelector(selector);
}
/* =========================
   โหลดข้อมูลจาก Excel
========================= */

let demoFoods = [];
// แคชรูปภาพไว้ไม่ต้องโหลดซ้ำ
const imgCache = {};

async function fetchFoodImage(foodName, country) {
    const key = foodName;
    if (imgCache[key]) return imgCache[key];

    // แปลชื่ออาหารเป็น query ภาษาอังกฤษง่ายๆ
    const countryMap = {
        "ไทย": "Thai", "ญี่ปุ่น": "Japanese",
        "สหรัฐอเมริกา": "American", "อิตาลี": "Italian"
    };
    const lang = countryMap[country] || "";
    const query = encodeURIComponent(`${lang} ${foodName} food`);

    try {
        const res = await fetch(
            `https://api.unsplash.com/search/photos?query=${query}&per_page=1&orientation=landscape`,
            { headers: { Authorization: "Client-ID YOUR_UNSPLASH_KEY" } }
        );
        const data = await res.json();
        const url = data?.results?.[0]?.urls?.small || getFallbackImg(foodName);
        imgCache[key] = url;
        return url;
    } catch {
        const url = getFallbackImg(foodName);
        imgCache[key] = url;
        return url;
    }
}



async function loadFoodsFromExcel(url = "สำเนาของ_รายการอาหาร.xlsx") {
    try {
        const res = await fetch(url);
        const ab = await res.arrayBuffer();
        const wb = XLSX.read(ab, { type: "arraybuffer" });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json(ws);

        demoFoods = rows.map(row => ({
            "รหัสเมนู":    row["รหัสเมนู"]     || "",
            "ประเทศ":      row["ประเทศ"]        || "",
            "ชื่ออาหาร":   row["ชื่อเมนูอาหาร"] || "",
            "หมวดหมู่":    mapCategory(row["ประเภทอาหาร"] || ""),
            "ประเภทอาหาร": row["ประเภทอาหาร"]  || "",
            "วัตถุดิบ":    row["วัตถุดิบ"]      || "-",
            "รูปภาพ": (row["รูปภาพ"] || "food/default.jpg")
            .replaceAll("\\", "/")
            .trim()
        }));

        // แสดงการ์ดก่อน (ใช้ placeholder) แล้วค่อยโหลดรูป
        displayFoods(demoFoods);
        displayRecommend(demoFoods);

    } catch (err) {
        console.error("โหลด Excel ไม่สำเร็จ:", err);
    }
}

/* โหลดรูปแบบ lazy — ใส่ทีละใบไม่บล็อก UI */
async function loadImagesLazy() {
    const allImgs = document.querySelectorAll("img[data-food]");
    for (const img of allImgs) {
        const name    = img.dataset.food;
        const country = img.dataset.country || "";
        const url     = await getFoodImageUrl(name, country);
        img.src = url;
    }
}

/* ดึง URL รูปจาก picsum seed (ไม่ต้อง API key) */
function getFoodImageUrl(foodName, country) {
    let seed = 0;
    for (let i = 0; i < foodName.length; i++) seed += foodName.charCodeAt(i);
    // บวก country เพื่อให้ seed หลากหลายขึ้น
    for (let i = 0; i < country.length; i++) seed += country.charCodeAt(i) * 3;
    return `https://picsum.photos/seed/food${seed}/400/250`;
}


/* แมปประเภทอาหาร */
function mapCategory(type) {
    const map = {
        "อาหารตามสั่ง":    "อาหารตามสั่ง",
        "อาหารจานเดียว":   "อาหารจานเดียว",
        "อาหารประเภทเส้น": "เส้น",
        "อาหารสตรีทฟู้ด":  "สตรีทฟู้ด",
        "อาหารคลีน":       "อาหารคลีน",
        "ของหวาน":         "ของหวาน",
        "เครื่องดื่ม":     "เครื่องดื่ม"
    };
    return map[type] || type;
}


/* =========================
   สร้างการ์ดอาหาร
========================= */

function createCard(item) {

    const name = item["ชื่ออาหาร"].replace(/'/g, "\\'");
    const ingredient = (item["วัตถุดิบ"] || "-").replace(/'/g, "\\'");
    const country = item["ประเทศ"] || "";

    return `
        <div
            class="card"
            data-name="${item["ชื่ออาหาร"]}"
            data-country="${country}"
            onclick="showFoodDetail('${name}','${ingredient}','${country}')">

            <img
                src="${item["รูปภาพ"]}"
                alt="${item["ชื่ออาหาร"]}"
                loading="lazy"
                onerror="this.src='food/default.jpg'">

            <div class="card-body">
                <h3>${item["ชื่ออาหาร"]}</h3>
                <p>
                    <strong>วัตถุดิบ:</strong>
                    ${item["วัตถุดิบ"]}
                </p>
            </div>

        </div>
    `;
}

function hashStr(s) {
    let h = 0;
    for (let i = 0; i < s.length; i++) h += s.charCodeAt(i);
    return h;
}


/* =========================
   แสดงอาหารตามหมวดหมู่
========================= */

function displayFoods(data) {
    ["food1Cards","food2Cards","food3Cards",
     "food4Cards","food5Cards","food6Cards","food7Cards"]
    .forEach(id => {
        const el = document.getElementById(id);
        if (el) el.innerHTML = "";
    });

    data.forEach(item => {
        const card = createCard(item);
        const idMap = {
            "อาหารจานเดียว": "food1Cards",
            "เส้น":          "food2Cards",
            "อาหารคลีน":    "food3Cards",
            "ของหวาน":      "food4Cards",
            "เครื่องดื่ม":  "food5Cards"
        };
        const targetId = idMap[item["หมวดหมู่"]];
        if (targetId) {
            const el = document.getElementById(targetId);
            if (el) el.innerHTML += card;
        }
    });
}


/* =========================
   เมนูแนะนำวันนี้ (สุ่ม 4 เมนู)
========================= */

function displayRecommend(data) {
    const el = document.getElementById("recommendCards");
    if (!el || data.length === 0) return;
    const shuffled = [...data].sort(() => Math.random() - 0.5);
    el.innerHTML = shuffled.slice(0, 6).map(createCard).join("");
}


/* =========================
   ค้นหาอาหาร
========================= */

const search = document.getElementById("search");

if (search) {
    search.addEventListener("input", function () {
        const keyword = this.value.trim().toLowerCase();
        document.querySelectorAll(".card").forEach(card => {
            const name    = card.dataset.name.toLowerCase();
            const country = (card.dataset.country || "").toLowerCase();
            card.style.display =
                keyword === "" || name.includes(keyword) || country.includes(keyword)
                ? "" : "none";
        });
    });

    search.addEventListener("keydown", function (e) {
        if (e.key !== "Enter") return;
        const keyword = this.value.trim().toLowerCase();
        if (!keyword) return;

        let target = null;
        document.querySelectorAll(".card").forEach(card => {
            if (!target && card.dataset.name.toLowerCase().includes(keyword)) target = card;
        });

        if (target) {
            document.querySelectorAll(".card").forEach(c => c.classList.remove("search-target"));
            target.classList.add("search-target");
            target.scrollIntoView({ behavior: "smooth", block: "center" });
        }
    });
}


/* =========================
   Popup
========================= */

function showFoodDetail(name, ingredient, country) {
    showPopup("🍽 " + name,
        `${country ? "🌏 " + country + "\n" : ""}วัตถุดิบ : ${ingredient}`);
}

function showPopup(title, detail) {
    const popup = document.getElementById("foodPopup");
    if (!popup) return;
    document.getElementById("foodName").innerText   = title;
    document.getElementById("foodDetail").innerText = detail;
    popup.style.display = "flex";
}

function closePopup() {
    const popup = document.getElementById("foodPopup");
    if (popup) popup.style.display = "none";
}


/* =========================
   สุ่มอาหาร
========================= */

function randomFood() {
    if (!demoFoods.length) return;
    const r = demoFoods[Math.floor(Math.random() * demoFoods.length)];
    showPopup("🎲 สุ่มได้ : " + r["ชื่ออาหาร"],
        `🌏 ${r["ประเทศ"] || ""}\nวัตถุดิบ : ${r["วัตถุดิบ"] || "-"}`);
}


/* =========================
   Rating / Profile / BG / Menu
========================= */

function openRating(){
    if(!isLoggedIn()){
        showLoginModal();
        return;
    }
    document.getElementById("ratingPopup").style.display = "flex";
}
function closeRating() { document.getElementById("ratingPopup").style.display = "none"; }
function rate(score){

    selectedRating = score;

    document.getElementById(
        "ratingText"
    ).innerText =
    "คุณเลือก " +
    score +
    " ดาว ⭐";

}
function sendRating(){

  if(!isLoggedIn()){
      showLoginModal();
      return;
  }

  if(selectedRating===0){
    alert("กรุณาเลือกคะแนน");
    return;
  }

  window.submitRating(selectedRating);
}
function toggleProfile(id) {
    document.getElementById(id)?.classList.toggle("show");
}

const bg = document.getElementById("bg-container");
if (bg) {
    for (let i = 0; i < 25; i++) {
        const box = document.createElement("div");
        box.className = "falling-box";
        const size = Math.random() * 50 + 25;
        box.style.width  = size + "px";
        box.style.height = size + "px";
        box.style.left   = Math.random() * 100 + "%";
        box.style.animationDuration = (10 + Math.random() * 10) + "s";
        box.style.animationDelay    = (-Math.random() * 20) + "s";
        bg.appendChild(box);
    }
}

function toggleMenu() {
    document.getElementById("mobileMenu")?.classList.toggle("show");
    document.getElementById("hamburger")?.classList.toggle("active");
}


/* =========================
   เริ่มต้น
========================= */
document.addEventListener("DOMContentLoaded", () => {

    const menuLink = document.querySelector('a[href="menu_search.html"]');

    if(menuLink){
        menuLink.addEventListener("click", (e) => {

            if(!isLoggedIn()){
                e.preventDefault();
                showLoginModal();
            }

        });
    }

});
document.addEventListener("DOMContentLoaded",()=>{

    const user =
        JSON.parse(
            localStorage.getItem("user")
        );

    if(user){

        const info =
            document.getElementById("userInfo");

        if(info){

            info.innerText =
                "👤 " + user.name;
        }
    }
});

const user =
JSON.parse(localStorage.getItem("user"));

const userInfo =
document.getElementById("userInfo");

if(userInfo && user){
    userInfo.innerText =
    "👤 " + user.name;
}
function checkLogin(){

    const user =
    JSON.parse(localStorage.getItem("user"));

    const userBox =
    document.getElementById("userBox");

    const loginLink =
    document.getElementById("loginLink");

    const logoutLink =
    document.getElementById("logoutLink");

    if(user){

        userBox.innerHTML =
        `👤 ${user.name}`;

        loginLink.style.display =
        "none";

        logoutLink.style.display =
        "inline-block";

    }else{

        userBox.innerHTML = "";

        loginLink.style.display =
        "inline-block";

        logoutLink.style.display =
        "none";
    }
}

function logout(){

    localStorage.removeItem("user");

    location.href =
    "index.html";
}

document.addEventListener("DOMContentLoaded", () => {
    checkLogin();
});
function switchTab(type){

    const slider =
    document.querySelector(".slider");

    if(type === "signup"){

        slider.style.left = "50%";

    }else{

        slider.style.left = "0";

    }

}
document.addEventListener("DOMContentLoaded", () => {

    const box = safeQuery(".auth-box");
    if(box){
        box.classList.add("signin");
}

});
document.addEventListener("DOMContentLoaded", () => {

    const signUp = document.getElementById("signUp");
    const signIn = document.getElementById("signIn");
    const container = document.getElementById("container");

    if(signUp && signIn && container){

        signUp.addEventListener("click", () => {
            container.classList.add("right-panel-active");
        });

        signIn.addEventListener("click", () => {
            container.classList.remove("right-panel-active");
        });

    }

});

const signUpMobile =
document.getElementById("signUpMobile");

const signInMobile =
document.getElementById("signInMobile");

if(signUpMobile){
    signUpMobile.onclick = () => {
        container?.classList.add("right-panel-active");
    };
}

if(signInMobile){
    signInMobile.onclick = () => {
        container?.classList.remove("right-panel-active");
    };
}

function showNotify(text){

    const popup =
    document.getElementById("notifyPopup");

    const notifyText =
    document.getElementById("notifyText");

    if(!popup || !notifyText) return;

    notifyText.innerText = text;

    popup.style.display = "flex";

    setTimeout(() => {
        popup.style.display = "none";
    }, 2000);

}

document.addEventListener("DOMContentLoaded",()=>{

    const msg =
    sessionStorage.getItem("loginSuccess");

    if(msg){

        showNotify(msg);

        sessionStorage.removeItem(
            "loginSuccess"
        );
    }

});
function isLoggedIn(){
    return !!localStorage.getItem("user");
}

function showLoginModal(){
    document.getElementById("loginModal").style.display = "flex";
}

function closeLoginModal(){
    document.getElementById("loginModal").style.display = "none";
}

function goLogin(){
    window.location.href = "login.html";
}
function requireLoginNav(e){
    const user = JSON.parse(localStorage.getItem("user"));

    if(!user){
        e.preventDefault();
        showLoginModal();
        return false;
    }

    return true;
}
document.addEventListener("DOMContentLoaded", () => {

    if(location.pathname.includes("menu_search.html")){

        if(!isLoggedIn()){
            window.location.href = "index.html";
            setTimeout(() => showLoginModal(), 100);
        }

    }

});
function handleMenuClick(e){
    e.preventDefault();

    if(!isLoggedIn()){
        showLoginModal();
        return;
    }

    window.location.href = "menu_search.html";
}
document.addEventListener("DOMContentLoaded", () => {
    loadFoodsFromExcel();
});