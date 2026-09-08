(() => {
    const wall = document.getElementById("anime-collage");
    if (!wall || !Array.isArray(window.animeArchive)) return;

    // Recovered from TV Time's `favorite-series` list.
    const favorites = new Set([
        "Megalobox",
        "Demon Slayer: Kimetsu no Yaiba",
        "Dr. STONE",
        "Drifting Dragons",
        "JUJUTSU KAISEN",
        "Attack on Titan",
        "The God of High School",
        "My Hero Academia",
        "Goblin Slayer",
        "That Time I Got Reincarnated as a Slime",
        "Mushoku Tensei: Jobless Reincarnation",
        "You're Being Summoned, Azazel",
        "Grand Blue Dreaming",
        "Frieren: Beyond Journey's End",
        "DAN DA DAN",
        "Delicious in Dungeon",
        "All Saints Street",
        "Hell's Paradise",
        "Campfire Cooking in Another World with My Absurd Skill",
        "Zom 100: Bucket List of the Dead",
        "Urusei Yatsura (2022)",
        "Ranking of Kings: The Treasure Chest of Courage",
        "Ranking of Kings",
        "The Beginning After the End",
        "Lazarus",
        "One Piece"
    ]);

    // A handful of favorites become the largest tiles; One Piece remains a
    // large anchor at the edge instead of becoming the collage's centerpiece.
    const extraLarge = new Set([
        "Attack on Titan",
        "Demon Slayer: Kimetsu no Yaiba",
        "Frieren: Beyond Journey's End",
        "DAN DA DAN",
        "Delicious in Dungeon"
    ]);

    const fragment = document.createDocumentFragment();

    window.animeArchive.forEach((anime, index) => {
        const item = document.createElement("li");
        item.className = "cover";

        const isFavorite = favorites.has(anime.title);
        if (isFavorite) item.classList.add("cover--large");
        if (extraLarge.has(anime.title)) item.classList.add("cover--xlarge");

        const image = document.createElement("img");
        image.src = isFavorite
            ? anime.cover.replace("/medium_portrait/", "/original_untouched/")
            : anime.cover;
        image.alt = `${anime.title} cover`;
        image.loading = index < 24 ? "eager" : "lazy";
        image.decoding = "async";
        image.addEventListener("error", () => {
            image.remove();
            item.classList.add("cover--missing");
        }, { once: true });

        item.append(image);
        fragment.append(item);
    });

    wall.append(fragment);

    const syncGridRows = () => {
        const styles = getComputedStyle(wall);
        const columns = Number.parseInt(styles.getPropertyValue("--columns"), 10);
        const gap = Number.parseFloat(styles.columnGap) || 0;
        const horizontalPadding = Number.parseFloat(styles.paddingLeft) + Number.parseFloat(styles.paddingRight);
        const tileWidth = (wall.clientWidth - horizontalPadding - gap * (columns - 1)) / columns;
        wall.style.setProperty("--tile-height", `${tileWidth * (295 / 210)}px`);
    };

    syncGridRows();
    new ResizeObserver(syncGridRows).observe(wall);
})();
