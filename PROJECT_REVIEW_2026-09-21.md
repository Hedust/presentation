# Projektátvizsgálás, 2026. szeptember 21.

A jelentésben szereplő hibák későbbi javításairól a [2026. szeptember 22-i megvalósítási összefoglaló](FIXES_2026-09-22.md) számol be. Az alábbiak az eredeti átvizsgálás állapotát rögzítik.

A helyi programkód megegyezik a GitHub aktuális main ágának tartalmával. Teljesítményén és megbízhatóságán a meglévő funkciók megtartásával lehet javítani. Először a jegyzetek, a terminál és a kamera hibáit érdemes rendezni, utána a mért teljesítményproblémákat, végül az új képességeket.

## Verzió és ellenőrzések

- Tároló: https://github.com/Hedust/presentation
- Helyi ág: `presenter-share-and-perf`, commit: `57f74f7`.
- GitHub main: `f66f07e`, a 3. pull request beolvasztása.
- A két commit fájlfája azonos: `25c85fa21fb050e808400506811361b9aebbd196`. A `git diff HEAD origin/main` üres. A helyi ágnév már nincs a távoli ágak között.
- A távoli adatokat `git ls-remote` és `git fetch origin` ellenőrizte. Munkafájl- vagy ágváltás nem történt.
- `npm run lint`: sikeres. `npm run build`: sikeres, 10,75 másodperc a sikeres futásban. Az első próbát a sandbox fájlhozzáférése akadályozta, az engedélyezett ismétlés lefutott.
- Buildméretek: kezdő JS 458,63 kB / gzip 148,50 kB; vetítési modul 80,52 / 26,37 kB; MediaPipe JS 135,99 / 40,62 kB; CSS 34,79 / 7,57 kB. A külső modell, WASM, média és betűkészletek ezekben nincsenek benne.
- Böngészőben ellenőrizve: kezdőoldal, vetítés megnyitása és bezárása, szöveges próbadia létrehozása, mentés és újratöltés, billentyűzetes diaváltás, Markdown-félkövérítés és lista megjelenítése. A próba saját `127.0.0.1:4179` címen futott. A megvizsgált konzolnaplókban nem volt hiba vagy figyelmeztetés. Az ideiglenes böngészőlapot és kiszolgálót az ellenőrzés után bezártam.
- A jegyzet, a terminál és a kamera egyes hibáit az eredeti függvénytörzsekkel, helyettesített böngésző- és hálózati függvényekkel is ellenőriztem. Ez kontrollált logikai próba, nem valódi kamerás vagy operációsrendszer-szintű teszt.
- Nincs tesztfuttató script vagy GitHub Actions konfiguráció. A lint és build ezért nem bizonyítja minden funkció hibamentességét. CPU-, FPS- és hosszú futású memóriamérés nem készült; százalékos gyorsulás nem állítható.

## Elsőként javítandó hibák

| Sorrend | Probléma és bizonyíték | Javasolt javítás |
|---|---|---|
| 1 | Ha sem a külön jegyzetablak, sem a popup nem nyitható meg, a program automatikusan a diára teszi a privát jegyzetet. `src/components/PresentationMode.jsx:549`. A helyettesített ablakkezeléssel futtatott próba `overlayVisible: true` eredményt adott. | A jegyzet maradjon rejtve. Legyen egyértelmű hibaüzenet és újrapróbálás. A vetített megjelenítés kizárólag külön, kifejezett választás legyen. |
| 2 | A terminál csak a hálózati válasz után kerül futó állapotba. Két korai kattintás két indítást küld, de a referencia csak a második munkamenetet őrzi. `PresentationMode.jsx:106–134`. A próba két indítást és egy megőrzött azonosítót mutatott. Diaelhagyás közben érkező válaszra sincs külön védelem. | Azonnali indítási zárolás, indítás alatt letiltott gomb, megszakításkezelés és a késve létrejött munkamenet leállítása. |
| 3 | A kamera inicializálásának megszakításakor a később elkészülő felismerő nem záródik le. Modellbetöltési hiba után a megszerzett kamerastream sem áll le. `src/utils/useHandGestures.js:113–124`. A próbákban a lezárások száma 0, a hibás betöltésnél a leállított kameratrackek száma is 0 volt. | Közös, ismételten is biztonságosan hívható takarítás minden hiba- és megszakítási ágon. A későn létrejött felismerőt azonnal le kell zárni. |
| 4 | Mentési hiba csak a konzolban jelenik meg. Importáláskor a meglévő diasor azonnal lecserélődik, visszavonás nélkül. `src/App.jsx:127–129,198`. | Látható mentési állapot, sikertelen mentésnél exportlehetőség, import előtti helyi pillanatkép és visszavonás. |
| 5 | Az összes dia törlése után tárolt üres tömb újratöltéskor alapértelmezett diává alakul; az exportált üres tömböt az import elutasítja. `src/App.jsx:82,197`. | Külön kell kezelni a hiányzó, hibás és szándékosan üres diasort. |

## Teljesítményjavítás funkcióvesztés nélkül

1. **Gesztusfelismerés háttérszálon.** A `recognizeForVideo` a felület szálán fut, körülbelül 15 feldolgozás/másodperces korláttal. A telepített csomag típusleírása is szinkron hívásként dokumentálja. Workerbe helyezés, egyszerre legfeljebb egy feldolgozás és új videóképkocka szerinti ütemezés csökkentheti az akadozást. A kamera, a kézjelek és az előnézet maradjon meg; a böngésző- és GPU-kompatibilitást külön mérni kell.

2. **Terminálkimenet összegyűjtése rövid időablakokban.** Most minden SSE-üzenet React-állapotfrissítést és görgetési műveletet kezdeményez. `PresentationMode.jsx:89,126`. Rövid pufferelés után egy frissítés célszerű. A szerver 500 üzenetre korlátozza a visszajátszási puffert, nem bájtokra, és nem kezeli a lassú SSE-fogyasztót. `vite.config.js:64–67`. Bájtlimites puffer, visszatorlódás-kezelés és explicit kapcsolatlezárás szükséges. A jelenlegi 40 000 karakteres képernyőelőzmény megtartható.

3. **Markdown és kódkiemelés újrafelhasználása.** A vetítési komponens állapotváltozásai a változatlan diatartalmat is újrarenderelik, a Markdown-feldolgozás a renderelésben történik. `PresentationMode.jsx:660–744`, `Hero.jsx:47`. Tartalom szerinti memoizálás és külön, memoizált diakomponens indokolt. A HTML-fertőtlenítés maradjon meg.

4. **Nagy diasorok kevesebb újrarendereléssel.** Mindkét kártyasor az összes diát rendereli; a fordított tömb memoizálása önmagában nem akadályozza meg a gyermekkomponensek renderelését. `SlideRow.jsx:91–105`, `App.jsx:103–106`. Stabil callbackek és ikonobjektum, memoizált kártyatest; virtualizáció csak akkor, ha a sokdiás mérés igazolja. A húzást, billentyűzetes rendezést és két sort meg kell tartani.

5. **Korlátos alkalmazásindítási várakozás.** Az app URL-jének ellenőrzése másodpercenként indul, határidő és hálózati megszakítás nélkül. `PresentationMode.jsx:291–314`. Lassan válaszoló szervernél átfedő kérések jöhetnek létre. Egyszerre egy kérés, timeout, fokozatosan ritkuló próbálkozás és újrapróbálási gomb javasolt. A válasz megléte még nem bizonyítja, hogy az alkalmazás iframe-ben megjeleníthető.

6. **Választható gyors diaváltás.** A beépített 350 ms-os tartalomcsere, 760 ms-os zárolás és külön ki-/belépő animáció lassúságérzetet okozhat gyors gépen is. Legyen rövid és azonnali mód, a meglévő animációk megtartásával. A csökkentett animációs beállítás a JavaScript-időzítőkre is hasson.

A képek késleltetett betöltése, az előadói modul és a MediaPipe külön betöltése, valamint az egy nyelvre szűkített kódkiemelés már létezik. Ezeket nem új fejlesztésként kell újra elkészíteni.

## Hasznos új képességek, ajánlott sorrendben

1. **Visszavonás és helyreállítás:** törlés, átrendezés, szerkesztés és import visszavonása, automatikus helyi pillanatképek.
2. **Több mentett prezentáció és sablon:** név szerinti diasorok, másolás, keresés, kedvencek. A jelenlegi egyetlen diasor helyett ismételten használható munkakörnyezet.
3. **Előadói vezérlő:** következő dia előnézete, időmérő, gyors ugrás, külön közönségablak és a vetítéstől elválasztott jegyzetek.
4. **Bemutató előtti ellenőrzés:** hiányzó kép/videó, túl hosszú szöveg, elérhetetlen alkalmazás és nem támogatott kamera/PiP jelzése. A helyi parancsokat ez az ellenőrzés ne futtassa automatikusan.
5. **Helyi média és hordozható export:** képfeltöltés, átméretezett bélyegkép, PDF és önálló bemutatócsomag. Az export tartalmazzon verziót, témát és prezentációnevet; a régi JSON-tömbök továbbra is importálhatók legyenek. A tisztán statikus export helyi parancsot nem tud futtatni, ahhoz a helyi kiszolgálót meg kell tartani.
6. **Fejlesztői bemutatók támogatása:** választható Java/Python/SQL/JSON kódkiemelés, sorkiemelés, másolás gomb, rendezettebb terminálhibák. Az új nyelvek igény szerint töltődjenek be.

## Megvalósítási sorrend és elfogadás

Első csomag: az öt működési hiba javítása és célzott regressziós tesztjeik. Második csomag: mérések után gesztus-, terminál- és renderelési optimalizálás. Harmadik csomag: visszavonás, több diasor és előadói vezérlő.

Az összehasonlító mérés ugyanazon a gépen készüljön 10, 100 és 500 diával, hosszú Markdownnal/kóddal, sűrű terminálkimenettel és bekapcsolt gesztusfelismeréssel. Mérendő a diaváltási késés, főszál-terhelés, memória és fennmaradó kamerák/folyamatok száma ismételt belépés-kilépés után.

A funkciómegőrzési ellenőrzés fedje le mind a hat diatípust, a három témát, a szerkesztést és rendezést, a régi JSON-importot/exportot, Markdown-fertőtlenítést, jegyzeteket, gesztusokat, PiP-t, terminál be-/kimenetet, alkalmazásbeágyazást és ablaktükrözést. A valódi kamera, képernyőmegosztás és natív ablak tesztjéhez külön kézi ellenőrzés szükséges.

Az átvizsgálás során a program forráskódját nem módosítottam. Ez a dokumentum értékelés és fejlesztési javaslat, nem elvégzett javítások listája.
