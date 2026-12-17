// ======================= Small database (saved in the browser) =======================
// A real website keeps this on a server. Here it lives in localStorage so everything works without a backend.
let DB = {
    get: function(key, fallback) {
        try { let v = JSON.parse(localStorage.getItem("sn_" + key)); return v === null ? fallback : v; }
        catch (e) { return fallback; }
    },
    set: function(key, value) { localStorage.setItem("sn_" + key, JSON.stringify(value)); }
};

function hashPassword(text) {
    // Demo hash so passwords are never stored as plain text. A real site hashes on the server (bcrypt/argon2).
    let h1 = 0xdeadbeef, h2 = 0x41c6ce57, str = "staynest:" + text;
    for (let i = 0; i < str.length; i++) {
        let ch = str.charCodeAt(i);
        h1 = Math.imul(h1 ^ ch, 2654435761);
        h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16);
}
function esc(text) {
    return String(text).replace(/[&<>"']/g, function(c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; });
}
function money(n) { return "$" + Math.round(n).toLocaleString(); }
function uid(prefix) { return prefix + Date.now().toString(36).toUpperCase() + Math.floor(Math.random() * 90 + 10); }

// First visit: create the admin account and the starter listings (the admin can edit or delete them)
if (!DB.get("seeded", false)) {
    DB.set("users", [{ id: "U-ADMIN", name: "Admin", username: "admin", email: "admin@staynest.com", pw: hashPassword("Admin@123"), role: "admin", created: Date.now(), suspended: false }]);
    DB.set("bookings", []);
    DB.set("properties", [
        { id: "P1", name: "Pine Ridge Cabin", city: "Aspen", country: "USA", price: 180, beds: 2, baths: 1, guests: 4, scene: "dusk", house: "cabin", desc: "A warm timber cabin between the pines with a wood stove and a lake view from the deck." },
        { id: "P2", name: "Lakeside Loft", city: "Como", country: "Italy", price: 240, beds: 3, baths: 2, guests: 6, scene: "gold", house: "villa", desc: "Bright loft steps from the water, with a long terrace for slow breakfasts." },
        { id: "P3", name: "The Glass House", city: "Banff", country: "Canada", price: 310, beds: 2, baths: 2, guests: 4, scene: "night", house: "glass", desc: "Floor-to-ceiling glass facing the mountains. Perfect for stargazing." },
        { id: "P4", name: "Mirror Pond Villa", city: "Lucerne", country: "Switzerland", price: 280, beds: 4, baths: 3, guests: 8, scene: "day", house: "villa", desc: "A spacious villa beside a still pond with room for the whole family." },
        { id: "P5", name: "Timber Hall", city: "Chamonix", country: "France", price: 220, beds: 3, baths: 2, guests: 6, scene: "snow", house: "cabin", desc: "A snowy alpine lodge close to the lifts, with a big fireplace." },
        { id: "P6", name: "Linen Suite", city: "Lisbon", country: "Portugal", price: 130, beds: 1, baths: 1, guests: 2, scene: "dawn", house: "villa", desc: "A calm city suite with soft linen, tall windows and a quiet courtyard." },
        { id: "P7", name: "Black Pine Studio", city: "Hokkaido", country: "Japan", price: 160, beds: 1, baths: 1, guests: 2, scene: "mist", house: "glass", desc: "A minimal studio in a pine forest, with a deep soaking tub." },
        { id: "P8", name: "Stone Cottage", city: "Cotswolds", country: "UK", price: 150, beds: 2, baths: 1, guests: 4, scene: "forest", house: "cabin", desc: "A honey-stone cottage with a garden, open fire and village pub nearby." },
        { id: "P9", name: "Firepit Terrace", city: "Ubud", country: "Indonesia", price: 110, beds: 2, baths: 1, guests: 3, scene: "dusk", house: "villa", desc: "Open-air living above the rice fields with an evening firepit." }
    ]);
    DB.set("favs", []);
    DB.set("seeded", true);
}

// Upgrade older saved data (adds photo names and the reviews list)
if (DB.get("v", 1) < 2) {
    let list = DB.get("properties", []);
    list.forEach(function(p) {
        let m = /^P(\d)$/.exec(p.id);
        if (!p.photos) p.photos = m ? ["p" + m[1] + ".jpg", "p" + m[1] + "b.jpg", "p" + m[1] + "c.jpg"] : [];
    });
    DB.set("properties", list);
    DB.set("reviews", DB.get("reviews", []));
    DB.set("v", 2);
}
let session = DB.get("session", null);

function ratingOf(propId) {
    let list = DB.get("reviews", []).filter(function(r) { return r.propId === propId; });
    if (!list.length) return null;
    return { avg: list.reduce(function(s, r) { return s + r.rating; }, 0) / list.length, n: list.length };
}
function ratingText(propId) {
    let r = ratingOf(propId);
    return r ? r.avg.toFixed(1) + " (" + r.n + ")" : "New";
}

// Real photos: file names live in the Images folder, or paste a full web link
function photoUrl(name) { return /^https?:\/\//.test(name) ? name : "Images/" + name; }
function loadPhotos(names, done) {
    let found = [], left = names.length;
    if (!left) return done([]);
    names.forEach(function(name, i) {
        let options = [name];
        if (!/^https?:\/\//.test(name)) {
            // Also try .jpg .jpeg .png .webp so any saved picture works
            let base = name.replace(/\.[a-z]+$/i, "");
            [".jpg", ".jpeg", ".png", ".webp"].forEach(function(e) { if (base + e !== name) options.push(base + e); });
        }
        (function tryNext(k) {
            if (k >= options.length) { if (--left === 0) done(found.filter(Boolean)); return; }
            let img = new Image();
            img.onload = function() { found[i] = photoUrl(options[k]); if (--left === 0) done(found.filter(Boolean)); };
            img.onerror = function() { tryNext(k + 1); };
            img.src = photoUrl(options[k]);
        })(0);
    });
}
// Crossfading photos that pan and zoom by themselves (the animated picture stays underneath as a backup)
function startSlideshow(box, urls, dotHost) {
    if (!urls.length) return;
    let wrap = document.createElement("div");
    wrap.className = "photos";
    urls.forEach(function(u) {
        let d = document.createElement("div");
        d.className = "photo";
        d.style.backgroundImage = "url('" + u + "')";
        wrap.appendChild(d);
    });
    box.appendChild(wrap);
    let slides = Array.from(wrap.children), current = -1, timer = null, dots = [];
    let still = !window.gsap || window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (dotHost && urls.length > 1) {
        let bar = document.createElement("div");
        bar.className = "dots";
        urls.forEach(function(u, i) {
            let b = document.createElement("button");
            b.setAttribute("aria-label", "Photo " + (i + 1));
            b.addEventListener("click", function() { show(i); restart(); });
            bar.appendChild(b);
            dots.push(b);
        });
        dotHost.appendChild(bar);
    }
    function show(i) {
        let old = slides[current];
        dots.forEach(function(d, k) { d.classList.toggle("on", k === i); });
        if (still) {
            slides.forEach(function(s, k) { s.style.opacity = k === i ? 1 : 0; });
            current = i;
            return;
        }
        if (old && old !== slides[i]) { gsap.killTweensOf(old); gsap.to(old, { autoAlpha: 0, duration: 1.4 }); }
        gsap.killTweensOf(slides[i]);
        gsap.set(slides[i], { autoAlpha: 0 });
        gsap.to(slides[i], { autoAlpha: 1, duration: 1.4 });
        gsap.fromTo(slides[i], { scale: 1.02, xPercent: i % 2 ? 2.5 : -2.5, yPercent: i % 3 ? 1.5 : -1.5 }, { scale: 1.16, xPercent: i % 2 ? -2.5 : 2.5, yPercent: i % 3 ? -1.5 : 1.5, duration: 12, ease: "none" });
        current = i;
    }
    function restart() {
        clearInterval(timer);
        if (!still && urls.length > 1) timer = setInterval(function() { show((current + 1) % urls.length); }, 6000);
    }
    show(0);
    restart();
}

let amenities = ["Pool", "Wi-Fi", "Kitchen", "Parking", "Beach access", "Air conditioning"];


// ======================= Animated landscape pictures =======================
let presets = {
    dusk:   { sky: ["#1a2650", "#e0825a"], sun: ["#ffd9a0", 560, 250], stars: true,  m: ["#4a578a", "#34426f", "#222f55"], water: ["#4a5f96", "#16233f"], land: "#0b1325", cloud: "#ffd2b8", glow: "#ffc766" },
    night:  { sky: ["#070d22", "#25346b"], sun: ["#e8eefc", 600, 110], stars: true,  m: ["#25335f", "#1a264b", "#111a36"], water: ["#1d2c58", "#080e22"], land: "#060a18", cloud: "#6f82c0", glow: "#ffcf6e" },
    dawn:   { sky: ["#6e7fb8", "#ffc9a3"], sun: ["#fff1d6", 300, 270], stars: false, m: ["#8b8fb9", "#6c7099", "#4d5379"], water: ["#9aa6cf", "#3d4a78"], land: "#2a2f4f", cloud: "#ffffff", glow: "#ffd58a" },
    day:    { sky: ["#4b9fe0", "#cfeaf7"], sun: ["#fffbe0", 640, 90],  stars: false, m: ["#7aa4bd", "#58869f", "#3d6a80"], water: ["#69b5d8", "#2a6f95"], land: "#1f4a3a", cloud: "#ffffff", glow: "#ffe19a" },
    snow:   { sky: ["#9db4cf", "#eef3f8"], sun: ["#ffffff", 200, 120],  stars: false, m: ["#dfe8f1", "#bccbdb", "#93a8bf"], water: ["#b6c8da", "#6d88a5"], land: "#35475a", cloud: "#ffffff", glow: "#ffd98a" },
    forest: { sky: ["#87b9a0", "#e9f2d2"], sun: ["#fffbe0", 250, 160],  stars: false, m: ["#5f9079", "#477a65", "#2f5e4d"], water: ["#78b39d", "#2c6652"], land: "#173d30", cloud: "#ffffff", glow: "#ffd98a" },
    gold:   { sky: ["#3a2f66", "#ffb36b"], sun: ["#fff0b8", 400, 265], stars: false, m: ["#7b5f90", "#5e4a7b", "#43355f"], water: ["#e0a074", "#4a3560"], land: "#20193a", cloud: "#ffd2a8", glow: "#ffd27a" },
    mist:   { sky: ["#a9b9c4", "#e4ebee"], sun: null,                   stars: false, m: ["#b4c3cd", "#8fa3b0", "#6a8190"], water: ["#a0b5c1", "#587386"], land: "#26363f", cloud: "#ffffff", glow: "#ffd98a" }
};
let sceneCount = 0;

function seeded(seed) {
    let s = seed;
    return function() { s = (s * 9301 + 49297) % 233280; return s / 233280; };
}
function ridge(rand, baseY, amp, color, depth) {
    let pts = ["-60,380"];
    for (let x = -60; x <= 860; x += 46) pts.push(x + "," + Math.round(baseY - rand() * amp));
    pts.push("860,380");
    return '<g class="layer" data-depth="' + depth + '"><polygon points="' + pts.join(" ") + '" fill="' + color + '"/></g>';
}
function pine(x, y, h, color) {
    return '<polygon points="' + (x - h * .3) + "," + y + " " + x + "," + (y - h) + " " + (x + h * .3) + "," + y + '" fill="' + color + '"/>' +
           '<polygon points="' + (x - h * .22) + "," + (y - h * .5) + " " + x + "," + (y - h * 1.18) + " " + (x + h * .22) + "," + (y - h * .5) + '" fill="' + color + '"/>';
}
function houseShape(type, x, y, glow) {
    let s = '<g class="house" transform="translate(' + x + "," + y + ')">';
    if (type === "glass") {
        s += '<rect x="-92" y="-70" width="184" height="10" fill="#0d151b"/><rect x="-86" y="-60" width="172" height="60" fill="#1b2a33"/>' +
             '<rect class="win" x="-78" y="-54" width="104" height="48" fill="' + glow + '"/><rect class="win" x="34" y="-54" width="44" height="48" fill="' + glow + '" opacity=".75"/>';
    } else if (type === "villa") {
        s += '<rect x="-96" y="-56" width="192" height="56" fill="#d9d2c4"/><polygon points="-104,-56 -70,-86 70,-86 104,-56" fill="#8a4f3d"/>' +
             '<rect class="win" x="-80" y="-42" width="30" height="34" fill="' + glow + '"/><rect class="win" x="-30" y="-42" width="30" height="34" fill="' + glow + '"/><rect class="win" x="20" y="-42" width="30" height="34" fill="' + glow + '"/><rect x="66" y="-38" width="22" height="38" fill="#5b3a2c"/>';
    } else {
        s += '<rect x="48" y="-118" width="16" height="40" fill="#4b3a33"/><circle class="smoke" cx="56" cy="-126" r="7" fill="#ffffff" opacity=".35"/><circle class="smoke" cx="56" cy="-126" r="9" fill="#ffffff" opacity=".25"/>' +
             '<polygon points="-98,-50 0,-112 98,-50" fill="#3b2a24"/><rect x="-74" y="-50" width="148" height="50" fill="#6a4a38"/>' +
             '<rect class="win" x="-58" y="-38" width="34" height="30" fill="' + glow + '"/><rect class="win" x="24" y="-38" width="34" height="30" fill="' + glow + '"/><rect x="-12" y="-36" width="24" height="36" fill="#3b2a24"/>';
    }
    return s + "</g>";
}

function makeScene(preset, houseType, seed, houseX) {
    let p = presets[preset] || presets.dusk;
    let rand = seeded(seed || 7);
    let id = "sc" + (sceneCount++);
    let hx = houseX || 420;
    let svg = '<svg class="scene" viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs>' +
        '<linearGradient id="' + id + 's" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + p.sky[0] + '"/><stop offset="1" stop-color="' + p.sky[1] + '"/></linearGradient>' +
        '<linearGradient id="' + id + 'w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + p.water[0] + '"/><stop offset="1" stop-color="' + p.water[1] + '"/></linearGradient>' +
        '<radialGradient id="' + id + 'g"><stop offset="0" stop-color="' + (p.sun ? p.sun[0] : "#fff") + '" stop-opacity=".85"/><stop offset="1" stop-color="' + (p.sun ? p.sun[0] : "#fff") + '" stop-opacity="0"/></radialGradient></defs>' +
        '<rect width="800" height="500" fill="url(#' + id + 's)"/>';
    if (p.stars) for (let i = 0; i < 70; i++) svg += '<circle class="star" cx="' + Math.round(rand() * 800) + '" cy="' + Math.round(rand() * 230) + '" r="' + (rand() * 1.4 + .4).toFixed(1) + '" fill="#fff" opacity=".85"/>';
    if (p.sun) svg += '<g class="layer" data-depth="3"><circle cx="' + p.sun[1] + '" cy="' + p.sun[2] + '" r="110" fill="url(#' + id + 'g)"/><circle cx="' + p.sun[1] + '" cy="' + p.sun[2] + '" r="28" fill="' + p.sun[0] + '"/></g>';
    for (let i = 0; i < 3; i++) {
        let cx = 100 + i * 280 + rand() * 80, cy = 70 + rand() * 90;
        svg += '<g class="cloud" opacity=".55" fill="' + p.cloud + '"><ellipse cx="' + cx + '" cy="' + cy + '" rx="60" ry="14"/><ellipse cx="' + (cx + 30) + '" cy="' + (cy - 10) + '" rx="40" ry="14"/><ellipse cx="' + (cx - 34) + '" cy="' + (cy - 6) + '" rx="30" ry="10"/></g>';
    }
    svg += ridge(rand, 250, 110, p.m[0], 4) + ridge(rand, 290, 90, p.m[1], 8) + ridge(rand, 325, 60, p.m[2], 14);
    svg += '<rect y="345" width="800" height="155" fill="url(#' + id + 'w)"/>';
    if (p.sun) svg += '<ellipse class="ripple" cx="' + p.sun[1] + '" cy="385" rx="70" ry="7" fill="' + p.sun[0] + '" opacity=".4"/>';
    for (let i = 0; i < 9; i++) svg += '<rect class="ripple" x="' + Math.round(rand() * 700) + '" y="' + Math.round(365 + rand() * 90) + '" width="' + Math.round(40 + rand() * 90) + '" height="2" fill="#fff" opacity=".16"/>';
    svg += '<g class="layer" data-depth="18"><ellipse cx="' + hx + '" cy="354" rx="150" ry="16" fill="' + p.land + '"/>' + houseShape(houseType, hx, 352, p.glow);
    for (let i = 0; i < 5; i++) svg += pine(hx - 170 + i * 26 + rand() * 12, 354, 40 + rand() * 30, p.land);
    svg += "</g>";
    svg += '<g class="layer" data-depth="30"><polygon points="-20,500 -20,452 120,432 300,458 520,446 820,428 820,500" fill="' + p.land + '"/>';
    for (let i = 0; i < 9; i++) svg += pine(Math.round(rand() * 800), 470 + rand() * 20, 70 + rand() * 60, p.land);
    svg += "</g>";
    if (["day", "dawn", "gold", "forest", "mist"].includes(preset)) {
        for (let i = 0; i < 3; i++) svg += '<g class="bird"><path d="M0 0 q6 -7 12 0 q6 -7 12 0" fill="none" stroke="' + p.land + '" stroke-width="1.6" transform="translate(' + (40 + i * 60) + "," + Math.round(70 + rand() * 80) + ')"/></g>';
    }
    if (["dusk", "night", "forest", "gold"].includes(preset)) {
        for (let i = 0; i < 14; i++) svg += '<circle class="fly" cx="' + Math.round(rand() * 800) + '" cy="' + Math.round(300 + rand() * 150) + '" r="2.2" fill="' + p.glow + '" opacity=".8"/>';
    }
    if (preset === "snow") {
        for (let i = 0; i < 50; i++) svg += '<circle class="flake" cx="' + Math.round(rand() * 800) + '" cy="' + Math.round(rand() * 380) + '" r="' + (1 + rand() * 1.8).toFixed(1) + '" fill="#fff" opacity=".85"/>';
    }
    return svg + "</svg>";
}

// Fill every .scene-box (hero, banners, property header, sign in panel)
document.querySelectorAll(".scene-box").forEach(function(box) {
    box.innerHTML = makeScene(box.dataset.scene, box.dataset.house, Number(box.dataset.seed) || 5, Number(box.dataset.x) || 420);
});


document.querySelectorAll("[data-photos]").forEach(function(box) {
    loadPhotos(box.dataset.photos.split(","), function(urls) { startSlideshow(box, urls); });
});


// ======================= Navbar =======================
let navbar = document.getElementById("navbar");
let navLinks = document.getElementById("navLinks");
let navButtons = document.getElementById("navButtons");

if (navLinks && session && session.role === "admin") {
    navLinks.insertAdjacentHTML("beforeend", '<li><a href="admin.html"' + (location.pathname.endsWith("admin.html") ? ' class="active"' : "") + ">Admin</a></li>");
}
if (navLinks && session && session.role !== "admin") {
    let here = location.pathname.split("/").pop();
    [["trips.html", "My Trips"], ["favourites.html", "Saved"]].forEach(function(l) {
        navLinks.insertAdjacentHTML("beforeend", '<li><a href="' + l[0] + '"' + (here === l[0] ? ' class="active"' : "") + ">" + l[1] + "</a></li>");
    });
}
if (navLinks && !session) {
    navLinks.insertAdjacentHTML("beforeend", '<li class="only-mobile"><a href="auth.html#login">Log In</a></li>');
}
if (navLinks) {
    let current = location.pathname.split("/").pop() || "index.html";
    navLinks.querySelectorAll("a").forEach(function(a) { a.classList.toggle("active", a.getAttribute("href") === current); });
}
// Dark mode button
let themeBtn = document.getElementById("themeBtn");
function applyTheme(t) {
    document.documentElement.dataset.theme = t;
    if (themeBtn) themeBtn.innerHTML = t === "dark" ? '<i class="fa-solid fa-sun"></i>' : '<i class="fa-solid fa-moon"></i>';
}
applyTheme(DB.get("theme", "light"));
if (themeBtn) {
    themeBtn.addEventListener("click", function() {
        let t = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
        DB.set("theme", t);
        applyTheme(t);
    });
}
// Phone menu button
let menuBtn = document.getElementById("menuBtn");
if (menuBtn) {
    menuBtn.addEventListener("click", function() {
        menuBtn.setAttribute("aria-expanded", navbar.classList.toggle("open"));
    });
}
if (session && navButtons) {
    navButtons.innerHTML = "<span>Hi, " + esc(session.name.split(" ")[0]) + '</span><button id="logoutBtn">Log out</button>';
    document.getElementById("logoutBtn").addEventListener("click", function() {
        DB.set("session", null);
        location.href = "index.html";
    });
}
function updateNavbar() { if (navbar) navbar.classList.toggle("solid", window.scrollY > 40); }
window.addEventListener("scroll", updateNavbar);
updateNavbar();


// ======================= Home and Explore: property cards =======================
function buildCards(boxId, list) {
    let box = document.getElementById(boxId);
    if (!box) return;
    box.innerHTML = "";
    if (list.length === 0) {
        box.innerHTML = '<p class="empty">No properties match your search.</p>';
        return;
    }
    list.forEach(function(p, i) {
        let card = document.createElement("a");
        card.className = "card";
        card.href = "property.html?id=" + p.id;
        card.innerHTML =
            '<div class="thumb"><div class="scene-box" style="z-index:0" data-i="' + i + '"></div>' +
            '<span class="tag rate"><i class="fa-solid fa-star"></i> ' + ratingText(p.id) + "</span>" +
            '<span class="tag cost">' + money(p.price) + ' / night</span></div>' +
            '<div class="card-info"><h3>' + esc(p.name) + "</h3>" +
            '<p class="loc"><i class="fa-solid fa-location-dot"></i> ' + esc(p.city) + ", " + esc(p.country) + "</p>" +
            '<div class="card-stats"><div><span><i class="fa-solid fa-bed"></i> ' + p.beds + "</span><span><i class=\"fa-solid fa-bath\"></i> " + p.baths + "</span><span><i class=\"fa-solid fa-user\"></i> " + p.guests + "</span></div><b>View</b></div></div>";
        let sceneBox = card.querySelector(".scene-box");
        sceneBox.innerHTML = makeScene(p.scene, p.house, i * 7 + 3, 420);
        loadPhotos((p.photos || []).slice(0, 1), function(urls) { startSlideshow(sceneBox, urls); });
        if (window.gsap && window.matchMedia("(hover: hover)").matches) {
            card.addEventListener("mousemove", function(e) {
                let r = card.getBoundingClientRect();
                let x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
                gsap.to(card, { rotateY: x * 8, rotateX: -y * 8, y: -8, transformPerspective: 900, duration: 0.4, ease: "power2.out" });
            });
            card.addEventListener("mouseleave", function() { gsap.to(card, { rotateX: 0, rotateY: 0, y: 0, duration: 0.5 }); });
        }
        box.appendChild(card);
    });
}
buildCards("featuredGrid", DB.get("properties", []).slice(0, 3));

let searchBox = document.getElementById("searchLocation");
let sortBox = document.getElementById("sortBy");

function showExplore() {
    let text = searchBox.value.toLowerCase();
    let maxPrice = Number(document.getElementById("fPrice").value);
    let minBeds = Number(document.getElementById("fBeds").value);
    let guests = Number(document.getElementById("fGuests").value) || 1;
    let from = document.getElementById("fIn").value, to = document.getElementById("fOut").value;
    document.getElementById("fPriceOut").textContent = maxPrice >= 500 ? "Any price" : "up to " + money(maxPrice);
    let taken = DB.get("bookings", []).filter(function(b) { return b.status !== "cancelled"; });
    let list = DB.get("properties", []).filter(function(p) {
        if (!(p.name + " " + p.city + " " + p.country).toLowerCase().includes(text)) return false;
        if (maxPrice < 500 && p.price > maxPrice) return false;
        if (p.beds < minBeds || p.guests < guests) return false;
        if (from && to && taken.some(function(b) { return b.propId === p.id && b.checkIn < to && b.checkOut > from; })) return false;
        return true;
    });
    if (sortBox.value === "low") list.sort(function(a, b) { return a.price - b.price; });
    if (sortBox.value === "high") list.sort(function(a, b) { return b.price - a.price; });
    if (sortBox.value === "rating") list.sort(function(a, b) { return (ratingOf(b.id) ? ratingOf(b.id).avg : 0) - (ratingOf(a.id) ? ratingOf(a.id).avg : 0); });
    document.getElementById("resultCount").textContent = list.length + (list.length === 1 ? " stay found" : " stays found");
    buildCards("exploreGrid", list);
    if (window.gsap) gsap.from("#exploreGrid .card", { y: 40, autoAlpha: 0, stagger: 0.06, duration: 0.5, clearProps: "all" });
}
if (searchBox) {
    searchBox.value = new URLSearchParams(location.search).get("q") || "";
    ["searchLocation", "sortBy", "fIn", "fOut", "fGuests", "fBeds", "fPrice"].forEach(function(id) {
        document.getElementById(id).addEventListener("input", showExplore);
    });
    document.getElementById("fReset").addEventListener("click", function() {
        ["searchLocation", "fIn", "fOut"].forEach(function(id) { document.getElementById(id).value = ""; });
        document.getElementById("fGuests").value = 1;
        document.getElementById("fBeds").value = 0;
        document.getElementById("fPrice").value = 500;
        sortBox.value = "";
        showExplore();
    });
    showExplore();
}

let bandStats = document.querySelectorAll("[data-stat]");
if (bandStats.length) {
    let props = DB.get("properties", []);
    let numbers = {
        stays: props.length,
        countries: new Set(props.map(function(p) { return p.country; })).size,
        guests: DB.get("users", []).filter(function(u) { return u.role !== "admin" && !u.demo; }).length
    };
    bandStats.forEach(function(el) { el.dataset.count = numbers[el.dataset.stat]; el.textContent = numbers[el.dataset.stat]; });
    document.querySelectorAll("[data-chip]").forEach(function(el) { el.textContent = numbers[el.dataset.chip]; });
    let track = document.getElementById("marqueeTrack");
    if (track) {
        let names = props.map(function(p) { return "<span>" + esc(p.city) + "</span>"; }).join("");
        track.innerHTML = names + names;
    }
}

let heroExplore = document.getElementById("heroExplore");
if (heroExplore) {
    heroExplore.addEventListener("click", function() {
        let place = document.getElementById("heroLocation").value.trim();
        location.href = "explore.html" + (place ? "?q=" + encodeURIComponent(place) : "");
    });
}


// ======================= Sign in, Sign up, Forgot password =======================
let forms = { login: document.getElementById("loginForm"), signup: document.getElementById("signupForm"), forgot: document.getElementById("forgotForm") };
let sideText = {
    login: ["Your next adventure awaits", "Log in and pick up where you left off."],
    signup: ["Start your journey", "Create an account and discover unique stays around the world."],
    forgot: ["Your journey continues", "Reset your password and get back to planning your next stay."]
};
function say(id, text, type) {
    let box = document.getElementById(id);
    box.textContent = text;
    box.className = "msg " + (type || "");
}

if (forms.login) {
    function showForm(name) {
        if (!forms[name]) name = "login";
        Object.keys(forms).forEach(function(key) { forms[key].hidden = key !== name; });
        document.getElementById("sideTitle").textContent = sideText[name][0];
        document.getElementById("sideText").textContent = sideText[name][1];
        if (window.gsap) gsap.fromTo(forms[name], { y: 30, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.6, ease: "power3.out" });
    }
    document.querySelectorAll("[data-show]").forEach(function(link) {
        link.addEventListener("click", function(event) { event.preventDefault(); showForm(link.dataset.show); });
    });
    showForm(location.hash.replace("#", ""));
    window.addEventListener("hashchange", function() { showForm(location.hash.replace("#", "")); });

    // Log in (email or username)
    forms.login.addEventListener("submit", function(event) {
        event.preventDefault();
        let id = document.getElementById("loginId").value.trim().toLowerCase();
        let pw = hashPassword(document.getElementById("loginPw").value);
        let user = DB.get("users", []).find(function(u) { return u.email === id || u.username === id; });
        if (!user || user.pw !== pw) return say("loginMsg", "Email or password is not correct.", "bad");
        if (user.suspended) return say("loginMsg", "This account is suspended. Please contact support.", "bad");
        DB.set("session", { id: user.id, name: user.name, role: user.role });
        let next = sessionStorage.getItem("sn_next");
        sessionStorage.removeItem("sn_next");
        location.href = user.role === "admin" ? "admin.html" : (next || "explore.html");
    });

    // Sign up with a verification code (demo: the code is shown on screen because no email is sent)
    let otpBoxes = document.querySelectorAll(".otp input");
    let sentCode = "";
    otpBoxes.forEach(function(box, index) {
        box.addEventListener("input", function() { if (box.value && otpBoxes[index + 1]) otpBoxes[index + 1].focus(); });
    });
    document.getElementById("sendCode").addEventListener("click", function() {
        if (!document.getElementById("signupEmail").checkValidity() || !document.getElementById("signupEmail").value) return say("signupMsg", "Enter a valid email first.", "bad");
        sentCode = String(Math.floor(100000 + Math.random() * 900000));
        say("signupMsg", "Demo mode: your code is " + sentCode + ". A live site would email it.", "");
    });
    forms.signup.addEventListener("submit", function(event) {
        event.preventDefault();
        let users = DB.get("users", []);
        let email = document.getElementById("signupEmail").value.trim().toLowerCase();
        let username = document.getElementById("userName").value.trim().toLowerCase();
        let code = Array.from(otpBoxes).map(function(box) { return box.value; }).join("");
        if (users.some(function(u) { return u.email === email; })) return say("signupMsg", "An account with this email already exists.", "bad");
        if (users.some(function(u) { return u.username === username; })) return say("signupMsg", "That username is taken.", "bad");
        if (!sentCode || code !== sentCode) return say("signupMsg", "Tap Send code, then enter the 6-digit code.", "bad");
        if (document.getElementById("pw1").value !== document.getElementById("pw2").value) return say("signupMsg", "Passwords do not match.", "bad");
        let user = { id: uid("U"), name: document.getElementById("fullName").value.trim(), username: username, email: email, pw: hashPassword(document.getElementById("pw1").value), role: "guest", created: Date.now(), suspended: false };
        users.push(user);
        DB.set("users", users);
        DB.set("session", { id: user.id, name: user.name, role: "guest" });
        let next = sessionStorage.getItem("sn_next");
        sessionStorage.removeItem("sn_next");
        location.href = next || "explore.html";
    });

    // Forgot password: find the account, then set a new password
    forms.forgot.addEventListener("submit", function(event) {
        event.preventDefault();
        let users = DB.get("users", []);
        let user = users.find(function(u) { return u.email === document.getElementById("forgotEmail").value.trim().toLowerCase(); });
        let newBox = document.getElementById("newPwBox");
        if (!user) return say("forgotMsg", "No account uses this email.", "bad");
        if (newBox.hidden) {
            newBox.hidden = false;
            say("forgotMsg", "Demo mode: no email is sent. Choose your new password below.", "");
            return;
        }
        user.pw = hashPassword(document.getElementById("newPw").value);
        DB.set("users", users);
        say("forgotMsg", "Password changed. You can log in now.", "good");
    });
}


function renderReviews(p) {
    let reviews = DB.get("reviews", []).filter(function(r) { return r.propId === p.id; });
    let users = DB.get("users", []), info = ratingOf(p.id);
    document.getElementById("propRating").textContent = info ? "★ " + info.avg.toFixed(1) + " · " + info.n + (info.n === 1 ? " review" : " reviews") : "★ New · no reviews yet";
    document.getElementById("reviewList").innerHTML = reviews.length ? reviews.slice().reverse().map(function(r) {
        let u = users.find(function(x) { return x.id === r.userId; });
        return '<div class="review"><b>' + esc(u ? u.name : "Guest") + '</b> <span class="stars">' + "★".repeat(r.rating) + "☆".repeat(5 - r.rating) + "</span> <small>" + new Date(r.created).toLocaleDateString() + "</small><p>" + esc(r.text) + "</p></div>";
    }).join("") : '<p class="sub">No reviews yet.</p>';
    let booked = session && DB.get("bookings", []).some(function(b) { return b.userId === session.id && b.propId === p.id && b.status !== "cancelled"; });
    let done = session && reviews.some(function(r) { return r.userId === session.id; });
    document.getElementById("reviewForm").hidden = !(booked && !done);
    document.getElementById("reviewNote").textContent = !session ? "Log in to write a review." : done ? "Thanks, you already reviewed this stay." : booked ? "" : "Only guests who booked this stay can review it.";
}

// ======================= Property page =======================
let propBox = document.getElementById("propPage");

if (propBox) {
    let p = DB.get("properties", []).find(function(x) { return x.id === new URLSearchParams(location.search).get("id"); });
    if (!p) { location.href = "explore.html"; }
    else {
        document.title = "StayNest | " + p.name;
        document.getElementById("propName").textContent = p.name;
        document.getElementById("propPlace").textContent = p.city + ", " + p.country;
        document.getElementById("propPrice").textContent = money(p.price) + " per night";
        document.getElementById("propBeds").textContent = p.beds + " Beds";
        document.getElementById("propBaths").textContent = p.baths + " Baths";
        document.getElementById("propGuests").textContent = p.guests + " Guests";
        document.getElementById("propDesc").textContent = p.desc;
        document.getElementById("propScene").dataset.scene = p.scene;
        document.getElementById("propScene").innerHTML = makeScene(p.scene, p.house, 11, 560);
        loadPhotos(p.photos || [], function(urls) { startSlideshow(document.getElementById("propScene"), urls, document.querySelector(".prop-top")); });
        document.getElementById("amenList").innerHTML = amenities.map(function(a) { return '<span><i class="fa-solid fa-check"></i>' + a + "</span>"; }).join("");

        let heart = document.getElementById("heart");
        let favs = DB.get("favs", []);
        let favKey = (session ? session.id : "guest") + ":" + p.id;
        heart.classList.toggle("on", favs.includes(favKey));
        heart.addEventListener("click", function() {
            if (!session) {
                sessionStorage.setItem("sn_next", location.pathname.split("/").pop() + location.search);
                location.href = "auth.html#login";
                return;
            }
            favs = DB.get("favs", []);
            favs = favs.includes(favKey) ? favs.filter(function(f) { return f !== favKey; }) : favs.concat(favKey);
            DB.set("favs", favs);
            heart.classList.toggle("on");
        });

        let guestCount = 1, checkIn = document.getElementById("checkIn"), checkOut = document.getElementById("checkOut");
        let nights = 0;
        let today = new Date().toISOString().split("T")[0];
        checkIn.min = today;
        checkOut.min = today;
        function updateTotal() {
            document.getElementById("guestCount").textContent = guestCount;
            nights = Math.round((new Date(checkOut.value) - new Date(checkIn.value)) / 86400000);
            document.getElementById("totalPrice").textContent = nights > 0 ? money(nights * p.price) + " (" + nights + (nights === 1 ? " night)" : " nights)") : "Select dates";
        }
        document.getElementById("minus").addEventListener("click", function() { guestCount = Math.max(1, guestCount - 1); updateTotal(); });
        document.getElementById("plus").addEventListener("click", function() { guestCount = Math.min(p.guests, guestCount + 1); updateTotal(); });
        checkIn.addEventListener("change", function() { checkOut.min = checkIn.value; updateTotal(); });
        checkOut.addEventListener("change", updateTotal);

        renderReviews(p);
        document.getElementById("reviewForm").addEventListener("submit", function(e) {
            e.preventDefault();
            let reviews = DB.get("reviews", []);
            reviews.push({ id: uid("R"), propId: p.id, userId: session.id, rating: Number(document.getElementById("rStars").value), text: document.getElementById("rText").value.trim(), created: Date.now() });
            DB.set("reviews", reviews);
            e.target.reset();
            renderReviews(p);
        });

        let bookBtn = document.getElementById("bookBtn");
        bookBtn.textContent = session ? "Request to book" : "Log in to book";
        bookBtn.addEventListener("click", function() {
            if (!session) {
                sessionStorage.setItem("sn_next", location.pathname.split("/").pop() + location.search);
                location.href = "auth.html#login";
            } else if (session.role === "admin") {
                say("bookMsg", "Admins manage bookings from the dashboard. Use a guest account to book.", "bad");
            } else if (nights < 1) {
                say("bookMsg", "Choose a check-in and a later check-out date.", "bad");
            } else if (DB.get("bookings", []).some(function(b) { return b.propId === p.id && b.status !== "cancelled" && b.checkIn < checkOut.value && b.checkOut > checkIn.value; })) {
                say("bookMsg", "Sorry, these dates are already booked. Please choose other dates.", "bad");
            } else {
                let bookings = DB.get("bookings", []);
                let booking = { id: uid("SN"), userId: session.id, propId: p.id, checkIn: checkIn.value, checkOut: checkOut.value, guests: guestCount, total: nights * p.price, status: "pending", created: Date.now() };
                bookings.push(booking);
                DB.set("bookings", bookings);
                say("bookMsg", "Request sent! Booking " + booking.id + " is pending host approval.", "good");
            }
        });
    }
}


// ======================= My Trips and Saved stays =======================
let tripsBox = document.getElementById("tripsList");
let favBox = document.getElementById("favGrid");

if ((tripsBox || favBox) && !session) {
    sessionStorage.setItem("sn_next", location.pathname.split("/").pop());
    location.href = "auth.html#login";
}
function renderTrips() {
    let props = DB.get("properties", []);
    let mine = DB.get("bookings", []).filter(function(b) { return b.userId === session.id; }).reverse();
    tripsBox.innerHTML = mine.length ? "" : '<p class="empty">No trips yet. <a href="explore.html" style="text-decoration:underline">Find your first stay</a>.</p>';
    mine.forEach(function(b, i) {
        let p = props.find(function(x) { return x.id === b.propId; });
        if (!p) return;
        let row = document.createElement("div");
        row.className = "trip";
        row.innerHTML = '<div class="thumb"><div class="scene-box" style="z-index:0"></div></div><div><h3>' + esc(p.name) + "</h3><p class=\"loc\">" + esc(p.city) + ", " + esc(p.country) + "</p><p>" + b.checkIn + " to " + b.checkOut + " &middot; " + b.guests + (b.guests === 1 ? " guest" : " guests") + " &middot; <b>" + money(b.total) + '</b></p><p><span class="pill ' + b.status + '">' + b.status + '</span> <small>Booking ' + b.id + '</small></p></div><div class="trip-actions"><a href="property.html?id=' + p.id + '#reviews">' + (b.status === "cancelled" ? "View stay" : "Review") + "</a>" + (b.status !== "cancelled" ? '<button class="warn" data-cancel="' + b.id + '">Cancel</button>' : "") + "</div>";
        let sb = row.querySelector(".scene-box");
        sb.innerHTML = makeScene(p.scene, p.house, i * 5 + 2, 420);
        loadPhotos((p.photos || []).slice(0, 1), function(urls) { startSlideshow(sb, urls); });
        tripsBox.appendChild(row);
    });
}
if (tripsBox && session) {
    renderTrips();
    tripsBox.addEventListener("click", function(e) {
        let btn = e.target.closest("[data-cancel]");
        if (!btn || !confirm("Cancel this booking?")) return;
        let all = DB.get("bookings", []);
        all.find(function(b) { return b.id === btn.dataset.cancel; }).status = "cancelled";
        DB.set("bookings", all);
        renderTrips();
    });
}
if (favBox && session) {
    let keys = DB.get("favs", []).filter(function(k) { return k.indexOf(session.id + ":") === 0; }).map(function(k) { return k.split(":")[1]; });
    let list = DB.get("properties", []).filter(function(p) { return keys.includes(p.id); });
    buildCards("favGrid", list);
    if (!list.length) favBox.innerHTML = '<p class="empty">Nothing saved yet. Tap the heart on a stay to save it here.</p>';
}


// ======================= Destinations and Contact pages =======================
let destGrid = document.getElementById("destGrid");
if (destGrid) {
    let groups = {};
    DB.get("properties", []).forEach(function(p) { (groups[p.city] = groups[p.city] || []).push(p); });
    destGrid.innerHTML = Object.keys(groups).length ? "" : '<p class="empty">No destinations yet.</p>';
    Object.keys(groups).forEach(function(city, i) {
        let p = groups[city][0], n = groups[city].length;
        let a = document.createElement("a");
        a.className = "card dest";
        a.href = "explore.html?q=" + encodeURIComponent(city);
        a.innerHTML = '<div class="thumb"><div class="scene-box" style="z-index:0"></div></div><div class="card-info"><h3>' + esc(city) + '</h3><p class="loc">' + esc(p.country) + '</p><div class="card-stats"><span>' + n + (n === 1 ? " stay" : " stays") + "</span><b>Explore</b></div></div>";
        let sb = a.querySelector(".scene-box");
        sb.innerHTML = makeScene(p.scene, p.house, i * 11 + 4, 420);
        loadPhotos((p.photos || []).slice(0, 1), function(urls) { startSlideshow(sb, urls); });
        destGrid.appendChild(a);
    });
}
let contactForm = document.getElementById("contactForm");
if (contactForm) {
    if (session) {
        let me = DB.get("users", []).find(function(u) { return u.id === session.id; });
        if (me) { document.getElementById("cName").value = me.name; document.getElementById("cEmail").value = me.email; }
    }
    contactForm.addEventListener("submit", function(e) {
        e.preventDefault();
        let all = DB.get("messages", []);
        all.push({ id: uid("M"), name: document.getElementById("cName").value.trim(), email: document.getElementById("cEmail").value.trim(), subject: document.getElementById("cSubject").value.trim(), text: document.getElementById("cText").value.trim(), created: Date.now() });
        DB.set("messages", all);
        document.getElementById("cSubject").value = "";
        document.getElementById("cText").value = "";
        say("contactMsg", "Thank you! Your message was sent.", "good");
    });
}


// ======================= Admin dashboard (admin accounts only) =======================
let adminPage = document.getElementById("adminPage");

if (adminPage) {
    let statusColors = { confirmed: "#2f9e6b", pending: "#f4b04a", cancelled: "#d64545" };
    function nameOf(list, id, field) { let x = list.find(function(i) { return i.id === id; }); return x ? x[field] : "Deleted"; }
    function pill(text) { return '<span class="pill ' + text + '">' + text + "</span>"; }
    function dayKey(ms) { return new Date(ms).toISOString().split("T")[0]; }

    function renderOverview() {
        let users = DB.get("users", []), bookings = DB.get("bookings", []), props = DB.get("properties", []);
        let guests = users.filter(function(u) { return u.role !== "admin"; });
        let todayKey = dayKey(Date.now());
        let week = Date.now() - 7 * 86400000;
        let st = document.querySelectorAll(".stat h2");
        st[0].dataset.end = bookings.filter(function(b) { return b.status === "confirmed"; }).reduce(function(s, b) { return s + b.total; }, 0);
        st[1].dataset.end = bookings.filter(function(b) { return dayKey(b.created) === todayKey; }).length;
        st[2].dataset.end = guests.filter(function(u) { return !u.suspended; }).length;
        st[3].dataset.end = guests.filter(function(u) { return u.created > week; }).length;
        st.forEach(function(el) { el.textContent = (el === st[0] ? "$" : "") + Number(el.dataset.end).toLocaleString(); });

        // Last 7 days line chart
        let days = [], labels = [];
        for (let i = 6; i >= 0; i--) { let d = new Date(Date.now() - i * 86400000); days.push(dayKey(d.getTime())); labels.push(d.toLocaleDateString("en", { weekday: "short" })); }
        let rev = days.map(function(d) { return bookings.filter(function(b) { return b.status === "confirmed" && dayKey(b.created) === d; }).reduce(function(s, b) { return s + b.total; }, 0); });
        let cnt = days.map(function(d) { return bookings.filter(function(b) { return dayKey(b.created) === d; }).length; });
        function line(vals, color) {
            let max = Math.max.apply(null, vals.concat(1));
            return '<polyline class="line" fill="none" stroke="' + color + '" stroke-width="3" stroke-linejoin="round" points="' + vals.map(function(v, i) { return i * 50 + "," + (110 - v / max * 100); }).join(" ") + '"/>';
        }
        document.getElementById("lineChart").innerHTML = line(rev, "#2f9e6b") + line(cnt, "#2d5aa8");
        document.getElementById("lineAxis").innerHTML = labels.map(function(l) { return "<span>" + l + "</span>"; }).join("");

        // Bookings by city and country
        let byCity = {}, byCountry = {};
        bookings.forEach(function(b) {
            let pr = props.find(function(x) { return x.id === b.propId; });
            if (!pr) return;
            byCity[pr.city] = byCity[pr.city] || { ok: 0, other: 0 };
            byCity[pr.city][b.status === "confirmed" ? "ok" : "other"]++;
            byCountry[pr.country] = (byCountry[pr.country] || 0) + 1;
        });
        let cities = Object.keys(byCity).sort(function(a, b) { return byCity[b].ok + byCity[b].other - byCity[a].ok - byCity[a].other; }).slice(0, 5);
        let maxC = Math.max.apply(null, cities.map(function(c) { return byCity[c].ok + byCity[c].other; }).concat(1));
        document.getElementById("cityChart").innerHTML = cities.length ? cities.map(function(c) {
            return '<div class="col"><div class="pair"><i style="height:' + byCity[c].ok / maxC * 100 + '%;background:#2f9e6b"></i><i style="height:' + byCity[c].other / maxC * 100 + '%;background:#f4b04a"></i></div><small>' + esc(c) + "</small></div>";
        }).join("") : '<p class="empty" style="width:100%;align-self:center">No bookings yet</p>';
        let countries = Object.keys(byCountry).sort(function(a, b) { return byCountry[b] - byCountry[a]; }).slice(0, 5);
        document.getElementById("countryList").innerHTML = countries.length ? countries.map(function(c) {
            return "<li><span>" + esc(c) + '</span><em style="width:' + byCountry[c] / byCountry[countries[0]] * 100 + '%"></em><b>' + byCountry[c] + "</b></li>";
        }).join("") : '<li class="empty">No bookings yet</li>';

        // Status pie
        let counts = { confirmed: 0, pending: 0, cancelled: 0 };
        bookings.forEach(function(b) { counts[b.status]++; });
        let total = bookings.length, at = 0, stops = [];
        Object.keys(counts).forEach(function(k) { if (counts[k]) { stops.push(statusColors[k] + " " + at + "% " + (at += counts[k] / total * 100) + "%"); } });
        document.getElementById("pie").style.background = total ? "conic-gradient(" + stops.join(",") + ")" : "#dfe5e8";
        document.getElementById("legend").innerHTML = Object.keys(counts).map(function(k) {
            return '<li style="--c:' + statusColors[k] + '">' + k + " " + (total ? Math.round(counts[k] / total * 100) : 0) + "% (" + counts[k] + ")</li>";
        }).join("");

        document.getElementById("recentBody").innerHTML = bookingRows(bookings.slice().reverse().slice(0, 6), users, props);
    }

    function bookingRows(list, users, props) {
        if (!list.length) return '<tr><td colspan="7" class="empty">No bookings yet. Guests will appear here when they book a stay.</td></tr>';
        return list.map(function(b) {
            return "<tr><td>" + b.id + "</td><td>" + esc(nameOf(users, b.userId, "name")) + "</td><td>" + esc(nameOf(props, b.propId, "name")) + "</td><td>" + b.checkIn + " to " + b.checkOut + "</td><td>" + money(b.total) + "</td><td>" + pill(b.status) + "</td><td>" +
                (b.status !== "confirmed" ? '<button data-b="' + b.id + '" data-s="confirmed">Confirm</button>' : "") +
                (b.status !== "cancelled" ? '<button class="warn" data-b="' + b.id + '" data-s="cancelled">Cancel</button>' : "") + "</td></tr>";
        }).join("");
    }
    function renderBookings() {
        document.getElementById("bookingsBody").innerHTML = bookingRows(DB.get("bookings", []).slice().reverse(), DB.get("users", []), DB.get("properties", []));
    }
    function renderUsers() {
        let rows = DB.get("users", []).filter(function(u) { return u.role !== "admin"; }).map(function(u) {
            return "<tr><td>" + esc(u.name) + "</td><td>" + esc(u.email) + "</td><td>" + new Date(u.created).toLocaleDateString() + "</td><td>" + pill(u.suspended ? "suspended" : "active") + '</td><td><button data-u="' + u.id + '">' + (u.suspended ? "Restore" : "Suspend") + "</button></td></tr>";
        });
        document.getElementById("usersBody").innerHTML = rows.length ? rows.join("") : '<tr><td colspan="5" class="empty">No guests have signed up yet.</td></tr>';
    }
    function renderListings() {
        document.getElementById("listingsBody").innerHTML = DB.get("properties", []).map(function(p) {
            return "<tr><td>" + esc(p.name) + "</td><td>" + esc(p.city) + ", " + esc(p.country) + "</td><td>" + money(p.price) + '</td><td><button class="warn" data-p="' + p.id + '">Delete</button></td></tr>';
        }).join("");
    }
    function renderReviewsAdmin() {
    let reviews = DB.get("reviews", []), users = DB.get("users", []), props = DB.get("properties", []);
    document.getElementById("reviewsBody").innerHTML = reviews.length ? reviews.slice().reverse().map(function(r) {
        return "<tr><td>" + esc(nameOf(users, r.userId, "name")) + "</td><td>" + esc(nameOf(props, r.propId, "name")) + "</td><td>" + "★".repeat(r.rating) + "</td><td>" + esc(r.text) + '</td><td><button class="warn" data-r="' + r.id + '">Delete</button></td></tr>';
    }).join("") : '<tr><td colspan="5" class="empty">No reviews yet.</td></tr>';
}
function renderMessages() {
    let list = DB.get("messages", []);
    document.getElementById("messagesBody").innerHTML = list.length ? list.slice().reverse().map(function(m) {
        return "<tr><td>" + esc(m.name) + "<br><small>" + esc(m.email) + "</small></td><td>" + esc(m.subject) + "</td><td>" + esc(m.text) + "</td><td>" + new Date(m.created).toLocaleDateString() + '</td><td><button class="warn" data-m="' + m.id + '">Delete</button></td></tr>';
    }).join("") : '<tr><td colspan="5" class="empty">No messages yet.</td></tr>';
}
let renderers = { messages: renderMessages, overview: renderOverview, bookings: renderBookings, users: renderUsers, listings: renderListings, reviews: renderReviewsAdmin };

    function openTab(name) {
        document.querySelectorAll(".tab").forEach(function(t) { t.classList.toggle("show", t.id === "tab-" + name); });
        document.querySelectorAll(".side a[data-tab]").forEach(function(a) { a.classList.toggle("on", a.dataset.tab === name); });
        renderers[name]();
        if (window.gsap) {
            gsap.from("#tab-" + name + " .stat, #tab-" + name + " .chart, #tab-" + name + " .recent, #tab-" + name + " .panel", { y: 30, autoAlpha: 0, stagger: 0.07, duration: 0.6, clearProps: "transform,opacity,visibility" });
            if (name === "overview") animateCharts();
        }
    }
    document.querySelectorAll(".side a[data-tab]").forEach(function(a) {
        a.addEventListener("click", function() { openTab(a.dataset.tab); });
    });
    document.getElementById("adminLogout").addEventListener("click", function() { DB.set("session", null); location.href = "auth.html#login"; });

    // One click handler for every action button in the tables
    adminPage.addEventListener("click", function(event) {
        let btn = event.target.closest("button");
        if (!btn) return;
        let current = document.querySelector(".tab.show").id.replace("tab-", "");
        if (btn.dataset.b) {
            let bookings = DB.get("bookings", []);
            bookings.find(function(b) { return b.id === btn.dataset.b; }).status = btn.dataset.s;
            DB.set("bookings", bookings);
        } else if (btn.dataset.u) {
            let users = DB.get("users", []);
            let u = users.find(function(x) { return x.id === btn.dataset.u; });
            u.suspended = !u.suspended;
            DB.set("users", users);
        } else if (btn.dataset.p) {
            DB.set("properties", DB.get("properties", []).filter(function(p) { return p.id !== btn.dataset.p; }));
        } else if (btn.dataset.m) {
            DB.set("messages", DB.get("messages", []).filter(function(m) { return m.id !== btn.dataset.m; }));
        } else if (btn.dataset.r) {
            DB.set("reviews", DB.get("reviews", []).filter(function(r) { return r.id !== btn.dataset.r; }));
        } else if (btn.id === "demoOn") {
            // Demo data for presentations. Every demo record is marked so it can be removed later.
            let names = ["Meera Roi", "Raj Kumar", "Saurya Raj", "Ananya Singh", "Leo Martin", "Sofia Rossi"];
            let users = DB.get("users", []), props = DB.get("properties", []), bookings = DB.get("bookings", []);
            names.forEach(function(n, i) { users.push({ id: "U-DEMO" + i, name: n, username: "demo" + i, email: "demo" + i + "@example.com", pw: "", role: "guest", created: Date.now() - i * 86400000, suspended: false, demo: true }); });
            for (let i = 0; i < 16; i++) {
                let pr = props[i % props.length], nights = 2 + i % 4;
                bookings.push({ id: "SN-DEMO" + i, userId: "U-DEMO" + (i % 6), propId: pr.id, checkIn: "2027-01-1" + (i % 9), checkOut: "2027-01-2" + (i % 9), guests: 2, total: nights * pr.price, status: ["confirmed", "confirmed", "pending", "cancelled"][i % 4], created: Date.now() - (i % 7) * 86400000, demo: true });
            }
            let reviews = DB.get("reviews", []);
            ["Beautiful place and a very kind host.", "Quiet, clean and exactly as described.", "Great views. We would stay again."].forEach(function(t, i) {
                reviews.push({ id: "R-DEMO" + i, propId: props[i % props.length].id, userId: "U-DEMO" + i, rating: 5 - i % 2, text: t, created: Date.now(), demo: true });
            });
            DB.set("reviews", reviews);
            DB.set("users", users); DB.set("bookings", bookings);
        } else if (btn.id === "demoOff") {
            DB.set("users", DB.get("users", []).filter(function(u) { return !u.demo; }));
            DB.set("bookings", DB.get("bookings", []).filter(function(b) { return !b.demo; }));
            DB.set("reviews", DB.get("reviews", []).filter(function(r) { return !r.demo; }));
        } else return;
        renderers[current]();
        if (current === "overview" && window.gsap) animateCharts();
    });

    // Add a new listing
    document.getElementById("listingForm").addEventListener("submit", function(event) {
        event.preventDefault();
        let f = event.target.elements, props = DB.get("properties", []);
        props.push({ id: uid("P"), name: f.name.value.trim(), city: f.city.value.trim(), country: f.country.value.trim(), price: Number(f.price.value), beds: Number(f.beds.value), baths: Number(f.baths.value), guests: Number(f.guests.value), photos: f.photos.value.split(",").map(function(s) { return s.trim(); }).filter(Boolean), scene: f.scene.value, house: f.house.value, desc: f.desc.value.trim() });
        DB.set("properties", props);
        event.target.reset();
        renderListings();
    });
    openTab("overview");
}


// ======================= GSAP animations =======================
function animateCharts() {
    document.querySelectorAll(".stat h2").forEach(function(el, i) {
        let counter = { v: 0 }, end = Number(el.dataset.end) || 0;
        gsap.to(counter, { v: end, duration: 1.6, ease: "power2.out", onUpdate: function() { el.textContent = (i === 0 ? "$" : "") + Math.round(counter.v).toLocaleString(); } });
    });
    gsap.from(".pair i", { scaleY: 0, duration: 1, stagger: 0.08, ease: "back.out(1.4)" });
    gsap.from("#pie", { rotation: -180, scale: 0.4, autoAlpha: 0, duration: 1.2, ease: "power3.out" });
    gsap.from(".rows em", { scaleX: 0, duration: 1, stagger: 0.1 });
    document.querySelectorAll(".line").forEach(function(path) {
        let length = path.getTotalLength() || 400;
        gsap.fromTo(path, { strokeDasharray: length, strokeDashoffset: length }, { strokeDashoffset: 0, duration: 1.8, ease: "power2.inOut" });
    });
}

if (window.gsap && window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
    let has = function(selector) { return document.querySelector(selector); };

    // Entrance animations (these always play)
    // Page fade and a thin scroll progress bar
    gsap.from("body", { opacity: 0, duration: 0.5, clearProps: "opacity" });
    window.addEventListener("pageshow", function() { gsap.set("body", { opacity: 1 }); });
    document.addEventListener("click", function(e) {
        let a = e.target.closest("a");
        if (!a || !a.href || a.target || e.metaKey || e.ctrlKey || a.hasAttribute("data-show")) return;
        let u = new URL(a.href, location.href);
        if (u.protocol.indexOf("http") === 0 && u.origin !== location.origin) return;
        if (u.pathname === location.pathname && u.hash) return;
        e.preventDefault();
        gsap.to("body", { opacity: 0, duration: 0.25, onComplete: function() { location.href = a.href; } });
    });
    let bar = document.createElement("div");
    bar.id = "progress";
    document.body.appendChild(bar);
    gsap.to(bar, { scaleX: 1, ease: "none", scrollTrigger: { start: 0, end: "max", scrub: 0.3 } });

    // Headline appears word by word
    document.querySelectorAll(".hero h1").forEach(function(h) {
        h.innerHTML = h.textContent.trim().split(" ").map(function(w) { return '<span class="w"><span>' + w + "</span></span>"; }).join(" ");
    });
    document.querySelectorAll("[data-count]").forEach(function(el) {
        let counter = { v: 0 }, end = Number(el.dataset.count);
        gsap.to(counter, { v: end, duration: 1.8, ease: "power2.out", scrollTrigger: { trigger: el, start: "top 90%", once: true }, onUpdate: function() { el.textContent = Math.round(counter.v); } });
    });

    document.querySelectorAll(".title").forEach(function(h) {
        h.innerHTML = h.textContent.trim().split(" ").map(function(w) { return '<span class="w"><span>' + w + "</span></span>"; }).join(" ");
        gsap.from(h.querySelectorAll(".w span"), { yPercent: 115, stagger: 0.07, duration: 0.9, ease: "power3.out", scrollTrigger: { trigger: h, start: "top 92%", once: true } });
    });
    // The navbar slides away when scrolling down and returns when scrolling up
    let lastY = 0;
    window.addEventListener("scroll", function() {
        if (!navbar || navbar.classList.contains("open")) return;
        let y = window.scrollY;
        gsap.to(navbar, { yPercent: y > lastY && y > 400 ? -100 : 0, duration: 0.4, overwrite: "auto" });
        lastY = y;
    });
    // Buttons lean toward the mouse
    if (window.matchMedia("(hover: hover)").matches) {
        document.querySelectorAll(".btn").forEach(function(btn) {
            btn.addEventListener("mousemove", function(e) {
                let r = btn.getBoundingClientRect();
                gsap.to(btn, { x: (e.clientX - r.left - r.width / 2) * 0.25, y: (e.clientY - r.top - r.height / 2) * 0.35, duration: 0.3 });
            });
            btn.addEventListener("mouseleave", function() { gsap.to(btn, { x: 0, y: 0, duration: 0.6, ease: "elastic.out(1,0.5)" }); });
        });
    }
    if (has(".hero")) {
        gsap.to(".hero .scene-box", { yPercent: 12, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
        gsap.from(".chip", { x: 60, autoAlpha: 0, stagger: 0.2, duration: 0.9, delay: 1.6 });
    }
    if (has(".banner")) gsap.to(".banner .scene-box", { yPercent: 10, ease: "none", scrollTrigger: { trigger: ".banner", start: "top bottom", end: "bottom top", scrub: true } });
    if (has(".hero")) {
        gsap.timeline({ defaults: { duration: 1, ease: "power3.out" } })
            .from("#navbar", { y: -80, autoAlpha: 0 })
            .from(".hero h1 .w span", { yPercent: 115, stagger: 0.12, duration: 1.1 }, "-=0.5")
            .from(".hero p", { y: 40, autoAlpha: 0 }, "-=0.7")
            .from(".search-bar", { y: 40, autoAlpha: 0, scale: 0.94 }, "-=0.7");
        gsap.from(".features div", { y: 50, autoAlpha: 0, stagger: 0.15, duration: 0.8, scrollTrigger: { trigger: ".features", start: "top 92%", once: true } });
        gsap.from(".banner > *:not(.scene-box)", { x: -60, autoAlpha: 0, stagger: 0.15, duration: 0.9, scrollTrigger: { trigger: ".banner", start: "top 85%", once: true } });
    }
    if (has(".grid .card")) {
        ScrollTrigger.batch(".grid .card", { start: "top 92%", once: true, onEnter: function(cards) {
            gsap.from(cards, { y: 70, autoAlpha: 0, stagger: 0.12, duration: 0.8, ease: "power3.out", clearProps: "all" });
            gsap.from(cards.map(function(c) { return c.querySelector(".thumb"); }), { clipPath: "inset(100% 0 0 0)", stagger: 0.12, duration: 1.1, ease: "power4.out", clearProps: "clipPath" });
        } });
    }
    if (has(".reveal")) ScrollTrigger.batch(".reveal", { start: "top 92%", once: true, onEnter: function(els) { gsap.from(els, { y: 50, autoAlpha: 0, stagger: 0.12, duration: 0.8, ease: "power3.out", clearProps: "transform,opacity,visibility" }); } });
    if (has(".page-hero")) gsap.from(".page-hero h1, .page-hero p", { y: 50, autoAlpha: 0, stagger: 0.15, duration: 1 });
    if (has(".notfound")) gsap.from(".notfound h1, .notfound p, .notfound .btn", { y: 40, autoAlpha: 0, stagger: 0.15, duration: 0.9 });
    if (has(".page-top")) gsap.from(".top-row > *", { y: 30, autoAlpha: 0, stagger: 0.12, duration: 0.8 });
    if (has(".auth")) gsap.from(".auth-img h2, .auth-img p, .auth-side .logo", { y: 40, autoAlpha: 0, stagger: 0.15, duration: 1 });
    if (has(".prop")) {
        gsap.from(".prop-top h1, .prop-top p", { y: 50, autoAlpha: 0, stagger: 0.15, duration: 1 });
        gsap.from(".prop .panel", { y: 50, autoAlpha: 0, stagger: 0.12, duration: 0.8, delay: 0.3, clearProps: "all" });
        gsap.from(".amen span", { scale: 0.8, autoAlpha: 0, stagger: 0.06, delay: 0.7 });
    }
    if (has(".admin")) { gsap.from(".side a", { x: -30, autoAlpha: 0, stagger: 0.06, duration: 0.6 }); }

    // Slow loops that always run (still skipped for "reduce motion")
    gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", function() {
        if (has("#marqueeTrack")) gsap.to("#marqueeTrack", { xPercent: -50, duration: 40, ease: "none", repeat: -1 });
        gsap.to(".chip", { y: -10, duration: 2.4, ease: "sine.inOut", yoyo: true, repeat: -1, stagger: 0.5 });
    });

    // Moving pictures (skipped only for visitors who turned on "reduce motion")
    gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", function() {
        document.querySelectorAll(".scene").forEach(function(svg) {
            let big = svg.closest(".hero, .auth-img, .prop-top, .banner, .page-hero, .notfound");
            gsap.utils.toArray(svg.querySelectorAll(".cloud")).forEach(function(c, i) {
                gsap.fromTo(c, { x: -90 }, { x: 90 + i * 30, duration: 28 + i * 9, ease: "sine.inOut", yoyo: true, repeat: -1 });
            });
            gsap.to(svg.querySelectorAll(".ripple"), { x: "+=30", duration: 3, ease: "sine.inOut", yoyo: true, repeat: -1, stagger: { each: 0.25, from: "random" } });
            gsap.to(svg.querySelectorAll(".win"), { opacity: 0.7, duration: 1.4, ease: "sine.inOut", yoyo: true, repeat: -1, stagger: { each: 0.5, from: "random" } });
            gsap.fromTo(svg.querySelectorAll(".smoke"), { y: 0, opacity: 0.4, scale: 0.6 }, { y: -50, opacity: 0, scale: 2.2, duration: 4, repeat: -1, stagger: 1.6, ease: "power1.out", transformOrigin: "50% 50%" });
            gsap.fromTo(svg.querySelectorAll(".bird"), { x: -120 }, { x: 960, duration: "random(26,40)", repeat: -1, ease: "none", stagger: 3 });
            gsap.to(svg.querySelectorAll(".fly"), { x: "random(-40,40)", y: "random(-30,30)", opacity: "random(0.15,1)", duration: "random(2,4)", repeat: -1, yoyo: true, ease: "sine.inOut", stagger: { each: 0.2, from: "random" } });
            gsap.to(svg.querySelectorAll(".flake"), { y: "+=130", x: "random(-25,25)", duration: "random(4,8)", repeat: -1, ease: "none", stagger: { each: 0.1, from: "random" } });
            if (big) {
                gsap.to(svg.querySelectorAll(".star"), { opacity: 0.15, duration: 1.2, yoyo: true, repeat: -1, stagger: { each: 0.05, from: "random" } });
                gsap.fromTo(svg, { scale: 1.02 }, { scale: 1.12, duration: 20, ease: "sine.inOut", yoyo: true, repeat: -1 });
            }
        });

        // Depth effect: the layers slide at different speeds when the mouse moves over a big picture
        document.querySelectorAll(".hero, .auth-img, .prop-top, .page-hero").forEach(function(area) {
            area.addEventListener("mousemove", function(e) {
                let mx = e.clientX / window.innerWidth - 0.5;
                area.querySelectorAll(".layer").forEach(function(layer) {
                    gsap.to(layer, { x: -mx * layer.dataset.depth * 2.2, duration: 1.2, ease: "power2.out", overwrite: "auto" });
                });
            });
        });
    });
    window.addEventListener("load", function() { ScrollTrigger.refresh(); });
}
