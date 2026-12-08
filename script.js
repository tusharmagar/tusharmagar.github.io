/* Tushar Magar — portfolio interactions */

(() => {
    document.addEventListener("DOMContentLoaded", init);

    function init() {
        bindDisclosures();
        bindMoreProjects();
        window.addEventListener("hashchange", revealLinkedEntry);
        revealLinkedEntry();
        bindAmbient();
        bindScrollNav();
        initBeatGlyphs();
    }

    /* ================================================================
       Nav reveal — hidden on first paint, slides in once the visitor
       scrolls past the hero, hides again when they return to the top.
       ================================================================ */
    function bindScrollNav() {
        const nav = document.querySelector(".nav");
        if (!nav) return;
        const SHOW_AT = 80;
        const HIDE_AT = 30;
        let visible = false;
        const check = () => {
            const y = window.scrollY;
            if (!visible && y > SHOW_AT) {
                nav.classList.add("is-visible");
                visible = true;
            } else if (visible && y < HIDE_AT) {
                nav.classList.remove("is-visible");
                visible = false;
            }
        };
        window.addEventListener("scroll", check, { passive: true });
        check();
    }

    /* ================================================================
       Hero name — character glyph swaps on beat 2 of each 4-beat bar
       (124 BPM track). The pulse always runs (even if audio is blocked),
       and snaps to the ambient audio playhead whenever music is playing,
       so unlock delays do not permanently desync it.
       ================================================================ */
    /* Glyphs are restricted to characters that render at the same
       width as Departure Mono's base cell. Circled / script /
       blackboard variants were causing the name to shimmer in width. */
    const HERO_GLYPHS = {
        T: ["7", "†", "+", "⊤", "Ť"],
        U: ["µ", "ʉ", "Ǔ", "Ü", "Û"],
        S: ["5", "$", "§", "Š", "ƨ"],
        H: ["#", "♯", "Ĥ", "Ḣ"],
        A: ["4", "@", "Å", "Ä", "Â"],
        B: ["8", "ß", "฿"],
        C: ["(", "¢", "Č"],
        E: ["3", "€", "Ē"],
        I: ["1", "!", "|"],
        J: [";", "ʝ", "Ĵ"],
        N: ["∩", "И", "Ň"],
        O: ["0", "°", "Ø"],
        P: ["¶", "Þ", "ρ"],
        R: ["₹", "®", "Я", "Ŕ", "Ʀ"],
        V: ["∨", "Ṽ", "v"],
        M: ["₥", "ʍ", "Ṁ"],
        G: ["6", "9", "©", "Ġ", "Ĝ"],
    };

    const BPM = 124;
    const BEAT_MS = 60000 / BPM;          // ~484
    const PULSE_CYCLE_BEATS = 4;
    const PULSE_ON_BEAT = 2;              // 1-based index within each 4-beat cycle
    const HOLD_MS = Math.round(BEAT_MS);          // ~484ms — one full beat

    /* Beat glyph targets are marked explicitly in HTML. */
    const BEAT_HEADING_SELECTORS = "[data-beat-glyph]";

    function wrapFirstTextNode(el) {
        // Find the first text node child (skip already-wrapped containers)
        let first = null;
        for (const node of el.childNodes) {
            if (node.nodeType === Node.TEXT_NODE && node.nodeValue.length) {
                first = node;
                break;
            }
        }
        if (!first) return false;
        const text = first.nodeValue;
        const frag = document.createDocumentFragment();
        for (const c of text) {
            const span = document.createElement("span");
            span.className = "ch" + (c === " " ? " ch--space" : "");
            span.dataset.target = c;
            span.textContent = c;
            frag.appendChild(span);
        }
        el.replaceChild(frag, first);
        return true;
    }

    function initBeatGlyphs() {
        const containers = Array.from(document.querySelectorAll(BEAT_HEADING_SELECTORS));
        if (!containers.length) return;

        containers.forEach(wrapFirstTextNode);

        const pulse = () => {
            containers.forEach(container => {
                const eligible = Array.from(container.querySelectorAll(":scope > .ch"))
                    .filter(c => {
                        const t = c.dataset.target;
                        return t && HERO_GLYPHS[t.toUpperCase()] && c.textContent === t;
                    });
                if (!eligible.length) return;

                const role = container.getAttribute("data-beat-glyph");
                const desiredSwaps = role === "hero" ? (Math.random() < 0.5 ? 3 : 4) : (3 + Math.floor(Math.random() * 3));
                const n = Math.min(eligible.length, desiredSwaps);
                const pool = eligible.slice();
                for (let i = 0; i < n; i++) {
                    const idx = Math.floor(Math.random() * pool.length);
                    const ch = pool.splice(idx, 1)[0];
                    const target = ch.dataset.target;
                    const isLower = target === target.toLowerCase() && target !== target.toUpperCase();
                    const variants = HERO_GLYPHS[target.toUpperCase()];
                    let variant = variants[Math.floor(Math.random() * variants.length)];
                    if (isLower) variant = variant.toLowerCase();

                    ch.textContent = variant;
                    ch.style.color = "var(--accent)";
                    setTimeout(() => {
                        if (ch.textContent === variant) {
                            ch.textContent = target;
                            ch.style.color = "";
                        }
                    }, HOLD_MS);
                }
            });
        };

        const audio = document.getElementById("ambient-audio");
        let rafId = 0;
        let lastBeatIndex = -1;
        let lastClock = "";
        let fallbackEpochMs = performance.now();

        const isAudioClockActive = () =>
            !!audio && !audio.paused && !audio.ended && Number.isFinite(audio.currentTime);

        const getAudioBeatIndex = () => Math.floor((audio.currentTime * 1000) / BEAT_MS);
        const getFallbackBeatIndex = () => Math.floor((performance.now() - fallbackEpochMs) / BEAT_MS);

        // Keep fallback timeline continuous when we switch back from audio clock.
        const alignFallbackToBeat = (beatIndex) => {
            fallbackEpochMs = performance.now() - (Math.max(0, beatIndex) * BEAT_MS);
        };

        const getClockState = () => {
            if (isAudioClockActive()) {
                return { clock: "audio", beatIndex: getAudioBeatIndex() };
            }
            return { clock: "fallback", beatIndex: getFallbackBeatIndex() };
        };

        const tick = () => {
            const { clock, beatIndex } = getClockState();

            if (clock !== lastClock) {
                if (clock === "fallback") alignFallbackToBeat(lastBeatIndex);
                lastClock = clock;
                lastBeatIndex = beatIndex;
            } else if (beatIndex > lastBeatIndex) {
                for (let b = lastBeatIndex + 1; b <= beatIndex; b++) {
                    // Pulse on beat 2 in each 4-beat cycle: - ! - - .
                    if (b >= 0 && b % PULSE_CYCLE_BEATS === PULSE_ON_BEAT - 1) pulse();
                }
                lastBeatIndex = beatIndex;
            } else if (beatIndex < lastBeatIndex) {
                // Handle seeks/restarts without replaying historical pulses.
                lastBeatIndex = beatIndex;
            }

            rafId = window.requestAnimationFrame(tick);
        };

        const start = () => {
            if (rafId) return;
            const { clock, beatIndex } = getClockState();
            lastClock = clock;
            lastBeatIndex = beatIndex;
            rafId = window.requestAnimationFrame(tick);
        };

        start();
    }

    /* ================================================================
       Shareable experience, project and achievement entries
       ================================================================ */
    const entrySelector = ".work__item, .project, .achievement";

    function setEntryOpen(entry, open) {
        const head = entry.querySelector(".disclose, .project__head, .achievement__head");
        entry.classList.toggle("is-open", open);
        head.setAttribute("aria-expanded", String(open));
        if (head.matches(".disclose")) head.firstChild.textContent = open ? "Less " : "More ";
        if (open && entry.matches(".project")) loadMediaIn(entry);
    }

    // Update the address without jumping when someone is browsing the list.
    function updateEntryLink(entry, open) {
        if (open) {
            if (location.hash !== "#" + entry.id) history.pushState(null, "", "#" + entry.id);
        } else if (entry.contains(document.getElementById(location.hash.slice(1)))) {
            const parent = entry.parentElement.closest("details, section");
            history.replaceState(null, "", "#" + parent.id);
        }
    }

    function bindDisclosures() {
        document.querySelectorAll(entrySelector).forEach(entry => {
            const head = entry.querySelector(".disclose, .project__head, .achievement__head");
            const body = entry.querySelector(".work__details, .project__body, .achievement__body");
            if (!head || !body || !body.textContent.trim()) {
                if (head?.matches(".disclose")) head.remove();
                return;
            }

            const toggle = () => {
                const open = !entry.classList.contains("is-open");
                setEntryOpen(entry, open);
                updateEntryLink(entry, open);
            };
            head.addEventListener("click", toggle);
            if (head.matches("button")) return;
            head.setAttribute("role", "button");
            head.tabIndex = 0;
            head.addEventListener("keydown", e => {
                if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    toggle();
                }
            });
        });

        document.querySelectorAll(".achievements__group").forEach(group => {
            group.querySelector("summary").addEventListener("click", () => {
                updateEntryLink(group, !group.open);
            });
        });
    }

    function setMoreProjectsOpen(open) {
        const btn = document.getElementById("view-more-btn");
        document.getElementById("more-projects").classList.toggle("is-open", open);
        btn.setAttribute("aria-expanded", String(open));
        btn.textContent = open ? "Show fewer projects" : "View More Projects";
    }

    function bindMoreProjects() {
        const btn = document.getElementById("view-more-btn");
        const more = document.getElementById("more-projects");
        btn.addEventListener("click", () => {
            const open = !more.classList.contains("is-open");
            setMoreProjectsOpen(open);
            if (open) more.scrollIntoView({ behavior: "smooth", block: "start" });
            else updateEntryLink(more, false);
        });
    }

    function revealLinkedEntry() {
        if (!location.hash) return;
        const target = document.getElementById(location.hash.slice(1));
        if (!target || !target.matches(entrySelector + ", .achievements__group")) return;

        if (target.closest("#more-projects")) setMoreProjectsOpen(true);
        const group = target.closest(".achievements__group");
        if (group) group.open = true;
        if (target.matches(entrySelector)) setEntryOpen(target, true);
        target.scrollIntoView({ behavior: "instant", block: "start" });
    }

    function loadMediaIn(scope) {
        scope.querySelectorAll("img[data-src], video[data-src]").forEach(media => {
            if (!media.dataset.src) return;
            media.src = media.dataset.src;
            delete media.dataset.src;
            if (media instanceof HTMLVideoElement) media.load();
        });
    }

    /* ================================================================
       Ambient music — opt-in only. It starts exclusively from the
       speaker control and yields whenever a project video is played.
       ================================================================ */
    function bindAmbient() {
        const btn = document.getElementById("ambient-toggle");
        const audio = document.getElementById("ambient-audio");
        if (!btn || !audio) return;

        audio.volume = 0.35;
        audio.preload = "none";

        const setPressed = (on) => {
            btn.setAttribute("aria-pressed", String(on));
            btn.setAttribute("aria-label", on ? "Pause ambient music" : "Play ambient music");
        };

        audio.pause();
        setPressed(false);

        btn.addEventListener("click", async () => {
            if (audio.paused) {
                try {
                    await audio.play();
                } catch {
                    console.warn("Ambient: could not play from toggle click.");
                    setPressed(false);
                }
            } else {
                audio.pause();
            }
        });

        audio.addEventListener("pause", () => setPressed(false));
        audio.addEventListener("playing", () => setPressed(true));

        document.querySelectorAll(".project__image video").forEach(video => {
            video.addEventListener("play", () => {
                if (!audio.paused) audio.pause();
            });
        });
    }
})();
