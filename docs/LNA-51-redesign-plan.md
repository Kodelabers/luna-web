# LNA-51 — Redizajn početne stranice luna.med: analiza i plan implementacije

> Dokument je za agenta koji implementira zadatak. Pročitaj ga cijelog prije prve izmjene.
> Jira: https://kodelab-team.atlassian.net/browse/LNA-51 („Redesign the luna.med landing page”, Story, rok 18. 12. 2026.)

---

## 0. Izvori i prioritet

| Izvor | Gdje | Uloga |
|---|---|---|
| Brief v2 | `C:\Users\GoranRoso\Downloads\luna-redizajn-upute-v2.md` (i prilog na Jiri) | **Izvor istine** za točan HR tekst, boje, veličine i razmake. Poglavlja 3 (tokeni), 4 (redoslijed), 5 (sekcije), 6 (prijevodi), 8 (kriteriji). |
| Mock | `C:\Users\GoranRoso\Downloads\luna-pocetna.html` (i prilog na Jiri) | **Vizualna referenca** s radnim animacijama. Otvori ga u pregledniku i drži otvorenog. Kad se brief i mock razilaze u ponašanju animacija, vrijedi mock (vidi §6). |
| Jira LNA-51 | link gore | Kriteriji prihvaćanja 1–12 i poznati rizici (kontrast, navigacija 900–1200 px). |

`luna-redizajn-upute.md` (v1) je zastario, ne koristi ga. **Ne commitaj** brief ni mock u repozitorij.

Brief u §0 traži da se plan pokaže developeru prije izmjena: **ovaj dokument je taj plan.** Kad ga developer odobri, kreni redom iz §5.

---

## 1. Sažetak zadatka

Vizualni redizajn cijele početne stranice (sve 4 jezične verzije): topla svijetla podloga (`#F6F1E7`), tamnoplava samo kao akcent (pozadina samo na traci „Izjava” i sekciji Demo), veća tipografija, više prostora, nema niza jednakih kartica, i jedan velik, čitljiv raspored dežurstava u heroju.

Nove sekcije: **Izjava** (tamna traka) i **Rješenje** (`#rjesenje`). Novi sadržaj u **Problem** (`#problem`). Dosadašnja usporedba iz „Problema” seli u novu sekciju **Rezultat** (`#rezultat`). **Povjerenje** i **Suradnja** spajaju se u jednu sekciju. Demo postaje tamna traka preko cijele širine.

**Ne mijenjati:** logiku slanja obrasca (`<script>` u `CTA.astro`, `src/lib/*`, `src/pages/api/contact.ts`), Turnstile, rute i jezične putanje, `/terms` i `/privacy` (sadržaj), SEO meta oznake, `public/_headers` (CSP), `astro.config.mjs`. Bez novih fontova i biblioteka (vidi §7.4 za težinu fonta 600).

---

## 2. Trenutno stanje koda (mapa)

Astro 5.16.9 (`output: "server"`, stranice `prerender = true`), Tailwind 4 (samo `@import` + `@theme` za fontove; **sav stil je ručno pisani CSS u `src/styles/app.css`**, komponente koriste vlastite klase, ne Tailwind utility klase). Deploy na Cloudflare Workers.

| Datoteka | Sadržaj danas | Sudbina |
|---|---|---|
| `src/styles/app.css` (~1700 r.) | `:root` tokeni (`--void`, `--paper`, `--ink #12141c`, `--signal`…), sve klase stranice | **velika prerada**: novi tokeni, nove klase po sekcijama, brisanje mrtvog CSS-a |
| `src/components/BaseHead.astro` | Google Fonts link (JetBrains Mono samo 400;500), meta | dodati težinu 600 za JetBrains Mono (§7.4); ništa drugo |
| `src/layouts/LandingPage.astro` | `<Navbar>` + `<main><slot/>` | bez promjene |
| `src/components/landing/Navbar.astro` | tamna nav, 5 poveznica, `LanguageSwitcher`, Prijava, burger + skripta | izmjena: svijetla, +„Rješenje”, +„Zatražite demo” |
| `src/components/landing/Hero.astro` | tamni hero, mala mreža 22 px (JS gradi DOM), bočni panel s trakama, animacija (IntersectionObserver) | **prerada**: novi raspored, velika mreža, stupac prekovremenih u mreži, legenda + raspon u podnožju panela; animacijska logika ostaje |
| `src/components/landing/Problem.astro` | usporedba dva rasporeda (kartice + skripta za trake) | **novi sadržaj** (statičan, bez skripte); postojeća usporedba seli u `Result.astro` |
| `src/components/landing/Roles.astro` | tamna sekcija `#uloge` | restyle na svijetlo, novi raspored stupaca |
| `src/components/landing/HowItWorks.astro` | tamni panel s canvas oblakom + koraci | restyle; canvas boje i oznaka LUNA za svijetlu podlogu |
| `src/components/landing/Features.astro` | mreža 6 kartica `#mogucnosti` + „više…” | lista u 2 stupca |
| `src/components/landing/Partners.astro` | `section#suradnja` s logotipima | postaje blok (`div#suradnja`) unutar sekcije Povjerenje |
| `src/components/landing/Security.astro` | `section#sigurnost` | sekcija Povjerenje + suradnja |
| `src/components/landing/CTA.astro` | zaobljena tamna kartica s obrascem + velika skripta | samo markup omotača i CSS; **skripta ostaje netaknuta** |
| `src/components/landing/LandingFooter.astro` | podnožje | restyle + poveznica „Rješenje” |
| `src/components/legal/LegalDocument.astro` | koristi `Navbar`, `LandingFooter`, `.sec .wrap .d2 .body-lg`, linkove u `--signal-2` | provjeriti da izgleda ispravno nakon promjene tokena; boja linka (§7.1) |
| `src/data/rota.ts` | `ROTA` (days, letters, holidays, long, docs GO/ZD/X, 5 solutions, unfair), `NAMES`, `nameOf`, `MAX_HOURS = 100` | **bez promjene** — svi podaci već postoje |
| `src/i18n/translations.ts` | `TranslationKeys` + `hr/en/sl/de` | nova struktura ključeva (§4) u sva 4 jezika |
| `src/i18n/translations.test.ts` | test strukturalnog pariteta svih jezika | ostaje; dodati provjere duljina novih nizova (§5, korak 15) |
| `src/pages/{,en/,sl/,de/}index.astro` | 4 gotovo identične stranice koje slažu sekcije | novi redoslijed i nove komponente u sve 4 |

Važna ograničenja iz infrastrukture:

- **CSP** (`public/_headers`): `script-src 'self'` bez `'unsafe-inline'`. Koristi isključivo obične Astro `<script>` blokove (bundlaju se u `/_astro/*.js`). **Nikad `<script is:inline>`** ni inline `onclick`. Inline `style` atribut je dopušten (`style-src 'unsafe-inline'`), ali preferiraj klase u `app.css`.
- `vite.build.assetsInlineLimit: 0` mora ostati.
- CI (`.github/workflows/check.yml`) pokreće `npm run check` = `astro build && tsc && wrangler deploy --dry-run && vitest run`. Mora prolaziti.

---

## 3. Ciljna arhitektura

### 3.1 Redoslijed na stranici (sve 4 `index.astro`)

```astro
<Hero />        <!-- header, bez id -->
<Problem />     <!-- section#problem, --bg, novi sadržaj -->
<Statement />   <!-- NOVO: div/section bez id, --ink -->
<Solution />    <!-- NOVO: section#rjesenje, --bg -->
<Result />      <!-- NOVO (premještena usporedba): section#rezultat, --surface -->
<Roles />       <!-- section#uloge, --bg -->
<HowItWorks />  <!-- section#kako, --surface -->
<Features />    <!-- section#mogucnosti, --bg -->
<Security />    <!-- section#sigurnost (+ div#suradnja iz Partners), --surface -->
<CTA />         <!-- section#kontakt, --ink, puna širina -->
<LandingFooter />
```

`Partners.astro` zadrži kao podkomponentu koju `Security.astro` renderira unutar svoje sekcije (njen korijen postaje `<div id="suradnja">`), a iz `index.astro` ga ukloni. Nove datoteke: `Statement.astro`, `Solution.astro`, `Result.astro`.

### 3.2 CSS konvencija

Nastavi postojeću konvenciju: semantičke klase u `src/styles/app.css`, grupirane komentarima po sekcijama (`/* ---------- hero ---------- */`). Inline stilove iz mocka pretvori u klase. Vrijednosti uzimaj iz briefa §3 i §5; gdje brief šuti, iz mocka.

Prijedlog osnovnih klasa (imena su preporuka, ne obveza):

- tokeni u `:root` točno iz briefa §3.1 (`--bg`, `--surface`, `--bg-2`, `--line`, `--line-strong`, `--ink`, `--ink-2`, `--ink-3`, `--gold`, `--gold-ink`, `--grey-num`), plus polumjeri (`--r-panel: 22px`, `--r-cell: 6px`, `--r-field: 10px`).
- **Stari tokeni** (`--void`, `--void-2`, `--paper`, `--paper-2`, `--line-dark`, `--signal`, `--signal-2`, `--valid`, `--accent`, `--soft-*`) — migriraj sve upotrebe na nove; zadrži samo one koji su još potrebni u tamnim kontekstima (toast, padajući izbornik obrasca koristi `#141b31`). Na kraju `grep` po `var(--` da nijedna referenca ne visi.
- Pazi: **`--ink`, `--ink-2`, `--ink-3`, `--line` postoje i danas, ali s drugim vrijednostima.** Promjena vrijednosti utječe i na pravne stranice i toast — provjeri ih.
- `body`: Inter Tight 18 px / 1.6, `--ink-2`, pozadina `--bg`.
- `h1–h4`: Bricolage 600, `letter-spacing: -0.03em`, `--ink`.
- `.wrap` (1240 px, padding 40 → 22 px ispod 900 px), `.wrap-wide` (1400 px, za panel rasporeda).
- `.sec` vertikalni padding `clamp(96px, 9.5vw, 136px)`; modifikatori pozadine `.bg-base`, `.bg-surface`, `.bg-ink` i `.sec-rule` (gornji obrub `--line`).
- `.kicker` (mono 13 px, `.18em`, `--ink-3`, `margin-bottom: 28px`).
- Naslovi: `.t-h1` (`clamp(3.4rem, 7.4vw, 7.25rem)`, lh .96, `-.045em`), `.t-h2` (velik, `clamp(2.6rem, 5.2vw, 4.6rem)`), `.t-h2s` (srednji, `clamp(2.4rem, 4.6vw, 4rem)`), Rezultat `clamp(2.4rem, 4.4vw, 3.9rem)`. `.d1`/`.d2` koristi pravna stranica (`h1.d2`) — ili ih zadrži s novim tokenima, ili pravnu stranicu prebaci na novu klasu.
- `.lead` (1.32–1.35 rem, lh 1.5–1.55, max 54ch).
- `.hl` i `.hl-thin` (marker iz briefa §3.3; `.hl-thin` je stil za `<em>` u „Za koga”).
- Gumbi: `.btn-primary` (ink, tekst `#FFFDF8`, 17×30, strelica `→` u `--gold`), `.btn-gold` (Demo, cijela širina), `.link-u` (tekstualna poveznica sa zlatnim donjim obrubom 2 px), `.btn-outline` (Prijava, 1 px ink).
- `.check-list` (tamnoplavi krug 24 px + žuta kvačica SVG, `stroke-width: 3`) — koristi se u Rješenju (stupac 2) i Za koga.
- `.rule-list` (tipografska lista u 2 stupca s gornjim linijama `--line-strong`; zadnji red ima i donju liniju). Koristi se u Problemu (kanali, 12 pravila), Kako radi (koraci), Uz algoritam.
  - „Zadnji red ima donju liniju”: u 2 stupca `:nth-last-child(-n+2)` (za paran broj stavki), u 1 stupcu (≤900 px) samo `:last-child`. Kod koraka u „Kako radi” korak 05 zauzima oba stupca, pa tamo samo `:last-child`.
- `section[id], header[id] { scroll-margin-top: 84px; }`.
- Fokus: vidi §7.2.

Ukloni mrtav CSS starih komponenti (`.rota-side`, `.lrow`, `.lspread`, `.eq-card`, `.caps`/`.cap` kartice, `.space3d` tamni stil, `.role` tamni stil, `.cta` kartica…) nakon što zadnja upotreba nestane.

### 3.3 Hero raspored: renderiraj mrežu na serveru

Danas `Hero.astro` gradi cijelu mrežu u JS-u. Preporuka: **mrežu (zaglavlje, 9 redaka × 31 ćelija, stupac sati) renderiraj u Astro predlošku** iz `ROTA` (import u frontmatteru), u **početnom stanju** (samo GO / „/” / ZD, vikend ćelije s klasom `we`, trake na 0). Skripta samo dohvaća postojeće elemente (npr. `data-p`/`data-d` atributi ili redoslijed) i mijenja klase/tekst. Dobitak: nema skoka layouta, manje JS-a, smislen sadržaj bez JS-a — bitno za Lighthouse Performance koji ne smije pasti.

Logika za klasu ćelije (redom, brief §5.2):
1. `solution.assign[t] === e` → `s24` + „24” ako `ROTA.long[t]`, inače `s16` + „16”
2. `t+1 ∈ docs[e].GO` → `go` „GO”
3. `t+1 ∈ docs[e].X` → `x` „/”
4. `t+1 ∈ docs[e].ZD` → `zd` „ZD”
5. inače prazno; `we` ako je `t % 7 ∈ {0, 1}` (1. 8. 2026. je subota)

Napomena: mock u `clearAssign` vraća i klasu `we` na prazne vikend ćelije — postojeći `baseClass()` to ne radi. Dodaj `we` u baznu klasu.

Zaglavlje dana: `bh` + `we` (broj u `--gold-ink`) i/ili `hol` (za `ROTA.holidays`: pilula ink/gold). Brojevi sati: „{hours[e]} h” (koristi `hoursUnit`), traka `width: hours/MAX_HOURS*100 %`.

---

## 4. Prijevodi: nova struktura ključeva

Sve u `src/i18n/translations.ts` (interface `TranslationKeys` + 4 jezika). Test pariteta (`translations.test.ts`) pada ako jedan jezik ima drugačiju strukturu ili duljinu niza — **svaki commit mora imati sva 4 jezika**.

Pravila:
- Naglašene dijelove naslova ne stavljaj kao HTML u prijevode; koristi postojeći obrazac `lead` + `accent` (kao `hero.headlineLead`/`headlineAccent`).
- Kratki tekstovi koji se prikazuju velikim slovima pohranjuju se u običnom obliku, a velika slova daje CSS `text-transform: uppercase` (kao postojeći `kicker`). Iznimka su postojeći ključevi koji su već pohranjeni velikim slovima (npr. `rota.caption`, labele obrasca) — ostavi kako jesu.
- Brojeve „01”, „02”, „01 / ” itd. ne prevodi; generiraj ih u komponenti.
- HR tekst prepiši **slovo po slovo** iz briefa §5 (uključujući navodnike „…”, crtice — i ↔).

| Ključ | Status | HR izvor |
|---|---|---|
| `nav.solution` | novo | „Rješenje” (§5.0) |
| `nav.demo` | novo | „Zatražite demo” (postojeći tekst; može i reuse `hero.ctaPrimary`, ali zaseban ključ je čišći) |
| `hero.trust: string[4]` | novo | „Web aplikacija”, „Pristup prema ulogama”, „Revizijski trag”, „HR · EN · SL · DE” (§5.1) |
| `hero.rota.caption` → `captionLead` + `captionRest` | promjena | „DEŽURSTVA” (podebljano) + „· KOLOVOZ 2026. · 9 LIJEČNIKA” (§5.2). EN/SL/DE imaju svoje postojeće vrijednosti — samo ih razdvoji. |
| `hero.rota.gridAria` | promjena | tekst iz §5.2 |
| `hero.rota.doctorHeader` | novo | „Liječnik” |
| `hero.rota.overtimeHeader` | novo | „Prekovremeni” |
| `hero.rota.spreadLabel` | promjena | „Raspon prekovremenih” |
| `hero.rota.loadTitle` | brisanje | — |
| `problem.*` | **nova struktura** | §5.3: `kicker`, `title`, `collectLabel` („Prvo skupljanje”), `collectText`, `channels: {item, channel}[4]`, `arrangeLabel` („Zatim slaganje — sve odjednom”), `rules: string[12]` |
| `statement.*` | novo | §5.4: `lead`, `accent`, `notes: string[2]` |
| `solution.*` | novo | §5.5: `kicker`, `titleLead` („Algoritam slaže. ”), `titleAccent` („Voditelj odlučuje.”), `lead`, `requests: {tag, title, text, items: {label, status, tone: "approved" \| "entered"}[4]}`, `conditions: {tag, title, items: string[4]}`, `edits: {tag, title, text, lockedLabel}`, `footerText`, `footerLink` („Napišite nam ga →”). `tag` npr. „Zahtjevi” (broj „01 / ” dodaje komponenta). `tone` je podatak (kao `features.items[].icon`), ne prevodi se. |
| `result.*` | novo (premješteno iz `problem`) | `kicker` („Rezultat”, novo), `titleLead` („Oba su rasporeda zakonita, ”), `titleAccent` („ali nisu jednaka.”), `lead` (postojeći `problem.lead`), `legalTick`, `unfairTitle`, `fairTitle`, `spreadCaption` („razlika najviše ↔ najmanje”, novo — malim slovom kako je u briefu) |
| stari `problem.titleLine1/2`, `barsNote`, `spreadLabel` | brisanje | — |
| `roles.items[].tag` → `number` + `name` | promjena strukture | „01” + „Liječnici” itd. (tekst ostaje isti, samo razdvojen) |
| `contact.title` → `titleLead` + `titleAccent` | promjena strukture | „Pokažite nam svoj ” + „najgori mjesec” (§5.11) |
| `footer.productLinks[1]` | promjena | `{ label: "Rješenje", href: "#rjesenje" }` umjesto „AI raspoređivanje” → `#kako` (§5.12) |

Ostali tekstovi (Za koga, Kako radi, Uz algoritam, Povjerenje, partneri, obrazac) su **postojeći** i ne mijenjaju se.

**EN / SL / DE:** prevedi sve nove/izmijenjene tekstove istim tonom kao postojeći prijevodi (obraćanje s „vi”/„you”/„Sie”, stručno, bez marketinških pretjerivanja). Prije prevođenja pročitaj postojeće prijevode istog jezika i zadrži istu terminologiju (npr. EN „on-call duty”, „overtime”, „legally compliant”; SL „dežurstva”, „nadure”; DE „Bereitschaftsdienst”, „Überstunden”). Oznake ćelija GO / ZD / 24 / 16 i „/” ostaju iste u svim jezicima (tako je i danas).

---

## 5. Plan rada po koracima

Radi na grani **`feat/LNA-51-redesign-landing`** odvojenoj od `main`. Commit po koraku (brief: „commitaj po sekciji”). Nakon svakog koraka `npm run build` i vizualna provjera u `npm run dev` (http://localhost:4321) usporedno s mockom.

### Korak 0 — Polazna mjerenja (prije ikakvih izmjena, na `main`)
- `npm ci`, `npm run check` mora proći.
- Izmjeri **Lighthouse mobile** (Performance i Accessibility) trenutne stranice na produkcijskom buildu (`npm run preview` → wrangler dev, obično http://localhost:8787) i zapiši brojke; trebat će za PR (kriterij: Performance ne smije pasti). Lighthouse pokreni preko `npx lighthouse …` ili Chrome DevTools — **ne dodaji ga u `package.json`**.

### Korak 1 — Tokeni, globalna pravila, font
- `:root` tokeni (§3.2), `body`, naslovi, `.wrap`, `.sec`, `.kicker`, `.hl`, gumbi, fokus, `scroll-margin-top: 84px`.
- `BaseHead.astro`: u oba Google Fonts linka (preload + stylesheet) `JetBrains+Mono:wght@400;500` → `@400;500;600`.
- Commit: „Introduce redesign tokens and global styles”.

### Korak 2 — Navigacija (`Navbar.astro`, brief §5.0)
- Svijetla, sticky, visina 80 px, `rgba(246,241,231,.94)`, donji obrub `--line`. Zadrži `backdrop-filter` ako ne smeta.
- Poveznice: Problem · **Rješenje** (`#rjesenje`) · Za koga · Kako radi · Sigurnost · Kontakt (i dalje s prefiksom `${home}` kao danas, da rade i s `/terms`).
- Desno: `LanguageSwitcher` (aktivni jezik: pozadina `#ECE4D4`, tekst `--ink`; ostali `--ink-3`), Prijava (`.btn-outline`), **Zatražite demo** (`.btn-primary` mali, `${home}#kontakt`, klasa koja se skriva ≤ 900 px).
- Burger: linije u `--ink`; padajući izbornik na `--bg`, `inset: 80px 0 auto 0`, obrub `--line`. Skripta ostaje.
- Ponašanje između 900 i 1200 px: vidi §7.3.

### Korak 3 — Hero + panel rasporeda (`Hero.astro`, brief §5.1–5.2)
- Markup prema mocku: kicker, mreža 7fr/5fr (H1 lijevo, odlomak + gumbi desno, `align-items: end`), traka povjerenja (`hero.trust`), panel `--surface` s polumjerom 22 px i sjenom iz briefa §3.4, unutar `.wrap-wide` (1400 px).
- Zaglavlje panela: `captionLead` podebljano + `captionRest`; desno 5 crtica 18×4 px + `#rota-label`.
- Mreža: jedan CSS grid `150px repeat(31, minmax(0,1fr)) 150px; gap: 4px 3px; min-width: 1180px`, unutar kontejnera s `overflow-x: auto`. Server-side render (§3.3). Stupac imena `position: sticky; left: 0; background: var(--surface); z-index: 1` (poželjno prema briefu).
- Podnožje panela: legenda (mini-ćelije 30×22 s klasama `s24`, `s16`, `go`, `zd`) i „Raspon prekovremenih” + `<span class="hl">16 h</span>` (vrijednost iz `ROTA.solutions[0].spread` + `hoursUnit`).
- **Animacija:** zadrži postojeću logiku (`cycle`, `paintSolution`, `clearAssignments`, `later`, IntersectionObserver s `threshold: .15`, reset na početno stanje kad panel izađe iz vidnog polja, `reduced` → rješenje 1 bez animacije). Vremena: 1100 ms početno stanje → 42 ms po danu → trake → pauza 2600 ms → sljedeće rješenje (od 5, kružno). Promjene samo:
  - klase ćelija `bc` + `s24/s16/go/zd/x/we` i `pop`;
  - vrijednosti sati upisuju se u ćeliju zadnjeg stupca kao „{h} h”, `clearLoad` stavlja „0 h”;
  - crtice: aktivna `--gold`, ostale `--line`;
  - labela: `{solutionLabel} {n} / 5 — <b>{pravedno | jednako pravedno}</b>` (`<b>` u `--ink`, 600). `innerHTML` se smije zadržati jer su vrijednosti iz naših prijevoda.
- Boje ćelija i prijelazi (`transition: background .35s, color .35s`; trake `width .6s`) iz briefa §3.1/§5.2; `@keyframes pop` već postoji.
- Ukloni `.rota-side`, `#rota-bars`, `#rota-spread` i staru legendu.
- `aria-label` mreže = novi `gridAria`, `role="img"`.

### Korak 4 — Problem (`Problem.astro`, brief §5.3)
- Prepiši komponentu: statičan sadržaj bez skripte. Kicker, H2 (max 19ch), blok 01 (mreža 4fr/8fr, broj 76 px, oznaka u `--gold-ink`, odlomak, lista 4 kanala u 2 stupca), blok 02 (12 pravila u 2 stupca, tipografska lista, **ne kartice**).
- Postojeći sadržaj usporedbe i skriptu **premjesti** u `Result.astro` (korak 7) — u istom commitu ili neposredno prije, da stranica nikad ne ostane bez usporedbe.

### Korak 5 — Izjava (`Statement.astro`, nova, brief §5.4)
- Pozadina `--ink`, padding 128 px. Izjava Bricolage 600 `clamp(2.3rem,4.8vw,4.3rem)`, max 22ch, `#FFFDF8`, `accent` u `--gold`. Ispod 2 stupca bilješki (`rgba(255,253,248,.78)`), gornja linija `rgba(255,253,248,.18)`.
- Element: `<section aria-label=…>` ili `<div>`; ne dodaj `id` (nije u tablici sekcija).

### Korak 6 — Rješenje (`Solution.astro`, nova, brief §5.5)
- `section#rjesenje`, `--bg`, bez gornjeg obruba (dolazi nakon tamne trake).
- Tri stupca odvojena **vertikalnim linijama** (prvi bez lijevog paddinga, zadnji bez desnog); ≤ 900 px jedan stupac s razdjelnikom na vrhu.
- Stupac 1: lista zahtjeva s točkama (`#4AA878`, `#3D6FD9`, `#C64F7C`, `#F0B429`) i statusom (`approved` → `#2E6A49`, `entered` → `--ink-3`).
- Stupac 2: `.check-list`.
- Stupac 3: tekst + red od 8 ćelija visine 40 px (24 · prazno `#E9E1D1` · 16 · **zaključano** · vikend `#DDD3C1` · GO · 16 · prazno) — boje praznih ćelija uzmi iz mocka. Zaključana ćelija: `s24` + SVG lokot u `--gold` + `box-shadow: 0 0 0 2px #F6F1E7, 0 0 0 4px #F0B429`. Ispod `lockedLabel`. Ilustracija je dekorativna: `aria-hidden="true"` na mreži ćelija, labela ostaje čitljiva.
- Donji redak: tekst + `.link-u` „Napišite nam ga →” na `#kontakt`.

### Korak 7 — Rezultat (`Result.astro`, nova, brief §5.6)
- `section#rezultat`, `--surface`, gornji obrub. Mreža 5fr/7fr (razmak 72 px).
- Lijevo: kicker „Rezultat”, H2 s `.hl` na `titleAccent`, odlomak.
- Desno: 2 stupca **bez okvira**: oznaka „✓ zakonski ispravan” (`#2E6A49` na `#E3F1E8`), velik broj (`ROTA.unfair.spread` u `--grey-num` — vidi §7.1; `ROTA.solutions[0].spread` u `--ink` + `.hl`), natpis (`unfairTitle`/`fairTitle` podebljano + `spreadCaption`), 9 redaka traka (`92px 1fr 44px`, traka 8 px na `--bg-2`, ispuna `#A3A8B5` / `--gold`, crta prosjeka 2 px `--ink` opacity .35).
- Velike brojeve renderiraj na serveru iz `ROTA` (ne hardkodiraj „72 h”/„16 h”).
- Skripta: postojeća iz `Problem.astro` (gradi retke, `IntersectionObserver` s `threshold: .25`, trake se pune redom svakih 70 ms, `transition: width .8s`, `reduced` → odmah). Retke možeš i renderirati na serveru, a skripta samo postavlja širine.

### Korak 8 — Za koga (`Roles.astro`, brief §5.7)
- `--bg` (više nije tamno). Kicker, H2 (max 20ch), uvod. Tri retka mreže `3fr 5fr 4fr` (razmak 48, padding 56 0, gornja linija; zadnji i donja).
- Stupac 1: `number` (mono 13 px `--gold-ink`) + `name` (Bricolage 2.5 rem). Stupac 2: H3 1.6 rem + `pain` (`set:html` ostaje; `<em>` dobiva `.hl-thin` stil). Stupac 3: `.check-list` 1.02 rem.

### Korak 9 — Kako radi (`HowItWorks.astro`, brief §5.8)
- `--surface`, gornji obrub. Zaglavlje 7fr/5fr (kicker + H2 lijevo, uvod desno, `align-items: end`).
- Panel oblaka: `--bg`, obrub `--line`, polumjer 22 px. Zaglavlje: `spaceTitle` (+ `spaceTitleSuffix` skriven na malim zaslonima kao danas) i brojač: `<b>` s brojem u `--ink` + jedinica.
- Canvas visina 440 px. **Animacija ostaje ista** (2,6 s punjenje, treperenje, isticanje pravednih točaka, oznaka LUNA, brojač, petlja 9 s, `reduced` → `drawStatic`). Mijenjaju se samo boje i crtež oznake — **uzmi vrijednosti iz skripte u mocku** (`luna-pocetna.html`, funkcije `axes`, `marker`, `frame`, `still`):
  - osi `rgba(11,16,32,.07)`;
  - obične točke `rgba(11,16,32, a)` s `a = (.5 - d*.26) * (1 - settle*.5)` + treperenje `±.1`; statično `.36 - d*.18`;
  - pravedne točke `rgba(224,162,27, …)` (statično `.9`);
  - oznaka: isprekidani krug `rgba(11,16,32, a*.35)` (`setLineDash([3,4])`, radijus `30 + sin(t/620)*4`, statično 32), zlatni disk r=9, ink disk r=6, žuta pilula 52×22 (`roundRect` s fallbackom na `rect`) s tekstom „LUNA” mono 600 12 px u ink.
- Legenda: siva točka `#8E94A3` „Valjan raspored”, zlatna `#E0A21B` „Valjan i pravedan”, desno mono 12 px `axisNote`.
- Koraci 01–05: `.rule-list` 2 stupca (razmak 64), podmreža `56px 1fr`, broj u `--gold-ink`, H4 1.4 rem; **korak 05 `grid-column: 1 / -1`**.

### Korak 10 — Uz algoritam (`Features.astro`, brief §5.9)
- `--bg`, gornji obrub. Zaglavlje kao u Kako radi.
- Umjesto kartica: lista u 2 stupca (razmak 64), podmreža `52px 1fr`, ikona 32 px (`FeatureIcons`, `stroke: --ink`, `stroke-width: 1.5` — komponenta već koristi `currentColor` i 1.5, samo postavi `color: var(--ink)`), H4 1.35 rem, tekst 1.05 rem. Zadnji red s donjom linijom.
- „više…” (`<details class="cap-more">`) **ostaje sa svim postojećim sadržajem** (tekst + mini prikaz vremenskih prozora); samo uskladi boje sa svijetlom podlogom i provjeri kontrast teksta (`--soft-ink` na `--soft-bg` je u redu).

### Korak 11 — Povjerenje + suradnja (`Security.astro` + `Partners.astro`, brief §5.10)
- `section#sigurnost`, `--surface`, gornji obrub, padding samo gore. Mreža 5fr/7fr: kicker „Povjerenje” + H2 srednji lijevo, odlomak 1.28 rem desno.
- Unutar sekcije `<Partners />` kao `div#suradnja` (104 px ispod, gornja linija, padding 44/64, flex `space-between`): lijevo oznaka (mono 12 px), desno logotipi **bez okvira** (Kodelab 34 px × Mateh 60 px | razdjelnik | foto 60 px + ime). Zadrži postojeće `img` atribute (`width/height`, `loading="lazy"`, `target="_blank" rel="noopener"`) i postojeća mobilna pravila (skrivanje razdjelnika ≤ 560 px).
- Iz sve 4 `index.astro` ukloni zaseban `<Partners />`.

### Korak 12 — Demo (`CTA.astro`, brief §5.11)
- **Ne diraj `<script>` blok niti `id`/`name`/`data-*` atribute obrasca**, ni Turnstile `div`. Skripta traži `#demo-form`, `.sel`, `.sel-btn`, `.sel-list`, `.sel-value`, `.sel-opt`, `input[type=hidden]`, `[data-error-for]`, `[name=…]`, `button[type=submit]`, `#demo-form-success` — sve to mora ostati.
- Ukloni omotač `.cta` kartice; sekcija sama dobiva `--ink` pozadinu preko cijele širine, padding 136 px (kroz `.sec`). Mreža 1fr/1fr, razmak 80 px.
- Naslov: `titleLead` + `<span>` u `--gold` za `titleAccent`; odlomak `rgba(255,253,248,.76)`.
- Restyle: labele mono 12 px `rgba(255,253,248,.66)`; polja (`.fld input/textarea`, `.sel-btn`) padding 15×16, polumjer 10, obrub `rgba(255,253,248,.2)`, pozadina `rgba(255,253,248,.06)`, tekst 16 px `#FFFDF8`; razmak između polja 18 px; gumb žuti preko cijele širine, padding 18 px (`.btn-gold`; stanje `:disabled` mora ostati vidljivo).
- Poruke o grešci/uspjehu i toast ostaju funkcionalno isti; provjeri da su čitljivi.

### Korak 13 — Podnožje (`LandingFooter.astro`, brief §5.12) i pravne stranice
- `--bg-2`, padding 88/40. Struktura ista; naslovi stupaca mono 11 px `--ink-3`, poveznice 15 px `--ink-2`. Poveznica „Rješenje” dolazi iz prijevoda (§4).
- Mock prikazuje „HR · EN · SL · DE” u donjem desnom kutu: premjesti funkcionalni `LanguageSwitcher` tamo (umjesto ispod opisa). Godina u copyrightu ostaje dinamična (postojeća skripta).
- `LegalDocument.astro`: provjeri `/terms`, `/privacy` (i `/en/…` itd.) — moraju izgledati uredno na svijetloj podlozi s novom navigacijom. Boju linka `--signal-2` zamijeni s `--gold-ink` ili `--ink` + podcrta (§7.1).

### Korak 14 — Stranice i čišćenje
- Sve 4 `index.astro`: redoslijed iz §3.1 (identično).
- `grep` po starim klasama i tokenima; ukloni mrtav CSS i neiskorištene prijevode (test pariteta i `tsc` uhvatit će nedosljednosti).

### Korak 15 — Testovi
- U `translations.test.ts` dodaj provjere duljina: `hero.trust` = 4, `problem.channels` = 4, `problem.rules` = 12, `statement.notes` = 2, `solution.requests.items` = 4, `solution.conditions.items` = 4, `roles.items` = 3, `how.steps` = 5. Postojeći test pariteta ostaje.
- `npm run check` mora proći.

### Korak 16 — QA i PR (vidi §8)

---

## 6. Razlike između briefa i mocka (već odlučeno)

| Tema | Brief | Mock | Odluka |
|---|---|---|---|
| Izmjena rješenja u heroju | §8: „svakih 3,4 s” | 1,1 s → 42 ms/dan → 2,6 s pauza (postojeća animacija) | **Mock / postojeća animacija** (Jira, napomena uz kriterije) |
| Prozirnost točaka oblaka | α 0.06–0.30 | `(.5 - d*.26)*(1 - s*.5)` | **Mock** (vizualna referenca) |
| Trake sati u heroju | `transition: width .6s` | `.55s` | `.6s` (nebitno) |
| Gornji obrub sekcija | „kad se pozadina ne mijenja” | Problem, Rezultat, Kako radi, Uz algoritam, Povjerenje imaju obrub; Rješenje i Za koga nemaju | **Mock** |
| Prazne ćelije u ilustraciji Rješenja | nije navedeno | `#E9E1D1`, vikend `#DDD3C1` | **Mock** |
| Pravne poveznice u podnožju | — | apsolutni `https://luna.med/terms` | **Zadrži postojeće** lokalizirane relativne poveznice |
| Logo poveznice partnera | — | bez `target` | **Zadrži postojeće** atribute |

---

## 7. Rizici i odluke koje treba potvrditi

Za sve ispod primijeni **predloženo zadano rješenje**, i u PR-u ga jasno navedi kao odstupanje od briefa koje čeka potvrdu.

### 7.1 Kontrast (izračunato, WCAG)

| Par | Kontrast | Potrebno | Prijedlog |
|---|---|---|---|
| `--grey-num #8E94A3` na `--surface #FFFDF8` (broj „72 h”) | 2.99 | 3.0 | `#878D9C` (3.27) |
| tekst „/” `#6B6F7D` na šrafuri `#E6DDCB` | 3.71 | 4.5 | `#575B68` (5.02) |
| `--gold #F0B429` fokus obrub na `--bg` | 1.66 | 3.0 (ne-tekstualni) | vidi 7.2 |
| `--signal-2 #d99a16` linkovi na pravnim stranicama | 2.17 | 4.5 | `--gold-ink` (5.02 na `--bg`) ili `--ink` s podcrtom |
| `--ink-3 #626673` na `--bg` / `--bg-2` / `#ECE4D4` | 5.09 / 4.70 / 4.53 | 4.5 | OK |
| `--gold-ink #8A5F00` na `--bg` / `--surface` | 5.02 / 5.56 | 4.5 | OK; **ne stavljaj ga na `#ECE4D4`** (4.47) |
| GO `#2E6A49`/`#DCEEE2`, ZD `#9B3A60`/`#F7E2EA` | 5.31 / 5.37 | 4.5 | OK |

Nikad žuti tekst (`#F0B429`) na svijetloj pozadini (kriterij 2). Iznimke koje su u redu: žuti tekst na `--ink` (ćelija 24 h, pilula blagdana, akcenti u Izjavi/Demu), strelica „→” unutar tamnog gumba.

### 7.2 Fokus
Brief: `outline: 2px solid #F0B429`. Na svijetloj podlozi to je 1.66:1 i slabo se vidi. **Prijedlog:** na svijetlim sekcijama `outline: 2px solid var(--ink); outline-offset: 3px;`, a unutar tamnih (`.bg-ink`: Izjava, Demo) `outline-color: var(--gold)`. Navesti u PR-u.

### 7.3 Navigacija 900–1200 px
6 poveznica + jezici + Prijava + Zatražite demo ne stanu na ~1024 px (pogotovo DE). **Prijedlog:** ispod ~1180 px sakrij gumb „Zatražite demo” u navigaciji (isti CTA je odmah u heroju) i smanji razmak poveznica na 24 px; ≤ 900 px burger kao u briefu. Ako DE i dalje ne stane na 1024 px, podigni prag burger izbornika (npr. na 1080 px) za sve jezike. Provjeri sve 4 jezične verzije na 1024 i 1180 px.

### 7.4 Težina fonta JetBrains Mono 600
Dizajn koristi mono 600 (ćelije, sati, LUNA). Danas se učitavaju samo 400 i 500. Dodavanje težine 600 postojećem fontu **nije novi font** — dodaj je (korak 1). Bez nje preglednik radi umjetno podebljanje.

### 7.5 Duži tekstovi (DE/SL)
Na 390 px H1 (3.4 rem) i veliki H2 mogu prelaziti širinu (npr. DE „Dienstpläne”). Dodaj na naslove `overflow-wrap: break-word; hyphens: auto;` (`<html lang>` je već postavljen po jeziku) i provjeri sve jezike na 390 px. Kriterij 9: nema vodoravnog pomicanja stranice osim unutar panela rasporeda.

### 7.6 Ostalo (samo zabilježiti, ne rješavati)
- Slova dana u tjednu u `rota.ts` su hrvatska i u EN/SL/DE verziji (postojeće stanje; izvan opsega jer brief ne mijenja te tekstove). Spomeni u PR-u kao moguće naknadno poboljšanje.
- `theme-color` u `BaseHead` je `#0B1020`; navigacija je sad svijetla. Ne mijenjaj bez dogovora (zona meta oznaka), samo spomeni.
- Turnstile `data-theme="auto"` na tamnoj sekciji može prikazati svijetli widget. Ne mijenjaj (brief: ne dirati Turnstile), samo spomeni ako vizualno smeta.

---

## 8. Provjera i PR

### 8.1 Ručna provjera (sve 4 jezične verzije: `/`, `/en/`, `/sl/`, `/de/`)
- [ ] Redoslijed i `id`-jevi sekcija kao u §3.1; svaka poveznica u navigaciji i podnožju (i „Napišite nam ga →”, „Kako to radi”, „Zatražite demo”) vodi na pravo mjesto, naslov nije ispod sticky navigacije.
- [ ] Tamnoplava pozadina samo na Izjavi i Demu; nigdje žuti tekst na svijetlom.
- [ ] Hero: 31 × 9, puna imena, ćelije 34 px / tekst 12 px, stupac prekovremenih, legenda, „Raspon prekovremenih 16 h”. Animacija: početno stanje → 1,1 s → punjenje dan po dan → trake → 2,6 s → sljedeće rješenje; zaustavlja se i resetira kad panel izađe iz vidnog polja.
- [ ] Rezultat: trake se pune red po red kad sekcija uđe u vidno polje. Kako radi: oblak, LUNA, brojač, petlja 9 s.
- [ ] `prefers-reduced-motion: reduce` (DevTools → Rendering → Emulate): raspored stoji na rješenju 1, oblak statičan, trake odmah pune.
- [ ] HR tekst slovo po slovo prema briefu §5.
- [ ] 390 px: nema vodoravnog pomicanja stranice (osim panela rasporeda; stupac imena ostaje vidljiv); svi višestupčani dijelovi u jednom stupcu; burger izbornik radi i zatvara se klikom na poveznicu.
- [ ] 1024 px: navigacija stane u sva 4 jezika (§7.3).
- [ ] Obrazac: validacija (prazno ime/email, neispravan email), padajući izbornik (miš i tipkovnica), Turnstile, poruka o uspjehu/grešci, toast. Pošalji jedan stvarni zahtjev na dev okruženju samo ako postoji `.dev.vars` s testnim ključevima; inače provjeri samo klijentsku validaciju.
- [ ] `/terms` i `/privacy` (sva 4 jezika) izgledaju uredno.
- [ ] Tipkovnicom (Tab) kroz cijelu stranicu: fokus je vidljiv svugdje.

### 8.2 Automatski
- [ ] `npm run check` prolazi (build, `tsc`, wrangler dry-run, vitest).
- [ ] Lighthouse mobile na produkcijskom buildu: Accessibility ≥ 95, Performance ≥ polazna vrijednost iz koraka 0. Po mogućnosti i axe (DevTools ekstenzija) bez kontrastnih grešaka.

### 8.3 Pull request
- Grana `feat/LNA-51-redesign-landing` → `main`, naslov s „LNA-51”.
- Opis: sažetak promjena po sekciji; popis odstupanja od briefa (§6, §7.1–7.3) s obrazloženjem; Lighthouse prije/poslije.
- **Snimke zaslona** cijele stranice na **1440, 1024, 768 i 390 px** (barem HR; DE na 1024 i 390 zbog duljine teksta).
- **Tablica prijevoda** za pregled (CEO + izvorni govornici): stupci *ključ | HR | EN | SL | DE*, svi novi i izmijenjeni tekstovi iz §4 (uključujući `aria-label` rasporeda).
- Ne mergeaj; PR čeka pregled prijevoda prije objave.

---

## 9. Procjena

Jira: Dev 10 h · QA 6 h. Najveći komadi: `app.css` + Hero (raspored i animacija) + prijevodi u 4 jezika. Ako vrijeme ponestane, ne žrtvuj prijevode ni kontrast — to su kriteriji prihvaćanja.
