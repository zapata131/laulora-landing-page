/**
 * Laura Navarro Lora - Core Interactivity Engine
 * Handles themes, mobile navigation, and animations.
 */

/* --- Theme Management --- */
const track = (name, params) => { if (typeof gtag === "function") gtag("event", name, params); };
const themeToggle = document.getElementById("theme-toggle");
const html = document.documentElement;
const themeIcon = themeToggle ? themeToggle.querySelector("i") : null;

// Saved choice first, otherwise follow the device setting.
// (An inline script in each page's <head> sets the same value before first paint.)
const systemDark = window.matchMedia("(prefers-color-scheme: dark)");
const systemTheme = () => (systemDark.matches ? "dark" : "light");
const initialTheme = localStorage.getItem("theme") || systemTheme();

let kawaiiFontLoaded = false;
function ensureKawaiiFont(theme) {
    if (theme !== "kawaii" || kawaiiFontLoaded) return;
    kawaiiFontLoaded = true;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "https://fonts.googleapis.com/css2?family=Quicksand:wght@500;700&display=swap";
    document.head.appendChild(link);
}

html.setAttribute("data-theme", initialTheme);
updateThemeIcon(initialTheme);
ensureKawaiiFont(initialTheme);

// Keep following the device while the visitor hasn't picked a theme themselves
systemDark.addEventListener("change", () => {
    if (localStorage.getItem("theme")) return;
    html.setAttribute("data-theme", systemTheme());
    updateThemeIcon(systemTheme());
});

if (themeToggle) {
    themeToggle.addEventListener("click", () => {
        const currentTheme = html.getAttribute("data-theme");
        let newTheme;

        if (currentTheme === "light") {
            newTheme = "dark";
        } else if (currentTheme === "dark") {
            newTheme = "kawaii";
        } else {
            newTheme = "light";
        }

        html.setAttribute("data-theme", newTheme);
        localStorage.setItem("theme", newTheme);
        updateThemeIcon(newTheme);
        ensureKawaiiFont(newTheme);
        track("theme_change", { theme: newTheme, source: "toggle" });
    });
}

function updateThemeIcon(theme) {
    if (!themeIcon) return;
    // Remove all possible icons first
    themeIcon.className = "";

    if (theme === "dark") {
        themeIcon.className = "icon icon-sun";
    } else if (theme === "kawaii") {
        themeIcon.className = "icon icon-cat";
    } else {
        themeIcon.className = "icon icon-moon";
    }

}


/* --- Kawaii Mode Easter Egg --- */
const easterEgg = document.getElementById("easter-egg");
let eggClicks = 0;
let eggTimeout;

if (easterEgg) {
    easterEgg.addEventListener("click", () => {
        const currentTheme = html.getAttribute("data-theme");
        const newTheme = currentTheme === "kawaii" ? (localStorage.getItem("theme") || systemTheme()) : "kawaii";

        html.setAttribute("data-theme", newTheme);
        updateThemeIcon(newTheme);
        ensureKawaiiFont(newTheme);
        track("theme_change", { theme: newTheme, source: "easter_egg" });
    });
}


// Sparkle trail effect for Kawaii mode
let lastSparkle = 0;
document.addEventListener("mousemove", (e) => {
    if (html.getAttribute("data-theme") !== "kawaii") return;

    // Throttle for performance
    const now = Date.now();
    if (now - lastSparkle < 50) return;
    lastSparkle = now;

    const sparkle = document.createElement("span");
    const symbols = ["✨", "🌸"];
    sparkle.innerHTML = symbols[Math.floor(Math.random() * symbols.length)];
    Object.assign(sparkle.style, {
        position: "fixed",
        left: `${e.clientX}px`,
        top: `${e.clientY}px`,
        pointerEvents: "none",
        fontSize: `${Math.random() * 20 + 10}px`,
        zIndex: "9999",
        transition: "opacity 1s ease-out, transform 1s ease-out"
    });

    document.body.appendChild(sparkle);

    requestAnimationFrame(() => {
        sparkle.style.opacity = "0";
        sparkle.style.transform = `translate(${(Math.random() - 0.5) * 100}px, ${(Math.random() - 0.5) * 100}px) scale(0)`;
    });

    setTimeout(() => sparkle.remove(), 1000);
});

/* --- Navigation Management --- */

// Toggle mobile main navigation
function toggleMenu() {
    const elements = [".nav-links", ".hamburger"];
    elements.forEach(selector => {
        const el = document.querySelector(selector);
        if (el) el.classList.toggle("open");
    });
    const burger = document.querySelector(".hamburger");
    if (burger) burger.setAttribute("aria-expanded", burger.classList.contains("open"));
}

// Close mobile menu on link click
document.querySelectorAll(".nav-links a").forEach(link => {
    link.addEventListener("click", () => {
        const elements = [".nav-links", ".hamburger"];
        elements.forEach(selector => {
            const el = document.querySelector(selector);
            if (el) el.classList.remove("open");
        });
    });
});

// Mobile Guide Nav dropdown toggle
document.addEventListener("click", (e) => {
    const guideNav = document.querySelector(".guide-nav");
    const activeLink = document.querySelector(".guide-nav-link.active");

    if (guideNav && activeLink && window.innerWidth < 768) {
        if (activeLink.contains(e.target)) {
            e.preventDefault();
            guideNav.classList.toggle("open");
        } else if (!guideNav.contains(e.target)) {
            guideNav.classList.remove("open");
        }
    }
});

/* --- Guide maps: "Show on map" buttons and less cluttered labels --- */
// Pages with a Leaflet map expose window.guideMap and window.guideMarkers ({ id: marker }).
window.addEventListener("load", () => {
    const map = window.guideMap;
    const markers = window.guideMarkers;
    if (!map || !markers) return;

    const mapEl = map.getContainer();

    // Hide marker names when zoomed out, so the city centre isn't a pile of labels
    if (window.guideLabelZoom) {
        const toggleLabels = () =>
            mapEl.classList.toggle("hide-marker-labels", map.getZoom() < window.guideLabelZoom);
        map.on("zoomend", toggleLabels);
        toggleLabels();
    }

    // Open with every marker in view instead of a fixed zoom
    const bounds = L.latLngBounds(Object.values(markers).map(marker => marker.getLatLng()));
    if (bounds.isValid()) {
        map.fitBounds(bounds, { padding: [40, 40], maxZoom: 15, animate: false });
    }

    Object.entries(markers).forEach(([id, marker]) => {
        const item = document.getElementById(id);
        if (!item) return;
        const heading = item.querySelector("h2, h3");
        if (!heading) return;

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "show-on-map";
        btn.innerHTML = '<i class="icon icon-pin" aria-hidden="true"></i> Show on map';
        btn.addEventListener("click", () => {
            mapEl.scrollIntoView({ behavior: "smooth", block: "center" });
            map.setView(marker.getLatLng(), Math.max(map.getZoom(), window.guideFocusZoom || 15), { animate: true });
            marker.openPopup();
            track("munich_map_focus", { place_id: id, page: location.pathname });
        });
        const text = heading.parentElement === item ? item.querySelector(":scope > p") : null;
        (text || heading).after(btn);
    });
});


/* --- Email: kept out of the HTML source so scrapers don't pick it up --- */
// Only the printed resume shows it, so it is filled in right before printing.
window.addEventListener("beforeprint", () => {
    document.querySelectorAll("[data-mail-user]").forEach(el => {
        el.textContent = `${el.dataset.mailUser}@${el.dataset.mailHost}`;
    });
    track("resume_print", { page: location.pathname });
});

// Contact page: the address is only written into the page when someone asks for it.
const mailReveal = document.getElementById("mail-reveal");
if (mailReveal) {
    mailReveal.addEventListener("click", () => {
        const address = `${mailReveal.dataset.mailUser}@${mailReveal.dataset.mailHost}`;
        const link = document.createElement("a");
        link.href = `mailto:${address}`;
        link.className = "text-link";
        link.textContent = address;
        document.getElementById("mail-slot").replaceChildren(link);
        mailReveal.remove();
        track("contact_email_reveal");
    });
}
