# Supabase — adatbázis-migrációk

Az adatbázist Márk futtatja kézzel a **Supabase SQL Editorban**. Supabase CLI-t
(`supabase db push`) jelenleg nem használunk.

## Mappaszerkezet

| Hely | Mi van benne |
|---|---|
| `migrations/` | Séma-migrációk időrendben, `ÉÉÉÉHHNNÓÓPPMM_nev.sql` formában |
| `seed.sql` | Kezdő adatok (a `20260703105450_schema.sql` után futtatandó) |
| `one-off/` | Egyszeri karbantartó / teszt szkriptek — NEM migrációk, nem kell sorban futtatni |

## Szabályok új SQL-hez

- Új fájl: `migrations/<időbélyeg>_<rovid-nev>.sql`, az időbélyeg a létrehozás ideje
  (pl. `date +%Y%m%d%H%M%S`). Mindig nagyobb legyen az eddigi legnagyobbnál.
- Legyen **újrafuttatható** (`if not exists`, `drop … if exists`, `create or replace`).
- A fejléc első kommentsora mondja meg egy mondatban, mit csinál; ha előfeltétele van,
  írd oda: „Futtasd … UTÁN".
- A kódban (hibaüzenet, komment) a fájlra **csak a rövid fájlnévvel** hivatkozunk,
  pl. „Futtasd le a `20261008104955_office-messages.sql` migrációt."
- Lefuttatás után vedd fel az alábbi táblázatba.

## Ha egyszer bekapcsoljuk a Supabase CLI-t

A fájlnevek CLI-kompatibilisek, de a meglévők már le vannak futtatva. `db push` előtt
lefutottnak kell jelölni őket, különben a CLI újra futtatná mindet:

```bash
supabase migration repair --status applied <időbélyeg> [<időbélyeg> …]
```

## Lefuttatott migrációk

Mind lefuttatva: **2026-10-12** (Márk ellenőrizte). Az időbélyeg a fájl első git-commitjának ideje.

| Fájl | Mit csinál |
|---|---|
| `20260703105450_schema.sql` | Alap adatbázis-séma (1. fázis) |
| `20260703123347_stripe.sql` | Stripe / kredit kiegészítések (3. fázis) |
| `20260703142923_b2b.sql` | B2B leadek (6. fázis) |
| `20260704081614_metrics.sql` | Admin költségfigyelő (metrics) |
| `20260704092435_video.sql` | Videó pipeline (`video_jobs`) |
| `20260704130625_ideas.sql` | Ötletláda (moderált, publikus) |
| `20260704161035_wallet.sql` | Közös (globális) kredit-pénztárca |
| `20260710084313_land.sql` | Telek értékbecslés (`land_jobs`) |
| `20260710104731_branding.sql` | Arculat-profilok a Hirdetéskészítőhöz |
| `20260711094633_usage-credits.sql` | Modul-szintű kredit-fogyasztás követése |
| `20260711102744_prompts.sql` | Verziózott AI-promptok |
| `20260714152351_branding-agent-photo.sql` | Az ügynök saját fotója az arculat-profilhoz |
| `20260718094718_hospitality.sql` | Vendéglátás: saját étel-adatbázis |
| `20260718104928_hospitality-prices.sql` | Vendéglátás: ételárak |
| `20260718110145_hospitality-optional-margin.sql` | Vendéglátás: opcionális profitmarzs |
| `20260718122048_hospitality-ingredients.sql` | Vendéglátás: fő alapanyagok az ételekhez |
| `20260718142609_hospitality-costing.sql` | Vendéglátás: önköltség & profit |
| `20260718151404_hospitality-sales.sql` | Vendéglátás: eladás-napló |
| `20260718153555_hospitality-onetime.sql` | Vendéglátás: egyszeri kiadások saját időszakkal |
| `20260720130101_hospitality-menu-pricing.sql` | Vendéglátás: étlap / menü kettébontott árazás |
| `20260720134544_hospitality-recipes.sql` | Vendéglátás: alapanyag-árlista + receptek |
| `20260720151122_hospitality-suppliers.sql` | Vendéglátás: beszállító-kereső mentett keresései |
| `20260720162417_hospitality-recipe-custom.sql` | Vendéglátás: egyedi hozzávalók a receptben |
| `20260720171254_hospitality-menu-dishes.sql` | Vendéglátás: menüs ételek külön kezelése |
| `20260720222908_hospitality-supplier-favorites.sql` | Vendéglátás: kedvenc beszállítók |
| `20260720232822_professionals.sql` | Szakember-kereső: előzmény + kedvencek |
| `20260721135740_hospitality-ingredient-pack.sql` | Vendéglátás: csomagos beszerzési ár |
| `20260725100515_hospitality-supplier-jobs.sql` | Vendéglátás: beszállító-kereső PRO (aszinkron) |
| `20260726112658_hospitality-image-enhance.sql` | Ingatlan képjavító: előzmény + kedvencek |
| `20260726145108_asset-folders.sql` | Ingatlan-mappák a „Korábbi munkák” tálcához |
| `20260727092457_enhance-rejections.sql` | Nem elfogadott képjavító-eredmények naplója |
| `20260727100132_asset-hidden-dates.sql` | Elrejtett dátum-mappák a tálcán |
| `20260727114211_branding-assets.sql` | Arculati képtár: több logó és fotó profilonként |
| `20260728222004_video-v2.sql` | Videó 2.0 (Shotstack + fal.ai AI-klip) |
| `20260729080955_profile-company.sql` | Profil: teljes név + cég |
| `20260729082603_video-library.sql` | Videó-könyvtár: cím, poszter, mappák |
| `20260729143250_video-pro-clips.sql` | PRO videó: több AI-klip kezelése |
| `20260729154238_flyer-library.sql` | Hirdetés-könyvtár: mappák, áthelyezés, törlés |
| `20260729161524_ad-check.sql` | Hirdetés-ellenőrző: elemzések tárolása |
| `20260729165723_stripe-hardening.sql` | Stripe webhook megerősítése |
| `20260729174738_credit-grants.sql` | Kredit-napló (ki, kinek, mennyit adott) |
| `20260729181134_credit-requests.sql` | Kredit-kérés (sales) |
| `20260803185837_valuation-editor.sql` | Szerkeszthető értékbecslés |
| `20260804090436_valuation-library.sql` | Értékbecslés-könyvtár: mappák, áthelyezés, törlés |
| `20260804160440_valuation-gdn.sql` | GDN értékbecslés-prompt (stabilizálás, korrekciók) |
| `20260805081224_google-ads-connection.sql` | Google Ads OAuth-összekötés tárolása |
| `20260810153431_valuation-engine.sql` | Értékbecslő motor számszerű configja (verziózott) |
| `20260819113321_credit-billing.sql` | Számlázási adatok + számla-alapú kredit-kérés |
| `20260819121201_credit-billing-company.sql` | Céges számlázás: vásárló és cég adatai külön |
| `20260819123912_welcome-credits.sql` | 3 ingyenes próbakredit regisztrációkor |
| `20260826225403_valuation-jobs.sql` | Aszinkron értékbecslés job (`valuation_jobs`) |
| `20260828114903_asset-item-names.sql` | Képek saját elnevezése a tálcán |
| `20260908193217_ingatlan-invites.sql` | Ingatlanos ajándékkredit-kampány (/ingatlan) |
| `20260909103310_leads-handled.sql` | Beérkező megkeresések lezárása (admin) |
| `20260909105318_invite-code-sent.sql` | Ajándékkód kiküldésének naplózása |
| `20260909140658_branding-own-only.sql` | Az admin nem látja a partnerek arculatát |
| `20260909143057_valuation-jobs-history.sql` | Értékbecslés job ↔ előzmény-sor kapcsolat |
| `20260912003908_landing-signup-credits.sql` | Ingatlan landing: 10 kredit regisztrációkor |
| `20260928085945_profile-phone.sql` | Opcionális telefonszám a profilban |
| `20261005172806_app-settings.sql` | Rendszer-beállítások (kulcs → érték) |
| `20261006122751_video-favorites.sql` | Kedvenc videósablonok |
| `20261007093627_custom-module-request.sql` | Egyedi modul igénylése: telefon + visszahívás |
| `20261007123743_office.sql` | Irodai fiók alap táblák + kredit-függvények (IR1) |
| `20261007130334_office-topup.sql` | Irodai egyenleg feltöltése (IR6b) |
| `20261007130712_office-mode.sql` | Irodai munkamód + kreditlevonás (IR5) |
| `20261008080622_office-credit-requests.sql` | Kredit kérése a vezetőtől (IR6c) |
| `20261008081024_office-folders.sql` | Irodai mappák + megosztás (IR7) |
| `20261008081511_office-work-edit.sql` | Szerkesztés a közös mappákban (IR8) |
| `20261008083230_office-multi.sql` | Több irodai fiók + váltás köztük (IR9) |
| `20261008104953_office-reserve.sql` | Foglalásos keret-modell (IF1.1) |
| `20261008104954_module-favorites.sql` | Kedvenc modulok (IF4) |
| `20261008104955_office-messages.sql` | Irodai üzenetek és feladatok (IF3) |
| `20261008104956_office-credit-max.sql` | Irodai kreditkérés felső határa 9999 |
| `20261008121636_video-history-address.sql` | Régi videók megkapják az ingatlan címét |
| `20261008121637_work-folders.sql` | Saját munka-mappák (Korábbi munkák) |
| `20261008121638_usage-history-hidden.sql` | Törlés = elrejtés a Korábbi munkákban |
| `20261008121639_library-hidden.sql` | Törlés = elrejtés a videó- és hirdetés-ellenőrző könyvtárban |
| `20261012105023_team-workspace.sql` | Közös munkatér (KM1): `offices.kind`, kredit-átadás társnak, kilépés + munka-átadás |
| `20261012180016_team-owner-handover.sql` | Közös munkatér: gazdaváltás kilépéskor (legrégebbi társ) + meglévők javítása |
| `20261012183311_module-views.sql` | Modul-megnyitások naplója (admin Modul-használat, fejenként naponta egy sor) |
| `20261012191016_module-events.sql` | Modul-eseménynapló (tölcsér, hibák, futási idő, eszköz — admin Modul elemzés) |
| `20261012192545_module-feedback.sql` | Modul-visszajelzés: csillagos értékelés (3. / 6. futtatás) + „Mi hiányzik?” |
| `20261012200044_terms-acceptance.sql` | ÁSZF-elfogadás rögzítése a profilon (változat + időpont) + védelem |
| `20261015123000_floorplan-projects.sql` | 3D-alaprajz modul: alaprajz-projektek (terv JSON, mérés, státusz) + privát `floorplans` tárhely |
| `20261015233808_floorplan-revisions.sql` | 3D-alaprajz modul: utólagos javítás (jóváhagyott pillanatkép, újraépítendő helyiségek, változat) |
| `20261016001943_floorplan-furnishing.sql` | 3D-alaprajz modul: helyiségenkénti berendezés (építő / szabályalapú) |
| `20261016084305_floorplan-shares.sql` | 3D-alaprajz modul: megosztható bejárás-link (token, lejárat, visszavonás, megnyitásszám) |
| `20261017115051_card-invoicing.sql` | Bankkártyás kreditvásárlás: automatikus számla (Számla Agent) állapota a vásárlási naplóban, zárolás a dupla számla ellen |
| `20261017160355_office-card-topup.sql` | Irodai egyenleg feltöltése bankkártyával: `office_id` a vásárlásokon, jóváírás az iroda egyenlegére + irodai napló |
| `20261018223526_valuation-accept.sql` | Értékbecslés szerkesztése és elfogadása: `valuation_overrides`, `valuation_accepted_at` / `_by` a használati naplóban; a régi, PDF-es becslések elfogadottnak számítanak |
| `20261020093000_video-template-availability.sql` | Videósablonok ki-be kapcsolása (Admin → Videólabor): `video_template_availability` (sablononként elérhető / rejtett; sor nélkül rejtett) + `video_template_availability_log` napló |
| `20261020120000_works-trash.sql` | Korábbi munkák lomtár + végleges törlés: egyszeri lomtár-óraindítás a már elrejtett munkáknak, `work_purge_log` napló, `work_storage_sizes()` és `work_paths_in_use()` (csak szerver) |
| `20261020150000_premium3d-coming-soon.sql` | Prémium 3D „Hamarosan" állapot: `app_settings.premium3d_status` (hidden / coming_soon / available, alap: coming_soon) + `premium3d_waitlist` („Értesíts, ha elérhető" várólista, RLS) |
| `20261021120000_customer-call-notes.sql` | Sales hívásnapló: `customer_call_notes` (ügyfelenként eredmény, megjegyzés, visszahívás napja, ki rögzítette; RLS be, csak a szerver éri el) |
| `20261021200000_brevo-newsletter.sql` | Hírlevél + Brevo: `profiles.newsletter` / `newsletter_at` / `newsletter_source` / `newsletter_banner_dismissed_at`, `brevo_sync_queue` (sikertelen szinkronok a napi újrapróbáláshoz; RLS be, csak a szerver éri el) |
| `20261103140000_linkedin-signup-credits.sql` | LinkedIn bemutatkozó oldal (`/bemutatkozas`): `handle_new_user` a `linkedin-bemutatkozas` forrásra 10 kezdőkreditet ad, saját 50 fős kerettel; a forrás az adminban LinkedIn-jelölést kap |
| `20261105120000_activation-agent.sql` | Aktiváló ügynök: `activation_feedback` (levélből érkező visszajelzés, levelenként egy), `email_optout` (leiratkozás az aktiváló levelekről), `activation_reports` (heti jelentés az adminnak); RLS be, policy nélkül, csak a szerver éri el |
| `20261105180000_agent-monitor.sql` | Admin → AI-ügynökök: `agent_status` (ügynökönként az utolsó jelzés és a napi összefoglaló), `agent_events` (eseménynapló, 90 napig); RLS be, policy nélkül, csak a szerver éri el |
| `20261123190000_bookings.sql` | Ingyenes felmérés foglalása (terv 15): `booking_hosts` (gazdák: admin + megjelenített név), `availability_templates` (heti sablon), `availability_slots` (időpontok, átfedés-tiltás), `bookings` (foglalás / visszahívás, egy aktív címenként), `booking_events` (napló), `booking_attempts` (sebességkorlát); szerveroldali függvények (create_booking, lemondás tokennel, admin-műveletek, sablon alkalmazása); RLS: csak admin olvas. Visszacsinálás: `supabase/down/20261123190000_bookings.down.sql` |
| `20261123210000_admin-roles.sql` | Szerepkörök (D45): `role_audit_log` (admin jog adása/elvétele, csak admin olvassa), `admin_set_role()` (csak szerver; naplózva), `profiles_guard_last_admin` trigger (az utolsó admin nem vehető le / nem törölhető); a `sales` fiókok `user`-ek lettek (naplózva). Visszacsinálás: `supabase/down/20261123210000_admin-roles.down.sql` |
| `20261123220000_companies.sql` | Cégek (terv 14): `companies` (ügyfélnyilvántartás, számlázási és lezárási mezők), `company_members` (tagság + cégvezetői státusz cégenként; az utolsó aktív cégvezetőt trigger védi), `access_audit_log` (csak hozzáfűzhető napló); `bookings.company_id` ↔ `companies.booking_id` külső kulcsok; függvények: cég létrehozása (kézzel / foglalásból), módosítás, tag hozzáadása/eltávolítása, cégvezető kinevezése/elvétele (csak szerver); RLS: admin mindent, a tag a saját cégét, a cégvezető a cége tagjait. Visszacsinálás: `supabase/down/20261123220000_companies.down.sql` |
| `20261124090000_company-modules.sql` | Egyedi modulok és előfizetés (terv 13, 14, 23): `company_modules` (állapot Felmérés→…→Aktív, helyek, érvényesség, plafon-mezők), `module_handovers` (átadási bejegyzés), `module_invitations` (hash-elt token, 7 nap), `module_access`; függvények: állapot, előfizetés, átadás rögzítése/visszavonása, Aktiválás (7 feltétel, a regisztert az API nézi), Kikapcsolás, meghívás/újraküldés/visszavonás (helyszámítás zárolással, 20/óra/cég korlát), „Használom én is”, eltávolítás, elfogadás (megerősített, egyező e-mail); RLS. Visszacsinálás: `supabase/down/20261124090000_company-modules.down.sql` |
| `20261124120000_module-usage.sql` | Havi plafon és használat (terv 20): `module_usage_events` (foglalás → elszámolás / feloldás, idempotens kéréskulcs), `module_cap_adjustments` (pluszcsomag; a fizetési tétel a terv 19-cel), `cap_notifications` (80/100% egyszer / hónap / keret); függvények: `usage_reserve` (sorzár), `usage_settle`, `usage_release`, `usage_release_stale`, `cap_add_pack`, `cap_set`, `module_cap_status`, `cap_thresholds_due`; RLS: csak admin. Visszacsinálás: `supabase/down/20261124120000_module-usage.down.sql` |
| `20261124150000_finance.sql` | Ajánlat és fizetés (terv 19): `company_quotes` (Vázlat→Elküldve→Elfogadva/Elutasítva/Lejárt), `company_payments` (fejlesztési díj / havi díj / egyéb; Esedékes→Kiszámlázva→Fizetve, Visszatérítve/Törölve indoklással; egyedi számlaszám; számlázási pillanatkép), `expiry_notifications` (3 és 1 nappal lejárat előtt); függvények: ajánlat létrehozása/állapota/elfogadása tételekkel (összeg-egyezés), kézi tétel, számlaszám, Fizetve (havi díjnál az érvényesség nő), lezárás; a pluszcsomag mostantól fizetési tételt is ad. Csak admin. Visszacsinálás: `supabase/down/20261124150000_finance.down.sql` |
| `20261124180000_closure.sql` | Lemondás és lezárás (terv 21): `deletion_approvers`, `customer_data_requests` (kérés → másik, kijelölt admin jóváhagyása → végrehajtás); függvények: modul lemondása (hatályos napig él, nyitott meghívók vissza), rendrakás, újranyitás, cég lezárása (archiválás, tagok ki, force), cég újranyitása, végleges törlés (csak fizetési tétel nélkül), ügyféladat visszaadása (napló) és törlése; a hozzáférés a lemondás hatályos napjáig; lemondott modulnál nincs új meghívó, hosszabbítás, lejárati jelzés. Visszacsinálás: `supabase/down/20261124180000_closure.down.sql` |
| `20261124200000_package-caps.sql` | Az Ingatlan csomag havi költségkerete cégenként (terv 27, D62): `package_caps`, `package_usage_events`, `package_cap_notifications`; függvények: foglalás sorzárral és idempotens kéréskulccsal (egyben elszámolás a becsléssel), feloldás, elakadt foglalások, keret-ellenőrzés, keret módosítása (csak admin, indoklással, naplózva), Ingatlan-hozzáférés adása kerettel egy tranzakcióban, 80/100%-os jelzések. Visszacsinálás: `supabase/down/20261124200000_package-caps.down.sql` |
| `20261127140000_legal-privacy-version.sql` | ÁSZF + Adatkezelési tájékoztató elfogadása (9. lépés, D74): `profiles.privacy_version` oszlop (a `terms_version` / `terms_accepted_at` mellé), a `profiles_terms_guard` trigger a privacy_version-t is védi. Visszacsinálás: `supabase/migrations/20261127140000_legal-privacy-version_down.sql` |

## Egyszeri szkriptek (`one-off/`)

| Fájl | Mire való |
|---|---|
| `test-invite-cleanup.sql` | Ajándékkód-teszt takarítása (teszt e-mail-cím törlése előtte/utána) |
