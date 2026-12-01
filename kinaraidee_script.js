let selectedRating = 0;
function safeQuery(selector){
    return document.querySelector(selector);
}
/* =========================
   ข้อมูลเมนูจาก Firebase
========================= */
let demoFoods = [];

function createCard(item) {
    const card = document.createElement("div");
    card.className = "card";
    card.dataset.name = item["ชื่ออาหาร"] || "";
    card.dataset.country = item["ประเทศ"] || "";

    const img = document.createElement("img");
    img.src = item["รูปภาพ"] || "food/default.jpg";
    img.alt = item["ชื่ออาหาร"] || "อาหาร";
    img.loading = "lazy";
    img.onerror = () => { img.src = "food/default.jpg"; };

    const body = document.createElement("div");
    body.className = "card-body";
    const title = document.createElement("h3");
    title.textContent = item["ชื่ออาหาร"] || "";
    const ingredients = document.createElement("p");
    ingredients.textContent = "วัตถุดิบ: " + (item["วัตถุดิบ"] || "-");
    body.append(title, ingredients);
    card.append(img, body);

    card.addEventListener("click", () => {
        const detail = [
            item["ประเทศ"] ? "🌏 " + item["ประเทศ"] : "",
            "วัตถุดิบ: " + (item["วัตถุดิบ"] || "-"),
            item["วิธีทำ"] ? "วิธีทำ: " + item["วิธีทำ"] : ""
        ].filter(Boolean).join("\n");
        showPopup("🍽 " + (item["ชื่ออาหาร"] || ""), detail);
    });
    return card;
}

function displayFoods(data) {
    ["food1Cards","food2Cards","food3Cards","food4Cards",
     "food5Cards","food6Cards","food7Cards"].forEach(id => {
        document.getElementById(id)?.replaceChildren();
    });

    const idMap = {
        "อาหารจานเดียว":"food1Cards", "อาหารตามสั่ง":"food1Cards",
        "เส้น":"food2Cards", "อาหารประเภทเส้น":"food2Cards",
        "อาหารคลีน":"food3Cards", "ของหวาน":"food4Cards",
        "เครื่องดื่ม":"food5Cards"
    };
    data.forEach(item => {
        const target = document.getElementById(idMap[item["หมวดหมู่"]]);
        if (target) target.appendChild(createCard(item));
    });
}

function displayRecommend(data) {
    const el = document.getElementById("recommendCards");
    if (!el) return;
    el.replaceChildren();
    [...data].sort(() => Math.random() - 0.5).slice(0, 6)
        .forEach(item => el.appendChild(createCard(item)));
}

window.setMenuFoods = function(foods) {
    demoFoods = Array.isArray(foods) ? foods : [];
    displayFoods(demoFoods);
    displayRecommend(demoFoods);
    const searchInput = document.getElementById("search");
    if (searchInput) searchInput.dispatchEvent(new Event("input"));
};

/* =========================
   Popup
========================= */

function showFoodDetail(name, ingredient, country, recipe = "") {
    showPopup("🍽 " + name,
        `${country ? "🌏 " + country + "\n" : ""}วัตถุดิบ : ${ingredient}${recipe ? "\nวิธีทำ : " + recipe : ""}`);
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
        `🌏 ${r["ประเทศ"] || ""}\nวัตถุดิบ : ${r["วัตถุดิบ"] || "-"}${r["วิธีทำ"] ? "\nวิธีทำ : " + r["วิธีทำ"] : ""}`);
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