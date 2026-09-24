# Package Managers – ellenőrzött változat

A `decks/Package Managers - revised.json` mind a 9 diájának címe és leírása az eredeti előadói jegyzetekhez igazodik. A jegyzetek, diaazonosítók és diasorrend szöveges összehasonlítással változatlanok. Az eredeti asztali JSON megmaradt.

Az 5. dia a `media/package-source.svg` ábrát használja. Ez a validált Archify-folyamat vetítéshez készített, nagyobb feliratú SVG-változata, nem a HTML exportjának ellenőrzési eredménye. A 8. dia a meglévő `media/apt-demo-presentacio-javitott.mp4` fájlra mutat. A JSON nem tartalmazza a médiafájlokat: költöztetéskor ezeket is másold át.

## Archify átadás

- Típus: workflow, showcase.
- HTML: `package-source.html`.
- Specifikáció SHA-256: `08612d941b0dd9098bcc09f8e26c5ee65445b6ef8efe5569c9f4cd5bbe6ff389`.
- HTML SHA-256: `1ea2587d05f8cf315ea02bb1b5d369f06ea4a240a3a8e53c131beffc22fd0a4d`.
- Determinisztikus ellenőrzés: 9/9 sikeres; 0 hiba, 0 figyelmeztetés.
- Böngészős bizonyíték: `package-source.visual-check.json`, status: pass; 1440×900, 1600×1000, 1920×1080 és 2048×1320 méreten nincs túlcsordulás.
- Vizuális ellenőrzés: passed; a végleges 2048×1320 világos és sötét képernyőképeket képi ellenőrzéssel megvizsgáltam. A kapcsolatok és címkék elkülönülnek. A diákhoz nagyobb betűs SVG-változat készült.
- Javítási körök: 1 vizuális korrekció a végleges kézbesítés előtt.

## Program és diák

- Új Diagram elrendezés: levágás nélküli kép, külön cím és képaláírás; működik a szerkesztőben, vetítésben és a közös nyomtatási rendererben.
- Olvasható Markdown-táblázatok, videócím fehér színnel a vezérlősáv fölött.
- A böngészőben mind a 9 dia ellenőrizve, nincs túlcsordulási figyelmeztetés.
- Diagram vetítési nézet és kattintásos diaváltás ellenőrizve.
- Videó: 1920 képpont széles, 40,2 másodperc, readyState 4, nincs médiahiba.
- 66 automatizált teszt sikeres; lint és build sikeres.
- A programba külön előadásként importálva: Package Managers — revised.
