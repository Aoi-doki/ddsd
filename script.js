"use strict";
// Doki Doki Second Draft website (index.html + install.html): phone menu, smart download button, latest release
// info, trailer tabs, screenshot lightbox, install tabs. No trackers, no cookies.
// This is the source of script.js. Rebuild it with tsc and the settings in website/tsconfig.json.
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const REPO = "Aoi-doki/ddsd-releases";
const DL = (file) => `https://github.com/${REPO}/releases/latest/download/${file}`;
const ua = navigator.userAgent;
const isAndroid = /Android/i.test(ua);
const isApple = /iPhone|iPad|iPod/i.test(ua);
const isMac = /Macintosh/i.test(ua) && !isApple;
const isLinux = /Linux/i.test(ua) && !isAndroid;
// ------------------------------------------------------------ phone menu
const toggle = $(".nav-toggle");
const links = $(".nav-links");
if (toggle && links) {
    toggle.addEventListener("click", () => {
        const open = links.classList.toggle("open");
        toggle.setAttribute("aria-expanded", String(open));
    });
    links.addEventListener("click", (e) => {
        if (e.target.tagName === "A")
            links.classList.remove("open");
    });
}
// ------------------------------------------------------------ smart download button (home hero)
const dlMain = $("#dl-main");
const dlSub = $("#dl-main-sub");
if (dlMain && dlSub) {
    if (isAndroid) {
        dlMain.href = "install.html#android";
        dlSub.textContent = "for Android, with a guide";
    }
    else if (isApple) {
        dlMain.href = "install.html#faq";
        dlSub.textContent = "Windows, Android, Mac and Linux";
    }
    else if (isMac || isLinux) {
        dlMain.href = "install.html#manual";
        dlSub.textContent = isMac ? "for Mac" : "for Linux";
    }
    else {
        dlMain.href = "install.html#windows";
        dlSub.textContent = "for Windows, with an installer";
    }
}
const mb = (n) => (n / 1048576 >= 10 ? String(Math.round(n / 1048576)) : (n / 1048576).toFixed(1)) + " MB";
async function latestRelease() {
    try {
        const cached = sessionStorage.getItem("ddsd-release");
        if (cached)
            return JSON.parse(cached);
    }
    catch { /* private mode */ }
    const r = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { headers: { Accept: "application/vnd.github+json" } });
    if (!r.ok)
        throw new Error(String(r.status));
    const j = await r.json();
    const rel = { tag: j.tag_name, date: j.published_at, assets: {} };
    for (const a of j.assets ?? [])
        rel.assets[a.name] = a.size;
    try {
        sessionStorage.setItem("ddsd-release", JSON.stringify(rel));
    }
    catch { /* ignore */ }
    return rel;
}
latestRelease().then((rel) => {
    const ver = (rel.tag || "").replace(/^v/, "");
    const when = rel.date ? new Date(rel.date).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" }) : "";
    const line = $("#rel-line");
    if (line && ver)
        line.innerHTML = `Latest version: <b>${ver}</b>${when ? ", " + when : ""}.`;
    for (const el of $$("[data-meta]")) {
        const size = rel.assets[el.dataset.meta ?? ""];
        if (size)
            el.textContent = `${mb(size)}, version ${ver}`;
    }
    for (const a of $$("a[data-file]"))
        a.href = DL(a.dataset.file ?? "");
}).catch(() => { });
// ------------------------------------------------------------ trailer tabs (YouTube only loads on click)
const video = $("#video");
const note = $("#video-note");
if (video && note) {
    const VIDEOS = {
        release: { poster: "assets/release_poster.jpg", note: "The release video.",
            play: () => `<video src="assets/release_trailer.mp4" poster="assets/release_poster.jpg" controls autoplay playsinline></video>` },
        trailer: { poster: "assets/banner.jpg", note: "The trailer plays from YouTube once you click it.",
            play: () => `<iframe src="https://www.youtube-nocookie.com/embed/SDU9rJVWbdg?autoplay=1&rel=0" title="Doki Doki Second Draft trailer" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>` },
        teaser: { poster: "assets/teaser_poster.jpg", note: "The teaser, from when the club had only just started.",
            play: () => `<video src="assets/teaser.mp4" poster="assets/teaser_poster.jpg" controls autoplay playsinline></video>` },
    };
    const setVideo = (key) => {
        const v = VIDEOS[key];
        video.innerHTML = `<img src="${v.poster}" alt=""><button class="play" aria-label="Play"><span><svg viewBox="0 0 24 24"><path d="M6 4v16l14-8z"/></svg></span></button>`;
        note.textContent = v.note;
        $(".play", video)?.addEventListener("click", () => { video.innerHTML = v.play(); }, { once: true });
        for (const t of $$(".video-tabs .tab"))
            t.setAttribute("aria-selected", String(t.dataset.video === key));
    };
    for (const t of $$(".video-tabs .tab"))
        t.addEventListener("click", () => setVideo(t.dataset.video ?? "release"));
    setVideo("release");
}
// ------------------------------------------------------------ screenshot lightbox (any figure button with data-full)
const shots = $$("figure button[data-full]");
const box = $("#lightbox");
if (box && shots.length) {
    const boxImg = $("img", box);
    const boxCap = $("figcaption", box);
    const close = $(".lb-close", box);
    let current = 0;
    const show = (i) => {
        current = (i + shots.length) % shots.length;
        const b = shots[current];
        boxImg.src = b.dataset.full ?? "";
        boxImg.alt = $("img", b)?.alt ?? "";
        boxCap.textContent = b.parentElement?.querySelector("figcaption")?.textContent ?? "";
        box.hidden = false;
        close.focus();
    };
    shots.forEach((b, i) => b.addEventListener("click", () => show(i)));
    close.addEventListener("click", () => { box.hidden = true; });
    $(".lb-prev", box)?.addEventListener("click", () => show(current - 1));
    $(".lb-next", box)?.addEventListener("click", () => show(current + 1));
    box.addEventListener("click", (e) => { if (e.target === box)
        box.hidden = true; });
    document.addEventListener("keydown", (e) => {
        if (box.hidden)
            return;
        if (e.key === "Escape")
            box.hidden = true;
        if (e.key === "ArrowLeft")
            show(current - 1);
        if (e.key === "ArrowRight")
            show(current + 1);
    });
}
// ------------------------------------------------------------ install page: platform tabs (#windows / #android / #manual)
const ptabs = $$(".platform-tabs .tab");
if (ptabs.length) {
    const choose = (id, scroll) => {
        for (const t of ptabs)
            t.setAttribute("aria-selected", String(t.getAttribute("aria-controls") === id));
        for (const p of $$(".panel"))
            p.hidden = p.id !== id;
        if (scroll)
            $(".platform-tabs")?.scrollIntoView({ behavior: "smooth", block: "start" });
    };
    for (const t of ptabs)
        t.addEventListener("click", () => {
            const id = t.getAttribute("aria-controls") ?? "windows";
            history.replaceState(null, "", "#" + id);
            choose(id, false);
        });
    const fromHash = () => {
        const h = location.hash.slice(1);
        if (["windows", "android", "manual"].includes(h)) {
            choose(h, true);
            return true;
        }
        return false;
    };
    window.addEventListener("hashchange", fromHash);
    if (!fromHash())
        choose(isAndroid ? "android" : (isMac || isLinux) ? "manual" : "windows", false);
}
// ------------------------------------------------------------------ translate page: translator application form
// Posts to the Mod Hub worker, which puts it in a private Discord channel (tools/modhub/worker, /apply-translator).
const applyForm = $("#apply");
const applyNote = $("#apply-note");
if (applyForm && applyNote) {
    const HUB = "https://ddsd-modhub.callmerileyyyyy.workers.dev";
    applyForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const fd = new FormData(applyForm);
        const data = {};
        for (const k of ["discord", "language", "level", "english", "experience", "time", "sample", "extra", "website"])
            data[k] = String(fd.get(k) ?? "");
        data.played = fd.getAll("played").map(String);
        if (!data.discord || !data.language || !data.sample || !data.level || !data.english) {
            applyNote.textContent = "Please fill in the required fields.";
            applyNote.classList.add("bad");
            return;
        }
        const btn = $("button[type=submit]", applyForm);
        if (btn)
            btn.disabled = true;
        applyNote.classList.remove("bad");
        applyNote.textContent = "Sending...";
        try {
            const r = await fetch(HUB + "/apply-translator", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
            const j = await r.json().catch(() => ({}));
            if (r.ok && j.ok) {
                applyForm.reset();
                applyNote.textContent = j.message || "Thanks! Aoi will message you on Discord.";
            }
            else {
                applyNote.textContent = j.error || "That didn't go through. Please try again later.";
                applyNote.classList.add("bad");
            }
        }
        catch {
            applyNote.textContent = "Couldn't reach the server. Check your connection and try again.";
            applyNote.classList.add("bad");
        }
        if (btn)
            btn.disabled = false;
    });
}
