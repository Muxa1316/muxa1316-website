```javascript
// SUPABASE CONFIG

const SUPABASE_URL = "https://abogekrwoopputiriclk.supabase.co";

const SUPABASE_KEY = "sb_publishable_E6iPFXLykFb1Fx0a7itA9Q_jztOJ-j3";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);


// ELEMENTS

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


// HELPERS

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}


// UNIQUE FILE NAME
// No dependency on crypto.randomUUID()

function createUniqueFileName(extension) {
    const timestamp = Date.now().toString(36);

    const randomPart = Math.random()
        .toString(36)
        .substring(2, 12);

    return `${timestamp}-${randomPart}.${extension}`;
}


// LANGUAGE

languageBtn.addEventListener("click", () => {
    currentLanguage = currentLanguage === "ru" ? "en" : "ru";

    languageBtn.textContent =
        currentLanguage === "ru" ? "EN" : "RU";

    document.documentElement.lang = currentLanguage;

    document.querySelectorAll("[data-ru][data-en]").forEach(element => {
        element.textContent = element.dataset[currentLanguage];
    });
});


// MENU

menuBtn.addEventListener("click", () => {
    navigation.classList.toggle("active");
});

navigation.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", () => {
        navigation.classList.remove("active");
    });
});


// ADMIN MODAL

adminBtn.addEventListener("click", () => {
    adminModal.classList.add("active");
});

closeAdmin.addEventListener("click", () => {
    adminModal.classList.remove("active");
});

adminModal.addEventListener("click", event => {
    if (event.target === adminModal) {
        adminModal.classList.remove("active");
    }
});


// ADMIN CHECK

async function verifyAdmin() {
    const { data, error } = await supabaseClient.rpc("is_admin");

    if (error) {
        throw error;
    }

    return data === true;
}


// LOGIN

loginForm.addEventListener("submit", async event => {
    event.preventDefault();

    loginError.textContent = "Проверка...";

    const email = document.getElementById("adminEmail").value.trim();
    const password = document.getElementById("adminPassword").value;

    try {
        const { error } = await supabaseClient.auth.signInWithPassword({
            email,
            password
        });

        if (error) throw error;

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


// LOGOUT

logoutBtn.addEventListener("click", async () => {
    await supabaseClient.auth.signOut();

    loginForm.hidden = false;
    adminDashboard.hidden = true;

    loginForm.reset();

    loginError.textContent = "Вы вышли из аккаунта.";
});


// LOAD PUBLIC MEMORIES

async function loadMemories() {
    memoriesGrid.innerHTML = "";

    const { data, error } = await supabaseClient
        .from("memories")
        .select("*")
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false });

    if (error) {
        memoriesGrid.innerHTML = `
            <p class="loading-text">
                Ошибка загрузки: ${escapeHTML(error.message)}
            </p>
        `;
        return;
    }

    if (!data || data.length === 0) {
        memoriesGrid.innerHTML = `
            <p class="loading-text">Пока здесь ничего нет.</p>
        `;
        return;
    }

    data.forEach(memory => {
        const card = document.createElement("div");

        card.className = "glass-card memory-card";

        const image = memory.image_urls?.[0];

        card.innerHTML = `
            ${image ? `<img src="${escapeHTML(image)}" alt="">` : ""}
            <h3>${escapeHTML(memory.title)}</h3>
            <p>${escapeHTML(memory.memory_date || "")}</p>
        `;

        card.addEventListener("click", () => openMemory(memory));

        memoriesGrid.appendChild(card);
    });
}


// OPEN MEMORY

function openMemory(memory) {
    document.getElementById("viewerTitle").textContent =
        memory.title || "";

    document.getElementById("viewerDate").textContent =
        memory.memory_date || "";

    document.getElementById("viewerBody").textContent =
        memory.body || "";

    const images = document.getElementById("viewerImages");

    images.innerHTML = "";

    (memory.image_urls || []).forEach(url => {
        const img = document.createElement("img");

        img.src = url;
        img.alt = memory.title || "Memory";

        images.appendChild(img);
    });

    memoryViewer.classList.add("active");
}


// CLOSE VIEWER

closeViewer.addEventListener("click", () => {
    memoryViewer.classList.remove("active");
});

memoryViewer.addEventListener("click", event => {
    if (event.target === memoryViewer) {
        memoryViewer.classList.remove("active");
    }
});


// UPLOAD IMAGES

async function uploadImages(files) {
    const urls = [];

    for (const file of files) {

        if (!file.type.startsWith("image/")) {
            throw new Error("Можно загружать только изображения.");
        }

        if (file.size > 10 * 1024 * 1024) {
            throw new Error("Размер изображения не должен превышать 10 МБ.");
        }

        const extension = file.name.split(".").pop().toLowerCase();

        // FIXED: no crypto.randomUUID()

        const fileName = createUniqueFileName(extension);

        const { error } = await supabaseClient.storage
            .from("memories")
            .upload(fileName, file);

        if (error) {
            throw error;
        }

        const { data } = supabaseClient.storage
            .from("memories")
            .getPublicUrl(fileName);

        urls.push(data.publicUrl);
    }

    return urls;
}


// ADD MEMORY

memoryForm.addEventListener("submit", async event => {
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

        const { error } = await supabaseClient
            .from("memories")
            .insert({
                title: title,
                body: body,
                memory_date: date || null,
                image_urls: imageUrls
            });

        if (error) {
            throw error;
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


// ADMIN MEMORIES LIST

async function loadAdminMemories() {
    adminMemoriesList.innerHTML = "Загрузка...";

    const { data, error } = await supabaseClient
        .from("memories")
        .select("id, title")
        .order("created_at", { ascending: false });

    if (error) {
        adminMemoriesList.textContent = error.message;
        return;
    }

    adminMemoriesList.innerHTML = "";

    data.forEach(memory => {
        const item = document.createElement("div");

        item.className = "admin-memory-item";

        const title = document.createElement("span");

        title.textContent = memory.title;

        const deleteButton = document.createElement("button");

        deleteButton.textContent = "УДАЛИТЬ";

        deleteButton.addEventListener("click", async () => {

            if (!confirm("Удалить это воспоминание?")) {
                return;
            }

            const { error } = await supabaseClient
                .from("memories")
                .delete()
                .eq("id", memory.id);

            if (error) {
                alert(error.message);
                return;
            }

            await loadMemories();
            await loadAdminMemories();
        });

        item.append(title, deleteButton);

        adminMemoriesList.appendChild(item);
    });
}


// INITIALIZATION

async function initialize() {

    await loadMemories();

    const { data } = await supabaseClient.auth.getSession();

    if (data.session) {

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


// START

initialize();
```