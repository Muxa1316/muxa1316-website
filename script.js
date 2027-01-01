// ========================================
// SUPABASE CONFIG
// ========================================

const SUPABASE_URL = "https://abogekrwoopputiriclk.supabase.co";

const SUPABASE_KEY = "sb_publishable_E6iPFXLykFb1Fx0a7itA9Q_jztOJ-j3";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);


// ========================================
// ELEMENTS
// ========================================

const adminBtn = document.getElementById("adminBtn");
const adminModal = document.getElementById("adminModal");
const closeAdmin = document.getElementById("closeAdmin");

const loginForm = document.getElementById("loginForm");
const loginError = document.getElementById("loginError");

const adminDashboard = document.getElementById("adminDashboard");
const logoutBtn = document.getElementById("logoutBtn");

const memoryForm = document.getElementById("memoryForm");
const memoriesGrid = document.getElementById("memoriesGrid");
const adminMemoriesList = document.getElementById("adminMemoriesList");

const memoryViewer = document.getElementById("memoryViewer");
const closeViewer = document.getElementById("closeViewer");

const languageBtn = document.getElementById("languageBtn");
const menuBtn = document.getElementById("menuBtn");
const navigation = document.getElementById("navigation");

let currentLanguage = "ru";


// ========================================
// HELPERS
// ========================================

function escapeHTML(value) {
    return String(value || "").replace(/[&<>"']/g, function(character) {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return entities[character];
    });
}


function createUniqueFileName(extension) {
    const timestamp = Date.now().toString(36);
    const randomPart = Math.random().toString(36).substring(2, 12);

    return timestamp + "-" + randomPart + "." + extension;
}


// ========================================
// LANGUAGE
// ========================================

if (languageBtn) {
    languageBtn.addEventListener("click", function() {
        currentLanguage = currentLanguage === "ru" ? "en" : "ru";

        languageBtn.textContent = currentLanguage === "ru" ? "EN" : "RU";

        document.documentElement.lang = currentLanguage;

        document.querySelectorAll("[data-ru][data-en]").forEach(function(element) {
            element.textContent = element.dataset[currentLanguage];
        });
    });
}


// ========================================
// MENU
// ========================================

if (menuBtn && navigation) {
    menuBtn.addEventListener("click", function() {
        navigation.classList.toggle("active");
    });

    navigation.querySelectorAll("a").forEach(function(link) {
        link.addEventListener("click", function() {
            navigation.classList.remove("active");
        });
    });
}


// ========================================
// ADMIN MODAL
// ========================================

if (adminBtn && adminModal) {
    adminBtn.addEventListener("click", function() {
        adminModal.classList.add("active");
    });
}

if (closeAdmin && adminModal) {
    closeAdmin.addEventListener("click", function() {
        adminModal.classList.remove("active");
    });
}

if (adminModal) {
    adminModal.addEventListener("click", function(event) {
        if (event.target === adminModal) {
            adminModal.classList.remove("active");
        }
    });
}


// ========================================
// ADMIN CHECK
// ========================================

async function verifyAdmin() {
    const result = await supabaseClient.rpc("is_admin");

    if (result.error) {
        throw result.error;
    }

    return result.data === true;
}


// ========================================
// LOGIN
// ========================================

if (loginForm) {
    loginForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        loginError.textContent = "Проверка...";

        const email = document.getElementById("adminEmail").value.trim();
        const password = document.getElementById("adminPassword").value;

        try {
            const result = await supabaseClient.auth.signInWithPassword({
                email: email,
                password: password
            });

            if (result.error) {
                throw result.error;
            }

            const isAdmin = await verifyAdmin();

            if (!isAdmin) {
                await supabaseClient.auth.signOut();

                throw new Error("У этого аккаунта нет прав администратора.");
            }

            loginError.textContent = "";

            loginForm.hidden = true;
            adminDashboard.hidden = false;

            await loadAdminMemories();

        } catch (error) {
            loginError.textContent = error.message;
        }
    });
}


// ========================================
// LOGOUT
// ========================================

if (logoutBtn) {
    logoutBtn.addEventListener("click", async function() {
        await supabaseClient.auth.signOut();

        loginForm.hidden = false;
        adminDashboard.hidden = true;

        loginForm.reset();

        loginError.textContent = "Вы вышли из аккаунта.";
    });
}


// ========================================
// LOAD MEMORIES
// ========================================

async function loadMemories() {
    if (!memoriesGrid) return;

    memoriesGrid.innerHTML = "";

    const result = await supabaseClient
        .from("memories")
        .select("*")
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false });

    if (result.error) {
        const message = document.createElement("p");

        message.className = "loading-text";
        message.textContent = "Ошибка загрузки: " + result.error.message;

        memoriesGrid.appendChild(message);
        return;
    }

    const data = result.data;

    if (!data || data.length === 0) {
        const message = document.createElement("p");

        message.className = "loading-text";
        message.textContent = "Пока здесь ничего нет.";

        memoriesGrid.appendChild(message);
        return;
    }

    data.forEach(function(memory) {
        const card = document.createElement("div");

        card.className = "glass-card memory-card";

        const imageUrl = memory.image_urls && memory.image_urls[0];

        if (imageUrl) {
            const image = document.createElement("img");

            image.src = imageUrl;
            image.alt = "";

            card.appendChild(image);
        }

        const title = document.createElement("h3");

        title.textContent = memory.title || "";

        const date = document.createElement("p");

        date.textContent = memory.memory_date || "";

        card.appendChild(title);
        card.appendChild(date);

        card.addEventListener("click", function() {
            openMemory(memory);
        });

        memoriesGrid.appendChild(card);
    });
}


// ========================================
// OPEN MEMORY
// ========================================

function openMemory(memory) {
    document.getElementById("viewerTitle").textContent = memory.title || "";

    document.getElementById("viewerDate").textContent = memory.memory_date || "";

    document.getElementById("viewerBody").textContent = memory.body || "";

    const images = document.getElementById("viewerImages");

    images.innerHTML = "";

    const imageUrls = memory.image_urls || [];

    imageUrls.forEach(function(url) {
        const image = document.createElement("img");

        image.src = url;
        image.alt = memory.title || "Memory";

        images.appendChild(image);
    });

    memoryViewer.classList.add("active");
}


// ========================================
// CLOSE MEMORY
// ========================================

if (closeViewer && memoryViewer) {
    closeViewer.addEventListener("click", function() {
        memoryViewer.classList.remove("active");
    });
}

if (memoryViewer) {
    memoryViewer.addEventListener("click", function(event) {
        if (event.target === memoryViewer) {
            memoryViewer.classList.remove("active");
        }
    });
}


// ========================================
// UPLOAD IMAGES
// ========================================

async function uploadImages(files) {
    const urls = [];

    for (const file of files) {

        if (!file.type.startsWith("image/")) {
            throw new Error("Можно загружать только изображения.");
        }

        if (file.size > 10 * 1024 * 1024) {
            throw new Error("Размер изображения не должен превышать 10 МБ.");
        }

        const parts = file.name.split(".");
        const extension = parts.length > 1 ? parts.pop().toLowerCase() : "jpg";

        const fileName = createUniqueFileName(extension);

        const uploadResult = await supabaseClient.storage
            .from("memories")
            .upload(fileName, file);

        if (uploadResult.error) {
            throw uploadResult.error;
        }

        const publicResult = supabaseClient.storage
            .from("memories")
            .getPublicUrl(fileName);

        urls.push(publicResult.data.publicUrl);
    }

    return urls;
}


// ========================================
// ADD MEMORY
// ========================================

if (memoryForm) {
    memoryForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const button = memoryForm.querySelector("button[type='submit']");

        button.disabled = true;
        button.textContent = "СОХРАНЕНИЕ...";

        try {
            const title = document.getElementById("memoryTitle").value.trim();

            const body = document.getElementById("memoryBody").value.trim();

            const date = document.getElementById("memoryDate").value;

            const files = document.getElementById("memoryImages").files;

            const imageUrls = await uploadImages(files);

            const result = await supabaseClient
                .from("memories")
                .insert({
                    title: title,
                    body: body,
                    memory_date: date || null,
                    image_urls: imageUrls
                });

            if (result.error) {
                throw result.error;
            }

            memoryForm.reset();

            await loadMemories();
            await loadAdminMemories();

            alert("Воспоминание добавлено!");

        } catch (error) {
            alert("Ошибка: " + error.message);

        } finally {
            button.disabled = false;
            button.textContent = "СОХРАНИТЬ";
        }
    });
}


// ========================================
// ADMIN MEMORIES
// ========================================

async function loadAdminMemories() {
    if (!adminMemoriesList) return;

    adminMemoriesList.innerHTML = "Загрузка...";

    const result = await supabaseClient
        .from("memories")
        .select("id, title")
        .order("created_at", { ascending: false });

    if (result.error) {
        adminMemoriesList.textContent = result.error.message;
        return;
    }

    adminMemoriesList.innerHTML = "";

    result.data.forEach(function(memory) {
        const item = document.createElement("div");

        item.className = "admin-memory-item";

        const title = document.createElement("span");

        title.textContent = memory.title || "Без названия";

        const deleteButton = document.createElement("button");

        deleteButton.textContent = "УДАЛИТЬ";

        deleteButton.addEventListener("click", async function() {
            if (!confirm("Удалить это воспоминание?")) {
                return;
            }

            const deleteResult = await supabaseClient
                .from("memories")
                .delete()
                .eq("id", memory.id);

            if (deleteResult.error) {
                alert(deleteResult.error.message);
                return;
            }

            await loadMemories();
            await loadAdminMemories();
        });

        item.appendChild(title);
        item.appendChild(deleteButton);

        adminMemoriesList.appendChild(item);
    });
}


// ========================================
// INITIALIZATION
// ========================================

async function initialize() {
    await loadMemories();

    const result = await supabaseClient.auth.getSession();

    if (result.data && result.data.session) {
        try {
            const isAdmin = await verifyAdmin();

            if (isAdmin) {
                loginForm.hidden = true;
                adminDashboard.hidden = false;

                await loadAdminMemories();

            } else {
                await supabaseClient.auth.signOut();
            }

        } catch (error) {
            console.error("Admin verification:", error);
        }
    }
}


// ========================================
// START
// ========================================

initialize();
