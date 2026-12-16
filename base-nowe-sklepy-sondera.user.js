// ==UserScript==
// @name         Base NOWE SKLEPY SONDERA – osobna baza (katalogi, integracje, importy)
// @version      1.14
// @match        https://*.baselinker.com/*
// @run-at       document-idle
// @grant        none
// @updateURL    https://raw.githubusercontent.com/7rp4gcww55-max/base-skrypty/main/base-nowe-sklepy-sondera.user.js
// @downloadURL  https://raw.githubusercontent.com/7rp4gcww55-max/base-skrypty/main/base-nowe-sklepy-sondera.user.js
// ==/UserScript==
//
// OSOBNA WERSJA DLA DRUGIEJ FIRMY (domyślnie SONDERA). Własna pamięć (klucze snd*), własna historia sklepów
// i numeracja PRZE od 1 – nie miesza się z „Nowe sklepy” Tenemontu. Zajęte zdjęcia i mnożniki Tenemontu są
// wgrane jako punkt odniesienia, więc bot nie dobierze tej samej pary zdjęcie+mnożnik.
// Nazwa katalogu/integracji ze wzoru (edytowalny w panelu), domyślnie: {HURT} PRZE-{NR} {MARKA} → „GERMAN PRZE-1 SONDERA”.
// „🏗 Partia” – od razu po 5 katalogów z każdej hurtowni (LEAN, VILDE, PRZEMYSŁOWA, F-TOYS, ERO HUR, GERMAN,
// BISANTI, SKLEP TECHNICZNY), jedna hurtownia po drugiej (kolejka).
//
// Panel „🟣 SONDERA – nowe sklepy” (lewy dolny róg Base):
//  1) wybierasz hurtownię, wpisujesz konta Allegro → skrypt proponuje nr PRZE, zdjęcie i mnożnik (zasady: bez zdj. 1,
//     mnożnik ≥ 0,06 od zajętych, to samo zdjęcie tylko przy mnożniku różnym o ≥ 0,3), czas wysyłki z hurtowni (zmienisz)
//     ZDJĘCIE: zamiast numeru można dać ODW = „Kolejność zdjęć odwrotna niż w magazynie”. Galeria zostaje „Wstaw tylko pierwsze
//     zdjęcie”, więc do oferty idzie OSTATNIE zdjęcie z magazynu – to kolejny wolny wariant obok zdjęć nr 2,3,4…
//     W tabeli wybierasz z listy, w tekście wpisujesz np. „Sklep 1.45 odw” albo „Sklep ×1.45/odw”.
//  2) Start → sam po kolei: dodaje „Wysyłam z Allegro” (nazwa ze wzoru, np. GERMAN PRZE-1 SONDERA) i ją wypełnia,
//     integracja Allegro (zdjęcie, mnożnik, czas wysyłki…), katalog, import z hurtowni (jeden po drugim), waga z mnożnikiem.
//  Warunki zwrotów / gwarancje / producenta / cennik dostaw – NIE rusza.
//  „🏭 Hurtownie” – dane każdej hurtowni (kurier, magazyn, źródło importu, czas wysyłki), można dodać nową.
//  „📍 Adres” – zmiana adresu magazynu hurtowni we WSZYSTKICH „Wysyłam z Allegro” tej hurtowni (pola odbioru pickup_*).
//     Wybierasz hurtownię, poprawiasz ulicę/kod/miasto (PRZEMYSŁOWA ma już wpisane: Giżycka 2, 65-548 Zielona Góra),
//     domyślnie rusza tylko te, gdzie jest stary adres; nadawcy (Tenemont) ani nic innego nie zmienia. Zapisuje też nowy adres w 🏭.
//  „💰 Mnożnik ceny” – masowo czyści „Mnożnik ceny” w integracjach Allegro (ceny 1:1 z katalogu); mnożnik WAGI zostaje.
//  „⏱ 1 min” – jedno zadanie: we WSZYSTKICH integracjach Allegro ustawia Pobieranie zamówień = „Tak, pobieraj co 1 minutę”.
//     Nic więcej nie rusza. Działa z listy integracji, po kolei, z podsumowaniem i powtórką błędów.

(() => {
  if (window.top !== window.self) return;
  if (window.__baseNoweSklepySondera) return; window.__baseNoweSklepySondera = true;
  const W = (typeof unsafeWindow !== 'undefined' && unsafeWindow) || window;

  const DOMYSLNE = {"h": {"MOLOS": {"magazyn": "MOLOS V2", "import": "hurtownia", "zrodlo": "Hurtownia MOLOS V2", "kurier": {"osoba": "MOLOS", "firma": "MOLOS sp. z o.o.", "ulica": "Świerkowa 52", "kod": "05-850", "miasto": "Wieruchów", "telefon": "+48606480359", "email": "biuro@molos.com.pl"}, "aliasy": [], "czasWysylki": "24h", "zawszePaczkomat": false}, "F-TOYS": {"cennikWzor": "&F-TOYS+SMART-1+max3", "magazyn": "F-Toys", "import": "hurtownia", "zrodlo": "Hurtownia F-Toys", "kurier": {"osoba": "Plug & Play sp. z o.o.", "firma": "Plug & Play sp. z o.o.", "ulica": "Warszawska 4", "kod": "96-515", "miasto": "Seroki-Parcela", "telefon": "+48791996677", "email": "ftoys@ftoys.pl"}, "aliasy": [], "czasWysylki": "24h", "zawszePaczkomat": true, "uzyte": [{"sklep": "F-STORE-CK", "mnoznik": 1.26, "zdjecie": 2}, {"sklep": "LITTLEMISS", "mnoznik": 1.91, "zdjecie": 3}, {"sklep": "PRZE 3 (bez nazwy)", "mnoznik": 1.21, "zdjecie": 4}, {"sklep": "PRZE 4 (bez nazwy)", "mnoznik": 2.21, "zdjecie": 5}, {"sklep": "PRZE 5 (bez nazwy)", "mnoznik": 2.38, "zdjecie": 6}, {"sklep": "PRZE 6 (bez nazwy)", "mnoznik": 3.5, "zdjecie": 7}, {"sklep": "PRZE 7 (bez nazwy)", "mnoznik": 1.44, "zdjecie": 2}, {"sklep": "PRZE 8 (bez nazwy)", "mnoznik": 1.45, "zdjecie": 8}, {"sklep": "TENEMONT VelveaShop", "mnoznik": 1.45, "zdjecie": 5}, {"sklep": "TENEMONT RubyNightPL", "mnoznik": 1.35, "zdjecie": 2}, {"sklep": "TENEMONT DiscretoPL", "mnoznik": 2.31, "zdjecie": 3}], "maxZdjecie": 8}, "PRZEMYSŁOWA": {"magazyn": "Hurtownia Przemysłowa", "import": "baseconnect", "zrodlo": "Hurtownia Przemysłowa", "kurier": {"osoba": "Global Service Group Paweł Kapustka", "firma": "Global Service Group Paweł Kapustka", "ulica": "Giżycka 2", "kod": "65-548", "miasto": "Zielona Góra", "telefon": "+48683817000", "email": "kontakt@hurtowniaprzemyslowa.pl"}, "aliasy": ["PRZEMYSLOWA", "HURTOWNIA PRZEMYSŁOWA"], "czasWysylki": "48h", "zawszePaczkomat": false, "uzyte": [{"sklep": "PRZE 2 (bez nazwy)", "mnoznik": 1.41, "zdjecie": 2}, {"sklep": "PRZE 3 (bez nazwy)", "mnoznik": 1.91, "zdjecie": 3}, {"sklep": "WarsztatMaster", "mnoznik": 2.21, "zdjecie": 4}, {"sklep": "Gorzuch", "mnoznik": 2.51, "zdjecie": 5}, {"sklep": "InspektorGadzet", "mnoznik": 1.69, "zdjecie": 6}, {"sklep": "SzybkiStore", "mnoznik": 2.94, "zdjecie": 7}, {"sklep": "AutoSklep", "mnoznik": 1.21, "zdjecie": 8}, {"sklep": "FachowaRobota", "mnoznik": 3.54, "zdjecie": 9}, {"sklep": "maystersztyk", "mnoznik": 1.35, "zdjecie": 10}, {"sklep": "MyslowaHurt", "mnoznik": 1.55, "zdjecie": 11}, {"sklep": "IndustPro", "mnoznik": 1.3, "zdjecie": 2}, {"sklep": "MagazynTechniki", "mnoznik": 1.25, "zdjecie": 3}, {"sklep": "StalMarket PL", "mnoznik": 1.85, "zdjecie": 4}, {"sklep": "HalaSprzetu", "mnoznik": 1.75, "zdjecie": 5}, {"sklep": "ProfiPrzemysl", "mnoznik": 1.1, "zdjecie": 6}], "maxZdjecie": 11}, "LEAN": {"magazyn": "LEAN TOYS", "import": "hurtownia", "zrodlo": "Hurtownia LEAN TOYS", "kurier": {"osoba": "Magazyn LeanToys", "firma": "F.H. LEAN", "ulica": "Obrońców Poczty Gdańskiej 95", "kod": "42-400", "miasto": "Zawiercie", "telefon": "+48884877700", "email": "zamowienia@leantoys.pl"}, "aliasy": [], "czasWysylki": "24h", "zawszePaczkomat": false, "uzyte": [{"sklep": "LEAN-1", "mnoznik": 1.51, "zdjecie": 3}, {"sklep": "LEAN-3", "mnoznik": 1.74, "zdjecie": 4}, {"sklep": "LEAN-4", "mnoznik": 1.93, "zdjecie": 5}, {"sklep": "LEAN-5", "mnoznik": 1.21, "zdjecie": 6}, {"sklep": "TENEMONT KlockoweCentrum", "mnoznik": 1.33, "zdjecie": 2}, {"sklep": "TENEMONT PlacZabawPL", "mnoznik": 1.86, "zdjecie": 2}, {"sklep": "TENEMONT MisiowyKacik", "mnoznik": 1.12, "zdjecie": 3}, {"sklep": "TENEMONT ToyBazarPL", "mnoznik": 1.4, "zdjecie": 4}, {"sklep": "TENEMONT KreatywnyMaluch", "mnoznik": 1.62, "zdjecie": 5}, {"sklep": "TENEMONT ZabawkiTuTek", "mnoznik": 1.68, "zdjecie": 6}, {"sklep": "TENEMONT BajkowyStore", "mnoznik": 1.27, "zdjecie": 5}, {"sklep": "TENEMONT RadosnaJutka", "mnoznik": 1.06, "zdjecie": 4}, {"sklep": "TENEMONT MalyWacus", "mnoznik": 1.8, "zdjecie": 7}, {"sklep": "TENEMONT ZabawkoLandios", "mnoznik": 1.99, "zdjecie": 8}], "maxZdjecie": 11, "maxMnoznik": 1.99}, "VILDE": {"magazyn": "Vilde", "import": "baseconnect", "zrodlo": "Vilde", "kurier": {"osoba": "Grupa Orion Sp. z o.o.", "firma": "Grupa Orion Sp. z o.o.", "ulica": "Wiejska 49", "kod": "41-253", "miasto": "Czeladź", "telefon": "+48322014082", "email": "info@vilde.pl"}, "aliasy": [], "czasWysylki": "24h", "zawszePaczkomat": false, "uzyte": [{"sklep": "stolipol", "mnoznik": 1.64, "zdjecie": 4}, {"sklep": "BengerV", "mnoznik": 1.31, "zdjecie": 5}, {"sklep": "milan", "mnoznik": 1.86, "zdjecie": 6}, {"sklep": "PierwszaPotrzeba", "mnoznik": 2.12, "zdjecie": 2}, {"sklep": "NaszSklepik", "mnoznik": 2.43, "zdjecie": 7}, {"sklep": "Nelior", "mnoznik": 2.81, "zdjecie": 8}, {"sklep": "KubkiGarnki", "mnoznik": 1.75, "zdjecie": 9}, {"sklep": "sususklep", "mnoznik": 1.21, "zdjecie": 10}, {"sklep": "gosposiav", "mnoznik": 1.5, "zdjecie": 11}, {"sklep": "TENEMONT DomowyKlimat", "mnoznik": 1.4, "zdjecie": 3}, {"sklep": "TENEMONT HomeStylPL", "mnoznik": 1.57, "zdjecie": 7}, {"sklep": "TENEMONT KuchniaDeco", "mnoznik": 1.98, "zdjecie": 10}, {"sklep": "TENEMONT WnetrzaPlus", "mnoznik": 2.27, "zdjecie": 5}, {"sklep": "TENEMONT CozyDom", "mnoznik": 1.15, "zdjecie": 8}, {"sklep": "TENEMONT PorzadekWDomuPL", "mnoznik": 2.62, "zdjecie": 9}], "maxZdjecie": 11}, "JUMI": {"magazyn": "JUMI", "import": "baseconnect", "zrodlo": "JUMI", "kurier": {"osoba": "JUMI", "firma": "JUMI", "ulica": "Myśliwska 34A", "kod": "95-200", "miasto": "Pabianice", "telefon": "+48422254800", "email": "Info@jumi.com.pl"}, "aliasy": [], "czasWysylki": "48h", "zawszePaczkomat": false, "uzyte": [{"sklep": "SwiateczneCudo", "mnoznik": 1.21, "zdjecie": 2}, {"sklep": "OzdobyPLskie", "mnoznik": 1.34, "zdjecie": 3}], "maxZdjecie": 6}, "GERMAN": {"warunkiNazwa": "AH GERMAN", "magazyn": "GERMAN HURT", "import": "baseconnect", "zrodlo": "GERMAN HURT", "kurier": {"osoba": "GERMAN Sp. z o.o.", "firma": "GERMAN Sp. z o.o.", "ulica": "Kwiatów Polnych 11", "kod": "22-400", "miasto": "Zamość", "telefon": "+48500564777", "email": "sklep@german.com.pl"}, "aliasy": [], "czasWysylki": "24h", "zawszePaczkomat": false, "uzyte": [{"sklep": "mocny sprzet", "mnoznik": 1.56, "zdjecie": 2}, {"sklep": "PRZE 1 (bez nazwy)", "mnoznik": 1.74, "zdjecie": 3}, {"sklep": "PRZE 2 (bez nazwy)", "mnoznik": 1.64, "zdjecie": 4}, {"sklep": "PRZE 3 (bez nazwy)", "mnoznik": 1.51, "zdjecie": 2}, {"sklep": "PRZE 4 (bez nazwy)", "mnoznik": 1.41, "zdjecie": 5}, {"sklep": "PRZE 5 (bez nazwy)", "mnoznik": 1.81, "zdjecie": 6}], "maxZdjecie": 6}, "K2": {"magazyn": "K2distribution", "import": "baseconnect", "zrodlo": "K2distribution", "kurier": {"osoba": "Magazyn K2distribution", "firma": "Magazyn K2distribution", "ulica": "H. Sienkiewicza 46 / D12", "kod": "41-800", "miasto": "Zabrze", "telefon": "+48885777091", "email": "b2b@k2distribution.eu"}, "aliasy": [], "czasWysylki": "3d", "zawszePaczkomat": false}, "ERO HUR": {"magazyn": "EroHurtownia.pl", "import": "baseconnect", "zrodlo": "EroHurtownia.pl", "kurier": {"osoba": "HOLDING Sp. z o.o.", "firma": "HOLDING Sp. z o.o.", "ulica": "Świeradowska 47", "kod": "02-662", "miasto": "Warszawa", "telefon": "+48223905858", "email": "biuro@holdinghandlowy.pl"}, "aliasy": ["ERO HURT", "ERO HURTOWNIA", "EROHURT", "HOLDING"], "czasWysylki": "24h", "zawszePaczkomat": true, "uzyte": [{"sklep": "SexyShop", "mnoznik": 2.12, "zdjecie": 2}, {"sklep": "MILAN", "mnoznik": 1.54, "zdjecie": 3}, {"sklep": "CNOTKA", "mnoznik": 2.58, "zdjecie": 4}, {"sklep": "SKLEPkusisz", "mnoznik": 3.14, "zdjecie": 5}, {"sklep": "SEXISHOP", "mnoznik": 3.61, "zdjecie": 6}, {"sklep": "Yourespecial", "mnoznik": 4.15, "zdjecie": 7}, {"sklep": "SekretnaAlkowa", "mnoznik": 1.8, "zdjecie": 5}], "maxZdjecie": 7}, "BIO KOMINKI": {"magazyn": "Bio Kominki", "import": "baseconnect", "zrodlo": "Bio Kominki", "kurier": {"osoba": "BIO KOMINKI GTM", "firma": "BIO KOMINKI GTM", "ulica": "DWORCOWA 56", "kod": "76-004", "miasto": "Sianów", "telefon": "+48570980028", "email": "producent@biokominkigmt.pl"}, "aliasy": ["BIOKOMINKI"], "czasWysylki": "24h", "zawszePaczkomat": false}, "FURNITEX": {"magazyn": "FURNITEX", "import": "baseconnect", "zrodlo": "FURNITEX", "kurier": {"osoba": "Radosław Roszak", "firma": "FURNITEX Radosław Roszak & Adrian Roszak", "ulica": "Przemysłowa 85", "kod": "62-510", "miasto": "Konin", "telefon": "+48608357848", "email": "adrian.roszak@furnitex.pl"}, "aliasy": [], "czasWysylki": "24h", "zawszePaczkomat": false}, "ERO PLACE": {"warunkiNazwa": "AH EROPLACE", "magazyn": "BaseLinker Connect Eroplace.pl", "import": "baseconnect", "zrodlo": "BaseLinker Connect Eroplace.pl", "kurier": {"osoba": "ERO PLACE 2.0", "firma": "ERO PLACE 2.0", "ulica": "ul. Brzezina 18", "kod": "44-177", "miasto": "Chudów", "telefon": "+48669230967", "email": "hurtownia@eroplace.pl"}, "aliasy": [], "czasWysylki": "3d", "zawszePaczkomat": true, "uzyte": [{"sklep": "EroKropka0", "mnoznik": 1.21, "zdjecie": 2}, {"sklep": "SleepGary", "mnoznik": 1.34, "zdjecie": 3}, {"sklep": "PRZE-1 (bez nazwy)", "mnoznik": 1.45, "zdjecie": 4}], "maxZdjecie": 6}, "EROTIZO": {"magazyn": "Erotizo", "zrodlo": "Hurtownia Erotizo", "import": "hurtownia", "aliasy": ["EROTIZO.PL"], "kurier": {"osoba": "EROTIZO.PL", "firma": "EROTIZO.PL", "ulica": "Energetyków 23a lok. 94b", "kod": "20-468", "miasto": "Lublin", "telefon": "", "email": "kontakt@erotizo.pl"}, "czasWysylki": "3d", "zawszePaczkomat": true}, "STAVIORI": {"magazyn": "Staviori", "zrodlo": "Staviori", "import": "baseconnect", "aliasy": [], "kurier": {"osoba": "STAVIORI", "firma": "STAVIORI", "ulica": "Jeleniogórska 16", "kod": "60-179", "miasto": "POZNAŃ", "telefon": "+48500744070", "email": "b2b@staviori.pl"}, "czasWysylki": "24h", "zawszePaczkomat": false}, "HOME DESIGN": {"magazyn": "Home Design", "zrodlo": "Home Design", "import": "baseconnect", "aliasy": [], "kurier": {"osoba": "Home Design Sylwia Stefańska Sp.k", "firma": "Home Design Sylwia Stefańska Sp.k", "ulica": "Piłsudskiego 72", "kod": "10-450", "miasto": "Olsztyn", "telefon": "+48223574246", "email": "sklep@ubieramy-meble.pl"}, "czasWysylki": "24h", "zawszePaczkomat": false}, "SKLEP TECHNICZNY": {"magazyn": "Skleptechniczny", "zrodlo": "Skleptechniczny", "import": "baseconnect", "aliasy": ["KASTOR", "SKLEPTECHNICZNY"], "kurier": {"osoba": "FIRMA KASTOR WACŁAW WIECHA", "firma": "FIRMA KASTOR WACŁAW WIECHA", "ulica": "Solidarności 10", "kod": "32-800", "miasto": "Brzeska", "telefon": "+48668010255", "email": "skleptechniczny@skleptechniczny.pl"}, "czasWysylki": "24h", "zawszePaczkomat": false, "uzyte": [{"sklep": "GaGIsklep", "mnoznik": 1.23, "zdjecie": 4}, {"sklep": "MILAN", "mnoznik": 1.39, "zdjecie": 3}, {"sklep": "MILAN (PRZE 4)", "mnoznik": 1.58, "zdjecie": 2}, {"sklep": "Zaopatrzalna", "mnoznik": 1.95, "zdjecie": 5}, {"sklep": "Techniczna sprawa", "mnoznik": 2.02, "zdjecie": 6}, {"sklep": "DobryFach", "mnoznik": 2.05, "zdjecie": 7}, {"sklep": "PRZE 8 (bez nazwy)", "mnoznik": 1.8, "zdjecie": 8}], "maxZdjecie": 8}, "BISANTI": {"magazyn": "HURT BISANTI", "import": "baseconnect", "zrodlo": "BISANTI", "kurier": {"osoba": "PHU GERMAN", "firma": "PHU GERMAN", "ulica": "Bielska 103", "kod": "43-400", "miasto": "Cieszyn", "telefon": "+48577033555", "email": "info@bisanti.pl"}, "aliasy": ["BIZANTI", "BISANTI"], "czasWysylki": "24h", "zawszePaczkomat": false, "uzyte": []}}, "hist": []};
  // dane nadawcy tej firmy – do uzupełnienia w panelu (🏢), NIE są brane z Tenemontu
  const NADAWCA_POLA = [['sender_name', 'Nazwa firmy'], ['sender_person', 'Osoba kontaktowa'], ['sender_address', 'Adres (ulica i nr)'], ['sender_zipcode', 'Kod pocztowy'], ['sender_city', 'Miasto'], ['sender_phone', 'Telefon'], ['sender_email', 'E-mail']];
  const L_NAD = 'sndNadawca', L_WZN = 'sndWznawianie';
  const wznawianie = () => localStorage.getItem(L_WZN) !== '0';   // domyślnie włączone
  const nadawca = () => { const n = czytaj(L_NAD, null); return n && n.sender_name ? n : null; };
  const WZA_WYBORY = { sender_country_code: 'Polska', pickup_country_code: 'Polska', printout_type: 'PDF', printout_format: 'A6', package_description: 'Login kupującego', reference_number: 'ID zamówienia',
    clean_reference_number: 'Tak', trim_long_address: 'Utnij powyżej limitu znaków dla danego przewoźnika', package_type: 'Paczka',
    cod_amount_type: 'Przyjmij kwotę zamówienia wraz z kosztami wysyłki (domyślnie)', insurance_amount_type: 'Stała wartość ubezpieczenia z pola poniżej', insurance_amount_type_cod: 'Stała wartość ubezpieczenia z pola poniżej' };
  const WZA_LICZBY = { insurance_constant_amount: '1.00', insurance_constant_amount_cod: '1.00' };
  const WZA_CHECK = { adapted_description_1: true };
  const BEZPIECZENSTWO = "Bezpieczeństwo użytkowania:\nProdukt jest bezpieczny w użytkowaniu zgodnie z jego przeznaczeniem i instrukcją producenta. Przed rozpoczęciem pracy należy zapoznać się z opisem produktu i instrukcją obsługi.\n\nŚrodki ostrożności:\n\nNależy używać odpowiedniego ubrania ochronnego, np. rękawic, okularów ochronnych lub odzieży zabezpieczającej, jeśli jest to narzędzie ręczne lub elektryczne.\n\nNie stosować produktu w sposób niezgodny z jego przeznaczeniem (np. cięcie materiałów twardszych niż przewidziano w specyfikacji).\n\nZachować ostrożność podczas pracy z ostrymi lub ruchomymi elementami (np. nożyce do prętów, strugi elektryczne).\n\nNie pozostawiać produktu w zasięgu dzieci ani osób nieprzeszkolonych, chyba że produkt jest przeznaczony dla dzieci i posiada odpowiednią informację w opisie.\n\nPrzechowywanie:\n\nProdukt należy przechowywać w suchym i bezpiecznym miejscu, z dala od źródeł ciepła i wilgoci.\n\nNarzędzia elektryczne należy przechowywać po odłączeniu od zasilania, z wyjętym wtykiem z gniazdka.\n\nOdpowiedzialność:\nProducent i sprzedawca nie ponoszą odpowiedzialności za szkody wynikające z nieprawidłowego użytkowania produktu lub użytkowania go niezgodnie z instrukcją.\n\nPodsumowanie:\nStosując się do powyższych zaleceń, produkt jest bezpieczny i zapewnia optymalne warunki pracy zgodnie z jego przeznaczeniem.";
  const STATUSY = { 473586: 'W realizacji', 473665: 'Do wysłania', 473587: 'Wysłane', 473666: 'Odebrana', 473667: 'Odebrana', 473588: 'Anulowane', 473589: 'Wstrzymane' };
  const PARAM_WAGA = 'Waga produktu z opakowaniem jednostkowym';
  const MNOZNIK_CENY = false;                             // false = NIE ustawiaj „Mnożnika ceny” w integracji Allegro (mnożnik zostaje tylko na wadze)
  const MAX_MNOZNIK = 2.18;                             // domyślny max mnożnik (per hurtownia można zmienić w 🏭)
  const KROKI = ['dodajWza', 'wza', 'allegro', 'warunki', 'katalog', 'waga', 'finalAllegro', 'finalEan', 'import'];
  const OPIS = { dodajWza: 'dodanie Wysyłam z Allegro', wza: 'Wysyłam z Allegro – dane', allegro: 'integracja Allegro', warunki: 'cenniki dostaw i warunki', katalog: 'katalog', import: 'import z hurtowni', waga: 'parametry: waga z mnożnikiem', finalAllegro: 'finalne: integracja (szablon, zdjęcia)', finalEan: 'finalne: mapowanie EAN = SKU' };
  const WYBOR = [['wza', 'Wysyłam z Allegro'], ['allegro', 'Integracja Allegro (zdjęcie, mnożnik, czas…)'], ['warunki', 'Cenniki dostaw i warunki (zwroty, reklamacje, gwarancja, producent)'], ['katalog', 'Katalog'], ['waga', 'Parametry: waga z mnożnikiem'], ['import', 'Import produktów z hurtowni'],
    ['finalAllegro', 'FINALNE: integracja Allegro – szablon UNIWERSALNY, wszystkie zdjęcia z magazynu, kolejność zgodna z magazynem'], ['finalEan', 'FINALNE: parametry – mapowanie EAN = SKU']];
  const FINALNE = ['finalAllegro', 'finalEan'];
  const WARUNKI = [['cennik', 'cennik wysyłek (KURIER → PACZKOMAT)', 'link_delivery_schema'], ['zwroty', 'warunki zwrotów', 'return_policies_id'], ['reklamacje', 'reklamacje', 'implied_warranties_id'], ['gwarancja', 'gwarancja', 'warranties_id'], ['producent', 'dane producenta', 'link_responsible_producer']];
  const krokiZad = z => KROKI.filter(k => !z.kroki || z.kroki.includes(k));

  // ---------- pamięć ----------
  const L_KOL = 'sndKolejka';
  const L_H = 'sndHurtownie', L_HIST = 'sndHistoria', L_Z = 'sndZadanie2', L_LOG = 'sndLog', L_OST = 'sndOstatnie', L_OS = 'sndZmianaOsoby', L_OS_W = 'sndZmianaOsobyWynik', L_PB = 'sndPobieranie', L_PB_W = 'sndPobieranieWynik', L_AD = 'sndAdres', L_AD_W = 'sndAdresWynik', L_MC = 'sndMnoznik', L_MC_W = 'sndMnoznikWynik', L_ST = 'sndStanZero', L_ST_W = 'sndStanZeroWynik';
  const L_CZ = 'sndCzasWys', L_CZ_W = 'sndCzasWysWynik', L_CZ_WYB = 'sndCzasWybor';
  const czytaj = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch { return d; } };
  const pisz = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const hurtownie = () => { const h = czytaj(L_H, null); if (h) { if (h.LEAN && !localStorage.getItem('sndMigrLeanZdj11')) { if ((+h.LEAN.maxZdjecie || 6) < 11) h.LEAN.maxZdjecie = 11; pisz(L_H, h); localStorage.setItem('sndMigrLeanZdj11', '1'); } for (const [k, v] of Object.entries(DOMYSLNE.h)) if (!h[k]) h[k] = v; if (!localStorage.getItem('sndMigrMax218')) { for (const [k, v] of Object.entries(h)) { if (k === 'LEAN') { if (!v.maxMnoznik) v.maxMnoznik = 1.99; } else if (!v.maxMnoznik || +v.maxMnoznik === 1.99) v.maxMnoznik = MAX_MNOZNIK; } pisz(L_H, h); localStorage.setItem('sndMigrMax218', '1'); } if (h.GERMAN && !h.GERMAN.warunkiNazwa && !localStorage.getItem('sndMigrGermanWar')) { h.GERMAN.warunkiNazwa = 'AH GERMAN'; pisz(L_H, h); localStorage.setItem('sndMigrGermanWar', '1'); } if (h['F-TOYS'] && !h['F-TOYS'].cennikWzor && !localStorage.getItem('sndMigrFtoysCennik')) { h['F-TOYS'].cennikWzor = '&F-TOYS+SMART-1+max3'; pisz(L_H, h); localStorage.setItem('sndMigrFtoysCennik', '1'); } if (h['ERO PLACE'] && !h['ERO PLACE'].warunkiNazwa && !localStorage.getItem('sndMigrEroWar')) { h['ERO PLACE'].warunkiNazwa = 'AH EROPLACE'; pisz(L_H, h); localStorage.setItem('sndMigrEroWar', '1'); } if (!localStorage.getItem(MIGR_BAZA + 'H')) { dociagnijHurtownie(h); pisz(L_H, h); localStorage.setItem(MIGR_BAZA + 'H', '1'); } return h; } return JSON.parse(JSON.stringify(DOMYSLNE.h)); };
  const historia = () => { const x = czytaj(L_HIST, null); if (x) { if (!localStorage.getItem(MIGR_BAZA)) { dociagnijHistorie(x); pisz(L_HIST, x); localStorage.setItem(MIGR_BAZA, '1'); } return x; } return JSON.parse(JSON.stringify(DOMYSLNE.hist)); };
  const zad = () => czytaj(L_Z, null);
  const zapiszZad = z => pisz(L_Z, z);

  const czekaj = ms => new Promise(r => setTimeout(r, ms));
  const norm = t => String(t == null ? '' : t).replace(/\s+/g, ' ').trim().toLowerCase();
  const nn = t => String(t || '').toLowerCase().replace(/[^a-z0-9ąćęłńóśźż]/g, '');
  const MIGR_BAZA = 'sndMigrBazaPlik1';   // jednorazowe dociągnięcie bazy sklepów z pliku HURT/KONTA/WAGA
  function dociagnijHurtownie(h) {                       // dopisz zajęte ręczne i podnieś max zdjęć
    for (const [k, v] of Object.entries(DOMYSLNE.h)) {
      const t = h[k]; if (!t) continue;
      if (v.maxZdjecie && (+t.maxZdjecie || 6) < +v.maxZdjecie) t.maxZdjecie = +v.maxZdjecie;
      if (!v.uzyte) continue;
      t.uzyte = t.uzyte || [];
      for (const u of v.uzyte) if (!t.uzyte.some(y => nn(y.sklep) === nn(u.sklep))) t.uzyte.push({ ...u });
    }
    return h;
  }
  function dociagnijHistorie(x) {                        // tylko sklepy, których nie ma – istniejących nie rusza
    for (const d of DOMYSLNE.hist) if (!x.some(y => nn(y.sklep) === nn(d.sklep) && nn(y.hurtownia) === nn(d.hurtownia))) x.push({ ...d });
    return x;
  }
  const czekajNa = async (fn, t = 20000) => { for (let i = 0; i < t / 250; i++) { let x; try { x = fn(); } catch {} if (x) return x; await czekaj(250); } return null; };
  const $j = () => W.jQuery;
  const zmien = el => { const j = $j(); if (j) j(el).trigger('input').trigger('change'); else { el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); } };
  const widoczny = el => !!(el && (el.offsetParent || el.getClientRects().length));
  const telefon = t => { const c = String(t || '').replace(/\D/g, ''); return c ? '+48' + c.slice(-9) : ''; };
  // ---------- MARKA (firma) + wzór nazwy katalogu / integracji ----------
  const L_MARKA = 'sndMarka', L_WZOR = 'sndWzor';
  const MARKA_DOM = 'SONDERA', WZOR_DOM = '{HURT} PRZE-{NR} {SKLEP} {MARKA}';
  const marka = () => (localStorage.getItem(L_MARKA) || MARKA_DOM).trim() || MARKA_DOM;
  const wzorNazwy = () => (localStorage.getItem(L_WZOR) || WZOR_DOM).trim() || WZOR_DOM;
  const reMarka = () => marka().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // dopóki sklep nie ma własnej nazwy (etykieta MARKA-nr), w nazwie nie ma {SKLEP} – zostaje HURT PRZE-nr MARKA
  const bezNazwySklepu = s => !s || !s.sklep || new RegExp('^(?:PRZE|' + reMarka() + ')[-\\s]*\\d+$', 'i').test(String(s.sklep).trim());
  const sklepTekst = s => bezNazwySklepu(s) ? '' : String(s.sklep).trim();
  // jeden wpis w bazie = sklep + nr katalogu (do jednego sklepu może iść kilka katalogów)
  const tenWpis = (x, h, sklep, nr) => nn(x.hurtownia) === nn(h) && nn(x.sklep) === nn(sklep) && (+x.nr || 0) === (+nr || 0);
  const idWpisu = x => (+x.nr || 0) + '::' + String(x.sklep || '');
  const idSklep = v => String(v).slice(String(v).indexOf('::') + 2);
  const idKlucz = v => (+String(v).slice(0, String(v).indexOf('::')) || 0) + '::' + nn(idSklep(v));
  const nazwaDomyslna = (h, s) => wzorNazwy()
    .replace(/\{HURT(?:OWNIA)?\}/gi, String(h).toUpperCase())
    .replace(/\{NR\}/gi, s && s.nr != null ? s.nr : '')
    .replace(/\{SKLEP\}/gi, sklepTekst(s))
    .replace(/\{MARKA\}/gi, marka())
    .replace(/\s+/g, ' ').trim();
  const reNazwaInt = () => new RegExp('(\\S.*?)\\s+(?:' + reMarka() + '\\s+)?PRZE-?\\s*(\\d+)\\s*(\\S*)', 'i');
  const nazwaWza = (h, s) => (s && s.nazwa && String(s.nazwa).trim()) ? String(s.nazwa).trim() : nazwaDomyslna(h, s);   // własna nazwa katalogu/integracji, jeśli wpisana
  function czasTekst(v) {
    const t = String(v || '24h').trim().toLowerCase();
    const m = t.match(/^(\d+)\s*(h|godz\w*)$/); if (m) return m[1] + ' godzin';
    const d = t.match(/^(\d+)\s*(d|dni|dzie\w*)?$/); if (d) return d[1] + (d[1] === '1' ? ' dzień' : ' dni');
    return v;
  }
  function log(t) {
    const l = czytaj(L_LOG, []); l.push(new Date().toLocaleTimeString('pl-PL') + '  ' + t); pisz(L_LOG, l.slice(-300));
    console.log('[NoweSklepy]', t); rysujPanel();
  }
  function powiadom(tytul, tresc, prio = 3) {
    if (localStorage.getItem('autoNtfyOn') !== '1' || !localStorage.getItem('autoNtfyTemat')) return;
    fetch('https://ntfy.sh/', { method: 'POST', body: JSON.stringify({ topic: localStorage.getItem('autoNtfyTemat'), title: '📂 ' + tytul, message: tresc, priority: prio, tags: ['file_folder'] }) }).catch(() => {});
  }
  // okienka potwierdzeń Base – zawsze OK, żeby skrypt nie stawał
  function bezOkienek() { try { W.confirm = () => true; W.alert = m => log('okno: ' + m); } catch {} }

  // ---------- zdjęcie sklepu: numer albo ODW (kolejność odwrotna = ostatnie zdjęcie) ----------
  const ODW = 'ODW';
  const MAX_LISTA_ZDJEC = 16;                            // ile numerów zdjęć pokazać na liście w tabeli (propozycje bota dalej wg „Max zdjęć” hurtowni w 🏭)
  const jestOdw = v => /^(odw|odwr|odwrotna|odwrotne|odwrotnie|ostatnie|ostatnia)$/i.test(String(v == null ? '' : v).trim());
  const zN = v => (jestOdw(v) ? ODW : (v === '' || v == null ? '' : +v));          // znormalizowane zdjęcie: liczba albo 'ODW'
  const zOk = v => (zN(v) === ODW || +v > 0);
  const zTxt = v => (zN(v) === ODW ? ODW : String(v == null ? '' : v));
  const zOpis = v => (zN(v) === ODW ? 'kolejność odwrotna (ostatnie zdjęcie)' : 'zdjęcie nr ' + v);
  const SORT_ODW = 'Kolejność zdjęć odwrotna niż w magazynie';
  const sortZdjec = v => (zN(v) === ODW ? SORT_ODW : 'Na początku zdjęcie nr ' + v);

  // ---------- propozycja zdjęć i mnożników ----------
  function zajete(klucz, pomin = []) {
    const h = hurtownie()[klucz] || {};
    const z = (h.uzyte || []).map(u => ({ sklep: u.sklep, m: +u.mnoznik, z: zN(u.zdjecie) }));
    for (const x of historia()) if (nn(x.hurtownia) === nn(klucz) && x.mnoznik && zOk(x.zdjecie) && !pomin.includes(nn(x.sklep))) z.push({ sklep: x.sklep, m: +x.mnoznik, z: zN(x.zdjecie) });
    return z;
  }
  // linie: "Sklep [PRZE-nr|nr] [mnożnik] [zdjęcie]" – np. "ProfiPrzemysl 1 1.45 3", "Sklep 1.45 3", "Sklep ×1.45/3", "Sklep" (samo konto)
  function parsujSklepy(txt) {
    const out = [];
    for (const linia of String(txt || '').split(/\n+/)) {
      const tok = linia.trim().split(/[\s;\t|]+/).filter(Boolean);
      if (!tok.length) continue;
      const nazwy = [], ints = [], r = {};
      for (const t of tok) {
        let m;
        if ((m = t.match(/^PRZE-?(\d+)$/i))) r.nr = +m[1];
        else if ((m = t.match(/^[x×*]?(\d+(?:[.,]\d+)?)\/(\d+|odw\w*|ostatni\w*)$/i))) { r.mnoznik = +m[1].replace(',', '.'); r.zdjecie = zN(m[2]); }
        else if ((m = t.match(/^[x×*](\d+(?:[.,]\d+)?)$/i)) || (m = t.match(/^(\d+[.,]\d+)$/))) r.mnoznik = +m[1].replace(',', '.');
        else if ((m = t.match(/^(?:zdj\.?|z)\s*(\d+|odw\w*|ostatni\w*)$/i))) r.zdjecie = zN(m[1]);
        else if (jestOdw(t)) r.zdjecie = ODW;
        else if (/^\d+$/.test(t)) ints.push(+t);
        else nazwy.push(t);
      }
      if (!nazwy.length) continue;
      if (r.zdjecie == null && ints.length) r.zdjecie = ints.pop();
      if (r.nr == null && ints.length) r.nr = ints.pop();
      const nazwa = nazwy.join(' ');
      if (r.mnoznik == null && r.zdjecie == null && r.nr == null && nazwa.includes(',')) { nazwa.split(',').map(x => x.trim()).filter(Boolean).forEach(x => out.push({ sklep: x })); continue; }
      out.push({ sklep: nazwa, ...r });
    }
    return out;
  }
  // wpisane: { nn(sklep): { nr, mnoznik, zdjecie } } – to, co wpisałeś, zostaje; reszta dobierana tak, żeby nie kolidowała
  function zaproponuj(klucz, sklepy, wpisane = {}) {
    const h = hurtownie()[klucz] || {};
    const maxZ = +h.maxZdjecie || 6, maxM = +h.maxMnoznik || MAX_MNOZNIK, minM = +h.minMnoznik || 1.05;
    const hist = historia();
    const uzyte = zajete(klucz, sklepy.map(nn));
    let nr = hist.filter(x => nn(x.hurtownia) === nn(klucz)).reduce((m, x) => Math.max(m, +x.nr || 0), 0);
    for (const s of sklepy) { const w = wpisane[nn(s)]; if (w && +w.nr > nr) nr = +w.nr; }
    const stale = {};
    for (const s of sklepy) {
      const w = wpisane[nn(s)] || {}, jest = hist.find(x => nn(x.sklep) === nn(s) && nn(x.hurtownia) === nn(klucz));
      if (w.mnoznik != null && w.zdjecie != null) stale[nn(s)] = { m: +w.mnoznik, z: zN(w.zdjecie), wpisane: true };
      else if (w.mnoznik == null && w.zdjecie == null && jest && jest.mnoznik && zOk(jest.zdjecie)) stale[nn(s)] = { m: +jest.mnoznik, z: zN(jest.zdjecie), zHistorii: true, czas: jest.czas };
    }
    for (const k in stale) uzyte.push({ m: stale[k].m, z: stale[k].z });
    return sklepy.map(s => {
      const w = wpisane[nn(s)] || {}, jest = hist.find(x => nn(x.sklep) === nn(s) && nn(x.hurtownia) === nn(klucz)), st = stale[nn(s)];
      const numer = w.nr != null ? +w.nr : jest && +jest.nr ? +jest.nr : ++nr;
      if (st) return { sklep: s, nr: numer, mnoznik: st.m.toFixed(2), zdjecie: st.z, czas: (st.zHistorii && st.czas) || '', zHistorii: !!st.zHistorii, wpisane: !!st.wpisane };
      let best = null;
      const mOd = w.mnoznik != null ? Math.round(+w.mnoznik * 100) : Math.round(minM * 100), mDo = w.mnoznik != null ? mOd : Math.round(maxM * 100);
      for (let m = mOd; m <= mDo; m++) {
        const mm = m / 100, odl = uzyte.length ? Math.min(...uzyte.map(u => Math.abs(u.m - mm))) : 9;
        if (w.mnoznik == null && odl < 0.06 - 1e-9) continue;
        const kandydaci = w.zdjecie != null ? [zN(w.zdjecie)] : [...Array(Math.max(0, maxZ - 1))].map((_, i) => i + 2).concat([ODW]);
        for (const z of kandydaci) {
          if (w.zdjecie == null && w.mnoznik == null && uzyte.some(u => u.z === z && Math.abs(u.m - mm) < 0.3 - 1e-9)) continue;
          const kol = uzyte.some(u => u.z === z && Math.abs(u.m - mm) < 0.3 - 1e-9) ? 5 : 0;
          const ocena = Math.min(odl, 0.2) * 10 - uzyte.filter(u => u.z === z).length - Math.abs(mm - (minM + maxM) / 2) * 0.5 - kol;
          if (!best || ocena > best.ocena) best = { m: mm, z, ocena };
        }
      }
      const r = { sklep: s, nr: numer, czas: '', wpisane: w.mnoznik != null || w.zdjecie != null };
      if (best) { uzyte.push({ m: best.m, z: best.z }); r.mnoznik = best.m.toFixed(2); r.zdjecie = best.z; } else { r.mnoznik = ''; r.zdjecie = ''; }
      return r;
    });
  }
  function sprawdzZasady(klucz, w) {
    const b = [];
    const inne = zajete(klucz, w.map(x => nn(x.sklep)));
    const wszystkie = [...inne.map(u => ({ sklep: u.sklep, m: u.m, z: u.z, stare: true })), ...w.map(x => ({ sklep: x.sklep, m: +x.mnoznik, z: zN(x.zdjecie) }))];
    for (const x of w) { if (+x.zdjecie === 1) b.push(x.sklep + ': zdjęcie nr 1'); if (!(+x.mnoznik > 0) || !zOk(x.zdjecie)) b.push(x.sklep + ': brak zdjęcia/mnożnika'); }
    for (let i = 0; i < wszystkie.length; i++) for (let j = i + 1; j < wszystkie.length; j++) {
      const a = wszystkie[i], c = wszystkie[j]; if (a.stare && c.stare) continue;
      const d = Math.abs(a.m - c.m);
      if (d < 0.06 - 1e-9) b.push(a.sklep + ' i ' + c.sklep + ': mnożniki za blisko (' + a.m + ' / ' + c.m + ')');
      if (a.z === c.z && d < 0.3 - 1e-9) b.push(a.sklep + ' i ' + c.sklep + ': to samo zdjęcie ' + zTxt(a.z) + ' przy podobnym mnożniku');
    }
    return b;
  }
  function brakiHurtowni(h) {
    const k = (h && h.kurier) || {}, b = [];
    for (const [p, n] of [['firma', 'firma'], ['osoba', 'imię i nazwisko'], ['ulica', 'ulica'], ['kod', 'kod'], ['miasto', 'miasto'], ['telefon', 'telefon'], ['email', 'e-mail']]) if (!k[p]) b.push(n);
    if (!h.czasWysylki || h.czasWysylki === '?') b.push('czas wysyłki');
    if (!h.magazyn) b.push('magazyn w Base');
    return b;
  }

  // =====================================================================
  // PANEL
  // =====================================================================
  const panel = document.createElement('div');
  panel.style.cssText = 'position:fixed;left:12px;bottom:56px;z-index:9999998;background:#2b1e3a;color:#fff;font:12px/1.4 -apple-system,sans-serif;padding:8px 10px;border-radius:10px;box-shadow:0 2px 12px rgba(0,0,0,.5);width:340px';
  document.body.appendChild(panel);
  let logOtwarty = false;
  function rysujPanel() {
    const z = zad();
    const btn = (id, t, k) => `<button id="${id}" style="background:${k};color:#fff;border:0;border-radius:6px;padding:5px 8px;font:bold 12px sans-serif;cursor:pointer">${t}</button>`;
    let stan = 'gotowy';
    const zmOs = czytaj(L_OS, null);
    const zmPb = czytaj(L_PB, null);
    const zmAd = czytaj(L_AD, null);
    const zmMc = czytaj(L_MC, null);
    const zmSt = czytaj(L_ST, null);
    const zmCz = czytaj(L_CZ, null);
    const zmNd = czytaj(L_ND, null);
    const ost = !z && czytaj(L_OST, null);
    const kol = czytaj(L_KOL, []);
    if (ost) { const r = wynik(ost); stan = 'gotowy · ostatnio ' + ost.hurtownia + ': ' + r.ok + '/' + r.wszystkie + ' ✔' + (r.zle ? ' · <span style="color:#ff8a87">' + r.zle + ' nie przeszło</span>' : '') + (ost.zatrzymane ? ' (zatrzymane)' : ''); }
    if (z) { const n = nastepny(z); const K = krokiZad(z); const zr = z.sklepy.reduce((a, s) => a + K.filter(k => s.ok[k] === true).length, 0); stan = (z.pauza ? '⏸ pauza · ' : '▶ ') + z.hurtownia + ' · ' + zr + '/' + z.sklepy.length * K.length + (n ? ' · teraz: ' + OPIS[n.typ] + ' ' + n.s.sklep : ' · koniec'); }
    const l = czytaj(L_LOG, []);
    panel.innerHTML = `<div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center">
      <b id="snd-uchwyt" title="Przeciągnij, żeby przesunąć · 2× klik = wróć na miejsce" style="margin-right:auto;cursor:grab;user-select:none;-webkit-user-select:none;touch-action:none">⠿ 🟣 ${esc(marka())} – nowe sklepy</b>
      ${btn('snd-nowe', '+ Nowe', '#2e7d32')}${btn('snd-partia', '🏗 Partia', '#6a1b9a')}${btn('snd-hurt', '🏭', '#455a64')}${btn('snd-osoba', '👤', '#5d4037')}${btn('snd-pobier', '⏱ 1 min', '#00695c')}${btn('snd-adres', '📍', '#1565c0')}${btn('snd-mnoznik', '💰', '#827717')}${btn('snd-stan', '0️⃣', '#4527a0')}${btn('snd-czas', '🚚', '#00838f')}${btn('snd-nad', '🏢', '#00695c')}${/allegro_link_parameters/.test(location.pathname) ? btn('snd-zrzut', '🔎', '#6a1b9a') : ''}${z ? btn('snd-pauza', z.pauza ? '▶' : '⏸', '#ef6c00') + btn('snd-stop', '⏹ Stop', '#c62828') : ''}${btn('snd-log', logOtwarty ? '▾' : '▸', '#37474f')}</div>
      <div style="margin-top:5px;opacity:.9;word-break:break-word">${stan}</div>
      ${kol.length ? '<div style="margin-top:5px;padding:5px;background:#4a148c;border-radius:6px">🏗 Kolejka: ' + kol.length + ' hurtowni – ' + esc(kol.map(x => x.hurtownia).join(', ').slice(0, 70)) + ' ' + btn('snd-kol-stop', '🧹', '#c62828') + '</div>' : ''}
      ${zmOs ? '<div style="margin-top:5px;padding:5px;background:#3e2723;border-radius:6px">👤 Osoba kontaktowa WzA: ' + Math.min(zmOs.i, zmOs.lista.length) + '/' + zmOs.lista.length + (zmOs.lista[zmOs.i] ? ' · teraz: ' + esc(zmOs.lista[zmOs.i].nazwa.slice(0, 40)) : '') + ' ' + btn('snd-osoba-stop', '⏹', '#c62828') + '</div>' : ''}
      ${zmPb ? '<div style="margin-top:5px;padding:5px;background:#004d40;border-radius:6px">⏱ Pobieranie co 1 min: ' + Math.min(zmPb.i, zmPb.lista.length) + '/' + zmPb.lista.length + (zmPb.lista[zmPb.i] ? ' · teraz: ' + esc(String(zmPb.lista[zmPb.i].sklep).slice(0, 40)) : '') + ' ' + btn('snd-pobier-stop', '⏹', '#c62828') + '</div>' : ''}
      ${zmAd ? '<div style="margin-top:5px;padding:5px;background:#0d47a1;border-radius:6px">📍 Adres magazynu (' + esc(zmAd.d.klucz) + '): ' + Math.min(zmAd.i, zmAd.lista.length) + '/' + zmAd.lista.length + (zmAd.lista[zmAd.i] ? ' · teraz: ' + esc(String(zmAd.lista[zmAd.i].nazwa).slice(0, 40)) : '') + ' ' + btn('snd-adres-stop', '⏹', '#c62828') + '</div>' : ''}
      ${zmMc ? '<div style="margin-top:5px;padding:5px;background:#33691e;border-radius:6px">💰 Mnożnik ceny: ' + Math.min(zmMc.i, zmMc.lista.length) + '/' + zmMc.lista.length + (zmMc.lista[zmMc.i] ? ' · teraz: ' + esc(String(zmMc.lista[zmMc.i].sklep).slice(0, 40)) : '') + ' ' + btn('snd-mnoznik-stop', '⏹', '#c62828') + '</div>' : ''}
      ${zmSt ? '<div style="margin-top:5px;padding:5px;background:#311b92;border-radius:6px">0️⃣ Zakończ ofertę przy stanie: ' + Math.min(zmSt.i, zmSt.lista.length) + '/' + zmSt.lista.length + (zmSt.lista[zmSt.i] ? ' · teraz: ' + esc(String(zmSt.lista[zmSt.i].sklep).slice(0, 40)) : '') + ' ' + btn('snd-stan-stop', '⏹', '#c62828') + '</div>' : ''}
      ${zmCz ? '<div style="margin-top:5px;padding:5px;background:#004d56;border-radius:6px">🚚 Czas wysyłki → ' + esc(czasTekst(zmCz.czas)) + ': ' + Math.min(zmCz.i, zmCz.lista.length) + '/' + zmCz.lista.length + (zmCz.lista[zmCz.i] ? ' · teraz: ' + esc(String(zmCz.lista[zmCz.i].sklep).slice(0, 40)) : '') + ' ' + btn('snd-czas-stop', '⏹', '#c62828') + '</div>' : ''}
      ${zmNd ? '<div style="margin-top:5px;padding:5px;background:#00463f;border-radius:6px">🏢 Dane nadawcy: ' + Math.min(zmNd.i, zmNd.lista.length) + '/' + zmNd.lista.length + (zmNd.lista[zmNd.i] ? ' · teraz: ' + esc(String(zmNd.lista[zmNd.i].nazwa).slice(0, 40)) : '') + ' ' + btn('snd-nad-stop', '⏹', '#c62828') + '</div>' : ''}
      ${ost ? '<div style="margin-top:5px;display:flex;gap:5px">' + btn('snd-pods', '📋 Podsumowanie', '#1565c0') + (wynik(ost).zle ? btn('snd-powt', '🔁 Powtórz nieudane', '#6a1b9a') : '') + '</div>' : ''}
      ${z ? '<div style="opacity:.6;font-size:11px;margin-top:3px">' + krokiZad(z).map((k, i) => (i + 1) + '=' + OPIS[k]).join(' · ') + '</div>' : ''}
      ${z ? '<div style="margin-top:5px;max-height:120px;overflow:auto">' + z.sklepy.map(s => '<div style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + s.sklep + ' ' + krokiZad(z).map(k => s.ok[k] === true ? '✅' : s.ok[k] ? '❌' : '·').join('') + '</div>').join('') + '</div>' : ''}
      ${logOtwarty ? '<div style="margin-top:6px;max-height:220px;overflow:auto;background:#0f1720;border-radius:6px;padding:6px;font:11px/1.45 ui-monospace,Menlo,monospace;white-space:pre-wrap">' + l.slice(-120).reverse().map(x => x.replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]))).join('\n') + '</div>' : ''}`;
    panel.querySelector('#snd-nowe').onclick = oknoNowe;
    panel.querySelector('#snd-partia').onclick = oknoPartia;
    const ks = panel.querySelector('#snd-kol-stop'); if (ks) ks.onclick = () => { if (confirm('Wyczyścić kolejkę hurtowni? (to, co już leci, zostaje)')) { localStorage.removeItem(L_KOL); log('🧹 kolejka wyczyszczona'); rysujPanel(); } };
    panel.querySelector('#snd-hurt').onclick = oknoHurtownie;
    const zr = panel.querySelector('#snd-zrzut'); if (zr) zr.onclick = zrzutWagi;
    panel.querySelector('#snd-osoba').onclick = () => { const w = czytaj(L_OS_W, null); if (w && !czytaj(L_OS, null) && confirm('Pokazać wynik ostatniej zmiany osoby kontaktowej?\n(Anuluj = zacznij nową zmianę)')) return oknoOsobaWynik(); startZmianaOsoby(); };
    const os = panel.querySelector('#snd-osoba-stop'); if (os) os.onclick = () => { const j = czytaj(L_OS, null); if (j) { j.stop = true; pisz(L_OS, j); log('👤 zatrzymuję zmianę osoby…'); } };
    panel.querySelector('#snd-pobier').onclick = () => { const w = czytaj(L_PB_W, null); if (w && !czytaj(L_PB, null) && confirm('Pokazać wynik ostatniego ustawiania pobierania co 1 min?\n(Anuluj = zacznij od nowa)')) return oknoPobieranieWynik(); startPobieranie(); };
    const pb = panel.querySelector('#snd-pobier-stop'); if (pb) pb.onclick = () => { const j = czytaj(L_PB, null); if (j) { j.stop = true; pisz(L_PB, j); log('⏱ zatrzymuję ustawianie pobierania…'); } };
    panel.querySelector('#snd-adres').onclick = () => { const w = czytaj(L_AD_W, null); if (w && !czytaj(L_AD, null) && confirm('Pokazać wynik ostatniej zmiany adresu magazynu?\n(Anuluj = zacznij nową zmianę)')) return oknoAdresWynik(); startAdres(); };
    const ad = panel.querySelector('#snd-adres-stop'); if (ad) ad.onclick = () => { const j = czytaj(L_AD, null); if (j) { j.stop = true; pisz(L_AD, j); log('📍 zatrzymuję zmianę adresu…'); } };
    panel.querySelector('#snd-mnoznik').onclick = () => { const w = czytaj(L_MC_W, null); if (w && !czytaj(L_MC, null) && confirm('Pokazać wynik ostatniego czyszczenia mnożnika ceny?\n(Anuluj = zacznij nowe)')) return oknoMnoznikWynik(); startMnoznik(); };
    const mc = panel.querySelector('#snd-mnoznik-stop'); if (mc) mc.onclick = () => { const j = czytaj(L_MC, null); if (j) { j.stop = true; pisz(L_MC, j); log('💰 zatrzymuję czyszczenie mnożnika…'); } };
    panel.querySelector('#snd-stan').onclick = () => { const w = czytaj(L_ST_W, null); if (w && !czytaj(L_ST, null) && confirm('Pokazać wynik ostatniego sprawdzania „zakończ ofertę przy stanie = 0”?\n(Anuluj = sprawdź wszystko od nowa)')) return oknoStanWynik(); startStan(); };
    const st = panel.querySelector('#snd-stan-stop'); if (st) st.onclick = () => { const j = czytaj(L_ST, null); if (j) { j.stop = true; pisz(L_ST, j); log('0️⃣ zatrzymuję sprawdzanie stanu…'); } };
    panel.querySelector('#snd-czas').onclick = () => { const w = czytaj(L_CZ_W, null); if (w && !czytaj(L_CZ, null) && confirm('Pokazać wynik ostatniej zmiany czasu wysyłki?\n(Anuluj = ustaw na nowo)')) return oknoCzasWynik(); oknoCzas(); };
    const cz = panel.querySelector('#snd-czas-stop'); if (cz) cz.onclick = () => { const j = czytaj(L_CZ, null); if (j) { j.stop = true; pisz(L_CZ, j); log('🚚 zatrzymuję zmianę czasu wysyłki…'); } };
    panel.querySelector('#snd-nad').onclick = () => { const w = czytaj(L_ND_W, null); if (w && !czytaj(L_ND, null) && confirm('Pokazać wynik ostatniego poprawiania danych nadawcy?\n(Anuluj = otwórz dane nadawcy)')) return oknoNadawcaWynik(); oknoNadawca(); };
    const nd = panel.querySelector('#snd-nad-stop'); if (nd) nd.onclick = () => { const j = czytaj(L_ND, null); if (j) { j.stop = true; pisz(L_ND, j); log('🏢 zatrzymuję poprawianie nadawcy…'); } };
    panel.querySelector('#snd-log').onclick = () => { logOtwarty = !logOtwarty; rysujPanel(); };
    const pd = panel.querySelector('#snd-pods'); if (pd) pd.onclick = () => oknoPodsumowanie();
    const pw = panel.querySelector('#snd-powt'); if (pw) pw.onclick = () => powtorz(czytaj(L_OST, null), 'nieudane');
    const p = panel.querySelector('#snd-pauza'); if (p) p.onclick = () => { const z = zad(); z.pauza = !z.pauza; zapiszZad(z); rysujPanel(); if (!z.pauza) setTimeout(() => location.reload(), 300); };
    const s = panel.querySelector('#snd-stop'); if (s) s.onclick = () => { if (confirm('ZATRZYMAĆ bota? (to, co zrobione, zostaje w Base)')) { const zz = zad(); if (zz) pisz(L_OST, { ...zz, koniec: Date.now(), zatrzymane: true }); localStorage.removeItem(L_Z); log('⏹ zatrzymane ręcznie'); setTimeout(() => location.reload(), 200); } };
    if (panel.style.top && panel.style.top !== 'auto') requestAnimationFrame(() => ustawPozycje(parseFloat(panel.style.left) || 0, parseFloat(panel.style.top) || 0));
  }

  // ---- przesuwanie panelu (chwyć za „⠿ 📂 Nowe sklepy”) + zapamiętanie miejsca w tym profilu ----
  const L_POZ_NS = 'sndPanelPozycja';
  function ustawPozycje(x, y) {
    const r = panel.getBoundingClientRect();
    x = Math.min(Math.max(0, x), window.innerWidth - Math.min(r.width, window.innerWidth));
    y = Math.min(Math.max(0, y), window.innerHeight - Math.min(r.height, window.innerHeight));
    panel.style.left = x + 'px'; panel.style.top = y + 'px';
    panel.style.right = 'auto'; panel.style.bottom = 'auto';
  }
  try { const poz = JSON.parse(localStorage.getItem(L_POZ_NS) || 'null'); if (poz) requestAnimationFrame(() => ustawPozycje(poz.x, poz.y)); } catch {}
  let ciagnie = null;
  panel.addEventListener('pointerdown', e => {
    if (!e.target.closest || !e.target.closest('#snd-uchwyt')) return;
    const r = panel.getBoundingClientRect();
    ciagnie = { dx: e.clientX - r.left, dy: e.clientY - r.top };
    try { panel.setPointerCapture(e.pointerId); } catch {}
    const u = panel.querySelector('#snd-uchwyt'); if (u) u.style.cursor = 'grabbing';
    e.preventDefault();
  });
  panel.addEventListener('pointermove', e => { if (ciagnie) ustawPozycje(e.clientX - ciagnie.dx, e.clientY - ciagnie.dy); });
  const puscPanel = () => {
    if (!ciagnie) return;
    ciagnie = null;
    const u = panel.querySelector('#snd-uchwyt'); if (u) u.style.cursor = 'grab';
    const r = panel.getBoundingClientRect();
    try { localStorage.setItem(L_POZ_NS, JSON.stringify({ x: r.left, y: r.top })); } catch {}
  };
  panel.addEventListener('pointerup', puscPanel);
  panel.addEventListener('pointercancel', puscPanel);
  panel.addEventListener('dblclick', e => {
    if (!e.target.closest || !e.target.closest('#snd-uchwyt')) return;
    try { localStorage.removeItem(L_POZ_NS); } catch {}
    panel.style.left = 'auto'; panel.style.top = 'auto'; panel.style.right = '12px'; panel.style.bottom = '56px';
  });
  window.addEventListener('resize', () => { if (panel.style.top && panel.style.top !== 'auto') ustawPozycje(parseFloat(panel.style.left) || 0, parseFloat(panel.style.top) || 0); });

  const nakladka = html => {
    const o = document.createElement('div');
    o.style.cssText = 'position:fixed;inset:0;z-index:99999999;background:rgba(0,0,0,.7);display:flex;align-items:center;justify-content:center';
    o.innerHTML = `<div style="background:#1e2a38;color:#fff;padding:18px;border-radius:12px;width:min(1100px,96vw);max-height:92vh;overflow:auto;font:13px sans-serif">${html}</div>`;
    document.body.appendChild(o); return o;
  };
  const pole = 'background:#0f1720;color:#fff;border:1px solid #37474f;border-radius:6px;padding:5px 7px;font:13px sans-serif';
  const przycisk = k => `background:${k};color:#fff;border:0;border-radius:6px;padding:7px 12px;font:bold 13px sans-serif;cursor:pointer`;
  const CZASY = [['12h', '12 godzin'], ['24h', '24 godziny'], ['48h', '48 godzin'], ['3d', '3 dni'], ['4d', '4 dni'], ['5d', '5 dni'], ['7d', '7 dni'], ['10d', '10 dni'], ['14d', '14 dni'], ['21d', '21 dni'], ['30d', '30 dni']];
  const selCzas = (v, attr = '', zHurt = '') => {
    let o = CZASY.some(c => c[0] === v) ? CZASY : (v ? [...CZASY, [v, v]] : CZASY);
    if (zHurt !== false) o = [['', 'z hurtowni' + (zHurt ? ' (' + czasTekst(zHurt) + ')' : '')], ...o];
    return `<select ${attr} style="${pole}">${o.map(([k, tx]) => `<option value="${k}" ${k === (v || '') ? 'selected' : ''}>${tx}</option>`).join('')}</select>`;
  };
  const selZdjecie = (v, maxZ, attr = '') => {
    const z = zN(v), lista = [];
    for (let i = 2; i <= Math.max(MAX_LISTA_ZDJEC, +maxZ || 6); i++) lista.push([String(i), 'zdjęcie nr ' + i]);
    lista.push([ODW, 'odwrotna – ostatnie zdj.']);
    if (z !== '' && !lista.some(x => x[0] === String(z))) lista.unshift([String(z), 'zdjęcie nr ' + z]);
    return `<select ${attr} style="${pole};width:150px">${lista.map(([k, t]) => `<option value="${k}" ${k === String(z) ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
  };
  const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ---------- podsumowanie / powtórka ----------
  const stanKroku = (s, k) => s.ok[k] === true ? 'ok' : s.ok[k] ? 'blad' : 'brak';
  function wynik(z) {
    const K = krokiZad(z); let ok = 0, zle = 0;
    for (const s of z.sklepy) for (const k of K) { if (stanKroku(s, k) === 'ok') ok++; else zle++; }
    return { ok, zle, wszystkie: z.sklepy.length * K.length, K };
  }
  function powtorz(z, tryb, sklepy) {
    if (!z) return alert('Brak ostatniego zadania');
    if (zad() && !confirm('Jest zadanie w toku. Zastąpić je powtórką?')) return;
    const K = krokiZad(z), wyb = sklepy ? new Set(sklepy.map(nn)) : null;
    const lista = z.sklepy.filter(s => (!wyb || wyb.has(nn(s.sklep))) && (tryb === 'wszystko' || K.some(k => stanKroku(s, k) !== 'ok')));
    if (!lista.length) return alert('Nie ma czego powtarzać – wszystko przeszło ✔');
    const nowe = lista.map(s => {
      const ok = {}; if (tryb !== 'wszystko') for (const k of K) if (s.ok[k] === true) ok[k] = true;
      return { ...s, ok, proby: {}, odswC: ok.warunki ? s.odswC : false, odswP: ok.warunki ? s.odswP : false };
    });
    const opis = nowe.map(s => s.sklep + ': ' + K.filter(k => !s.ok[k]).map(k => OPIS[k]).join(', ')).join('\n');
    if (!confirm('Powtórzyć (' + z.hurtownia + ')?\n\n' + opis)) return;
    document.querySelectorAll('.snd-pods-okno').forEach(x => x.remove());
    pisz(L_LOG, []);
    zapiszZad({ hurtownia: z.hurtownia, kroki: z.kroki, warunki: z.warunki, tylkoZnajdzKatalog: z.tylkoZnajdzKatalog, start: Date.now(), powtorka: true, sklepy: nowe });
    log('🔁 POWTÓRKA ' + z.hurtownia + ' (' + (tryb === 'wszystko' ? 'wszystko' : 'nieudane') + '): ' + nowe.map(s => s.sklep).join(', '));
    powiadom('Powtórka nowych sklepów', z.hurtownia + ': ' + nowe.map(s => s.sklep).join(', '));
    rysujPanel(); setTimeout(silnik, 500);
  }
  function oknoPodsumowanie() {
    const z = czytaj(L_OST, null); if (!z) return alert('Brak podsumowania – żadne zadanie jeszcze się nie skończyło');
    document.querySelectorAll('.snd-pods-okno').forEach(x => x.remove());
    const r = wynik(z), K = r.K;
    const czas = z.start && z.koniec ? Math.round((z.koniec - z.start) / 60000) + ' min' : '';
    const ikona = (s, k) => { const st = stanKroku(s, k); return st === 'ok' ? '✅' : st === 'blad' ? '<span title="' + esc(s.ok[k]) + '">❌</span>' : '<span title="nie zrobione (wcześniejszy krok nie przeszedł albo zadanie przerwane)">⏸</span>'; };
    const bledy = z.sklepy.flatMap(s => K.filter(k => stanKroku(s, k) !== 'ok').map(k => ({ sklep: s.sklep, krok: OPIS[k], powod: stanKroku(s, k) === 'blad' ? s.ok[k] : 'nie zrobione (wcześniejszy krok nie przeszedł albo zadanie przerwane)' })));
    const o = nakladka(`<div style="font-size:17px;font-weight:bold;margin-bottom:6px">📋 Podsumowanie – ${esc(z.hurtownia)}${z.zatrzymane ? ' <span style="color:#ffb74d">(zatrzymane ręcznie)</span>' : ''}${z.powtorka ? ' <span style="opacity:.6">(powtórka)</span>' : ''}</div>
      <div style="margin-bottom:10px;opacity:.85">${z.koniec ? new Date(z.koniec).toLocaleString('pl-PL') : ''}${czas ? ' · trwało ' + czas : ''} · sklepów: ${z.sklepy.length} · kroków OK: <b style="color:#7ee2a8">${r.ok}</b>/${r.wszystkie}${r.zle ? ' · nie przeszło: <b style="color:#ff8a87">' + r.zle + '</b>' : ' · <b style="color:#7ee2a8">wszystko ✔</b>'}</div>
      <table style="width:100%;border-collapse:collapse"><tr style="opacity:.7;text-align:left"><th><input type="checkbox" id="p-wsz"></th><th>Sklep</th><th>Nazwa</th><th>×/zdj.</th>${K.map(k => '<th style="font-size:11px;text-align:center;max-width:90px">' + esc(OPIS[k]) + '</th>').join('')}</tr>
        ${z.sklepy.map(s => { const zly = K.some(k => stanKroku(s, k) !== 'ok'); return `<tr style="border-top:1px solid #2c3e50${zly ? ';background:rgba(255,82,82,.08)' : ''}"><td><input type="checkbox" class="p-s" value="${esc(s.sklep)}" ${zly ? 'checked' : ''}></td><td><b>${esc(s.sklep)}</b></td><td style="opacity:.75;font-size:12px">${esc(nazwaWza(z.hurtownia, s))}</td><td style="opacity:.75">${s.mnoznik}/${zTxt(s.zdjecie)}</td>${K.map(k => '<td style="text-align:center">' + ikona(s, k) + '</td>').join('')}</tr>`; }).join('')}</table>
      ${bledy.length ? '<div style="margin-top:12px"><b style="color:#ff8a87">Co nie przeszło:</b><div style="margin-top:4px;max-height:200px;overflow:auto;background:#0f1720;border-radius:6px;padding:8px;font:12px/1.5 ui-monospace,Menlo,monospace">' + bledy.map(b => '<div><b>' + esc(b.sklep) + '</b> – ' + esc(b.krok) + ': <span style="color:#ffab91">' + esc(b.powod) + '</span></div>').join('') + '</div></div>' : ''}
      <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px;flex-wrap:wrap">
        <button id="p-log" style="${przycisk('#37474f')}">📜 Log</button>
        <button id="p-kopiuj" style="${przycisk('#37474f')}">📋 Kopiuj</button>
        ${bledy.length ? `<button id="p-nieudane" style="${przycisk('#6a1b9a')}">🔁 Powtórz nieudane (zaznaczone)</button>` : ''}
        <button id="p-wszystko" style="${przycisk('#455a64')}">🔁 Powtórz wszystko (zaznaczone)</button>
        <button id="p-zamknij" style="${przycisk('#555')}">Zamknij</button></div>`);
    o.classList.add('snd-pods-okno');
    const zazn = () => [...o.querySelectorAll('.p-s:checked')].map(c => c.value);
    o.querySelector('#p-wsz').onchange = e => o.querySelectorAll('.p-s').forEach(c => c.checked = e.target.checked);
    o.querySelector('#p-zamknij').onclick = () => o.remove();
    o.querySelector('#p-log').onclick = () => { o.remove(); logOtwarty = true; rysujPanel(); };
    o.querySelector('#p-kopiuj').onclick = () => {
      const t = 'Nowe sklepy – ' + z.hurtownia + ' – ' + r.ok + '/' + r.wszystkie + ' OK\n' + z.sklepy.map(s => s.sklep + ' (×' + s.mnoznik + '/' + zTxt(s.zdjecie) + '): ' + K.map(k => (stanKroku(s, k) === 'ok' ? '✔ ' : '✖ ') + OPIS[k]).join(', ')).join('\n') + (bledy.length ? '\n\nNie przeszło:\n' + bledy.map(b => b.sklep + ' – ' + b.krok + ': ' + b.powod).join('\n') : '');
      (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => alert('Skopiowane'), () => prompt('Skopiuj:', t));
    };
    const nb = o.querySelector('#p-nieudane'); if (nb) nb.onclick = () => { const z1 = zazn(); if (!z1.length) return alert('Zaznacz sklepy'); powtorz(z, 'nieudane', z1); };
    o.querySelector('#p-wszystko').onclick = () => { const z1 = zazn(); if (!z1.length) return alert('Zaznacz sklepy'); powtorz(z, 'wszystko', z1); };
  }

  const KROKI_DOM = ['katalog', 'waga', 'import'];
  const HURT_PARTIA = ['LEAN', 'VILDE', 'PRZEMYSŁOWA', 'F-TOYS', 'ERO HUR', 'GERMAN', 'BISANTI', 'SKLEP TECHNICZNY'];
  const ILE_PARTIA = 5;

  const poleMarki = () => `<div style="display:flex;gap:10px;align-items:flex-end;margin-bottom:12px;flex-wrap:wrap">
      <div>Firma (MARKA)<br><input id="m-marka" value="${esc(marka())}" style="${pole};width:140px"></div>
      <div>Wzór nazwy katalogu / integracji<br><input id="m-wzor" value="${esc(wzorNazwy())}" style="${pole};width:340px"></div>
      <div style="font-size:11px;opacity:.75;max-width:320px">klocki: {HURT} {NR} {MARKA} {SKLEP}<br>wyjdzie: <b id="m-przyklad">${esc(nazwaDomyslna('GERMAN', { nr: 1, sklep: 'Sklep' }))}</b></div>
    </div>`;
  function podepnijWzn(o) {
    const c = o.querySelector('.wzn-chk'); if (!c) return;
    c.onchange = () => { localStorage.setItem(L_WZN, c.checked ? '1' : '0'); log('🔁 wznawianie ofert po zakończeniu: ' + (c.checked ? 'TAK' : 'nie')); };
  }

  function podepnijMarke(o, poZmianie) {
    const mk = o.querySelector('#m-marka'), wz = o.querySelector('#m-wzor'), pk = o.querySelector('#m-przyklad');
    if (!mk || !wz) return;
    const zapisz = () => {
      localStorage.setItem(L_MARKA, (mk.value || '').trim() || MARKA_DOM);
      localStorage.setItem(L_WZOR, (wz.value || '').trim() || WZOR_DOM);
      if (pk) pk.textContent = nazwaDomyslna('GERMAN', { nr: 1, sklep: 'Sklep' });
      rysujPanel(); if (poZmianie) poZmianie();
    };
    mk.onchange = zapisz; wz.onchange = zapisz;
  }

  // ---------- PARTIA: po X katalogów z każdej hurtowni, jedna po drugiej ----------
  function oknoPartia() {
    if (zad() && !confirm('Jest zadanie w toku. Zacząć nową partię (stare przestanie)?')) return;
    const H = hurtownie();
    const lista = HURT_PARTIA.filter(k => H[k]);
    const o = nakladka(`<div style="font-size:17px;font-weight:bold;margin-bottom:10px">🏗 Partia – po ${ILE_PARTIA} katalogów z każdej hurtowni (${esc(marka())})</div>
      ${poleMarki()}
      <div style="display:flex;gap:18px;flex-wrap:wrap;align-items:flex-start">
        <div><b>Hurtownie</b> <a href="#" id="pa-wsz" style="color:#90caf9;font-size:12px">wszystkie</a> · <a href="#" id="pa-nic" style="color:#90caf9;font-size:12px">żadna</a>
          <div style="margin-top:4px">${lista.map(k => `<label style="display:block;margin-top:3px"><input type="checkbox" class="pa-h" value="${esc(k)}" checked> ${esc(k)} <input data-ile="${esc(k)}" value="${ILE_PARTIA}" style="${pole};width:46px;padding:2px 4px"> szt.${brakiHurtowni(H[k]).length ? ' <span style="color:#ff8a87;font-size:11px">⚠ ' + esc(brakiHurtowni(H[k]).join(', ')) + '</span>' : ''}</label>`).join('')}</div></div>
        <div><b>Co zrobić</b> <a href="#" id="pa-kat" style="color:#90caf9;font-size:12px">katalog + waga + import</a> · <a href="#" id="pa-all" style="color:#90caf9;font-size:12px">wszystko</a>
          ${WYBOR.map(([k, t]) => `<label style="display:block;margin-top:3px;max-width:340px${FINALNE.includes(k) ? ';color:#90caf9' : ''}"><input type="checkbox" class="pa-krok" value="${k}" ${KROKI_DOM.includes(k) ? 'checked' : ''}> ${k === 'warunki' ? 'Cenniki dostaw i warunki:' : t}</label>${k === 'allegro' ? `<label style="display:block;font-size:12px;margin-left:22px"><input type="checkbox" class="wzn-chk" ${wznawianie() ? 'checked' : ''}> wznawiaj ofertę automatycznie po zakończeniu</label>` : ''}${k === 'warunki' ? '<div style="margin-left:22px">' + WARUNKI.map(([w, wt]) => `<label style="display:block;font-size:12px"><input type="checkbox" class="pa-war" value="${w}" checked> ${wt}</label>`).join('') + '</div>' : ''}`).join('')}</div>
        <div style="flex:1;min-width:230px"><div style="font-size:12px;opacity:.8">Nr PRZE lecą od 1 w tej bazie (osobno od Tenemontu). Zdjęcia i mnożniki bot dobiera tak, żeby nie powtórzyć par z Tenemontu ani z tej bazy.</div>
          <button id="pa-prop" style="${przycisk('#1565c0')};margin-top:8px">① Zaproponuj katalogi</button></div>
      </div>
      <div id="pa-tab" style="margin-top:12px"></div>
      <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px">
        <button id="pa-anuluj" style="${przycisk('#555')}">Anuluj</button><button id="pa-zapisz" style="${przycisk('#6a1b9a')};display:none">💾 Zapisz (bez startu)</button><button id="pa-start" style="${przycisk('#2e7d32')};display:none">② Start partii</button></div>`);
    let grupy = [];
    const rysuj = () => {
      o.querySelector('#pa-tab').innerHTML = grupy.map((g, gi) => `<div style="margin-top:10px"><b>${esc(g.hurt)}</b> <span style="opacity:.6">(${g.wiersze.length})</span>
        <table style="width:100%;border-collapse:collapse"><tr style="opacity:.7;text-align:left"><th>Nr</th><th>Sklep</th><th>Nazwa katalogu / integracji</th><th>Zdjęcie</th><th>Mnożnik</th><th>Czas wysyłki</th></tr>
        ${g.wiersze.map((w, i) => `<tr><td><input data-g="${gi}" data-i="${i}" data-p="nr" value="${w.nr}" style="${pole};width:55px"></td>
          <td><input data-g="${gi}" data-i="${i}" data-p="sklepNazwa" value="${bezNazwySklepu(w) ? '' : esc(w.sklep)}" placeholder="${esc(marka())}" title="puste = w nazwie zostaje samo ${esc(marka())}; wpisz nazwę sklepu, jak ją ustalisz" style="${pole};width:135px"></td>
          <td><input data-g="${gi}" data-i="${i}" data-p="nazwa" value="${esc(nazwaWza(g.hurt, w))}" title="pełna nazwa – możesz zmienić" style="${pole};width:100%;min-width:300px${w.nazwa ? ';border-color:#ce93d8' : ''}"></td>
          <td>${selZdjecie(w.zdjecie, (H[g.hurt] || {}).maxZdjecie, 'data-g="' + gi + '" data-i="' + i + '" data-p="zdjecie"')}</td>
          <td><input data-g="${gi}" data-i="${i}" data-p="mnoznik" value="${w.mnoznik}" style="${pole};width:70px"></td>
          <td>${selCzas(w.czas, 'data-g="' + gi + '" data-i="' + i + '" data-p="czas"', (H[g.hurt] || {}).czasWysylki || '24h')}</td></tr>`).join('')}</table></div>`).join('') + '<div id="pa-bledy" style="color:#ff8a87;margin-top:6px"></div>';
      o.querySelectorAll('#pa-tab [data-g]').forEach(e => e.onchange = () => {
        const g = grupy[+e.dataset.g], w = g.wiersze[+e.dataset.i], p = e.dataset.p;
        if (p === 'nazwa') { const v = e.value.trim(); if (!v || v === nazwaDomyslna(g.hurt, w)) delete w.nazwa; else w.nazwa = v; return rysuj(); }
        if (p === 'sklepNazwa') { const v = e.value.trim(); w.sklep = v || ('PRZE-' + w.nr); return rysuj(); }
        w[p] = p === 'mnoznik' ? e.value.replace(',', '.') : p === 'czas' ? e.value : p === 'zdjecie' ? zN(e.value) : +e.value;
        if (p === 'nr' && bezNazwySklepu(w)) w.sklep = 'PRZE-' + w.nr;
        rysuj();
      });
      const bl = [];
      for (const g of grupy) sprawdzZasady(g.hurt, g.wiersze).forEach(x => bl.push(g.hurt + ' – ' + x));
      o.querySelector('#pa-bledy').innerHTML = bl.map(esc).join('<br>');
      const ile = grupy.reduce((a, g) => a + g.wiersze.length, 0);
      o.querySelector('#pa-start').style.display = ile ? '' : 'none';
      o.querySelector('#pa-zapisz').style.display = ile ? '' : 'none';
    };
    podepnijMarke(o, () => { if (grupy.length) rysuj(); });
    podepnijWzn(o);
    o.querySelector('#pa-wsz').onclick = e => { e.preventDefault(); o.querySelectorAll('.pa-h').forEach(c => c.checked = true); };
    o.querySelector('#pa-nic').onclick = e => { e.preventDefault(); o.querySelectorAll('.pa-h').forEach(c => c.checked = false); };
    o.querySelector('#pa-kat').onclick = e => { e.preventDefault(); o.querySelectorAll('.pa-krok').forEach(c => c.checked = KROKI_DOM.includes(c.value)); };
    o.querySelector('#pa-all').onclick = e => { e.preventDefault(); o.querySelectorAll('.pa-krok').forEach(c => c.checked = !FINALNE.includes(c.value)); };
    o.querySelector('#pa-prop').onclick = () => {
      const wyb = [...o.querySelectorAll('.pa-h:checked')].map(c => c.value);
      if (!wyb.length) return alert('Zaznacz hurtownie');
      grupy = wyb.map(h => {
        const polIle = o.querySelector('[data-ile="' + h + '"]');
        const ile = Math.max(1, Math.min(50, parseInt(polIle && polIle.value, 10) || ILE_PARTIA));
        const hist = historia().filter(x => nn(x.hurtownia) === nn(h));
        let n = hist.reduce((m, x) => Math.max(m, +x.nr || 0), 0);
        const etyk = [];
        for (let i = 0; i < ile; i++) { n++; let e = 'PRZE-' + n; while (hist.some(x => nn(x.sklep) === nn(e)) || etyk.some(y => nn(y) === nn(e))) { n++; e = 'PRZE-' + n; } etyk.push(e); }
        const w = zaproponuj(h, etyk, {});
        w.forEach((x, i) => { if (!hist.some(y => nn(y.sklep) === nn('PRZE-' + x.nr))) x.sklep = 'PRZE-' + x.nr; else x.sklep = etyk[i]; });
        return { hurt: h, wiersze: w };
      });
      rysuj();
    };
    const zapiszGrupy = () => {
      const hist = historia();
      for (const g of grupy) for (const w of g.wiersze) {
        const i = hist.findIndex(x => tenWpis(x, g.hurt, w.sklep, w.nr));
        const e = { sklep: w.sklep, hurtownia: g.hurt, nr: +w.nr, mnoznik: +w.mnoznik, zdjecie: zN(w.zdjecie), czas: w.czas, nazwa: w.nazwa || undefined };
        if (i >= 0) { hist[i] = { ...hist[i], ...e }; if (!w.nazwa) delete hist[i].nazwa; } else hist.push(e);
      }
      pisz(L_HIST, hist);
    };
    o.querySelector('#pa-anuluj').onclick = () => o.remove();
    o.querySelector('#pa-zapisz').onclick = () => { if (!grupy.length) return; zapiszGrupy(); const t = o.querySelector('#pa-zapisz'); t.textContent = '✔ Zapisane'; setTimeout(() => { t.textContent = '💾 Zapisz (bez startu)'; }, 2000); };
    o.querySelector('#pa-start').onclick = () => {
      const war = [...o.querySelectorAll('.pa-war:checked')].map(c => c.value);
      let wyb = [...o.querySelectorAll('.pa-krok:checked')].map(c => c.value);
      if (wyb.includes('warunki') && !war.length) wyb = wyb.filter(x => x !== 'warunki');
      if (!wyb.length) return alert('Zaznacz, co zrobić');
      const kroki = [...wyb];
      if (wyb.includes('wza')) kroki.push('dodajWza');
      const tylkoZnajdzKatalog = !wyb.includes('katalog') && ['waga', 'import', 'finalEan'].some(x => wyb.includes(x));
      if (tylkoZnajdzKatalog) kroki.push('katalog');
      const braki = grupy.filter(g => brakiHurtowni(hurtownie()[g.hurt]).length);
      if (braki.length && !confirm('Braki danych hurtowni:\n' + braki.map(g => g.hurt + ': ' + brakiHurtowni(hurtownie()[g.hurt]).join(', ')).join('\n') + '\n\nStartować mimo to?')) return;
      const bl = [];
      for (const g of grupy) sprawdzZasady(g.hurt, g.wiersze).forEach(x => bl.push(g.hurt + ' – ' + x));
      if (bl.length && !confirm('Uwagi do zasad:\n' + bl.join('\n') + '\n\nMimo to startować?')) return;
      const zadania = grupy.filter(g => g.wiersze.length).map(g => ({ hurtownia: g.hurt, kroki, warunki: war, tylkoZnajdzKatalog, start: Date.now(), partia: true,
        sklepy: g.wiersze.map(w => ({ sklep: w.sklep, nr: +w.nr, nazwa: nazwaWza(g.hurt, w), mnoznik: (+w.mnoznik).toFixed(2), zdjecie: zN(w.zdjecie), czas: w.czas, ok: {}, proby: {}, odswC: false, odswP: false })) }));
      if (!zadania.length) return;
      if (!confirm('Start partii: ' + zadania.length + ' hurtowni, ' + zadania.reduce((a, z) => a + z.sklepy.length, 0) + ' katalogów.\n\n' + zadania.map(z => z.hurtownia + ':\n  ' + z.sklepy.map(s => s.nazwa + '  ×' + s.mnoznik + '  zdj.' + zTxt(s.zdjecie)).join('\n  ')).join('\n'))) return;
      zapiszGrupy();
      pisz(L_LOG, []);
      pisz(L_KOL, zadania.slice(1));
      zapiszZad(zadania[0]);
      log('🏗 START PARTII: ' + zadania.map(z => z.hurtownia + ' (' + z.sklepy.length + ')').join(', '));
      powiadom('Start partii ' + marka(), zadania.map(z => z.hurtownia).join(', '));
      o.remove(); rysujPanel(); setTimeout(silnik, 500);
    };
  }

  function oknoNowe() {
    if (zad() && !confirm('Jest zadanie w toku. Zacząć nowe (stare przestanie)?')) return;
    const H = hurtownie();
    const o = nakladka(`<div style="font-size:17px;font-weight:bold;margin-bottom:10px">🟣 ${esc(marka())} – nowe sklepy</div>
      ${poleMarki()}
      <div style="display:flex;gap:14px;flex-wrap:wrap;align-items:flex-start">
        <div>Hurtownia<br><select id="n-h" style="${pole}">${Object.keys(H).map(k => `<option>${esc(k)}</option>`).join('')}</select>
          <div style="margin-top:8px">Czas wysyłki (dla wszystkich)<br><span id="n-czas-box"></span></div>
          <div style="margin-top:10px"><b>Co zrobić</b> <a href="#" id="n-wsz" style="color:#90caf9;font-size:12px">przeróbka – wszystko</a> · <a href="#" id="n-fin" style="color:#90caf9;font-size:12px">przygotuj do finalnego</a> · <a href="#" id="n-nic" style="color:#90caf9;font-size:12px">nic</a>
            ${WYBOR.map(([k, t]) => `<label style="display:block;margin-top:3px;max-width:330px${FINALNE.includes(k) ? ';color:#90caf9' : ''}"><input type="checkbox" class="n-krok" value="${k}" ${KROKI_DOM.includes(k) ? 'checked' : ''}> ${k === 'warunki' ? 'Cenniki dostaw i warunki:' : t}</label>${k === 'allegro' ? `<label style="display:block;font-size:12px;margin-left:22px"><input type="checkbox" class="wzn-chk" ${wznawianie() ? 'checked' : ''}> wznawiaj ofertę automatycznie po zakończeniu</label>` : ''}${k === 'warunki' ? '<div style="margin-left:22px">' + WARUNKI.map(([w, wt]) => `<label style="display:block;font-size:12px"><input type="checkbox" class="n-war" value="${w}" checked> ${wt}</label>`).join('') + '</div>' : ''}`).join('')}</div></div>
        <div>Sklepy tej hurtowni (zaznacz) <a href="#" id="n-ist-wsz" style="color:#90caf9;font-size:12px">wszystkie</a><br><div id="n-ist" style="${pole};width:240px;height:150px;overflow:auto"></div>
          <div style="margin-top:4px;display:flex;gap:4px;flex-wrap:wrap"><button id="n-ist-usun" style="${przycisk('#b71c1c')};padding:3px 8px;font-size:12px">🗑 Usuń zaznaczone</button>
            <button id="n-ist-przen" style="${przycisk('#455a64')};padding:3px 8px;font-size:12px">↪ Przenieś do…</button>
            <button id="n-ist-nazwa" style="${przycisk('#00695c')};padding:3px 8px;font-size:12px">✏️ Zmień nazwę</button></div>
          <div style="margin-top:8px">Nowe konta Allegro (jedno w linii)<br><span style="font-size:11px;opacity:.7">można od razu dać swoje: Sklep mnożnik zdjęcie (zdjęcie: nr albo <b>odw</b>)</span><br><textarea id="n-s" style="${pole};width:240px;height:90px" placeholder="NowySklep&#10;InnySklep 1.45 3"></textarea></div>
          <div style="margin-top:8px">Wcześniej zrobione sklepy (do bazy)<br><span style="font-size:11px;opacity:.7">Sklep [nr] mnożnik zdjęcie (nr albo odw) – jedno w linii</span><br><textarea id="n-stare" style="${pole};width:240px;height:70px" placeholder="ProfiPrzemysl 1 1.45 3&#10;StarySklep 1.80 4"></textarea>
            <br><button id="n-stare-zap" style="${przycisk('#6a1b9a')};margin-top:4px">💾 Dopisz do bazy</button></div></div>
        <div style="flex:1;min-width:260px"><div id="n-info" style="opacity:.85"></div>
          <button id="n-prop" style="${przycisk('#1565c0')};margin-top:8px">① Zaproponuj nr, zdjęcia i mnożniki</button></div>
      </div>
      <div id="n-tab" style="margin-top:12px"></div>
      <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px">
        <button id="n-anuluj" style="${przycisk('#555')}">Anuluj</button><button id="n-zapisz" style="${przycisk('#6a1b9a')};display:none">💾 Zapisz (bez startu)</button><button id="n-start" style="${przycisk('#2e7d32')};display:none">② Start</button></div>`);
    let wiersze = [];
    const hSel = o.querySelector('#n-h');
    const info = () => {
      const k = hSel.value, h = H[k], br = brakiHurtowni(h), z = zajete(k);
      o.querySelector('#n-czas-box').innerHTML = selCzas('', 'id="n-czas"', h.czasWysylki || '24h');
      o.querySelector('#n-info').innerHTML = (br.length ? '<span style="color:#ff8a87">⚠ Brakuje danych hurtowni: ' + esc(br.join(', ')) + ' – uzupełnij w 🏭</span><br>' : '<span style="color:#7ee2a8">✔ dane hurtowni kompletne</span><br>') +
        'Magazyn: ' + esc(h.magazyn || '—') + ' · import: ' + esc(h.import) + ' (' + esc(h.zrodlo || h.magazyn || '—') + ')<br>' +
        'Max zdjęć: ' + (h.maxZdjecie || 6) + ' (+ ODW = kolejność odwrotna) · max mnożnik: ' + (h.maxMnoznik || MAX_MNOZNIK) + '<br>Zajęte: ' + (z.map(u => esc(u.sklep) + ' ×' + u.m.toFixed(2) + '/' + zTxt(u.z)).join(', ') || 'brak');
    };
    const istniejace = () => {
      const lista = historia().filter(x => nn(x.hurtownia) === nn(hSel.value)).sort((a, b) => (+a.nr || 0) - (+b.nr || 0));
      o.querySelector('#n-ist').innerHTML = lista.length ? lista.map(x => `<label style="display:block"><input type="checkbox" class="n-ist" value="${esc(idWpisu(x))}"> ${+x.nr ? 'PRZE-' + x.nr : '(bez nr)'} ${esc(bezNazwySklepu(x) ? marka() : x.sklep)}${x.mnoznik ? ' <span style="opacity:.6">×' + (+x.mnoznik).toFixed(2) + '/' + zTxt(x.zdjecie) + '</span>' : ''}</label>`).join('') : '<span style="opacity:.6">brak</span>';
    };
    hSel.onchange = () => { info(); istniejace(); }; info(); istniejace();
    podepnijMarke(o, () => { if (wiersze.length) rysuj(); });
    podepnijWzn(o);
    o.querySelector('#n-wsz').onclick = e => { e.preventDefault(); o.querySelectorAll('.n-krok').forEach(c => c.checked = !FINALNE.includes(c.value)); };
    o.querySelector('#n-fin').onclick = e => { e.preventDefault(); o.querySelectorAll('.n-krok').forEach(c => c.checked = FINALNE.includes(c.value)); };
    o.querySelector('#n-nic').onclick = e => { e.preventDefault(); o.querySelectorAll('.n-krok').forEach(c => c.checked = false); };
    const rysuj = () => {
      o.querySelector('#n-tab').innerHTML = `<table style="width:100%;border-collapse:collapse"><tr style="opacity:.7;text-align:left"><th>Sklep</th><th>Nr</th><th>Nazwa integracji / katalogu</th><th>Zdjęcie</th><th>Mnożnik</th><th>Czas wysyłki</th></tr>
        ${wiersze.map((w, i) => `<tr><td><input data-i="${i}" data-p="sklep" value="${esc(w.sklep)}" title="kliknij, żeby poprawić nazwę" style="${pole};width:150px;font-weight:bold">${w.zHistorii ? ' <span style="opacity:.6">(z historii)</span>' : w.wpisane ? ' <span style="color:#ce93d8">(wpisane)</span>' : ''}</td>
          <td><input data-i="${i}" data-p="nr" value="${w.nr}" style="${pole};width:55px"></td>
          <td><input data-i="${i}" data-p="nazwa" value="${esc(nazwaWza(hSel.value, w))}" title="pełna nazwa integracji i katalogu – możesz zmienić" style="${pole};width:100%;min-width:260px${w.nazwa ? ';border-color:#ce93d8' : ''}"></td>
          <td>${selZdjecie(w.zdjecie, (H[hSel.value] || {}).maxZdjecie, 'data-i="' + i + '" data-p="zdjecie"')}</td>
          <td><input data-i="${i}" data-p="mnoznik" value="${w.mnoznik}" style="${pole};width:70px"></td>
          <td>${selCzas(w.czas, 'data-i="' + i + '" data-p="czas"')}</td></tr>`).join('')}</table><div id="n-bledy" style="color:#ff8a87;margin-top:6px"></div>`;
      o.querySelectorAll('#n-tab [data-i]').forEach(e => e.onchange = () => { const w = wiersze[+e.dataset.i]; const p = e.dataset.p; if (p === 'nazwa') { const v = e.value.trim(); if (!v || v === nazwaDomyslna(hSel.value, w)) delete w.nazwa; else w.nazwa = v; return rysuj(); } if (p === 'sklep') { const v = e.value.trim(); if (!v) return rysuj(); const hist = historia(); let zm = false; hist.forEach(x => { if (tenWpis(x, hSel.value, w.sklep, w.nr)) { x.sklep = v; zm = true; } }); if (zm) { pisz(L_HIST, hist); istniejace(); info(); } w.sklep = v; return rysuj(); } w[p] = p === 'mnoznik' ? e.value.replace(',', '.') : p === 'czas' ? e.value : p === 'zdjecie' ? zN(e.value) : +e.value; rysuj(); });
      const b = sprawdzZasady(hSel.value, wiersze);
      o.querySelector('#n-bledy').innerHTML = b.map(esc).join('<br>');
      o.querySelector('#n-start').style.display = wiersze.length ? '' : 'none';
      o.querySelector('#n-zapisz').style.display = wiersze.length ? '' : 'none';
    };
    o.querySelector('#n-prop').onclick = () => {
      const nowe = parsujSklepy(o.querySelector('#n-s').value), wpisane = {};
      // komplet wpisany ręcznie (Sklep PRZE-nr mnożnik zdjęcie) – linia po linii, bez scalania po nazwie sklepu,
      // żeby do jednego sklepu dało się dać kilka katalogów
      if (nowe.length && ![...o.querySelectorAll('.n-ist:checked')].length && nowe.every(x => +x.mnoznik > 0 && zOk(x.zdjecie))) {
        const hist = historia();
        let nr = hist.filter(x => nn(x.hurtownia) === nn(hSel.value)).reduce((m, x) => Math.max(m, +x.nr || 0), 0);
        for (const x of nowe) if (+x.nr > nr) nr = +x.nr;
        wiersze = nowe.map(x => ({ sklep: x.sklep, nr: x.nr != null ? +x.nr : ++nr, mnoznik: (+x.mnoznik).toFixed(2), zdjecie: zN(x.zdjecie), czas: '', wpisane: true }));
        wiersze.forEach(w => { const j = hist.find(x => tenWpis(x, hSel.value, w.sklep, w.nr)); if (j && j.nazwa) w.nazwa = j.nazwa; });
        const czas = o.querySelector('#n-czas').value; wiersze.forEach(w => { w.czas = czas; });
        return rysuj();
      }
      for (const x of nowe) { const { sklep, ...r } = x; if (Object.keys(r).length) wpisane[nn(sklep)] = r; }
      const s = [...new Map([...[...o.querySelectorAll('.n-ist:checked')].map(c => idSklep(c.value)), ...nowe.map(x => x.sklep)].map(x => [nn(x), x])).values()];
      if (!s.length) return alert('Zaznacz sklepy albo wpisz nowe konta Allegro');
      wiersze = zaproponuj(hSel.value, s, wpisane);
      { const hist = historia(); wiersze.forEach(w => { const j = hist.find(x => tenWpis(x, hSel.value, w.sklep, w.nr)) || hist.find(x => nn(x.sklep) === nn(w.sklep) && nn(x.hurtownia) === nn(hSel.value)); if (j && j.nazwa) w.nazwa = j.nazwa; }); }
      const cz = o.querySelector('#n-czas').value; wiersze.forEach(w => { if (!w.zHistorii) w.czas = cz; });
      rysuj();
    };
    o.querySelector('#n-czas-box').addEventListener('change', e => { if (e.target.id === 'n-czas') { wiersze.forEach(w => w.czas = e.target.value); if (wiersze.length) rysuj(); } });
    o.querySelector('#n-anuluj').onclick = () => o.remove();
    const zaznaczoneId = () => [...o.querySelectorAll('.n-ist:checked')].map(c => c.value);
    const zaznaczone = () => [...new Set(zaznaczoneId().map(idSklep))];
    o.querySelector('#n-ist-wsz').onclick = e => { e.preventDefault(); const c = [...o.querySelectorAll('.n-ist')], wsz = c.every(x => x.checked); c.forEach(x => x.checked = !wsz); };
    const poZmianie = () => { info(); istniejace(); if (wiersze.length) { const zost = new Set(historia().filter(x => nn(x.hurtownia) === nn(hSel.value)).map(x => nn(x.sklep))); wiersze = wiersze.filter(w => !w.zHistorii || zost.has(nn(w.sklep))); rysuj(); } };
    o.querySelector('#n-ist-usun').onclick = () => {
      const z = zaznaczoneId(), k = hSel.value;
      if (!z.length) return alert('Zaznacz sklepy na liście „Sklepy tej hurtowni”');
      const opisWpisu = v => { const nr = +String(v).slice(0, String(v).indexOf('::')) || 0; return (nr ? 'PRZE-' + nr + ' ' : '') + idSklep(v); };
      if (!confirm('Usunąć z bazy (' + k + '):\n' + z.map(opisWpisu).join('\n') + '\n\nUsuwa tylko wpis w skrypcie (nr, mnożnik, zdjęcie) – w Base nic nie rusza.')) return;
      const zs = new Set(z.map(idKlucz));
      pisz(L_HIST, historia().filter(x => !(nn(x.hurtownia) === nn(k) && zs.has((+x.nr || 0) + '::' + nn(x.sklep)))));
      poZmianie();
    };
    o.querySelector('#n-ist-nazwa').onclick = () => {
      const z = zaznaczone(), k = hSel.value;
      if (!z.length) return alert('Zaznacz sklep(y) na liście „Sklepy tej hurtowni”');
      const hist = historia(); let zmian = 0;
      for (const stara of z) {
        const nowa = (prompt('Nowa nazwa sklepu (' + k + '):', stara) || '').trim();
        if (!nowa || nowa === stara) continue;
        if (hist.some(x => nn(x.hurtownia) === nn(k) && nn(x.sklep) === nn(nowa) && nn(nowa) !== nn(stara))) { alert('„' + nowa + '” już jest w ' + k + ' – pomijam'); continue; }
        hist.forEach(x => { if (nn(x.hurtownia) === nn(k) && nn(x.sklep) === nn(stara)) { x.sklep = nowa; zmian++; } });
        wiersze.forEach(w => { if (nn(w.sklep) === nn(stara)) w.sklep = nowa; });
      }
      if (!zmian) return;
      pisz(L_HIST, hist);
      poZmianie();
      alert('Zmienione w bazie skryptu. W Base nazwy integracji/katalogów zostają – jak już są założone pod starą nazwą, popraw je tam albo puść kroki od nowa.');
    };
    o.querySelector('#n-ist-przen').onclick = () => {
      const z = zaznaczone(), k = hSel.value;
      if (!z.length) return alert('Zaznacz sklepy na liście „Sklepy tej hurtowni”');
      const inne = Object.keys(H).filter(x => x !== k);
      const odp = (prompt('Przenieść ' + z.length + ' sklep(y) z ' + k + ' do hurtowni:\n' + inne.map((x, i) => (i + 1) + ') ' + x).join('\n') + '\n\nWpisz numer albo nazwę:') || '').trim();
      if (!odp) return;
      const cel = /^\d+$/.test(odp) ? inne[+odp - 1] : inne.find(x => nn(x) === nn(odp));
      if (!cel) return alert('Nie ma takiej hurtowni: ' + odp);
      const zs = new Set(z.map(nn));
      const hist = historia().map(x => nn(x.hurtownia) === nn(k) && zs.has(nn(x.sklep)) ? { ...x, hurtownia: cel } : x);
      pisz(L_HIST, hist);
      poZmianie();
      alert('Przeniesione do ' + cel + ': ' + z.join(', ') + (z.length ? '\nNr PRZE zostały stare – popraw, jeśli trzeba (wpisz ponownie w „Wcześniej zrobione” w ' + cel + ').' : ''));
    };
    o.querySelector('#n-stare-zap').onclick = () => {
      const k = hSel.value, lista = parsujSklepy(o.querySelector('#n-stare').value);
      if (!lista.length) return alert('Wpisz sklepy: Sklep [nr] mnożnik zdjęcie');
      const zle = lista.filter(x => !(x.mnoznik > 0) || !zOk(x.zdjecie));
      if (zle.length) return alert('Brak mnożnika albo zdjęcia przy: ' + zle.map(x => x.sklep).join(', ') + '\nFormat: Sklep [nr] mnożnik zdjęcie, np. ProfiPrzemysl 1 1.45 3 (zdjęcie może być ODW)');
      if (!confirm('Dopisać do bazy (' + k + '):\n' + lista.map(x => (x.nr ? 'PRZE-' + x.nr + ' ' : '') + (bezNazwySklepu(x) ? marka() : x.sklep) + '  ×' + x.mnoznik.toFixed(2) + '  zdj.' + zTxt(x.zdjecie)).join('\n'))) return;
      const hist = historia();
      for (const x of lista) {
        const i = hist.findIndex(y => tenWpis(y, k, x.sklep, x.nr));
        const e = { sklep: x.sklep, hurtownia: k, mnoznik: x.mnoznik, zdjecie: zN(x.zdjecie), ...(x.nr ? { nr: x.nr } : {}) };
        if (i >= 0) hist[i] = { ...hist[i], ...e }; else hist.push({ nr: null, ...e });
      }
      pisz(L_HIST, hist);
      o.querySelector('#n-stare').value = '';
      info(); istniejace();
      if (wiersze.length) { wiersze = zaproponuj(k, wiersze.map(w => w.sklep), Object.fromEntries(wiersze.filter(w => w.wpisane).map(w => [nn(w.sklep), { nr: w.nr, mnoznik: +w.mnoznik, zdjecie: zOk(w.zdjecie) ? zN(w.zdjecie) : null }]))); rysuj(); }
    };
    // zapis tabeli do bazy (rezerwacja zdjęć / mnożników, nr, własna nazwa) – bez startu bota
    const zapiszWiersze = k => {
      const hist = historia();
      for (const w of wiersze) {
        const i = hist.findIndex(x => tenWpis(x, k, w.sklep, w.nr));
        const e = { sklep: w.sklep, hurtownia: k, nr: +w.nr, mnoznik: +w.mnoznik, zdjecie: zN(w.zdjecie), czas: w.czas, nazwa: w.nazwa || undefined };
        if (i >= 0) { hist[i] = { ...hist[i], ...e }; if (!w.nazwa) delete hist[i].nazwa; } else hist.push(e);
      }
      pisz(L_HIST, hist);
    };
    o.querySelector('#n-zapisz').onclick = () => {
      const k = hSel.value;
      if (!wiersze.length) return;
      const b = sprawdzZasady(k, wiersze);
      if (b.length && !confirm('Uwagi do zasad:\n' + b.join('\n') + '\n\nZapisać mimo to?')) return;
      zapiszWiersze(k); info(); istniejace();
      const t = o.querySelector('#n-zapisz'); t.textContent = '✔ Zapisane'; setTimeout(() => { t.textContent = '💾 Zapisz (bez startu)'; }, 2000);
    };
    o.querySelector('#n-start').onclick = () => {
      const k = hSel.value, h = H[k], br = brakiHurtowni(h), b = sprawdzZasady(k, wiersze);
      if (br.length) return alert('Uzupełnij dane hurtowni ' + k + ': ' + br.join(', '));
      const war = [...o.querySelectorAll('.n-war:checked')].map(c => c.value);
      let wyb = [...o.querySelectorAll('.n-krok:checked')].map(c => c.value);
      if (wyb.includes('warunki') && !war.length) wyb = wyb.filter(x => x !== 'warunki');
      if (!wyb.length) return alert('Zaznacz, co zrobić');
      const kroki = [...wyb];
      if (wyb.includes('wza')) kroki.push('dodajWza');
      const tylkoZnajdzKatalog = !wyb.includes('katalog') && ['waga', 'import', 'finalEan'].some(x => wyb.includes(x));
      if (tylkoZnajdzKatalog) kroki.push('katalog');
      if (b.length && wyb.some(x => x === 'allegro' || x === 'waga') && !confirm('Uwagi do zasad:\n' + b.join('\n') + '\n\nMimo to startować?')) return;
      if (!confirm('Start ' + wiersze.length + ' sklepów (' + k + '):\nKroki: ' + wyb.map(x => x === 'warunki' ? 'warunki (' + war.map(w => WARUNKI.find(y => y[0] === w)[1]).join(', ') + ')' : (WYBOR.find(y => y[0] === x) || [, x])[1]).join(', ') + '\n\n' + wiersze.map(w => nazwaWza(k, w) + '  ×' + w.mnoznik + '  zdj.' + zTxt(w.zdjecie) + '  ' + w.czas).join('\n'))) return;
      zapiszWiersze(k);
      pisz(L_LOG, []);
      zapiszZad({ hurtownia: k, kroki, warunki: war, tylkoZnajdzKatalog, start: Date.now(),
        sklepy: wiersze.map(w => ({ sklep: w.sklep, nr: +w.nr, ...(w.nazwa ? { nazwa: w.nazwa } : {}), mnoznik: (+w.mnoznik).toFixed(2), zdjecie: zN(w.zdjecie), czas: w.czas, ok: {}, proby: {}, odswC: false, odswP: false })) });
      log('START ' + k + ': ' + wiersze.map(w => w.sklep).join(', '));
      powiadom('Start nowych sklepów', k + ': ' + wiersze.map(w => w.sklep).join(', '));
      o.remove(); rysujPanel(); setTimeout(silnik, 500);
    };
  }

  // ---------- 🚚 CZAS WYSYŁKI: wybór w danych hurtowni + masowa zmiana w integracjach Allegro ----------
  const CZ_TAB = 'account_modal_options', CZ_POLE = 'handling_time';

  function oknoCzas() {
    const H = hurtownie(), klucze = Object.keys(H).sort();
    const o = nakladka(`<div style="font-size:17px;font-weight:bold;margin-bottom:10px">🚚 Czas wysyłki</div>
      <div style="display:flex;gap:12px;align-items:flex-end;flex-wrap:wrap">
        <div>Hurtownia<br><select id="cz-h" style="${pole};width:230px"><option value="">— wszystkie konta Allegro —</option>${klucze.map(k => `<option value="${esc(k)}">${esc(k)} (teraz ${esc(czasTekst(H[k].czasWysylki || '24h'))})</option>`).join('')}</select></div>
        <div>Nowy czas wysyłki<br><span id="cz-box">${selCzas('24h', 'id="cz-czas"', false)}</span></div>
        <label style="margin-bottom:7px"><input type="checkbox" id="cz-zapisz" checked> zapisz w danych hurtowni (nowe sklepy dostaną już ten czas)</label>
      </div>
      <div id="cz-info" style="margin-top:10px;font-size:12px;opacity:.85"></div>
      <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px">
        <button id="cz-anuluj" style="${przycisk('#555')}">Anuluj</button>
        <button id="cz-tylko" style="${przycisk('#6a1b9a')}">💾 Tylko zapisz w hurtowni</button>
        <button id="cz-start" style="${przycisk('#00838f')}">🚚 Ustaw w integracjach</button></div>`);
    const hs = o.querySelector('#cz-h');
    const info = () => {
      const k = hs.value, h = H[k] || {};
      const teraz = o.querySelector('#cz-czas') ? o.querySelector('#cz-czas').value : '24h';
      o.querySelector('#cz-box').innerHTML = selCzas(k ? (h.czasWysylki || '24h') : teraz, 'id="cz-czas"', false);
      const konta = k ? historia().filter(x => nn(x.hurtownia) === nn(k)).map(x => x.sklep) : [];
      o.querySelector('#cz-info').innerHTML = k
        ? (konta.length
          ? 'Sklepy tej hurtowni z historii: <b>' + esc(konta.join(', ')) + '</b><br>Zmienię tylko te integracje Allegro, które widzę na liście integracji.'
          : '⚠ Ta hurtownia nie ma jeszcze sklepów w historii – zapisze się tylko czas w danych hurtowni, nie ma czego zmieniać w integracjach.')
        : 'Zmienię czas wysyłki we <b>wszystkich</b> integracjach Allegro z listy integracji.';
      o.querySelector('#cz-tylko').style.display = k ? '' : 'none';
    };
    hs.onchange = info; info();
    const zapiszHurt = () => {
      const k = hs.value; if (!k || !o.querySelector('#cz-zapisz').checked) return;
      const HH = hurtownie(); if (!HH[k]) return;
      HH[k].czasWysylki = o.querySelector('#cz-czas').value; pisz(L_H, HH);
      log('🚚 ' + k + ': czas wysyłki w danych hurtowni → ' + czasTekst(HH[k].czasWysylki));
    };
    o.querySelector('#cz-anuluj').onclick = () => o.remove();
    o.querySelector('#cz-tylko').onclick = () => { if (!hs.value) return; o.querySelector('#cz-zapisz').checked = true; zapiszHurt(); o.remove(); rysujPanel(); };
    o.querySelector('#cz-start').onclick = () => {
      zapiszHurt();
      pisz(L_CZ_WYB, { hurtownia: hs.value, czas: o.querySelector('#cz-czas').value });
      o.remove(); startCzas();
    };
  }

  async function startCzas(lista) {
    if (zad()) return alert('Najpierw niech skończy zadanie Nowe sklepy (albo je zatrzymaj).');
    if (czytaj(L_OS, null)) return alert('Trwa zmiana osoby kontaktowej – poczekaj, aż skończy.');
    if (czytaj(L_PB, null)) return alert('Trwa ustawianie pobierania co 1 min – poczekaj, aż skończy.');
    if (czytaj(L_AD, null)) return alert('Trwa zmiana adresu magazynu – poczekaj, aż skończy.');
    if (czytaj(L_MC, null)) return alert('Trwa czyszczenie mnożnika ceny – poczekaj, aż skończy.');
    if (czytaj(L_ST, null)) return alert('Trwa sprawdzanie stanu – poczekaj, aż skończy.');
    const wyb = czytaj(L_CZ_WYB, null); if (!wyb) return oknoCzas();
    const stare = czytaj(L_CZ, null);
    if (stare && !(lista && lista.length)) {
      if (czPracuje) return alert('Zmiana czasu wysyłki właśnie leci w tej karcie – zobacz panel.');
      const ile = Math.min(stare.i, stare.lista.length) + '/' + stare.lista.length;
      if (confirm('Jest niedokończona zmiana czasu wysyłki (' + ile + ') – pewnie przerwana.\n\nOK = dokończ od ' + ile + '\nAnuluj = wyczyść i zacznij od nowa')) {
        log('🚚 wznawiam niedokończone: ' + ile); rysujPanel(); return czasBieg();
      }
      localStorage.removeItem(L_CZ); localStorage.removeItem('sndCzasStart'); log('🚚 wyczyszczone niedokończone zadanie'); rysujPanel();
    }
    if (!naStronie('/list_integrations.php')) { localStorage.setItem('sndCzasStart', '1'); log('🚚 przechodzę na listę integracji…'); idz('/list_integrations.php'); return; }
    if (!await czekajNaFunkcje('openIntegrationSettings')) return alert('Nie wczytała się lista integracji');
    await czekaj(1000);
    let L = (lista && lista.length) ? lista : kontaAllegro();
    if (wyb.hurtownia) {
      const konta = historia().filter(x => nn(x.hurtownia) === nn(wyb.hurtownia)).map(x => nn(x.sklep)).filter(Boolean);
      L = L.filter(x => konta.some(n => nn(x.sklep).includes(n) || n.includes(nn(x.sklep))));
      if (!L.length) return alert('Nie widzę na liście integracji Allegro żadnego konta hurtowni ' + wyb.hurtownia + '.\nCzas zapisałem w danych hurtowni – nowe sklepy dostaną go od razu.');
    }
    if (!L.length) return alert('Nie widzę żadnej integracji Allegro na liście');
    if (!confirm('Ustawić czas wysyłki „' + czasTekst(wyb.czas) + '” w integracjach Allegro: ' + L.length
      + (wyb.hurtownia ? ' (hurtownia ' + wyb.hurtownia + ')' : '') + '\n\n' + L.map(x => x.sklep).join(', ').slice(0, 400)
      + '\n\nGdzie już jest ten czas – nic nie rusza. Nic innego w ustawieniach się nie zmienia.\nStrony nie przełączaj w trakcie.')) return;
    pisz(L_CZ, { lista: L, i: 0, czas: wyb.czas, hurtownia: wyb.hurtownia || '', wyniki: [], start: Date.now(), host: location.host });
    log('🚚 START: ' + L.length + ' integracji → ' + czasTekst(wyb.czas));
    rysujPanel(); czasBieg();
  }

  let czPracuje = false;
  async function czasBieg() {
    if (czPracuje) return; czPracuje = true; bezOkienek();
    try {
      if (!await czekajNaFunkcje('openIntegrationSettings')) { log('🚚 nie wczytała się lista integracji – odśwież stronę'); return; }
      await czekaj(1500);
      for (;;) {
        const j = czytaj(L_CZ, null); if (!j) return;
        if (j.stop || j.i >= j.lista.length) break;
        const it = j.lista[j.i];
        let wyn;
        try { wyn = await czasJednej(it, j.czas); } catch (e) { wyn = { stan: 'blad', info: 'błąd: ' + (e && e.message || e) }; }
        const j2 = czytaj(L_CZ, null); if (!j2) return;
        j2.wyniki.push({ ...it, ...wyn }); j2.i++; pisz(L_CZ, j2);
        log('🚚 ' + (wyn.stan === 'zmienione' ? '✔' : wyn.stan === 'blad' ? '❌' : '·') + ' ' + it.sklep + ' – ' + (wyn.info || wyn.stan));
        rysujPanel();
      }
      const j = czytaj(L_CZ, null); if (!j) return;
      await zamknijModal();
      pisz(L_CZ_W, { ...j, koniec: Date.now() }); localStorage.removeItem(L_CZ);
      const ile = st => j.wyniki.filter(w => w.stan === st).length;
      log('🚚 KONIEC: zmienione ' + ile('zmienione') + ', już było ' + ile('juz') + ', błędy ' + ile('blad') + (j.stop ? ' (zatrzymane)' : ''));
      powiadom('Czas wysyłki – koniec', 'zmienione ' + ile('zmienione') + ', już było ' + ile('juz') + ', błędy ' + ile('blad'), ile('blad') ? 4 : 3);
      rysujPanel(); oknoCzasWynik();
    } finally { czPracuje = false; }
  }

  async function czasJednej(it, czas) {
    const otworz = async () => {
      await zamknijModal(); await czekaj(500);
      W.openIntegrationSettings('allegro', it.id);
      if (!await czekajNa(() => document.getElementById('gallery_images_sort'), 30000)) return null;
      await czekaj(1500);
      const l = document.querySelector('a[href="#' + CZ_TAB + '"]'); if (l) l.click();
      const pane = await czekajNa(() => { const p = document.getElementById(CZ_TAB); return p && p.querySelector('[id="' + CZ_POLE + '"]') ? p : null; }, 30000);
      await czekaj(1000);
      return pane;
    };
    let pane = await otworz();
    if (!pane) { await zamknijModal(); return { stan: 'blad', info: 'nie otworzyła się zakładka „Wystawianie i oferty”' }; }
    const el = pane.querySelector('[id="' + CZ_POLE + '"]');
    const txt = czasTekst(czas);
    const op = opcja(el, txt) || opcja(el, '~' + txt);   // gdy Base/Allegro ma np. „do 24 godzin”
    if (!op) {
      const jest = [...el.options].map(x => x.textContent.trim()).filter(Boolean);
      await zamknijModal();
      return { stan: 'blad', info: 'brak opcji „' + txt + '” (są: ' + jest.slice(0, 5).join(' | ') + (jest.length > 5 ? ' …' : '') + ')' };
    }
    const bylo = ((el.selectedOptions[0] || {}).textContent || '').trim();
    if (el.value === op.value) { await zamknijModal(); return { stan: 'juz', info: 'już było ' + (bylo || txt) }; }
    ustawSelect(el, op.value); await czekaj(500);
    const zap = pane.querySelector('.btn_form_save') || [...pane.querySelectorAll('button, input[type=submit], input[type=button], a.btn')].find(x => /^\s*Zapisz\s*$/i.test(x.textContent || x.value));
    if (!zap) { await zamknijModal(); return { stan: 'blad', info: 'brak przycisku Zapisz' }; }
    zap.click(); await czekaj(4000);
    pane = await otworz();
    const po = pane && pane.querySelector('[id="' + CZ_POLE + '"]');
    const terazTxt = po && po.selectedOptions[0] ? po.selectedOptions[0].textContent.trim() : '(brak)';
    await zamknijModal();
    return norm(terazTxt).startsWith(norm(txt))
      ? { stan: 'zmienione', info: (bylo || 'puste') + ' → ' + terazTxt }
      : { stan: 'blad', info: 'po zapisie jest „' + terazTxt + '”' };
  }

  function oknoCzasWynik() {
    const j = czytaj(L_CZ_W, null); if (!j) return alert('Brak wyniku');
    document.querySelectorAll('.snd-cz-okno').forEach(x => x.remove());
    const kol = { zmienione: ['✅', 'zmienione', '#7ee2a8'], juz: ['✔', 'już było', '#90caf9'], blad: ['❌', 'błąd', '#ff8a87'] };
    const ile = st => j.wyniki.filter(w => w.stan === st).length;
    const reszta = j.lista.length - j.wyniki.length;
    const o = nakladka(`<div style="font-size:17px;font-weight:bold;margin-bottom:6px">🚚 Czas wysyłki → ${esc(czasTekst(j.czas))}${j.hurtownia ? ' · ' + esc(j.hurtownia) : ''}</div>
      <div style="margin-bottom:10px;font-size:13px">zmienione: <b>${ile('zmienione')}</b> · już było: <b>${ile('juz')}</b> · błędy: <b style="color:#ff8a87">${ile('blad')}</b>${reszta > 0 ? ' · nieruszone: <b>' + reszta + '</b>' : ''}</div>
      <table style="width:100%;border-collapse:collapse;font-size:13px">${j.wyniki.map(w => `<tr><td style="padding:2px 6px">${(kol[w.stan] || ['·', w.stan, '#fff'])[0]}</td><td style="padding:2px 6px;color:${(kol[w.stan] || ['', '', '#fff'])[2]}">${esc(w.sklep)}</td><td style="padding:2px 6px;opacity:.85">${esc(w.info || (kol[w.stan] || ['', w.stan])[1])}</td></tr>`).join('')}</table>
      <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px">
        ${ile('blad') ? `<button id="cz-powtorz" style="${przycisk('#ef6c00')}">🔁 Powtórz błędy (${ile('blad')})</button>` : ''}
        <button id="cz-zamknij" style="${przycisk('#555')}">Zamknij</button></div>`);
    o.classList.add('snd-cz-okno');
    o.querySelector('#cz-zamknij').onclick = () => o.remove();
    const p = o.querySelector('#cz-powtorz');
    if (p) p.onclick = () => { const l = j.wyniki.filter(w => w.stan === 'blad').map(w => ({ id: w.id, sklep: w.sklep })); localStorage.removeItem(L_CZ); pisz(L_CZ_WYB, { hurtownia: j.hurtownia, czas: j.czas }); o.remove(); startCzas(l); };
  }

  // stare etykiety typu „SONDERA-3” (bez nazwy sklepu) → „PRZE-3”
  (function migrEtykiety() {
    if (localStorage.getItem('sndMigrEtykiety')) return;
    const h = czytaj(L_HIST, null);
    if (h && h.length) {
      let zm = 0;
      for (const x of h) {
        const m = String(x.sklep || '').trim().match(new RegExp('^' + reMarka() + '[-\\s]*(\\d+)$', 'i'));
        if (m) { x.sklep = 'PRZE-' + (x.nr || m[1]); zm++; }
        // zapisana nazwa typu „VILDE PRZE-1 SONDERA 1” → „VILDE PRZE-1 SONDERA”
        if (x.nazwa) { const n = String(x.nazwa).trim().match(new RegExp('^(.*' + reMarka() + ')[-\\s]+\\d+$', 'i')); if (n) { x.nazwa = n[1].trim(); zm++; } }
      }
      if (zm) { pisz(L_HIST, h); console.log('[NoweSklepy] etykiety bez nazwy sklepu → PRZE-nr:', zm); }
    }
    localStorage.setItem('sndMigrEtykiety', '1');
  })();

  // ---------- 🏢 NADAWCA: dane firmy w integracjach „Wysyłam z Allegro” ----------
  const L_ND = 'sndNadawcaFix', L_ND_W = 'sndNadawcaFixWynik';

  function oknoNadawca() {
    const N = czytaj(L_NAD, {});
    const o = nakladka(`<div style="font-size:17px;font-weight:bold;margin-bottom:4px">🏢 Dane nadawcy – ${esc(marka())}</div>
      <div style="font-size:12px;opacity:.8;margin-bottom:10px">Te dane skrypt wpisuje w integracjach „Wysyłam z Allegro” w sekcji <b>Nadawca</b>. Dane odbioru paczki (Zamówienie kuriera) biorą się z hurtowni i tu się nie zmieniają.</div>
      ${NADAWCA_POLA.map(([id, et]) => `<div style="margin-bottom:6px">${et}<br><input data-n="${id}" value="${esc(N[id] || '')}" style="${pole};width:340px"></div>`).join('')}
      <div style="margin-bottom:6px">Województwo (lokalizacja oferty na Allegro)<br><input data-n="voivodeship" value="${esc(N.voivodeship || 'wielkopolskie')}" style="${pole};width:340px"></div>
      <div style="margin-bottom:6px">Kraj (lokalizacja oferty na Allegro)<br><input data-n="country" value="${esc(N.country || 'Polska')}" style="${pole};width:340px"></div>
      <div style="font-size:12px;opacity:.8">Miasto i kod pocztowy wchodzą też do „Lokalizacja i format ofert” w integracji Allegro.</div>
      <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px">
        <button id="nd-anuluj" style="${przycisk('#555')}">Anuluj</button>
        <button id="nd-zapisz" style="${przycisk('#2e7d32')}">💾 Zapisz</button>
        <button id="nd-fix" style="${przycisk('#00695c')}">🏢 Popraw istniejące integracje</button></div>`);
    const zapisz = () => {
      const N2 = {}; o.querySelectorAll('[data-n]').forEach(e => N2[e.dataset.n] = e.value.trim());
      if (!N2.sender_name) { alert('Podaj przynajmniej nazwę firmy'); return null; }
      if (N2.sender_phone) N2.sender_phone = telefon(N2.sender_phone);
      if (!N2.sender_person) N2.sender_person = N2.sender_name;
      pisz(L_NAD, N2); log('🏢 dane nadawcy zapisane: ' + N2.sender_name); return N2;
    };
    o.querySelector('#nd-anuluj').onclick = () => o.remove();
    o.querySelector('#nd-zapisz').onclick = () => { if (zapisz()) { o.remove(); rysujPanel(); } };
    o.querySelector('#nd-fix').onclick = () => { if (!zapisz()) return; o.remove(); startNadawca(); };
  }

  async function startNadawca(lista) {
    const N = nadawca(); if (!N) return oknoNadawca();
    if (zad()) return alert('Najpierw niech skończy zadanie Nowe sklepy (albo je zatrzymaj).');
    if (czytaj(L_OS, null) || czytaj(L_PB, null) || czytaj(L_AD, null) || czytaj(L_MC, null) || czytaj(L_ST, null) || czytaj(L_CZ, null)) return alert('Trwa inne masowe zadanie – poczekaj, aż skończy.');
    const stare = czytaj(L_ND, null);
    if (stare && !(lista && lista.length)) {
      if (ndPracuje) return alert('Poprawianie danych nadawcy właśnie leci w tej karcie – zobacz panel.');
      const ile = Math.min(stare.i, stare.lista.length) + '/' + stare.lista.length;
      if (confirm('Jest niedokończone poprawianie danych nadawcy (' + ile + ').\n\nOK = dokończ\nAnuluj = wyczyść i zacznij od nowa')) { log('🏢 wznawiam: ' + ile); rysujPanel(); return nadBieg(); }
      localStorage.removeItem(L_ND); localStorage.removeItem('sndNadawcaStart'); rysujPanel();
    }
    if (!naStronie('/list_integrations.php')) { localStorage.setItem('sndNadawcaStart', '1'); log('🏢 przechodzę na listę integracji…'); idz('/list_integrations.php'); return; }
    if (!await czekajNaFunkcje('openIntegrationSettings')) return alert('Nie wczytała się lista integracji');
    await czekaj(1000);
    let L;
    if (lista && lista.length) L = lista;
    else {
      const wza = wszystkieWza().filter(w => nn(w.nazwa).includes(nn(marka()))).map(w => ({ typ: 'wza', id: w.id, nazwa: w.nazwa }));
      const moje = historia().map(x => nn(x.sklep)).filter(n => n && !/^prze-?\d+$/.test(n));
      const alg = kontaAllegro().filter(a => moje.includes(nn(a.sklep))).map(a => ({ typ: 'allegro', id: a.id, nazwa: a.sklep }));
      L = [...wza, ...alg];
    }
    if (!L.length) return alert('Nie widzę integracji „Wysyłam z Allegro” z nazwą ' + marka() + ' ani kont Allegro z historii tej bazy');
    const ileW = L.filter(x => x.typ !== 'allegro').length, ileA = L.length - ileW;
    if (!confirm('Wpisać dane „' + N.sender_name + '”:\n· Wysyłam z Allegro (sekcja Nadawca): ' + ileW + '\n· Konta Allegro (miasto, kod, województwo, kraj): ' + ileA + '\n\n' + L.map(x => (x.typ === 'allegro' ? '[Allegro] ' : '[WzA] ') + x.nazwa).join('\n').slice(0, 500) + '\n\nDane odbioru paczki (hurtownia) zostają bez zmian.\nStrony nie przełączaj w trakcie.')) return;
    pisz(L_ND, { lista: L, i: 0, dane: N, wyniki: [], start: Date.now(), host: location.host });
    log('🏢 START: ' + L.length + ' integracji → ' + N.sender_name);
    rysujPanel(); nadBieg();
  }

  let ndPracuje = false;
  async function nadBieg() {
    if (ndPracuje) return; ndPracuje = true; bezOkienek();
    try {
      if (!await czekajNaFunkcje('openIntegrationSettings')) { log('🏢 nie wczytała się lista integracji – odśwież stronę'); return; }
      await czekaj(1500);
      for (;;) {
        const j = czytaj(L_ND, null); if (!j) return;
        if (j.stop || j.i >= j.lista.length) break;
        const it = j.lista[j.i];
        let wyn;
        try { wyn = await nadJednej(it, j.dane); } catch (e) { wyn = { stan: 'blad', info: 'błąd: ' + (e && e.message || e) }; }
        const j2 = czytaj(L_ND, null); if (!j2) return;
        j2.wyniki.push({ ...it, ...wyn }); j2.i++; pisz(L_ND, j2);
        log('🏢 ' + (wyn.stan === 'zmienione' ? '✔' : wyn.stan === 'blad' ? '❌' : '·') + ' ' + (it.typ === 'allegro' ? '[Allegro] ' : '[WzA] ') + it.nazwa + ' – ' + (wyn.info || wyn.stan));
        rysujPanel();
      }
      const j = czytaj(L_ND, null); if (!j) return;
      await zamknijModal();
      pisz(L_ND_W, { ...j, koniec: Date.now() }); localStorage.removeItem(L_ND);
      const ile = st => j.wyniki.filter(w => w.stan === st).length;
      log('🏢 KONIEC: poprawione ' + ile('zmienione') + ', już było ' + ile('juz') + ', błędy ' + ile('blad') + (j.stop ? ' (zatrzymane)' : ''));
      powiadom('Dane nadawcy – koniec', 'poprawione ' + ile('zmienione') + ', już było ' + ile('juz') + ', błędy ' + ile('blad'), ile('blad') ? 4 : 3);
      rysujPanel(); oknoNadawcaWynik();
    } finally { ndPracuje = false; }
  }

  const sekLok = N => ({ nazwa: 'Lokalizacja', tab: 'account_modal_options', kotwica: 'gallery_images_sort',
    wybory: { country_code: N.country || 'Polska', voivodeship_code: N.voivodeship || 'wielkopolskie' },
    pola: { city: N.sender_city || '', postcode: N.sender_zipcode || '' } });

  async function nadJednejAllegro(it, N) {
    if (!N.sender_city || !N.sender_zipcode) return { stan: 'blad', info: 'brak miasta lub kodu w danych nadawcy' };
    const sk = sekLok(N);
    const otworz = async () => {
      await zamknijModal(); await czekaj(500);
      W.openIntegrationSettings('allegro', it.id);
      if (!await czekajNa(() => document.getElementById('gallery_images_sort'), 30000)) return false;
      await czekaj(2000);
      const l = document.querySelector('a[href="#' + sk.tab + '"]'); if (l) l.click();
      await czekajNa(() => { const p = document.getElementById(sk.tab); return p && p.querySelector('[id="' + sk.kotwica + '"]'); }, 30000);
      await czekaj(1200); return true;
    };
    if (!await otworz()) { await zamknijModal(); return { stan: 'blad', info: 'nie otworzyły się ustawienia konta Allegro' }; }
    const przed = sekcjaWStronie(sk, true);
    if (!przed.zle.length && !przed.bledy.length) { await zamknijModal(); return { stan: 'juz', info: 'lokalizacja już ustawiona' }; }
    const r = sekcjaWStronie(sk, false);
    await czekaj(800); sekcjaWStronie({ ...sk, wybory: {} }, false);
    await czekaj(500);
    const b = document.getElementById(sk.tab) && document.getElementById(sk.tab).querySelector('.btn_form_save');
    if (!b) { await zamknijModal(); return { stan: 'blad', info: 'brak przycisku Zapisz' + (r.bledy.length ? ' (' + r.bledy.join('; ') + ')' : '') }; }
    b.click(); await czekaj(3500);
    if (!await otworz()) { await zamknijModal(); return { stan: 'blad', info: 'nie udało się sprawdzić po zapisie' }; }
    const po = sekcjaWStronie(sk, true);
    await zamknijModal();
    return (po.zle.length || po.bledy.length)
      ? { stan: 'blad', info: [...po.zle, ...po.bledy].join('; ').slice(0, 160) }
      : { stan: 'zmienione', info: 'lokalizacja: ' + (N.sender_city || '') + ' ' + (N.sender_zipcode || '') + ', ' + (N.voivodeship || 'wielkopolskie') };
  }

  async function nadJednej(it, N) {
    if (it.typ === 'allegro') return nadJednejAllegro(it, N);
    const otworz = async () => {
      await zamknijModal(); await czekaj(500);
      W.openIntegrationSettings('allegrokurier', it.id);
      const f = await czekajNa(() => { const e = document.getElementById('sender_name'); return e && e.closest('form'); }, 30000);
      await czekaj(1500); return f;
    };
    let f = await otworz();
    if (!f) { await zamknijModal(); return { stan: 'blad', info: 'nie otworzyły się ustawienia integracji' }; }
    const pane = f.closest('.tab-pane, [role=tabpanel]');
    if (pane && pane.id) { const a = document.querySelector('a[href="#' + pane.id + '"], [data-target="#' + pane.id + '"], [data-bs-target="#' + pane.id + '"]'); if (a) { a.click(); await czekaj(700); } }
    const zmiany = [];
    for (const [id] of NADAWCA_POLA) {
      const el = document.getElementById(id); if (!el || !N[id]) continue;
      if (String(el.value).trim() === String(N[id]).trim()) continue;
      zmiany.push((String(el.value).trim() || 'puste') + ' → ' + N[id]);
      el.value = N[id]; zmien(el);
    }
    if (!zmiany.length) { await zamknijModal(); return { stan: 'juz', info: 'już były dane ' + N.sender_name }; }
    const zap = [...f.querySelectorAll('button, input[type=submit], input[type=button], a.btn')].find(x => /^\s*Zapisz\s*$/i.test(x.textContent || x.value));
    if (!zap) { await zamknijModal(); return { stan: 'blad', info: 'brak przycisku Zapisz' }; }
    zap.click(); await czekaj(4000);
    f = await otworz();
    const zle = [];
    if (f) { for (const [id, et] of NADAWCA_POLA) { const el = document.getElementById(id); if (!el || !N[id]) continue; if (norm(el.value) !== norm(N[id])) zle.push(et); } }
    else zle.push('nie udało się sprawdzić');
    await zamknijModal();
    return zle.length ? { stan: 'blad', info: 'po zapisie nie zgadza się: ' + zle.join(', ') } : { stan: 'zmienione', info: zmiany.join(' · ').slice(0, 160) };
  }

  function oknoNadawcaWynik() {
    const j = czytaj(L_ND_W, null); if (!j) return alert('Brak wyniku');
    document.querySelectorAll('.snd-nd-okno').forEach(x => x.remove());
    const kol = { zmienione: ['✅', '#7ee2a8'], juz: ['✔', '#90caf9'], blad: ['❌', '#ff8a87'] };
    const ile = st => j.wyniki.filter(w => w.stan === st).length;
    const o = nakladka(`<div style="font-size:17px;font-weight:bold;margin-bottom:6px">🏢 Dane nadawcy → ${esc((j.dane || {}).sender_name || '')}</div>
      <div style="margin-bottom:10px;font-size:13px">poprawione: <b>${ile('zmienione')}</b> · już było: <b>${ile('juz')}</b> · błędy: <b style="color:#ff8a87">${ile('blad')}</b></div>
      <table style="width:100%;border-collapse:collapse;font-size:13px">${j.wyniki.map(w => `<tr><td style="padding:2px 6px">${(kol[w.stan] || ['·', '#fff'])[0]}</td><td style="padding:2px 6px;color:${(kol[w.stan] || ['', '#fff'])[1]}">${w.typ === 'allegro' ? '<span style="opacity:.6">[Allegro]</span> ' : ''}${esc(w.nazwa)}</td><td style="padding:2px 6px;opacity:.85">${esc(w.info || w.stan)}</td></tr>`).join('')}</table>
      <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px">
        ${ile('blad') ? `<button id="nd-powtorz" style="${przycisk('#ef6c00')}">🔁 Powtórz błędy (${ile('blad')})</button>` : ''}
        <button id="nd-zamknij" style="${przycisk('#555')}">Zamknij</button></div>`);
    o.classList.add('snd-nd-okno');
    o.querySelector('#nd-zamknij').onclick = () => o.remove();
    const p = o.querySelector('#nd-powtorz');
    if (p) p.onclick = () => { const l = j.wyniki.filter(w => w.stan === 'blad').map(w => ({ typ: w.typ, id: w.id, nazwa: w.nazwa })); localStorage.removeItem(L_ND); o.remove(); startNadawca(l); };
  }

  function oknoHurtownie() {
    const H = hurtownie();
    const P = [['kurier', 'osoba', 'Imię i nazwisko', 150], ['kurier', 'firma', 'Firma', 160], ['kurier', 'ulica', 'Ulica', 140], ['kurier', 'kod', 'Kod', 65], ['kurier', 'miasto', 'Miasto', 100], ['kurier', 'telefon', 'Telefon', 110], ['kurier', 'email', 'E-mail', 160],
      [null, 'czasWysylki', 'Czas wysyłki', 0], [null, 'magazyn', 'Magazyn w Base', 140], [null, 'import', 'Import', 0], [null, 'typImportu', 'Typ importu', 0], [null, 'zrodlo', 'Źródło importu', 140], [null, 'maxZdjecie', 'Max zdjęć', 50], [null, 'maxMnoznik', 'Max mnożnik', 55], [null, 'warunkiNazwa', 'Warunki/producent w Allegro (np. AH GERMAN)', 150], [null, 'cennikWzor', 'Cennik w Allegro – wzorzec (np. &F-TOYS+SMART-1+max3)', 190], [null, 'uzyteTxt', 'Zajęte ręczne (sklep:mnożnik/zdjęcie)', 220]];
    const o = nakladka(`<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><div style="font-size:17px;font-weight:bold">🏭 Hurtownie</div>
      <div><button id="h-dodaj" style="${przycisk('#455a64')}">+ Dodaj hurtownię</button> <button id="h-zamknij" style="${przycisk('#555')}">Anuluj</button> <button id="h-zapisz" style="${przycisk('#2e7d32')}">Zapisz</button></div></div>
      <div style="overflow:auto"><table id="h-tab" style="border-collapse:collapse;font-size:12px"></table></div>
      <div style="opacity:.7;margin-top:8px">Telefon zawsze z +48. Czas wysyłki: 24h / 48h / 3d (3 dni)… Import: „hurtownia” (Import z hurtowni) albo „baseconnect” (Import z Base Connect).</div>`);
    const rys = () => {
      o.querySelector('#h-tab').innerHTML = '<tr style="opacity:.7;text-align:left"><th>Hurtownia</th>' + P.map(p => '<th>' + p[2] + '</th>').join('') + '<th>Paczkomat</th><th>Braki</th></tr>' +
        Object.entries(H).map(([k, v]) => '<tr><td><b>' + esc(k) + '</b></td>' + P.map(([g, p, , w]) => {
          const val = p === 'uzyteTxt' ? (v.uzyte || []).map(u => (u.sklep ? u.sklep + ':' : '') + u.mnoznik + '/' + zTxt(u.zdjecie)).join(', ') : g ? (v[g] || {})[p] : v[p];
          if (p === 'czasWysylki') return '<td>' + selCzas(v.czasWysylki || '24h', 'data-h="' + esc(k) + '" data-p="czasWysylki"') + '</td>';
          if (p === 'typImportu') return `<td><select data-h="${esc(k)}" data-p="typImportu" style="${pole}">${[['nowe', 'Tylko nowe'], ['nowe_i_aktualizuj', 'Nowe + aktualizuj'], ['powiaz_i_nowe', 'Powiąż + utwórz nowe']].map(([a, b]) => `<option value="${a}" ${(v.typImportu || 'nowe') === a ? 'selected' : ''}>${b}</option>`).join('')}</select></td>`;
          if (p === 'import') return `<td><select data-h="${esc(k)}" data-p="import" style="${pole}"><option ${v.import !== 'baseconnect' ? 'selected' : ''}>hurtownia</option><option ${v.import === 'baseconnect' ? 'selected' : ''}>baseconnect</option></select></td>`;
          return `<td><input data-h="${esc(k)}" data-g="${g || ''}" data-p="${p}" value="${esc(val == null ? '' : val)}" style="${pole};width:${w}px"></td>`;
        }).join('') + `<td><input type="checkbox" data-h="${esc(k)}" data-p="zawszePaczkomat" ${v.zawszePaczkomat ? 'checked' : ''}></td><td style="color:#ffb74d">${esc(brakiHurtowni(v).join(', ') || '✔')}</td></tr>`).join('');
    };
    const zbierz = () => o.querySelectorAll('#h-tab [data-h]').forEach(i => {
      const h = H[i.dataset.h], p = i.dataset.p;
      if (i.type === 'checkbox') h[p] = i.checked;
      else if (i.dataset.g) { h.kurier = h.kurier || {}; h.kurier[p] = p === 'telefon' ? telefon(i.value) : i.value.trim(); }
      else if (p === 'uzyteTxt') h.uzyte = i.value.split(',').map(x => x.trim()).filter(Boolean).map(x => { const m = x.match(/^(?:(.+?):)?\s*([\d.,]+)\s*\/\s*(\d+|odw\w*|ostatni\w*)$/i); return m ? { sklep: (m[1] || '').trim(), mnoznik: +m[2].replace(',', '.'), zdjecie: zN(m[3]) } : null; }).filter(Boolean);
      else if (p === 'maxZdjecie' || p === 'maxMnoznik') { if (i.value.trim()) h[p] = +i.value.replace(',', '.'); else delete h[p]; }
      else h[p] = i.value.trim();
    });
    rys();
    o.querySelector('#h-dodaj').onclick = () => { zbierz(); const n = (prompt('Nazwa hurtowni (tak jak ma wyjść w nazwie katalogu, np. GERMAN):') || '').trim().toUpperCase(); if (!n) return; if (H[n]) return alert('Już jest'); H[n] = { magazyn: '', import: 'hurtownia', zrodlo: '', kurier: {}, aliasy: [], czasWysylki: '24h', zawszePaczkomat: false, maxZdjecie: 6, maxMnoznik: MAX_MNOZNIK }; rys(); };
    o.querySelector('#h-zamknij').onclick = () => o.remove();
    o.querySelector('#h-zapisz').onclick = () => { zbierz(); pisz(L_H, H); o.remove(); log('zapisano dane hurtowni'); };
  }

  // =====================================================================
  // SILNIK – po kolei: dla każdego kroku wszystkie sklepy, potem następny krok
  // =====================================================================
  // JEDEN WPIS = sklep + nr katalogu. Do jednego sklepu idzie kilka katalogów, więc samo imię sklepu
  // nie wystarcza do odnalezienia wpisu – inaczej silnik zapisuje ✔ zawsze na pierwszym i kręci się w kółko.
  const kluczS = x => (+(x && x.nr) || 0) + '::' + nn((x && x.sklep) || '');
  const wpisS = (z, x) => z.sklepy.find(y => kluczS(y) === kluczS(x));
  const etykS = x => String((x && x.sklep) || '') + (x && x.nr ? ' PRZE-' + x.nr : '');

  function nastepny(z) {
    for (const typ of krokiZad(z)) {
      for (const s of z.sklepy) if (s.ok[typ] === undefined || s.ok[typ] === null) {
        // kroki zależne: wza po dodaniu, waga po katalogu
        if (typ === 'wza' && s.ok.dodajWza !== true) continue;
        if ((typ === 'import' || typ === 'waga' || typ === 'finalEan') && s.ok.katalog !== true) continue;
        return { typ, s };
      }
    }
    return null;
  }
  const STRONA = { finalAllegro: '/list_integrations.php', dodajWza: '/list_integrations.php', wza: '/list_integrations.php', allegro: '/list_integrations.php', katalog: '/inventory_settings', import: '/inventory_import' };
  const naStronie = p => location.pathname === p || location.pathname === p + '.php' || location.pathname.replace(/\.php$/, '') === p.replace(/\.php$/, '');
  function idz(url) { setTimeout(() => { location.href = url; }, 1200); }

  let pracuje = false;
  async function silnik() {
    if (pracuje) return;
    const z = zad(); if (!z || z.pauza) return;
    const n = nastepny(z);
    if (!n) {
      const bledy = z.sklepy.flatMap(s => krokiZad(z).filter(k => s.ok[k] && s.ok[k] !== true).map(k => etykS(s) + ' – ' + OPIS[k] + ': ' + s.ok[k]));
      log('🏁 KONIEC ' + z.hurtownia + (bledy.length ? ' – z błędami:\n   ' + bledy.join('\n   ') : ' – wszystko ✔'));
      powiadom('Nowe sklepy – koniec', z.hurtownia + ': ' + (bledy.length ? bledy.length + ' błędów (zobacz log w panelu)' : 'wszystko zrobione ✔'), bledy.length ? 4 : 3);
      pisz(L_OST, { ...z, koniec: Date.now() });
      localStorage.removeItem(L_Z);
      const kol = czytaj(L_KOL, []);
      if (kol.length) {
        const nast = kol.shift(); pisz(L_KOL, kol); pisz(L_LOG, []); zapiszZad(nast);
        log('⏭ kolejka: zaczynam ' + nast.hurtownia + ' (zostało w kolejce: ' + kol.length + ')');
        powiadom('Partia – następna hurtownia', nast.hurtownia + ' · w kolejce jeszcze ' + kol.length);
        rysujPanel(); setTimeout(() => location.reload(), 1500); return;
      }
      rysujPanel(); oknoPodsumowanie(); return;
    }
    const naParam = n.typ === 'waga' || n.typ === 'finalEan';
    const cel = naParam ? '/allegro_link_parameters.php?storage=' + encodeURIComponent('db|' + n.s.katId)
      : n.typ === 'warunki' ? (!n.s.odswC ? '/allegro_delivery.php' : !n.s.odswP ? '/allegro_responsible_producers.php' : '/list_integrations.php') : STRONA[n.typ];
    const celSciezka = cel.split('?')[0];
    if (!naStronie(celSciezka) || (naParam && !decodeURIComponent(location.search).includes('db|' + n.s.katId))) { log('→ ' + OPIS[n.typ] + ' ' + etykS(n.s) + ': przechodzę na ' + celSciezka); idz(cel); return; }
    pracuje = true; bezOkienek();
    const z2 = zad(); const s = wpisS(z2, n.s) || n.s;
    s.proby[n.typ] = (s.proby[n.typ] || 0) + 1; zapiszZad(z2);
    if (s.proby[n.typ] > 10) {                       // bezpiecznik: ten sam krok w kółko = nie kręć się w nieskończoność
      s.ok[n.typ] = 'kręciło się w kółko – przerwane po 10 próbach';
      log('   🛑 ' + OPIS[n.typ] + ' ' + etykS(s) + ': ten sam krok 10 razy pod rząd – przerywam i idę dalej');
      powiadom('Krok w kółko: ' + etykS(s), OPIS[n.typ] + ' – 10 prób pod rząd, przerwane', 4);
      zapiszZad(z2); pracuje = false; setTimeout(silnik, 1500); return;
    }
    log('▶ ' + OPIS[n.typ] + ': ' + etykS(s) + (s.proby[n.typ] > 1 ? ' (próba ' + s.proby[n.typ] + ')' : ''));
    let w;
    try { w = await KROK[n.typ](z2, s); } catch (e) { w = 'błąd: ' + (e && e.message || e); }
    const z3 = zad(); if (!z3) { pracuje = false; return; }
    const s3 = wpisS(z3, s);
    Object.assign(s3, { wzaId: s.wzaId || s3.wzaId, katId: s.katId || s3.katId, allegroId: s.allegroId || s3.allegroId, odswC: s.odswC || s3.odswC, odswP: s.odswP || s3.odswP });
    if (w === 'dalej') { s3.proby[n.typ]--; zapiszZad(z3); pracuje = false; setTimeout(silnik, 800); return; }
    if (w === 'ok') { s3.ok[n.typ] = true; log('   ✔ ' + OPIS[n.typ] + ' ' + etykS(s)); }
    else if (w === 'czekaj') { s3.proby[n.typ]--; }
    else if (w === 'ponów' && s3.proby[n.typ] < 3) log('   ↻ ponawiam: ' + etykS(s));
    else { if (w === 'ponów') w = 'nie wyszło po 3 próbach'; s3.ok[n.typ] = String(w).slice(0, 200); log('   ❌ ' + OPIS[n.typ] + ' ' + etykS(s) + ': ' + w); powiadom('Błąd: ' + etykS(s), OPIS[n.typ] + ': ' + w, 4);
      // bez integracji WzA / katalogu nie ma sensu robić dalszych kroków tego sklepu
      if (n.typ === 'dodajWza') s3.ok.wza = 'pominięte (brak integracji)';
      if (n.typ === 'katalog') { s3.ok.import = 'pominięte (brak katalogu)'; s3.ok.waga = 'pominięte (brak katalogu)'; } }
    zapiszZad(z3); pracuje = false;
    idz(w === 'czekaj' ? location.href : location.pathname + location.search);   // świeża strona przed następnym krokiem
  }

  // ---------- wspólne ----------
  function opcja(el, w) {
    if (w.includes('|')) { for (const x of w.split('|')) { const o = opcja(el, x); if (o) return o; } return null; }
    const opts = [...el.options];
    if (w.startsWith('$')) { const S = norm(w.slice(1)); return opts.find(o => o.value !== '' && norm(o.textContent).split(/[\s_]+/).pop().startsWith(S)); }
    const sens = opts.filter(o => o.value !== '' && !/^(brak |nie wybrano|--|wybierz)/i.test(o.textContent.trim()));
    if (w.startsWith('~')) return sens.find(o => norm(o.textContent).includes(norm(w.slice(1))));
    if (w.startsWith('&')) { const cz = w.slice(1).split('+').map(norm).filter(Boolean); return sens.find(o => { const t = norm(o.textContent); return cz.every(c => t.includes(c)); }); }
    if (w.startsWith('#')) {                                   // spośród opcji zawierających wszystkie człony weź najpojemniejszą (największe „max<n>” w nazwie)
      const czM = w.slice(1).split('+').map(norm).filter(Boolean);
      const pas = sens.filter(o => { const t = norm(o.textContent); return czM.every(c => t.includes(c)); });
      if (!pas.length) return null;
      const ileMax = o => { const m = norm(o.textContent).match(/max\s*(\d+)/); return m ? +m[1] : 0; };
      return pas.slice().sort((a, b) => ileMax(b) - ileMax(a))[0];
    }
    if (w.startsWith('*')) { if (sens.length === 1) return sens[0]; const f = norm(w.slice(1)).replace(/[^a-ząćęłńóśźż0-9]/g, ''); return f ? sens.find(o => norm(o.textContent).replace(/[^a-ząćęłńóśźż0-9]/g, '').includes(f.slice(0, 8))) : null; }
    return opts.find(o => norm(o.textContent) === norm(w)) || opts.find(o => norm(o.textContent).startsWith(norm(w)));
  }
  function ustawSelect(el, wartosc) { el.value = wartosc; zmien(el); }
  async function czekajNaFunkcje(nazwa) { return czekajNa(() => typeof W[nazwa] === 'function', 30000); }

  // lista „Wysyłam z Allegro … PRZE-…” na liście integracji
  function listaWza() {
    return [...document.querySelectorAll('tr')].map(tr => {
      const del = tr.querySelector('[onclick*="disableIntegration(\'allegrokurier\'"]'); if (!del) return null;
      const id = (del.getAttribute('onclick').match(/allegrokurier',\s*'(\d+)'/) || [])[1];
      const m = tr.textContent.replace(/\s+/g, ' ').match(reNazwaInt());
      return id && m ? { id, hurtownia: m[1].replace(/^Allegro\.pl\s+/i, '').trim(), nr: m[2], sklep: m[3] } : null;
    }).filter(Boolean);
  }
  function kontaAllegro() {
    return [...document.querySelectorAll('tr')].map(tr => {
      const e = [...tr.querySelectorAll('[onclick]')].map(x => (x.getAttribute('onclick').match(/openIntegrationSettings\(["']allegro["'],\s*["'](\d+)/) || [])[1]).find(Boolean);
      const m = tr.textContent.replace(/\s+/g, ' ').trim().match(/^Allegro\s+(\S+)/);
      return e && m ? { id: e, sklep: m[1] } : null;
    }).filter(Boolean);
  }
  const znajdzWzaPoNazwie = nazwa => {
    for (const del of document.querySelectorAll('[onclick*="disableIntegration"]')) {
      const oc = del.getAttribute('onclick') || ''; if (!/allegrokurier/.test(oc)) continue;
      const id = (oc.match(/allegrokurier["']\s*,\s*["']?(\d+)/) || [])[1]; const tr = del.closest('tr');
      if (id && tr && norm(tr.textContent).includes(norm(nazwa))) return { id };
    }
    return null;
  };
  const znajdzWza = (z, s) => (s.nazwa ? znajdzWzaPoNazwie(s.nazwa) : null) || listaWza().find(w => nn(w.sklep) === nn(s.sklep) && String(w.nr) === String(s.nr) && nn(w.hurtownia) === nn(z.hurtownia)) || listaWza().find(w => nn(w.sklep) === nn(s.sklep) && nn(w.hurtownia) === nn(z.hurtownia));
  async function zamknijModal() { document.querySelectorAll('.modal.in [data-dismiss="modal"], .modal.show [data-dismiss="modal"]').forEach(b => b.click()); await czekaj(800); }

  const KROK = {};

  // 1) dodaj „Wysyłam z Allegro”
  KROK.dodajWza = async (z, s) => {
    if (!await czekajNaFunkcje('openIntegrationSettings')) return 'nie wczytała się lista integracji';
    await czekaj(1500);
    const jest = znajdzWza(z, s);
    if (jest) { s.wzaId = jest.id; return 'ok'; }
    if (s.proby.dodajWza > 1) return 'po dodaniu nie widzę integracji na liście';
    const nazwa = nazwaWza(z.hurtownia, s);
    if (typeof W.openNewIntegrationModal !== 'function') return 'brak funkcji openNewIntegrationModal';
    W.openNewIntegrationModal(); await czekaj(3000);
    const inp = [...document.querySelectorAll('.modal input')].find(i => widoczny(i) && /Wyszukaj/i.test(i.placeholder || ''));
    if (!inp) return 'brak wyszukiwarki integracji';
    inp.value = 'Wysyłam z Allegro'; inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true }));
    await czekaj(2000);
    const kafel = [...document.querySelectorAll('.modal img, .modal a, .modal div')].filter(e => widoczny(e) && /wysy|allegrokurier/i.test((e.getAttribute('alt') || '') + (e.getAttribute('title') || '') + (e.getAttribute('src') || '') + (e.getAttribute('onclick') || '') + (e.getAttribute('data-code') || '')));
    if (!kafel.length) return 'brak kafelka Wysyłam z Allegro';
    kafel[0].click(); await czekaj(3500);
    const n = document.getElementById('name_account'); if (!widoczny(n)) return 'brak formularza nowej integracji';
    n.value = nazwa; zmien(n);
    const sel = document.getElementById('allegro_account'); const o = sel && [...sel.options].find(o => norm(o.textContent) === norm(s.sklep));
    if (!o) return 'konta Allegro „' + s.sklep + '” nie ma w Base (podepnij je najpierw)';
    ustawSelect(sel, o.value); await czekaj(800);
    const b = [...document.querySelectorAll('.modal button')].find(b => widoczny(b) && /Zapisz/.test(b.textContent));
    if (!b) return 'brak przycisku Zapisz';
    b.click(); await czekaj(5000);
    log('   dodano „' + nazwa + '” – sprawdzam na liście');
    return 'ponów';                                    // po odświeżeniu: znajdzie ją na liście → ok
  };

  // 2) wypełnij „Wysyłam z Allegro”
  KROK.wza = async (z, s) => {
    if (!await czekajNaFunkcje('openIntegrationSettings')) return 'nie wczytała się lista integracji';
    await czekaj(1500);
    const w = znajdzWza(z, s); if (!w) return 'nie ma integracji Wysyłam z Allegro na liście';
    s.wzaId = w.id;
    const N = nadawca(); if (!N) return 'brak danych nadawcy – uzupełnij 🏢 w panelu (nazwa firmy, adres, telefon, e-mail)';
    const h = hurtownie()[z.hurtownia], k = h.kurier || {};
    const polaN = Object.fromEntries(NADAWCA_POLA.map(([id]) => [id, N[id]]).filter(([, v]) => v != null && v !== ''));   // z nadawcy bierzemy TYLKO pola, które istnieją w formularzu WzA – voivodeship/country to lokalizacja oferty (idzie do integracji Allegro), nie pola WzA
    const pola = Object.assign({}, polaN, { pickup_name: k.osoba || k.firma, pickup_company: k.firma, pickup_street: k.ulica, pickup_zipcode: k.kod, pickup_city: k.miasto, pickup_phone: telefon(k.telefon), pickup_email: k.email }, WZA_LICZBY);
    const otworz = async () => { await zamknijModal(); W.openIntegrationSettings('allegrokurier', w.id); const ok = await czekajNa(() => { const e = document.getElementById('pickup_company'); return e && e.closest('form'); }, 30000); await czekaj(2000); return ok; };
    if (!await otworz()) return 'nie otworzyły się ustawienia integracji';
    const ids = [...Object.keys(pola), ...Object.keys(WZA_WYBORY), ...Object.keys(WZA_CHECK)];
    const forms = [...document.forms], grupy = {};
    for (const id of ids) { const el = document.getElementById(id); if (!el) continue; const i = forms.indexOf(el.closest('form')); (grupy[i] = grupy[i] || []).push(id); }
    const wpisz = tylko => {
      const b = [];
      for (const [id, v] of Object.entries(pola)) { if (!tylko.includes(id)) continue; const el = document.getElementById(id); if (!el) { b.push('brak ' + id); continue; }
        const an = W.AutoNumeric && W.AutoNumeric.getAutoNumericElement && W.AutoNumeric.getAutoNumericElement(el);
        if (an) an.set(v); else el.value = v == null ? '' : v; zmien(el); }
      for (const [id, t] of Object.entries(WZA_WYBORY)) { if (!tylko.includes(id)) continue; const el = document.getElementById(id); if (!el) { b.push('brak ' + id); continue; } const o = opcja(el, t); if (!o) { b.push(id + ': brak opcji ' + t); continue; } ustawSelect(el, o.value); }
      for (const [id, v] of Object.entries(WZA_CHECK)) { if (!tylko.includes(id)) continue; const el = document.getElementById(id); if (el && el.checked !== v) { el.checked = v; zmien(el); } }
      return b;
    };
    let nr = 0;
    for (const [fi, tylko] of Object.entries(grupy)) {
      if (nr++ > 0 && !await otworz()) return 'nie otworzyły się ustawienia (zakładka ' + nr + ')';
      const f = document.forms[+fi]; const pane = f && f.closest('.tab-pane, [role=tabpanel]');
      if (pane && pane.id) { const a = document.querySelector('a[href="#' + pane.id + '"], [data-target="#' + pane.id + '"], [data-bs-target="#' + pane.id + '"]'); if (a) a.click(); await czekaj(700); }
      const b = wpisz(tylko); if (b.length) log('   ⚠ ' + b.join('; '));
      const f2 = document.forms[+fi];
      const zap = f2 && [...f2.querySelectorAll('button, input[type=submit], input[type=button], a.btn')].find(x => /^\s*Zapisz\s*$/i.test(x.textContent || x.value));
      if (!zap) return 'brak przycisku Zapisz w zakładce ' + (pane ? pane.id : fi);
      zap.click(); await czekaj(4000);
    }
    // sprawdzenie
    if (!await otworz()) return 'nie otworzyły się ustawienia do sprawdzenia';
    const zle = [];
    for (const [id, v] of Object.entries(pola)) { const el = document.getElementById(id); const x = el ? el.value : '(brak)'; if (norm(x).replace(/[\s,]/g, '') !== norm(v).replace(/[\s,]/g, '') && parseFloat(String(x).replace(',', '.')) !== parseFloat(v)) zle.push(id + '=„' + x + '”'); }
    for (const [id, t] of Object.entries(WZA_WYBORY)) { const el = document.getElementById(id); const x = el && el.selectedOptions[0] ? el.selectedOptions[0].textContent : '(brak)'; if (!norm(x).startsWith(norm(t))) zle.push(id + '=„' + x.trim() + '”'); }
    await zamknijModal();
    return zle.length ? (s.proby.wza < 2 ? 'ponów' : 'po zapisie nie zgadza się: ' + zle.join('; ')) : 'ok';
  };

  // 3) integracja Allegro konta sklepu
  function sekcje(s, h) {
    return [
      { nazwa: 'Zamówienia', tab: 'account_modal_orders', kotwica: 'order_vat_source', radio: ['orders_get_2'], wybory: {
        order_products_thumbs_source: 'Tak, miniaturki produktów pobierane z katalogu Base.com', order_vat_source: 'Zgodna ze stawką podaną przy produkcie w magazynie',
        forwarding_invoice: 'Tak, przekazuj automatycznie faktury od razu po utworzeniu', invoice_forwarding_options: 'Przekazuj fakturę zawsze' } },
      { nazwa: 'Wystawianie i oferty', tab: 'account_modal_options', kotwica: 'gallery_images_sort', wybory: {
        gallery_images_sort: sortZdjec(s.zdjecie), gallery_images_use: 'Wstaw tylko pierwsze zdjęcie', title_auto_trim: 'Tak',
        handling_time: czasTekst(s.czas || h.czasWysylki), invoice_options: 'Faktura VAT', country_code: (nadawca() || {}).country || 'Polska', voivodeship_code: (nadawca() || {}).voivodeship || 'wielkopolskie', link_theme: 'OFERTY NOWY EAN',
        ...(BEZPIECZENSTWO ? { safety_information_type: 'Dodaj tekst' } : {}) },
        checkiEt: wznawianie() ? { 'Wznawiaj ofertę automatycznie po zakończeniu': true } : {},
        pola: { city: (nadawca() || {}).sender_city || '', postcode: (nadawca() || {}).sender_zipcode || '', ...(MNOZNIK_CENY ? { price_mult: s.mnoznik } : {}), ...(BEZPIECZENSTWO ? { safety_information_extra_text: BEZPIECZENSTWO } : {}) } },
      { nazwa: 'Zwroty', tab: 'account_modal_returns', kotwica: 'download_returns', wybory: { download_returns: 'Pobieraj zwroty' } },
      { nazwa: 'Statusy zamówień', tab: 'account_modal_statuses', kotwica: 'orders_status_link', wybory: Object.assign({ orders_status_link: 'Tak' }, Object.fromEntries(Object.entries(STATUSY).map(([id, t]) => ['orders_status_link_data_' + id, t]))) },
      { nazwa: 'Ceny', tab: 'account_modal_sync_prices', kotwica: 'sync_prices_5', radio: ['sync_prices_5'], wybory: { if_zero: 'Zakończ ofertę', if_lower: 'Zmniejsz cenę w ofercie', if_bigger: 'Zwiększ cenę w ofercie do wysokości ceny w magazynie' }, pola: { end_limit_day: '4000' } },
      { nazwa: 'Stany', tab: 'account_modal_sync_quantity', kotwica: 'sync_quantity_4', radio: ['sync_quantity_4'], wybory: { if_zero: 'Zakończ ofertę', if_lower: 'Zmniejsz ilość dostępną w ofercie do wysokości stanu magazynowego', if_bigger: 'Zwiększ ilość dostępną w ofercie do wysokości stanu magazynowego' }, pola: { end_limit_day: '4000', max_quantity: '999999' } }
    ];
  }
  const sensowne = el => [...el.options].filter(o => o.value !== '' && !/^(brak |nie wybrano|--|wybierz)/i.test(o.textContent.trim()));
  async function czekajNaOpcje(sk, t = 12000) {   // listy warunków/producentów Base dociąga po otwarciu – poczekaj, aż się wypełnią
    const pane = document.getElementById(sk.tab); if (!pane) return;
    const sel = Object.keys(sk.wybory || {}).map(id => pane.querySelector('[id="' + id + '"]')).filter(Boolean);
    await czekajNa(() => sel.every(el => sensowne(el).length), t);
  }
  function polePoEtykiecie(pane, tekst, typ) {
    const et = norm(tekst), sel = typ === 'check' ? 'input[type=checkbox]' : 'input:not([type=hidden]), select, textarea';
    const lab = [...pane.querySelectorAll('label')].find(l => norm(l.textContent).includes(et));
    if (lab) {
      const f = lab.getAttribute('for');
      const el = (f && (pane.querySelector('[id="' + f + '"]') || document.getElementById(f))) || lab.querySelector(sel)
        || (lab.previousElementSibling && lab.previousElementSibling.matches && lab.previousElementSibling.matches(sel) ? lab.previousElementSibling : null)
        || (lab.parentElement && lab.parentElement.querySelector(sel));
      if (el) return el;
    }
    const cel = [...pane.querySelectorAll('span, div, td, p')].filter(e => !e.querySelector(sel)).find(e => norm(e.textContent).trim() === et);
    if (cel) { let p = cel; for (let i = 0; i < 4 && p; i++, p = p.parentElement) { const el = p.querySelector(sel); if (el) return el; } }
    return null;
  }

  function sekcjaWStronie(sk, sprawdz) {
    const pane = document.getElementById(sk.tab); if (!pane) return { bledy: ['brak zakładki ' + sk.tab], zle: [] };
    const q = id => pane.querySelector('[id="' + id + '"]');
    const bledy = [], zle = [];
    for (const id of (sk.radio || [])) { const el = q(id); if (!el) { bledy.push('brak ' + id); continue; } if (sprawdz) { if (!el.checked) zle.push(id); } else if (!el.checked) { el.click(); zmien(el); } }
    for (const [id, w] of Object.entries(sk.wybory || {})) {
      const el = q(id); if (!el) { bledy.push('brak ' + id); continue; }
      const o = opcja(el, w); if (!o) { const jest = sensowne(el).map(x => x.textContent.trim()); bledy.push(id + ': brak opcji „' + w + '”' + (jest.length ? ' (są: ' + jest.slice(0, 4).join(' | ') + (jest.length > 4 ? ' …+' + (jest.length - 4) : '') + ')' : ' (lista pusta)')); continue; }
      if (sprawdz) { if (el.value !== o.value) zle.push(id + '=„' + ((el.selectedOptions[0] || {}).textContent || '') + '”'); } else if (el.value !== o.value) ustawSelect(el, o.value);
    }
    for (const [id, v] of Object.entries(sk.pola || {})) {
      const el = q(id); if (!el) { bledy.push('brak ' + id); continue; }
      if (sprawdz) { const a = norm(el.value).replace(/,/g, '.'), b = norm(v).replace(/,/g, '.'); if (a !== b && parseFloat(a) !== parseFloat(b)) zle.push(id + '=„' + String(el.value).slice(0, 30) + '”'); }
      else { el.value = v; const j = $j(); if (j) j(el).trigger('input').trigger('change').trigger('keyup'); else zmien(el); }
    }
    for (const [tekst, v] of Object.entries(sk.checkiEt || {})) {
      const modal = [...document.querySelectorAll('.modal')].find(m => m.offsetParent) || document;
      const el = polePoEtykiecie(pane, tekst, 'check') || polePoEtykiecie(modal, tekst, 'check');
      if (!el) { if (!sprawdz) bledy.push('nie znalazłem „' + tekst + '”'); continue; }
      // sprawdzenie nieblokujące – tylko ostrzeżenie w logu, nie wywala kroku
      if (sprawdz) { if (el.checked !== v) bledy.push('„' + tekst + '”=' + (el.checked ? 'zaznaczone' : 'odznaczone')); }
      else if (el.checked !== v) { el.click(); if (el.checked !== v) { el.checked = v; } zmien(el); }
    }
    return { bledy, zle };
  }
  KROK.allegro = async (z, s) => {
    if (!nadawca()) return 'brak danych nadawcy – uzupełnij 🏢 w panelu (miasto i kod idą też do lokalizacji oferty)';
    if (!await czekajNaFunkcje('openIntegrationSettings')) return 'nie wczytała się lista integracji';
    await czekaj(1500);
    const a = kontaAllegro().find(k => nn(k.sklep) === nn(s.sklep));
    if (!a) return 'nie ma integracji Allegro konta „' + s.sklep + '” w Base';
    s.allegroId = a.id;
    const h = hurtownie()[z.hurtownia];
    const S = sekcje(s, h);
    const otworz = async () => { await zamknijModal(); W.openIntegrationSettings('allegro', a.id); const ok = await czekajNa(() => document.getElementById('gallery_images_sort'), 30000); await czekaj(2500); return ok; };
    const pokaz = async sk => { const l = document.querySelector('a[href="#' + sk.tab + '"]'); if (l) l.click(); await czekajNa(() => { const p = document.getElementById(sk.tab); return p && p.querySelector('[id="' + sk.kotwica + '"]'); }, 30000); await czekaj(1200); };
    if (!await otworz()) return 'nie otworzyły się ustawienia konta Allegro';
    for (const sk of S) {
      await pokaz(sk);
      const r = sekcjaWStronie(sk, false);
      if (sk.tab === 'account_modal_options') { await czekaj(800); sekcjaWStronie({ ...sk, wybory: {}, radio: [] }, false); }
      if (sk.tab === ST_TAB) { const w0 = await zeroWStanie(document.getElementById(ST_TAB)); log('   0️⃣ zakończ ofertę przy stanie: ' + w0.info); }
      if (r.bledy.length) log('   ⚠ ' + sk.nazwa + ': ' + r.bledy.join('; '));
      await czekaj(500);
      const b = document.getElementById(sk.tab)?.querySelector('.btn_form_save');
      if (!b) { log('   ⚠ brak Zapisz: ' + sk.nazwa); continue; }
      b.click(); await czekaj(3500);
    }
    if (!await otworz()) return 'nie otworzyły się ustawienia do sprawdzenia';
    const zle = [];
    for (const sk of S) {
      await pokaz(sk); zle.push(...sekcjaWStronie(sk, true).zle.map(x => sk.nazwa + ': ' + x));
      if (sk.tab === ST_TAB) { const p0 = document.getElementById(ST_TAB), el0 = poleStanu(p0), v = wartoscPola(el0); if (!zeroOk(v)) zle.push('Stany: zakończ ofertę przy stanie=„' + v + '”' + (el0 ? ' [pole ' + (el0.id || el0.name || '?') + ']' : '') + ' (pola w zakładce: ' + idyPol(p0) + ')'); }
    }
    await zamknijModal();
    if (zle.length) return s.proby.allegro < 2 ? 'ponów' : 'po zapisie nie zgadza się: ' + zle.join('; ');
    log('   ' + zOpis(s.zdjecie) + ', mnożnik ×' + s.mnoznik + ', czas ' + czasTekst(s.czas || h.czasWysylki));
    return 'ok';
  };

  // 3b) cenniki dostaw i warunki: NAJPIERW odśwież z Allegro (cenniki dostaw + warunki, producenci odpowiedzialni), dopiero potem wybieraj w integracji konta
  async function odswiezZAllegro(przycisk, sklep) {
    const b = await czekajNa(() => [...document.querySelectorAll('button')].find(x => x.textContent.includes(przycisk) && widoczny(x)), 30000);
    if (!b) return 'brak przycisku „' + przycisk + '”';
    b.click();
    const szukaj = () => { const l = [...(b.parentElement || document).querySelectorAll('.dropdown-menu a')]; return l.find(a => norm(a.textContent) === norm(sklep)) || l.find(a => nn(a.textContent) === nn(sklep)) || l.find(a => nn(a.textContent).includes(nn(sklep))); };
    const a = await czekajNa(szukaj, 6000);
    if (!a) { document.body.click(); return 'brak konta ' + sklep + ' na liście (' + przycisk + ')'; }
    a.click(); await czekaj(9000);
    return 'ok';
  }
  KROK.warunki = async (z, s) => {
    const war = z.warunki || WARUNKI.map(w => w[0]);
    // ZAWSZE najpierw pobierz z Allegro cenniki dostaw + warunki, potem producentów – inaczej Base nie ma ich na liście i nie da się wybrać
    if (!s.odswC) { log('   cenniki dostaw i warunki z Allegro: ' + await odswiezZAllegro('Odśwież cenniki', s.sklep)); s.odswC = true; return 'dalej'; }
    if (!s.odswP) { log('   producenci odpowiedzialni z Allegro: ' + await odswiezZAllegro('Odśwież producentów', s.sklep)); s.odswP = true; return 'dalej'; }
    if (!await czekajNaFunkcje('openIntegrationSettings')) return 'nie wczytała się lista integracji';
    await czekaj(1500);
    const a = kontaAllegro().find(k => nn(k.sklep) === nn(s.sklep));
    if (!a) return 'nie ma integracji Allegro konta „' + s.sklep + '” w Base';
    const hh = hurtownie()[z.hurtownia] || {}, firma = (hh.kurier || {}).firma || '';
    // nazwa warunków/producenta w Allegro: z 🏭 („Warunki w Allegro”), inaczej nazwa hurtowni; najpierw „NAZWA – Reklamacje/Gwarancja/Zwroty/Producent”, potem samo „NAZWA”, na końcu stare dopasowanie
    const wn = String(hh.warunkiNazwa || z.hurtownia).trim();
    // w Allegro prawie wszystko nazywa się teraz „AH NAZWA …”, a nazwa bywa dłuższa niż hurtownia (LEAN → AH LEANTOYS)
    const ah = n => /^ah\b/i.test(n) ? n : 'AH ' + n;
    const nazwy = [...new Set([wn, ah(wn), z.hurtownia, ah(z.hurtownia)].map(x => String(x).trim()).filter(Boolean))];
    const wz = typ => [...nazwy.map(n => '~' + n + ' – ' + typ), ...nazwy.map(n => '~' + n + ' - ' + typ),
      ...nazwy.map(n => '&' + n + '+' + typ)].join('|') + (hh.warunkiNazwa ? '|~' + wn : '');
    // cennik: najpierw cennik tej hurtowni (AH NAZWA … KURIER), dopiero potem jakikolwiek KURIER/PACZKOMAT
    const cennik = [...(String(hh.cennikWzor || '').trim() ? [String(hh.cennikWzor).trim()] : []),
      ...nazwy.map(n => '&' + n + '+KURIER'), ...nazwy.map(n => '&' + n + '+PACZKOMAT'),
      '$KURIER', '$PACZKOMAT', '~KURIER', '~PACZKOMAT',
      ...nazwy.map(n => '#' + n)].join('|');   // na końcu: dowolny cennik tej hurtowni, ten z największym „max<n>”
    const sk = { nazwa: 'Warunki', tab: 'account_modal_options', kotwica: 'gallery_images_sort', wybory: {
      link_delivery_schema: cennik, implied_warranties_id: wz('Reklamacje') + '|*' + firma, warranties_id: wz('Gwarancja') + '|*', return_policies_id: wz('Zwroty') + '|*', link_responsible_producer: wz('Producent') + '|*' + firma } };
    for (const [w, , pole] of WARUNKI) if (!war.includes(w)) delete sk.wybory[pole];
    log('   warunki: ' + war.join(', '));
    const otworz = async () => { await zamknijModal(); W.openIntegrationSettings('allegro', a.id); const ok = await czekajNa(() => document.getElementById('gallery_images_sort'), 30000); await czekaj(2500); return ok; };
    const pokaz = async () => { const l = document.querySelector('a[href="#' + sk.tab + '"]'); if (l) l.click(); await czekajNa(() => document.getElementById(sk.tab)?.querySelector('[id="' + sk.kotwica + '"]'), 30000); await czekaj(1200); };
    if (!await otworz()) return 'nie otworzyły się ustawienia konta Allegro';
    await pokaz(); await czekajNaOpcje(sk);
    const r = sekcjaWStronie(sk, false);
    if (r.bledy.length) log('   ⚠ ' + r.bledy.join('; '));
    const b = document.getElementById(sk.tab)?.querySelector('.btn_form_save'); if (!b) return 'brak Zapisz';
    b.click(); await czekaj(3500);
    if (!await otworz()) return 'nie otworzyły się ustawienia do sprawdzenia';
    await pokaz();
    const zle = sekcjaWStronie(sk, true).zle; await zamknijModal();
    const brak = r.bledy.filter(x => /brak opcji/.test(x));
    if (brak.length && s.proby.warunki < 2) {           // czegoś nie ma na liście → jeszcze raz pobierz z Allegro i spróbuj ponownie
      s.odswC = false; s.odswP = false;
      log('   ↻ brakuje opcji – odświeżam z Allegro i próbuję jeszcze raz: ' + brak.join('; '));
      return 'ponów';
    }
    if (zle.length) return s.proby.warunki < 2 ? 'ponów' : 'po zapisie nie zgadza się: ' + zle.join('; ');
    return brak.length ? 'nie ma w Base (po odświeżeniu z Allegro): ' + brak.join('; ') + ' – sprawdź, czy to konto ma te warunki/producenta w Allegro' : 'ok';
  };

  // 4) katalog
  const wierszeKat = () => [...document.querySelectorAll('[id^="row-options-"]')].map(b => ({ id: b.id.replace('row-options-', ''), tr: b.closest('tr') })).filter(w => w.tr);
  const znajdzKat = nazwa => wierszeKat().find(w => [...w.tr.cells].some(td => norm(td.innerText) === norm(nazwa)));
  const nazwaKat = w => [...w.tr.cells].map(td => td.innerText.trim())
    .filter(t => t && !/^\d+$/.test(t)).sort((a, b) => b.length - a.length)[0] || '?';
  KROK.katalog = async (z, s) => {
    const nazwa = nazwaWza(z.hurtownia, s), h = hurtownie()[z.hurtownia];
    await czekajNa(() => wierszeKat().length && typeof W.addNewInventory === 'function', 30000);
    const pager = document.getElementById('table_inventory_inventories_pager_rows_per_page');
    if (pager && pager.value !== '100000') { const przed = wierszeKat().length; ustawSelect(pager, '100000'); await czekajNa(() => wierszeKat().length > przed, 15000); await czekaj(1500); }
    const jest = znajdzKat(nazwa);
    if (jest) { s.katId = jest.id; return 'ok'; }
    // ten sam sklep tej hurtowni pod innym nr PRZE → bierz istniejący, nie dubluj
    // ten sam sklep tej hurtowni pod innym nr PRZE – tylko gdy nazwa zawiera {SKLEP} (inaczej nie ma po czym poznać)
    const reNr = new RegExp('prze-?\\s*' + s.nr + '(?!\\d)', 'i');
    const podobny = wierszeKat().find(w => [...w.tr.cells].some(td => { const t = norm(td.innerText); return t.startsWith(norm(z.hurtownia)) && reNr.test(t) && nn(t).includes(nn(marka())); }));
    if (podobny) { s.katId = podobny.id; log('   katalog pod inną nazwą: „' + nazwaKat(podobny) + '” – biorę go, nie zakładam drugiego'); return 'ok'; }
    if (z.tylkoZnajdzKatalog) log('   nie ma katalogu „' + nazwa + '” – zakładam');
    if (s.proby.katalog > 1) return 'po zapisie nie widzę katalogu „' + nazwa + '”';
    W.addNewInventory();
    const m = await czekajNa(() => { const x = document.getElementById('modal_inventory_inventory'); return widoczny(x) && x.querySelector('#name') ? x : null; }, 30000);
    if (!m) return 'nie otworzyło się okno „Dodaj katalog”';
    await czekaj(1200);
    m.querySelector('#name').value = nazwa; zmien(m.querySelector('#name'));
    const d = m.querySelector('#description'); if (d) { d.value = nazwa; zmien(d); }
    const mag = m.querySelector('#available_warehouses'); const o = mag && opcja(mag, h.magazyn);
    if (!o) return 'nie ma magazynu „' + h.magazyn + '” na liście (popraw w 🏭)';
    const j = $j(); j(mag).val([o.value]).trigger('change'); await czekaj(1200);
    const def = m.querySelector('#default_warehouse'); if (def) { const od = opcja(def, h.magazyn); if (od) ustawSelect(def, od.value); }
    const rez = m.querySelector('#reservations'); if (rez) { const or = opcja(rez, 'Nie'); if (or) ustawSelect(rez, or.value); }
    await czekaj(600);
    j('#modal_inventory_inventory form').submit();
    await czekajNa(() => !widoczny(document.getElementById('modal_inventory_inventory')), 30000);
    await czekaj(2500);
    return 'ponów';                                     // po odświeżeniu: znajdzie katalog → ok (i zapamięta jego ID)
  };

  // 5) import z hurtowni do katalogu (Base robi jeden import naraz – czekamy na wolne miejsce)
  KROK.import = async (z, s) => {
    const nazwa = nazwaWza(z.hurtownia, s), h = hurtownie()[z.hurtownia];
    await czekajNa(() => typeof W.addEditImport === 'function', 30000); await czekaj(3000);
    if (s.importStart) {                                   // już uruchomiony – czekaj, aż się skończy (sprawdza co 2 min)
      const minelo = Date.now() - s.importStart;
      const trwa = trwaImport();
      if ((trwa || minelo < 300000) && minelo < 8 * 3600000) { await odczekaj('import ' + s.sklep + (trwa ? ' trwa (' + trwa + ')' : ' uruchomiony – Base dopiero zaczyna')); return 'czekaj'; }
      const wynik = wynikImportu(nazwa);
      log('   📦 import ' + s.sklep + ' zakończony' + (wynik ? ': ' + wynik : '') + ' · trwał ok. ' + Math.round(minelo / 60000) + ' min');
      if (wynik && /^0 - Produkty dodane/.test(wynik) && /0 - Produkty zaktualizowane/.test(wynik)) return 'import skończył się z 0 produktów – zmień „Typ importu” w 🏭';
      return 'ok';
    }
    const trwa = trwaImport();
    if (trwa) { await odczekaj('trwa inny import (' + trwa + ')'); return 'czekaj'; }
    W.addEditImport(false, 0, h.import === 'baseconnect' ? 'blconnect' : 'warehouse', 'manual');
    const st = await czekajNa(() => { const e = document.getElementById('import_external_storage_storage'); return widoczny(e) ? e : null; }, 30000);
    if (!st) return 'nie otworzyło się okno importu';
    await czekaj(1200);
    const zr = h.zrodlo || h.magazyn;
    const oz = opcja(st, zr) || opcja(st, 'Hurtownia ' + zr) || [...st.options].find(o => nn(o.textContent).includes(nn(zr)));
    if (!oz) return 'w imporcie nie ma źródła „' + zr + '” (popraw w 🏭)';
    ustawSelect(st, oz.value);
    const typ = await czekajNa(() => { const e = document.getElementById('import_external_storage_type'); return e && widoczny(e) && e.options.length > 1 ? e : null; }, 30000);
    if (!typ) return 'brak typu importu';
    await czekaj(800);
    const TYPY = { nowe: 'Tylko pobierz nowe produkty', nowe_i_aktualizuj: 'Pobierz nowe produkty i zaktualizuj istniejące', powiaz_i_nowe: 'Produkty już częściowo istnieją' };
    const tt = TYPY[h.typImportu] || TYPY.nowe;
    const ot = opcja(typ, tt) || [...typ.options].find(o => norm(o.textContent).includes(norm(tt))); if (!ot) return 'brak typu „' + tt + '”'; ustawSelect(typ, ot.value);
    await czekaj(800);
    const kat = await czekajNa(() => { const e = document.getElementById('import_external_storage_inventory_id'); return e && e.options.length > 1 ? e : null; }, 30000);
    const ok = kat && opcja(kat, nazwa); if (!ok) return 'w imporcie nie ma katalogu „' + nazwa + '”';
    ustawSelect(kat, ok.value); await czekaj(500);
    for (const [id, t] of [['import_external_storage_price_synchro_option', 'Pobieraj ceny cyklicznie'], ['import_external_storage_quantity_option', 'Pobieraj stany cyklicznie']]) { const e = document.getElementById(id); const o = e && opcja(e, t); if (o) ustawSelect(e, o.value); }
    await czekaj(800);
    const b = [...document.querySelectorAll('.btn_import_start')].find(widoczny);
    if (!b && typeof W.inventoryImportStart !== 'function') return 'brak przycisku Uruchom import';
    { const z2 = zad(); const s2 = wpisS(z2, s); s2.importStart = Date.now(); zapiszZad(z2); }   // zapis PRZED startem – po przeładowaniu nie odpali drugi raz
    log('   typ importu: ' + ot.textContent.trim());
    if (b) b.click(); else W.inventoryImportStart();
    await czekaj(5000);
    log('   import uruchomiony – sprawdzam co 5 min, aż się skończy');
    return 'czekaj';
  };
  // wiersze listy importów: status = komórka z „Zakończony / Oczekujący / W trakcie…”
  const STATUSY_IMP = /Zakończ|Błąd|Anulow|Przerw|Niepowodz|Oczekuj|W trakcie|W toku|Trwa|W kolejce|Przetwarz|Uruchom|Pobieran|Zlecon/i;
  function wierszeImportow() {
    return [...document.querySelectorAll('table tbody tr')].slice(0, 10).map(tr => {
      const kom = [...tr.children].find(td => STATUSY_IMP.test(td.textContent.trim()) && td.textContent.trim().length < 40);
      return kom ? { status: kom.textContent.trim(), tekst: tr.textContent.replace(/\s+/g, ' ').trim() } : null;
    }).filter(Boolean);
  }
  function trwaImport() {
    const r = wierszeImportow().filter(x => !/Zakończ|Błąd|Anulow|Przerw|Niepowodz/i.test(x.status));
    return r.length ? r[0].status + ': ' + r[0].tekst.slice(0, 60) : '';
  }
  function wynikImportu(nazwa) {
    const w = wierszeImportow().find(x => norm(x.tekst).includes(norm(nazwa)));
    const m = w && w.tekst.match(/\d+\s*-\s*Produkty dodane.*?\d+\s*-\s*Produkty zaktualizowane/i);
    return m ? m[0].replace(/\s+/g, ' ') : (w ? w.status : '');
  }
  // czekanie 5 min z odliczaniem w panelu (bez odświeżania strony co chwilę)
  async function odczekaj(opis) {
    const do_ = Date.now() + 300000;
    log('   ⏳ ' + opis + ' – sprawdzę o ' + new Date(do_).toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' }));
    while (Date.now() < do_) {
      const z = zad(); if (!z || z.pauza) return;
      const el = panel.querySelector('div:nth-child(2)'); if (el) el.textContent = '⏳ ' + opis + ' · sprawdzę za ' + Math.ceil((do_ - Date.now()) / 60000) + ' min';
      await czekaj(15000);
    }
  }

  // 6) waga z mnożnikiem w Parametrach Allegro katalogu
  KROK.waga = async (z, s) => {
    if (!s.katId) return 'brak ID katalogu';
    await czekajNa(() => [...document.querySelectorAll('button')].some(b => /Dodaj parametr/.test(b.textContent) && widoczny(b)), 60000);
    await czekaj(2000);
    const stan = () => { const r = [...document.querySelectorAll('tr.paramMappingRow')].find(r => (r.querySelector('td[id^="cellServiceParam_"]')?.textContent || '').trim() === PARAM_WAGA); if (!r) return null; const id = r.id.replace('row_', ''); return { typ: document.getElementById('initialValueActionType_' + id)?.value, m: document.getElementById('initialMultiplierValue_' + id)?.value }; };
    const liczba = v => parseFloat(String(v == null ? '' : v).replace(',', '.'));
    const jest = stan();
    if (jest) log('   mapowanie wagi w katalogu ' + s.katId + ': reguła ' + jest.typ + ', mnożnik w Base ×' + jest.m + ' (ma być ×' + s.mnoznik + ')');
    if (jest && jest.typ === '4' && Math.abs(liczba(jest.m) - liczba(s.mnoznik)) < 0.001) return 'ok';
    if (jest) return 'jest już inna reguła wagi (×' + jest.m + ', ma być ×' + s.mnoznik + ') – popraw ręcznie';
    if (s.proby.waga > 2) return 'nie zapisało się';
    [...document.querySelectorAll('button')].find(b => /Dodaj parametr/.test(b.textContent) && widoczny(b)).click();
    const e = await czekajNa(() => document.getElementById('row_-1'), 8000); if (!e) return 'brak edytora';
    e.querySelector('.select2-selection').dispatchEvent(new MouseEvent('mousedown', { bubbles: true })); await czekaj(800);
    const sz = document.querySelector('.select2-container--open .select2-search__field'); if (!sz) return 'brak wyszukiwarki parametru';
    sz.value = 'Waga produktu'; sz.dispatchEvent(new Event('input', { bubbles: true })); sz.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true }));
    const o = await czekajNa(() => [...document.querySelectorAll('.select2-results__option')].find(o => o.textContent.trim() === PARAM_WAGA), 8000);
    if (!o) return 'brak parametru „' + PARAM_WAGA + '”';
    for (const ev of ['mouseover', 'mousedown', 'mouseup']) o.dispatchEvent(new MouseEvent(ev, { bubbles: true })); o.click(); await czekaj(1500);
    const t = document.getElementById('editorActionType'); if (!t || ![...t.options].some(x => x.value === '4')) return 'brak reguły „Wstaw wagę”';
    ustawSelect(t, '4'); await czekaj(1500);
    const wh = document.getElementById('editorActionWhen'); if (wh) ustawSelect(wh, '0');
    document.getElementById('addNewValueMultiplierRow')?.click(); await czekaj(1000);
    const m = e.querySelector('input.editorMultiplierValue'); if (!m) return 'brak pola mnożnika';
    m.value = s.mnoznik; const j = $j(); j(m).trigger('input').trigger('change').trigger('keyup'); await czekaj(500);
    document.getElementById('btnSaveEdition').click(); await czekaj(4000);
    return 'ponów';                                         // po odświeżeniu sprawdzi, czy jest „Wstaw wagę ×mnożnik”
  };

  // FINALNE 1) integracja Allegro: szablon UNIWERSALNY, wszystkie zdjęcia z magazynu, kolejność zgodna z magazynem
  KROK.finalAllegro = async (z, s) => {
    if (!await czekajNaFunkcje('openIntegrationSettings')) return 'nie wczytała się lista integracji';
    await czekaj(1500);
    const a = kontaAllegro().find(k => nn(k.sklep) === nn(s.sklep));
    if (!a) return 'nie ma integracji Allegro konta „' + s.sklep + '” w Base';
    const sk = { nazwa: 'Finalne', tab: 'account_modal_options', kotwica: 'gallery_images_sort', wybory: {
      gallery_images_sort: 'Kolejność zdjęć zgodna z magazynem', gallery_images_use: 'Wstaw wszystkie dostępne zdjęcia z magazynu', link_theme: 'UNIWERSALNY-PO-PRZEROBIENIU-TYT|~UNIWERSALNY' } };
    const otworz = async () => { await zamknijModal(); W.openIntegrationSettings('allegro', a.id); const ok = await czekajNa(() => document.getElementById('gallery_images_sort'), 30000); await czekaj(2500); return ok; };
    const pokaz = async () => { const l = document.querySelector('a[href="#' + sk.tab + '"]'); if (l) l.click(); await czekajNa(() => document.getElementById(sk.tab)?.querySelector('[id="' + sk.kotwica + '"]'), 30000); await czekaj(1200); };
    if (!await otworz()) return 'nie otworzyły się ustawienia konta Allegro';
    await pokaz();
    const r = sekcjaWStronie(sk, false);
    if (r.bledy.length) return r.bledy.join('; ');
    const szab = document.getElementById('link_theme'); if (szab) log('   szablon: ' + ((szab.selectedOptions[0] || {}).textContent || '').trim());
    const b = document.getElementById(sk.tab)?.querySelector('.btn_form_save'); if (!b) return 'brak Zapisz';
    b.click(); await czekaj(3500);
    if (!await otworz()) return 'nie otworzyły się ustawienia do sprawdzenia';
    await pokaz();
    const zle = sekcjaWStronie(sk, true).zle; await zamknijModal();
    return zle.length ? (s.proby.finalAllegro < 2 ? 'ponów' : 'po zapisie nie zgadza się: ' + zle.join('; ')) : 'ok';
  };

  // FINALNE 2) parametry Allegro katalogu: mapowanie EAN = SKU (reguła „Wstaw SKU”)
  const toEAN = t => /^(EAN|GTIN)(\s*\((GTIN|EAN)\))?$/i.test(String(t || '').trim());
  KROK.finalEan = async (z, s) => {
    if (!s.katId) return 'brak ID katalogu';
    await czekajNa(() => [...document.querySelectorAll('button')].some(b => /Dodaj parametr/.test(b.textContent) && widoczny(b)), 60000);
    await czekaj(2000);
    const r = [...document.querySelectorAll('tr.paramMappingRow')].find(r => toEAN(r.querySelector('td[id^="cellServiceParam_"]')?.textContent));
    if (r) { const id = r.id.replace('row_', ''); const typ = document.getElementById('initialValueActionType_' + id)?.value; return typ === '5' ? 'ok' : 'jest już inne mapowanie EAN (reguła ' + typ + ') – popraw ręcznie'; }
    if (s.proby.finalEan > 2) return 'nie zapisało się';
    [...document.querySelectorAll('button')].find(b => /Dodaj parametr/.test(b.textContent) && widoczny(b)).click();
    const e = await czekajNa(() => document.getElementById('row_-1'), 8000); if (!e) return 'brak edytora';
    e.querySelector('.select2-selection').dispatchEvent(new MouseEvent('mousedown', { bubbles: true })); await czekaj(800);
    const sz = document.querySelector('.select2-container--open .select2-search__field'); if (!sz) return 'brak wyszukiwarki parametru';
    sz.value = 'EAN'; sz.dispatchEvent(new Event('input', { bubbles: true })); sz.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true }));
    const o = await czekajNa(() => [...document.querySelectorAll('.select2-results__option')].find(o => toEAN(o.textContent)), 8000);
    if (!o) return 'brak parametru EAN na liście';
    for (const ev of ['mouseover', 'mousedown', 'mouseup']) o.dispatchEvent(new MouseEvent(ev, { bubbles: true })); o.click(); await czekaj(1500);
    const t = document.getElementById('editorActionType'); if (!t || ![...t.options].some(x => x.value === '5')) return 'brak reguły „Wstaw SKU”';
    ustawSelect(t, '5'); await czekaj(1200);
    const wh = document.getElementById('editorActionWhen'); if (wh) ustawSelect(wh, '0');
    await czekaj(600);
    document.getElementById('btnSaveEdition').click(); await czekaj(4000);
    return 'ponów';                                         // po odświeżeniu sprawdzi, czy jest EAN = Wstaw SKU
  };

  // =====================================================================
  // 👤 ZMIANA OSOBY KONTAKTOWEJ we wszystkich „Wysyłam z Allegro”: Marcel Teschner → TENEMONT SP. Z O.O.
  // =====================================================================
  const OSOBA_Z = 'Marcel Teschner';
  const osobaNa = () => (nadawca() || {}).sender_person || '';
  function wszystkieWza() {
    const m = new Map();
    for (const del of document.querySelectorAll('[onclick*="allegrokurier"]')) {
      const oc = del.getAttribute('onclick') || '';
      if (!/disableIntegration\(\s*["']allegrokurier["']/.test(oc)) continue;
      const id = (oc.match(/allegrokurier["']\s*,\s*["']?(\d+)/) || [])[1];
      const tr = del.closest('tr'); if (!id || !tr || m.has(id)) continue;
      const txt = tr.textContent.replace(/\s+/g, ' ').trim();
      m.set(id, { id, nazwa: (txt.match(new RegExp('\\S.*?PRZE-?\\s*\\d+\\s*\\S*', 'i')) || [txt])[0].slice(0, 90) });
    }
    return [...m.values()];
  }
  async function startZmianaOsoby(lista) {
    if (zad()) return alert('Najpierw niech skończy zadanie Nowe sklepy (albo je zatrzymaj).');
    if (czytaj(L_OS, null)) return alert('Zmiana osoby już trwa – zobacz panel.');
    if (!naStronie('/list_integrations.php')) { localStorage.setItem('sndOsobaStart', '1'); log('👤 przechodzę na listę integracji…'); idz('/list_integrations.php'); return; }
    if (!await czekajNaFunkcje('openIntegrationSettings')) return alert('Nie wczytała się lista integracji');
    await czekaj(1000);
    lista = lista || wszystkieWza();
    if (!lista.length) return alert('Nie widzę żadnej integracji „Wysyłam z Allegro” na liście');
    if (!confirm('Zmienić osobę kontaktową nadawcy w integracjach „Wysyłam z Allegro”: ' + lista.length + '\n\n„' + OSOBA_Z + '” → „' + osobaNa() + '”\n\nZmienia TYLKO tam, gdzie jest „' + OSOBA_Z + '”. Inne (np. PRIMKS) zostawia i pokaże w podsumowaniu.\nStrony nie przełączaj w trakcie.')) return;
    pisz(L_OS, { lista, i: 0, wyniki: [], start: Date.now() });
    log('👤 START zmiany osoby kontaktowej: ' + lista.length + ' integracji');
    rysujPanel(); zmianaOsoby();
  }
  let osPracuje = false;
  async function zmianaOsoby() {
    if (osPracuje) return; osPracuje = true; bezOkienek();
    try {
      if (!await czekajNaFunkcje('openIntegrationSettings')) { log('👤 nie wczytała się lista integracji – odśwież stronę'); return; }
      await czekaj(1500);
      for (;;) {
        const j = czytaj(L_OS, null); if (!j) return;
        if (j.stop || j.i >= j.lista.length) break;
        const it = j.lista[j.i];
        let wyn;
        try { wyn = await zmienOsobeJednej(it); } catch (e) { wyn = { stan: 'blad', info: 'błąd: ' + (e && e.message || e) }; }
        const j2 = czytaj(L_OS, null); if (!j2) return;
        j2.wyniki.push({ ...it, ...wyn }); j2.i++; pisz(L_OS, j2);
        log('👤 ' + (wyn.stan === 'zmienione' ? '✔' : wyn.stan === 'blad' ? '❌' : '·') + ' ' + it.nazwa.slice(0, 50) + ' – ' + (wyn.info || wyn.stan));
      }
      const j = czytaj(L_OS, null); if (!j) return;
      await zamknijModal();
      pisz(L_OS_W, { ...j, koniec: Date.now() }); localStorage.removeItem(L_OS);
      const ile = st => j.wyniki.filter(w => w.stan === st).length;
      log('👤 KONIEC: zmienione ' + ile('zmienione') + ', już było ' + ile('juz') + ', inna osoba ' + ile('inna') + ', błędy ' + ile('blad') + (j.stop ? ' (zatrzymane)' : ''));
      powiadom('Osoba kontaktowa WzA – koniec', 'zmienione ' + ile('zmienione') + ', błędy ' + ile('blad'), ile('blad') ? 4 : 3);
      rysujPanel(); oknoOsobaWynik();
    } finally { osPracuje = false; }
  }
  // okno ustawień „Wysyłam z Allegro” (ma dane odbioru pickup_* i nadawcy sender_*) – nie zwykła integracja Allegro
  const oknoWza = () => [...document.querySelectorAll('.modal')].find(m => widoczny(m) && m.querySelector('[id="pickup_company"]') && m.querySelector('[id="sender_person"]') && !widoczny(m.querySelector('[id="gallery_images_sort"]')));
  async function zmienOsobeJednej(it) {
    const otworz = async () => {
      await zamknijModal(); await czekaj(500);
      W.openIntegrationSettings('allegrokurier', it.id);
      const m = await czekajNa(oknoWza, 30000); await czekaj(1500);
      return m && m.querySelector('[id="sender_person"]');
    };
    let el = await otworz();
    if (!el) { await zamknijModal(); return { stan: 'blad', info: 'nie otworzyło się okno Wysyłam z Allegro (z polem osoby kontaktowej)' }; }
    const bylo = el.value.trim();
    if (norm(bylo) === norm(osobaNa())) { await zamknijModal(); return { stan: 'juz', info: 'już było ' + osobaNa() }; }
    if (norm(bylo) !== norm(OSOBA_Z)) { await zamknijModal(); return { stan: 'inna', info: 'inna osoba: „' + bylo + '” – nie ruszam' }; }
    const pane = el.closest('.tab-pane, [role=tabpanel]');
    if (pane && pane.id && !widoczny(el)) { const a = oknoWza().querySelector('a[href="#' + pane.id + '"], [data-target="#' + pane.id + '"], [data-bs-target="#' + pane.id + '"]'); if (a) a.click(); await czekaj(700); }
    el.value = osobaNa(); zmien(el);
    const f = el.closest('form');
    const zap = f && [...f.querySelectorAll('button, input[type=submit], input[type=button], a.btn')].find(x => /^\s*Zapisz\s*$/i.test(x.textContent || x.value));
    if (!zap) { await zamknijModal(); return { stan: 'blad', info: 'brak przycisku Zapisz' }; }
    zap.click(); await czekaj(4000);
    el = await otworz();
    const teraz = el ? el.value.trim() : '(brak)';
    await zamknijModal();
    return norm(teraz) === norm(osobaNa()) ? { stan: 'zmienione', info: OSOBA_Z + ' → ' + osobaNa() } : { stan: 'blad', info: 'po zapisie jest „' + teraz + '”' };
  }
  function oknoOsobaWynik() {
    const j = czytaj(L_OS_W, null); if (!j) return alert('Brak wyniku');
    document.querySelectorAll('.snd-os-okno').forEach(x => x.remove());
    const kol = { zmienione: ['✅', 'zmienione', '#7ee2a8'], juz: ['✔', 'już było', '#90caf9'], inna: ['➖', 'inna osoba – nie ruszone', '#ffb74d'], blad: ['❌', 'błąd', '#ff8a87'] };
    const ile = st => j.wyniki.filter(w => w.stan === st).length;
    const reszta = j.lista.length - j.wyniki.length;
    const o = nakladka(`<div style="font-size:17px;font-weight:bold;margin-bottom:6px">👤 Osoba kontaktowa „Wysyłam z Allegro” – podsumowanie${j.stop ? ' <span style="color:#ffb74d">(zatrzymane)</span>' : ''}</div>
      <div style="margin-bottom:10px">${Object.entries(kol).map(([k, [i, t, c]]) => '<span style="color:' + c + ';margin-right:14px">' + i + ' ' + t + ': <b>' + ile(k) + '</b></span>').join('')}${reszta ? '<span style="opacity:.7">· nie sprawdzone: ' + reszta + '</span>' : ''}</div>
      <div style="max-height:55vh;overflow:auto;background:#0f1720;border-radius:6px;padding:8px;font:12px/1.6 ui-monospace,Menlo,monospace">
        ${j.wyniki.slice().sort((a, b) => ['blad', 'inna', 'zmienione', 'juz'].indexOf(a.stan) - ['blad', 'inna', 'zmienione', 'juz'].indexOf(b.stan)).map(w => '<div>' + kol[w.stan][0] + ' ' + esc(w.nazwa) + ' <span style="color:' + kol[w.stan][2] + '">– ' + esc(w.info || '') + '</span></div>').join('')}</div>
      <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px">
        ${ile('blad') || reszta ? `<button id="os-powt" style="${przycisk('#6a1b9a')}">🔁 Powtórz błędy${reszta ? ' + nie sprawdzone' : ''}</button>` : ''}
        <button id="os-zamknij" style="${przycisk('#555')}">Zamknij</button></div>`);
    o.classList.add('snd-os-okno');
    o.querySelector('#os-zamknij').onclick = () => o.remove();
    const pw = o.querySelector('#os-powt'); if (pw) pw.onclick = () => { const zrob = new Set(j.wyniki.map(w => w.id)); o.remove(); startZmianaOsoby([...j.wyniki.filter(w => w.stan === 'blad').map(({ id, nazwa }) => ({ id, nazwa })), ...j.lista.filter(x => !zrob.has(x.id))]); };
  }

  // =====================================================================
  // ⏱ POBIERANIE ZAMÓWIEŃ CO 1 MINUTĘ we wszystkich integracjach Allegro (nic więcej nie zmienia)
  // =====================================================================
  const PB_RADIO = 'orders_get_2', PB_TAB = 'account_modal_orders';
  async function startPobieranie(lista) {
    if (zad()) return alert('Najpierw niech skończy zadanie Nowe sklepy (albo je zatrzymaj).');
    if (czytaj(L_OS, null)) return alert('Trwa zmiana osoby kontaktowej – poczekaj, aż skończy.');
    const stare = czytaj(L_PB, null);
    if (stare) {
      if (pbPracuje) return alert('Ustawianie pobierania właśnie leci w tej karcie – zobacz panel.');
      const ile = Math.min(stare.i, stare.lista.length) + '/' + stare.lista.length;
      if (confirm('Jest niedokończone ustawianie pobierania (' + ile + ') – pewnie przerwane (inne konto Base, zamknięta karta).\n\nOK = dokończ od ' + ile + '\nAnuluj = wyczyść i zacznij od nowa')) {
        log('⏱ wznawiam niedokończone: ' + ile); rysujPanel(); return pobieranieBieg();
      }
      localStorage.removeItem(L_PB); localStorage.removeItem('sndPobierStart'); log('⏱ wyczyszczone niedokończone zadanie'); rysujPanel();
    }
    if (!naStronie('/list_integrations.php')) { localStorage.setItem('sndPobierStart', '1'); log('⏱ przechodzę na listę integracji…'); idz('/list_integrations.php'); return; }
    if (!await czekajNaFunkcje('openIntegrationSettings')) return alert('Nie wczytała się lista integracji');
    await czekaj(1000);
    lista = lista || kontaAllegro();
    if (!lista.length) return alert('Nie widzę żadnej integracji Allegro na liście');
    if (!confirm('Ustawić „Pobieranie zamówień = Tak, pobieraj co 1 minutę” w integracjach Allegro: ' + lista.length + '\n\n' + lista.map(x => x.sklep).join(', ').slice(0, 400) + '\n\nNic innego w ustawieniach nie rusza. Strony nie przełączaj w trakcie.')) return;
    pisz(L_PB, { lista, i: 0, wyniki: [], start: Date.now(), host: location.host });
    log('⏱ START pobierania co 1 min: ' + lista.length + ' integracji Allegro');
    rysujPanel(); pobieranieBieg();
  }
  let pbPracuje = false;
  async function pobieranieBieg() {
    if (pbPracuje) return; pbPracuje = true; bezOkienek();
    try {
      if (!await czekajNaFunkcje('openIntegrationSettings')) { log('⏱ nie wczytała się lista integracji – odśwież stronę'); return; }
      await czekaj(1500);
      for (;;) {
        const j = czytaj(L_PB, null); if (!j) return;
        if (j.stop || j.i >= j.lista.length) break;
        const it = j.lista[j.i];
        let wyn;
        try { wyn = await ustawPobieranieJednej(it); } catch (e) { wyn = { stan: 'blad', info: 'błąd: ' + (e && e.message || e) }; }
        const j2 = czytaj(L_PB, null); if (!j2) return;
        j2.wyniki.push({ ...it, ...wyn }); j2.i++; pisz(L_PB, j2);
        log('⏱ ' + (wyn.stan === 'zmienione' ? '✔' : wyn.stan === 'blad' ? '❌' : '·') + ' ' + it.sklep + ' – ' + (wyn.info || wyn.stan));
        rysujPanel();
      }
      const j = czytaj(L_PB, null); if (!j) return;
      await zamknijModal();
      pisz(L_PB_W, { ...j, koniec: Date.now() }); localStorage.removeItem(L_PB);
      const ile = st => j.wyniki.filter(w => w.stan === st).length;
      log('⏱ KONIEC: ustawione ' + ile('zmienione') + ', już było ' + ile('juz') + ', błędy ' + ile('blad') + (j.stop ? ' (zatrzymane)' : ''));
      powiadom('Pobieranie co 1 min – koniec', 'ustawione ' + ile('zmienione') + ', błędy ' + ile('blad'), ile('blad') ? 4 : 3);
      rysujPanel(); oknoPobieranieWynik();
    } finally { pbPracuje = false; }
  }
  async function ustawPobieranieJednej(it) {
    const otworz = async () => {
      await zamknijModal(); await czekaj(500);
      W.openIntegrationSettings('allegro', it.id);
      if (!await czekajNa(() => document.getElementById('gallery_images_sort'), 30000)) return null;
      await czekaj(2000);
      const l = document.querySelector('a[href="#' + PB_TAB + '"]'); if (l) l.click();
      const pane = await czekajNa(() => { const p = document.getElementById(PB_TAB); return p && p.querySelector('[id="' + PB_RADIO + '"]') ? p : null; }, 30000);
      await czekaj(1000);
      return pane;
    };
    let pane = await otworz();
    if (!pane) { await zamknijModal(); return { stan: 'blad', info: 'nie otworzyła się zakładka Zamówienia' }; }
    let el = pane.querySelector('[id="' + PB_RADIO + '"]');
    if (el.checked) { await zamknijModal(); return { stan: 'juz', info: 'już było co 1 minutę' }; }
    el.click(); zmien(el);
    await czekaj(500);
    const zap = pane.querySelector('.btn_form_save');
    if (!zap) { await zamknijModal(); return { stan: 'blad', info: 'brak przycisku Zapisz' }; }
    zap.click(); await czekaj(4000);
    pane = await otworz();
    el = pane && pane.querySelector('[id="' + PB_RADIO + '"]');
    const ok = !!(el && el.checked);
    await zamknijModal();
    return ok ? { stan: 'zmienione', info: 'ustawione: co 1 minutę' } : { stan: 'blad', info: 'po zapisie dalej nie jest zaznaczone' };
  }
  function oknoPobieranieWynik() {
    const j = czytaj(L_PB_W, null); if (!j) return alert('Brak wyniku');
    document.querySelectorAll('.snd-pb-okno').forEach(x => x.remove());
    const kol = { zmienione: ['✅', 'ustawione', '#7ee2a8'], juz: ['✔', 'już było', '#90caf9'], blad: ['❌', 'błąd', '#ff8a87'] };
    const ile = st => j.wyniki.filter(w => w.stan === st).length;
    const reszta = j.lista.length - j.wyniki.length;
    const o = nakladka(`<div style="font-size:17px;font-weight:bold;margin-bottom:6px">⏱ Pobieranie zamówień co 1 minutę – podsumowanie${j.stop ? ' <span style="color:#ffb74d">(zatrzymane)</span>' : ''}</div>
      <div style="margin-bottom:10px">${Object.entries(kol).map(([k, [i, t, c]]) => '<span style="color:' + c + ';margin-right:14px">' + i + ' ' + t + ': <b>' + ile(k) + '</b></span>').join('')}${reszta ? '<span style="opacity:.7">· nie sprawdzone: ' + reszta + '</span>' : ''}</div>
      <div style="max-height:55vh;overflow:auto;background:#0f1720;border-radius:6px;padding:8px;font:12px/1.6 ui-monospace,Menlo,monospace">
        ${j.wyniki.slice().sort((a, b) => ['blad', 'zmienione', 'juz'].indexOf(a.stan) - ['blad', 'zmienione', 'juz'].indexOf(b.stan)).map(w => '<div>' + kol[w.stan][0] + ' ' + esc(w.sklep) + ' <span style="color:' + kol[w.stan][2] + '">– ' + esc(w.info || '') + '</span></div>').join('')}</div>
      <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px">
        ${ile('blad') || reszta ? `<button id="pb-powt" style="${przycisk('#6a1b9a')}">🔁 Powtórz błędy${reszta ? ' + nie sprawdzone' : ''}</button>` : ''}
        <button id="pb-zamknij" style="${przycisk('#555')}">Zamknij</button></div>`);
    o.classList.add('snd-pb-okno');
    o.querySelector('#pb-zamknij').onclick = () => o.remove();
    const pw = o.querySelector('#pb-powt'); if (pw) pw.onclick = () => { const zrob = new Set(j.wyniki.map(w => w.id)); o.remove(); startPobieranie([...j.wyniki.filter(w => w.stan === 'blad').map(({ id, sklep }) => ({ id, sklep })), ...j.lista.filter(x => !zrob.has(x.id))]); };
  }

  // =====================================================================
  // 💰 USUŃ MNOŻNIK CENY we wszystkich integracjach Allegro (nic więcej nie rusza)
  //    Mnożnik wagi w katalogach zostaje – czyścimy tylko „Mnożnik ceny” w integracji.
  // =====================================================================
  const MC_POLE = 'price_mult', MC_TAB = 'account_modal_options';
  const mcPusty = v => { const t = String(v == null ? '' : v).trim(); if (!t) return true; const n = parseFloat(t.replace(/\s/g, '').replace(',', '.')); return !isNaN(n) && Math.abs(n - 1) < 0.0001; };
  async function startMnoznik(lista) {
    if (zad()) return alert('Najpierw niech skończy zadanie Nowe sklepy (albo je zatrzymaj).');
    if (czytaj(L_OS, null)) return alert('Trwa zmiana osoby kontaktowej – poczekaj, aż skończy.');
    if (czytaj(L_PB, null)) return alert('Trwa ustawianie pobierania co 1 min – poczekaj, aż skończy.');
    if (czytaj(L_AD, null)) return alert('Trwa zmiana adresu magazynu – poczekaj, aż skończy.');
    const stare = czytaj(L_MC, null);
    if (stare && !(lista && lista.length)) {
      if (mcPracuje) return alert('Czyszczenie mnożnika właśnie leci w tej karcie – zobacz panel.');
      const ile = Math.min(stare.i, stare.lista.length) + '/' + stare.lista.length;
      if (confirm('Jest niedokończone czyszczenie mnożnika ceny (' + ile + ') – pewnie przerwane.\n\nOK = dokończ od ' + ile + '\nAnuluj = wyczyść i zacznij od nowa')) {
        log('💰 wznawiam niedokończone: ' + ile); rysujPanel(); return mnoznikBieg();
      }
      localStorage.removeItem(L_MC); localStorage.removeItem('sndMnoznikStart'); log('💰 wyczyszczone niedokończone zadanie'); rysujPanel();
    }
    if (!naStronie('/list_integrations.php')) { localStorage.setItem('sndMnoznikStart', '1'); log('💰 przechodzę na listę integracji…'); idz('/list_integrations.php'); return; }
    if (!await czekajNaFunkcje('openIntegrationSettings')) return alert('Nie wczytała się lista integracji');
    await czekaj(1000);
    lista = (lista && lista.length) ? lista : kontaAllegro();
    if (!lista.length) return alert('Nie widzę żadnej integracji Allegro na liście');
    if (!confirm('Usunąć „Mnożnik ceny” w integracjach Allegro: ' + lista.length + '\n\n' + lista.map(x => x.sklep).join(', ').slice(0, 400)
      + '\n\nCeny będą szły 1:1 z katalogu Base. Mnożnik WAGI w katalogach zostaje bez zmian.\nNic innego w ustawieniach nie rusza. Strony nie przełączaj w trakcie.')) return;
    pisz(L_MC, { lista, i: 0, wyniki: [], start: Date.now(), host: location.host });
    log('💰 START czyszczenia mnożnika ceny: ' + lista.length + ' integracji Allegro');
    rysujPanel(); mnoznikBieg();
  }
  let mcPracuje = false;
  async function mnoznikBieg() {
    if (mcPracuje) return; mcPracuje = true; bezOkienek();
    try {
      if (!await czekajNaFunkcje('openIntegrationSettings')) { log('💰 nie wczytała się lista integracji – odśwież stronę'); return; }
      await czekaj(1500);
      for (;;) {
        const j = czytaj(L_MC, null); if (!j) return;
        if (j.stop || j.i >= j.lista.length) break;
        const it = j.lista[j.i];
        let wyn;
        try { wyn = await usunMnoznikJednej(it); } catch (e) { wyn = { stan: 'blad', info: 'błąd: ' + (e && e.message || e) }; }
        const j2 = czytaj(L_MC, null); if (!j2) return;
        j2.wyniki.push({ ...it, ...wyn }); j2.i++; pisz(L_MC, j2);
        log('💰 ' + (wyn.stan === 'zmienione' ? '✔' : wyn.stan === 'blad' ? '❌' : '·') + ' ' + it.sklep + ' – ' + (wyn.info || wyn.stan));
        rysujPanel();
      }
      const j = czytaj(L_MC, null); if (!j) return;
      await zamknijModal();
      pisz(L_MC_W, { ...j, koniec: Date.now() }); localStorage.removeItem(L_MC);
      const ile = st => j.wyniki.filter(w => w.stan === st).length;
      log('💰 KONIEC: wyczyszczone ' + ile('zmienione') + ', nie było ' + ile('juz') + ', błędy ' + ile('blad') + (j.stop ? ' (zatrzymane)' : ''));
      powiadom('Mnożnik ceny – koniec', 'wyczyszczone ' + ile('zmienione') + ', błędy ' + ile('blad'), ile('blad') ? 4 : 3);
      rysujPanel(); oknoMnoznikWynik();
    } finally { mcPracuje = false; }
  }
  async function usunMnoznikJednej(it) {
    const otworz = async () => {
      await zamknijModal(); await czekaj(500);
      W.openIntegrationSettings('allegro', it.id);
      if (!await czekajNa(() => document.getElementById('gallery_images_sort'), 30000)) return null;
      await czekaj(2000);
      const l = document.querySelector('a[href="#' + MC_TAB + '"]'); if (l) l.click();
      const pane = await czekajNa(() => { const p = document.getElementById(MC_TAB); return p && p.querySelector('[id="' + MC_POLE + '"]') ? p : null; }, 30000);
      await czekaj(1000);
      return pane;
    };
    const wpiszIZapisz = async (pane, wartosc) => {
      const el = pane.querySelector('[id="' + MC_POLE + '"]');
      if (!el) return 'brak pola mnożnika';
      const an = W.AutoNumeric && W.AutoNumeric.getAutoNumericElement && W.AutoNumeric.getAutoNumericElement(el);
      if (an) { try { wartosc === '' ? an.clear() : an.set(wartosc); } catch { el.value = wartosc; } } else el.value = wartosc;
      zmien(el);
      await czekaj(500);
      const zap = pane.querySelector('.btn_form_save');
      if (!zap) return 'brak przycisku Zapisz';
      zap.click(); await czekaj(4000);
      return '';
    };
    let pane = await otworz();
    if (!pane) { await zamknijModal(); return { stan: 'blad', info: 'nie otworzyła się zakładka Wystawianie i oferty' }; }
    const bylo = String(pane.querySelector('[id="' + MC_POLE + '"]').value || '').trim();
    if (mcPusty(bylo)) { await zamknijModal(); return { stan: 'juz', info: 'nie było mnożnika' + (bylo ? ' (' + bylo + ')' : '') }; }
    let b = await wpiszIZapisz(pane, '');
    if (b) { await zamknijModal(); return { stan: 'blad', info: b }; }
    pane = await otworz();
    let teraz = pane ? String((pane.querySelector('[id="' + MC_POLE + '"]') || {}).value || '').trim() : '(brak)';
    if (!mcPusty(teraz) && pane) {                        // Base nie przyjął pustego → wpisz 1 (czyli bez przeliczania)
      b = await wpiszIZapisz(pane, '1');
      if (!b) { pane = await otworz(); teraz = pane ? String((pane.querySelector('[id="' + MC_POLE + '"]') || {}).value || '').trim() : '(brak)'; }
    }
    await zamknijModal();
    return mcPusty(teraz) ? { stan: 'zmienione', info: bylo + ' → ' + (teraz || 'puste') } : { stan: 'blad', info: 'po zapisie dalej jest „' + teraz + '”' };
  }
  function oknoMnoznikWynik() {
    const j = czytaj(L_MC_W, null); if (!j) return alert('Brak wyniku');
    document.querySelectorAll('.snd-mc-okno').forEach(x => x.remove());
    const kol = { zmienione: ['✅', 'wyczyszczone', '#7ee2a8'], juz: ['✔', 'nie było mnożnika', '#90caf9'], blad: ['❌', 'błąd', '#ff8a87'] };
    const ile = st => j.wyniki.filter(w => w.stan === st).length;
    const reszta = j.lista.length - j.wyniki.length;
    const o = nakladka(`<div style="font-size:17px;font-weight:bold;margin-bottom:6px">💰 Mnożnik ceny – podsumowanie${j.stop ? ' <span style="color:#ffb74d">(zatrzymane)</span>' : ''}</div>
      <div style="margin-bottom:10px">${Object.entries(kol).map(([k, [i, t, c]]) => '<span style="color:' + c + ';margin-right:14px">' + i + ' ' + t + ': <b>' + ile(k) + '</b></span>').join('')}${reszta ? '<span style="opacity:.7">· nie sprawdzone: ' + reszta + '</span>' : ''}</div>
      <div style="max-height:55vh;overflow:auto;background:#0f1720;border-radius:6px;padding:8px;font:12px/1.6 ui-monospace,Menlo,monospace">
        ${j.wyniki.slice().sort((a, b) => ['blad', 'zmienione', 'juz'].indexOf(a.stan) - ['blad', 'zmienione', 'juz'].indexOf(b.stan)).map(w => '<div>' + kol[w.stan][0] + ' ' + esc(w.sklep) + ' <span style="color:' + kol[w.stan][2] + '">– ' + esc(w.info || '') + '</span></div>').join('')}</div>
      <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px">
        ${ile('blad') || reszta ? `<button id="mc-powt" style="${przycisk('#6a1b9a')}">🔁 Powtórz błędy${reszta ? ' + nie sprawdzone' : ''}</button>` : ''}
        <button id="mc-zamknij" style="${przycisk('#555')}">Zamknij</button></div>`);
    o.classList.add('snd-mc-okno');
    o.querySelector('#mc-zamknij').onclick = () => o.remove();
    const pw = o.querySelector('#mc-powt'); if (pw) pw.onclick = () => { const zrob = new Set(j.wyniki.map(w => w.id)); o.remove(); startMnoznik([...j.wyniki.filter(w => w.stan === 'blad').map(({ id, sklep }) => ({ id, sklep })), ...j.lista.filter(x => !zrob.has(x.id))]); };
  }

  // =====================================================================
  // 0️⃣ „ZAKOŃCZ OFERTĘ PRZY STANIE” = 0 we wszystkich integracjach Allegro
  //    Base gubi wartość wpisaną zwykłym el.value (po wyjściu z pola wraca stara),
  //    więc piszemy jak z klawiatury: keydown/keypress/input/keyup + execCommand, i sprawdzamy po blur.
  // =====================================================================
  const ST_TAB = 'account_modal_sync_quantity', ST_KOTWICA = 'sync_quantity_4';
  const ST_ID = ['end_quantity', 'quantity_end', 'end_stock', 'stock_end', 'end_quantity_limit', 'quantity_limit', 'min_quantity', 'end_limit_quantity'];
  const ST_POMIN = ['end_limit_day', 'max_quantity'];
  const ST_ETYKIETA = /zako[nń]cz.{0,60}(ofert|aukcj).{0,60}(stan|ilo[śs])|(stan|ilo[śs])[^.]{0,60}zako[nń]cz.{0,30}(ofert|aukcj)/i;
  const zeroOk = v => { const t = String(v == null ? '' : v).trim(); if (t === '') return false; const n = parseFloat(t.replace(/\s/g, '').replace(',', '.')); return !isNaN(n) && Math.abs(n) < 0.0001; };
  const ST_SCISLE = /przy stanie/i;
  // etykieta pola: najpierw jego własny wiersz formularza, dopiero potem wspinaczka po rodzicach
  const etykietaPola = el => {
    const box = el.closest('.form-group, .form-row, .field, tr, .row');
    const bt = box ? String(box.innerText || box.textContent || '').replace(/\s+/g, ' ').trim() : '';
    if (bt.length > 8 && bt.length < 600) return bt;
    let n = el.parentElement, t = '';
    for (let i = 0; i < 5 && n; i++) { t = String(n.innerText || n.textContent || '').replace(/\s+/g, ' '); if (t.length > 25) break; n = n.parentElement; }
    return t;
  };
  function poleStanu(pane) {
    if (!pane) return null;
    for (const id of ST_ID) { const e = pane.querySelector('[id="' + id + '"]'); if (e && e.tagName !== 'SELECT' && widoczny(e)) return e; }
    for (const id of ST_ID) { const e = pane.querySelector('[id="' + id + '"]'); if (e && e.tagName !== 'SELECT') return e; }   // bywa chwilowo „niewidoczne” (animacja zakładki)
    // po etykiecie – NIGDY lista rozwijana: „zakończ ofertę przy stanie” to pole liczbowe (inaczej łapało np. „Wszystkie konta”)
    for (const tylkoWidoczne of [true, false]) {
      const kand = [...pane.querySelectorAll('input[type=text], input[type=number], input[type=tel], input:not([type])')]
        .filter(e => (!tylkoWidoczne || widoczny(e)) && !ST_POMIN.includes(e.id) && e.type !== 'hidden' && e.type !== 'checkbox' && e.type !== 'radio')
        .map(e => ({ e, L: etykietaPola(e) }));
      for (const pasuje of [x => ST_SCISLE.test(x.L) && ST_ETYKIETA.test(x.L), x => ST_ETYKIETA.test(x.L)]) {
        const t = kand.filter(pasuje).sort((a, b) => a.L.length - b.L.length);   // najkrótsza etykieta = najbliższy wiersz, nie pół zakładki
        if (t.length) return t[0].e;
      }
    }
    return null;
  }
  const wartoscPola = el => (!el ? '(brak pola)' : el.tagName === 'SELECT' ? String((el.selectedOptions[0] || {}).textContent || el.value || '').trim() : String(el.value || '').trim());
  const idyPol = pane => [...(pane ? pane.querySelectorAll('input, select') : [])].filter(e => e.type !== 'hidden').map(e => (e.id || e.name || '?') + (e.tagName === 'SELECT' ? '[lista]' : '') + '=„' + wartoscPola(e).slice(0, 14) + '”').join(', ').slice(0, 700);
  const wartoscStanu = pane => wartoscPola(poleStanu(pane));
  // wpisanie wartości tak, żeby Base ją przyjął (i nie cofnął po wyjściu z pola)
  async function wpiszJakRecznie(el, txt) {
    const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    const opis = Object.getOwnPropertyDescriptor(proto, 'value');
    const nast = opis && opis.set;
    const an = (W.AutoNumeric && W.AutoNumeric.getAutoNumericElement && W.AutoNumeric.getAutoNumericElement(el)) || null;
    const ustaw = v => { if (an) { try { an.set(v === '' ? '' : v); return; } catch {} } if (nast) nast.call(el, v); else el.value = v; };
    const klaw = (typ, ch) => { const kc = ch.charCodeAt(0); el.dispatchEvent(new KeyboardEvent(typ, { key: ch, code: 'Digit' + ch, keyCode: kc, which: kc, bubbles: true, cancelable: true })); };
    const probuj = async sposob => {
      el.focus(); el.click(); await czekaj(120);
      try { el.setSelectionRange(0, String(el.value).length); } catch {}
      el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Backspace', keyCode: 8, which: 8, bubbles: true, cancelable: true }));
      ustaw('');
      el.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'deleteContentBackward' }));
      el.dispatchEvent(new KeyboardEvent('keyup', { key: 'Backspace', keyCode: 8, which: 8, bubbles: true }));
      await czekaj(120);
      let buf = '';
      for (const ch of String(txt)) {
        buf += ch;
        klaw('keydown', ch); klaw('keypress', ch);
        let poszlo = false;
        if (sposob === 'exec') { try { el.focus(); poszlo = document.execCommand('insertText', false, ch); } catch { poszlo = false; } }
        if (!poszlo) { ustaw(buf); el.dispatchEvent(new InputEvent('input', { bubbles: true, data: ch, inputType: 'insertText' })); }
        klaw('keyup', ch);
        const j = $j(); if (j) j(el).trigger('input').trigger('keyup');
        await czekaj(90);
      }
      zmien(el);
      const j = $j(); if (j) j(el).trigger('change').trigger('blur');
      el.dispatchEvent(new Event('blur', { bubbles: true }));
      try { el.blur(); } catch {}
      await czekaj(400);
      return String(el.value || '').trim();
    };
    let teraz = await probuj('klawisze');
    if (!zeroOk(teraz) && String(txt) === '0') teraz = await probuj('exec');
    if (!zeroOk(teraz) && String(txt) === '0') teraz = await probuj('klawisze');
    return teraz;
  }
  async function zeroWStanie(pane) {
    if (!pane) return { ok: false, info: 'brak zakładki Stany' };
    const el = poleStanu(pane);
    if (!el) return { ok: false, brakPola: true, info: 'nie znalazłem pola (pola w zakładce: ' + idyPol(pane) + ')' };
    const bylo = wartoscPola(el);
    if (zeroOk(bylo)) return { ok: true, juz: true, info: 'już było 0' };
    if (el.tagName === 'SELECT') {                       // gdy Base daje listę rozwijaną zamiast pola
      const o = [...el.options].find(x => zeroOk(x.value) || zeroOk(x.textContent));
      if (!o) return { ok: false, info: 'lista bez opcji 0 (są: ' + [...el.options].map(x => x.textContent.trim()).slice(0, 6).join(' | ') + ')' };
      ustawSelect(el, o.value); await czekaj(400);
      const t = wartoscPola(el);
      return zeroOk(t) ? { ok: true, info: '„' + (bylo || 'puste') + '” → 0' } : { ok: false, info: 'wybrałem 0, a na liście jest „' + t + '”' };
    }
    const teraz = await wpiszJakRecznie(el, '0');
    return zeroOk(teraz)
      ? { ok: true, info: '„' + (bylo || 'puste') + '” → 0' }
      : { ok: false, info: 'wpisałem 0, a w polu jest „' + teraz + '” (było „' + bylo + '”)' };
  }
  async function startStan(lista) {
    if (zad()) return alert('Najpierw niech skończy zadanie Nowe sklepy (albo je zatrzymaj).');
    if (czytaj(L_OS, null)) return alert('Trwa zmiana osoby kontaktowej – poczekaj, aż skończy.');
    if (czytaj(L_PB, null)) return alert('Trwa ustawianie pobierania co 1 min – poczekaj, aż skończy.');
    if (czytaj(L_AD, null)) return alert('Trwa zmiana adresu magazynu – poczekaj, aż skończy.');
    if (czytaj(L_MC, null)) return alert('Trwa czyszczenie mnożnika ceny – poczekaj, aż skończy.');
    const stare = czytaj(L_ST, null);
    if (stare && !(lista && lista.length)) {
      if (stPracuje) return alert('Sprawdzanie stanu właśnie leci w tej karcie – zobacz panel.');
      const ile = Math.min(stare.i, stare.lista.length) + '/' + stare.lista.length;
      if (confirm('Jest niedokończone sprawdzanie „zakończ ofertę przy stanie” (' + ile + ') – pewnie przerwane.\n\nOK = dokończ od ' + ile + '\nAnuluj = wyczyść i zacznij od nowa')) {
        log('0️⃣ wznawiam niedokończone: ' + ile); rysujPanel(); return stanBieg();
      }
      localStorage.removeItem(L_ST); localStorage.removeItem('sndStanStart'); log('0️⃣ wyczyszczone niedokończone zadanie'); rysujPanel();
    }
    if (!naStronie('/list_integrations.php')) { localStorage.setItem('sndStanStart', '1'); log('0️⃣ przechodzę na listę integracji…'); idz('/list_integrations.php'); return; }
    if (!await czekajNaFunkcje('openIntegrationSettings')) return alert('Nie wczytała się lista integracji');
    await czekaj(1000);
    lista = (lista && lista.length) ? lista : kontaAllegro();
    if (!lista.length) return alert('Nie widzę żadnej integracji Allegro na liście');
    if (!confirm('Sprawdzić i poprawić „Zakończ ofertę przy stanie = 0” w integracjach Allegro: ' + lista.length + '\n\n' + lista.map(x => x.sklep).join(', ').slice(0, 400)
      + '\n\nGdzie już jest 0 – nic nie rusza. Nic innego w ustawieniach się nie zmienia.\nStrony nie przełączaj w trakcie.')) return;
    pisz(L_ST, { lista, i: 0, wyniki: [], start: Date.now(), host: location.host });
    log('0️⃣ START: ' + lista.length + ' integracji Allegro');
    rysujPanel(); stanBieg();
  }
  let stPracuje = false;
  async function stanBieg() {
    if (stPracuje) return; stPracuje = true; bezOkienek();
    try {
      if (!await czekajNaFunkcje('openIntegrationSettings')) { log('0️⃣ nie wczytała się lista integracji – odśwież stronę'); return; }
      await czekaj(1500);
      for (;;) {
        const j = czytaj(L_ST, null); if (!j) return;
        if (j.stop || j.i >= j.lista.length) break;
        const it = j.lista[j.i];
        let wyn;
        try { wyn = await stanJednej(it); } catch (e) { wyn = { stan: 'blad', info: 'błąd: ' + (e && e.message || e) }; }
        const j2 = czytaj(L_ST, null); if (!j2) return;
        j2.wyniki.push({ ...it, ...wyn }); j2.i++; pisz(L_ST, j2);
        log('0️⃣ ' + (wyn.stan === 'zmienione' ? '✔' : wyn.stan === 'blad' ? '❌' : '·') + ' ' + it.sklep + ' – ' + (wyn.info || wyn.stan));
        rysujPanel();
      }
      const j = czytaj(L_ST, null); if (!j) return;
      await zamknijModal();
      pisz(L_ST_W, { ...j, koniec: Date.now() }); localStorage.removeItem(L_ST);
      const ile = st => j.wyniki.filter(w => w.stan === st).length;
      log('0️⃣ KONIEC: poprawione ' + ile('zmienione') + ', już było ' + ile('juz') + ', błędy ' + ile('blad') + (j.stop ? ' (zatrzymane)' : ''));
      powiadom('Zakończ ofertę przy stanie = 0 – koniec', 'poprawione ' + ile('zmienione') + ', już było ' + ile('juz') + ', błędy ' + ile('blad'), ile('blad') ? 4 : 3);
      rysujPanel(); oknoStanWynik();
    } finally { stPracuje = false; }
  }
  async function stanJednej(it) {
    const otworz = async () => {
      await zamknijModal(); await czekaj(500);
      W.openIntegrationSettings('allegro', it.id);
      if (!await czekajNa(() => document.getElementById('gallery_images_sort'), 30000)) return null;
      await czekaj(2000);
      const l = document.querySelector('a[href="#' + ST_TAB + '"]'); if (l) l.click();
      const pane = await czekajNa(() => { const p = document.getElementById(ST_TAB); return p && p.querySelector('[id="' + ST_KOTWICA + '"]') ? p : null; }, 30000);
      await czekaj(1200);
      return pane;
    };
    let pane = await otworz();
    if (!pane) { await zamknijModal(); return { stan: 'blad', info: 'nie otworzyła się zakładka Stany' }; }
    const w = await zeroWStanie(pane);
    if (w.juz) { await zamknijModal(); return { stan: 'juz', info: 'już było 0' }; }
    if (w.brakPola) { await zamknijModal(); return { stan: 'blad', info: w.info }; }
    const bylo = w.info;
    if (!w.ok) { await zamknijModal(); return { stan: 'blad', info: w.info }; }
    const zap = pane.querySelector('.btn_form_save');
    if (!zap) { await zamknijModal(); return { stan: 'blad', info: 'brak przycisku Zapisz' }; }
    zap.click(); await czekaj(4000);
    pane = await otworz();                                   // sprawdzenie po zapisie
    const teraz = wartoscStanu(pane);
    await zamknijModal();
    return zeroOk(teraz) ? { stan: 'zmienione', info: bylo } : { stan: 'blad', info: 'po zapisie w polu jest „' + teraz + '”' };
  }
  function oknoStanWynik() {
    const j = czytaj(L_ST_W, null); if (!j) return alert('Brak wyniku');
    document.querySelectorAll('.snd-st-okno').forEach(x => x.remove());
    const kol = { zmienione: ['✅', 'poprawione na 0', '#7ee2a8'], juz: ['✔', 'już było 0', '#90caf9'], blad: ['❌', 'błąd', '#ff8a87'] };
    const ile = st => j.wyniki.filter(w => w.stan === st).length;
    const reszta = j.lista.length - j.wyniki.length;
    const o = nakladka(`<div style="font-size:17px;font-weight:bold;margin-bottom:6px">0️⃣ Zakończ ofertę przy stanie = 0 – podsumowanie${j.stop ? ' <span style="color:#ffb74d">(zatrzymane)</span>' : ''}</div>
      <div style="margin-bottom:10px">${Object.entries(kol).map(([k, [i, t, c]]) => '<span style="color:' + c + ';margin-right:14px">' + i + ' ' + t + ': <b>' + ile(k) + '</b></span>').join('')}${reszta ? '<span style="opacity:.7">· nie sprawdzone: ' + reszta + '</span>' : ''}</div>
      <div style="max-height:55vh;overflow:auto;background:#0f1720;border-radius:6px;padding:8px;font:12px/1.6 ui-monospace,Menlo,monospace">
        ${j.wyniki.slice().sort((a, b) => ['blad', 'zmienione', 'juz'].indexOf(a.stan) - ['blad', 'zmienione', 'juz'].indexOf(b.stan)).map(w => '<div>' + kol[w.stan][0] + ' ' + esc(w.sklep) + ' <span style="color:' + kol[w.stan][2] + '">– ' + esc(w.info || '') + '</span></div>').join('')}</div>
      <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px">
        ${ile('blad') || reszta ? `<button id="st-powt" style="${przycisk('#6a1b9a')}">🔁 Powtórz błędy${reszta ? ' + nie sprawdzone' : ''}</button>` : ''}
        <button id="st-zamknij" style="${przycisk('#555')}">Zamknij</button></div>`);
    o.classList.add('snd-st-okno');
    o.querySelector('#st-zamknij').onclick = () => o.remove();
    const pw = o.querySelector('#st-powt'); if (pw) pw.onclick = () => { const zrob = new Set(j.wyniki.map(w => w.id)); o.remove(); startStan([...j.wyniki.filter(w => w.stan === 'blad').map(({ id, sklep }) => ({ id, sklep })), ...j.lista.filter(x => !zrob.has(x.id))]); };
  }

  // =====================================================================
  // 📍 ZMIANA ADRESU ODBIORU (magazyn hurtowni) we wszystkich „Wysyłam z Allegro”
  //    Zmienia TYLKO pola odbioru (pickup_*). Nadawcy (sender_*) ani niczego innego nie rusza.
  // =====================================================================
  const AD_POLA = [['ulica', 'pickup_street', 'ulica i nr'], ['kod', 'pickup_zipcode', 'kod'], ['miasto', 'pickup_city', 'miasto'],
                   ['firma', 'pickup_company', 'firma'], ['osoba', 'pickup_name', 'osoba kontaktowa'], ['telefon', 'pickup_phone', 'telefon'], ['email', 'pickup_email', 'e-mail']];
  // podpowiedzi nowych adresów (po zmianie magazynu przez hurtownię) – wpisują się same w oknie
  const ADRES_PODPOWIEDZ = { 'PRZEMYSŁOWA': { ulica: 'Giżycka 2', kod: '65-548', miasto: 'Zielona Góra', od: '19.10.2026',
                                              stare: { ulica: 'Urszuli 17', kod: '65-147', miasto: 'Zielona Góra' } } };
  const adrTekst = k => [k.ulica, k.kod, k.miasto].filter(Boolean).join(', ');
  const bezUl = t => String(t || '').replace(/^\s*(ul\.?|ulica|al\.?|aleja|os\.?|osiedle|pl\.?|plac)\s+/i, '');   // „ul. Giżycka 2” = „Giżycka 2”
  const rowneAd = (k, a, b) => k === 'telefon' ? String(a || '').replace(/\D/g, '').slice(-9) === String(b || '').replace(/\D/g, '').slice(-9)
                             : k === 'ulica' ? nn(bezUl(a)) === nn(bezUl(b)) : nn(a) === nn(b);
  // „stary” adres = ten z danych hurtowni; a jeśli dane hurtowni są już po zmianie – ten z podpowiedzi (żeby dało się dojechać resztę integracji)
  const staryAdres = klucz => {
    const k = ((hurtownie()[klucz] || {}).kurier) || {}, p = ADRES_PODPOWIEDZ[klucz] || {};
    const baza = Object.fromEntries(AD_POLA.map(([f]) => [f, k[f] || '']));
    return (p.stare && p.ulica && rowneAd('ulica', baza.ulica, p.ulica)) ? Object.assign({}, baza, p.stare) : baza;
  };

  // integracje WzA należące do hurtowni (po nazwie integracji, wszystko przed „PRZE-n”)
  function wzaHurtowni(klucz) {
    const h = hurtownie()[klucz] || {}, nazwy = [klucz, ...(h.aliasy || [])].map(nn).filter(Boolean);
    return wszystkieWza().filter(w => { const przed = nn(String(w.nazwa).split(new RegExp('\\s+(?:' + reMarka() + '\\s+)?PRZE-?\\s*\\d+', 'i'))[0] || w.nazwa); return nazwy.some(x => przed.includes(x)); });
  }

  function oknoAdres() {
    const H = hurtownie(), klucze = Object.keys(H);
    document.querySelectorAll('.snd-ad-okno').forEach(x => x.remove());
    let klucz = ADRES_PODPOWIEDZ[klucze.find(k => ADRES_PODPOWIEDZ[k])] ? klucze.find(k => ADRES_PODPOWIEDZ[k]) : klucze[0];
    const o = nakladka(`<div style="font-size:17px;font-weight:bold;margin-bottom:8px">📍 Zmiana adresu magazynu we wszystkich „Wysyłam z Allegro”</div>
      <div style="margin-bottom:10px">Hurtownia: <select id="ad-h" style="${pole}">${klucze.map(k => `<option ${k === klucz ? 'selected' : ''}>${esc(k)}</option>`).join('')}</select>
        <span id="ad-ile" style="margin-left:10px;opacity:.85"></span></div>
      <div id="ad-tab"></div>
      <label style="display:block;margin-top:10px"><input type="checkbox" id="ad-tylko" checked> zmieniaj tylko tam, gdzie jest <b>stary</b> adres (resztę pokaż w podsumowaniu i zostaw)</label>
      <label style="display:block;margin-top:4px"><input type="checkbox" id="ad-wszystkie"> przeskanuj <b>wszystkie</b> integracje „Wysyłam z Allegro” (nie tylko tej hurtowni) – wolniej, ale wyłapie też inaczej nazwane</label>
      <label style="display:block;margin-top:4px"><input type="checkbox" id="ad-zapisz" checked> zapisz nowy adres w danych hurtowni 🏭 (nowe sklepy dostaną już nowy)</label>
      <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:14px">
        <button id="ad-start" style="${przycisk('#1565c0')}">▶ Start</button>
        <button id="ad-zamknij" style="${przycisk('#555')}">Anuluj</button></div>`);
    o.classList.add('snd-ad-okno');
    const rysuj = () => {
      klucz = o.querySelector('#ad-h').value;
      const k = staryAdres(klucz), p = ADRES_PODPOWIEDZ[klucz] || {};
      o.querySelector('#ad-tab').innerHTML = `<table style="width:100%;border-collapse:collapse">
        <tr style="opacity:.7"><th style="text-align:left;padding:3px">pole</th><th style="text-align:left;padding:3px">jest teraz (stare)</th><th style="text-align:left;padding:3px">ma być (nowe)</th></tr>
        ${AD_POLA.map(([f, , n]) => `<tr><td style="padding:3px">${n}</td><td style="padding:3px;opacity:.75">${esc(k[f] || '')}</td>
          <td style="padding:3px"><input data-ad="${f}" value="${esc(p[f] != null ? p[f] : (k[f] || ''))}" style="${pole};width:100%"></td></tr>`).join('')}</table>
        ${p.od ? '<div style="margin-top:6px;color:#ffb74d">Hurtownia podała nowy magazyn od ' + esc(p.od) + '</div>' : ''}`;
      const n = o.querySelector('#ad-wszystkie').checked ? wszystkieWza().length : wzaHurtowni(klucz).length;
      o.querySelector('#ad-ile').innerHTML = o.querySelector('#ad-wszystkie').checked
        ? 'wszystkich integracji WzA na liście: <b>' + n + '</b>'
        : 'integracji tej hurtowni na liście: <b>' + n + '</b>';
    };
    o.querySelector('#ad-h').onchange = rysuj;
    o.querySelector('#ad-wszystkie').onchange = rysuj;
    rysuj();
    o.querySelector('#ad-zamknij').onclick = () => o.remove();
    o.querySelector('#ad-start').onclick = () => {
      const stary = staryAdres(klucz);
      const nowy = Object.fromEntries([...o.querySelectorAll('[data-ad]')].map(i => [i.dataset.ad, i.value.trim()]));
      const zmieniane = AD_POLA.map(([f]) => f).filter(f => nowy[f] && !rowneAd(f, nowy[f], stary[f]));
      if (!zmieniane.length) return alert('Nic nie zmieniłeś – nowe wartości są takie same jak stare.');
      if (!nowy.ulica || !nowy.kod || !nowy.miasto) return alert('Ulica, kod i miasto nie mogą być puste.');
      const lista = o.querySelector('#ad-wszystkie').checked ? wszystkieWza() : wzaHurtowni(klucz);
      if (!lista.length) return alert('Nie widzę żadnej integracji „Wysyłam z Allegro” do zmiany.');
      const d = { klucz, stary, nowy, zmieniane, tylkoStary: o.querySelector('#ad-tylko').checked, zapiszHurt: o.querySelector('#ad-zapisz').checked };
      if (!confirm('Zmienić dane odbioru w integracjach „Wysyłam z Allegro”: ' + lista.length + ' (' + klucz + ')\n\n'
        + zmieniane.map(f => '• ' + (AD_POLA.find(x => x[0] === f) || [])[2] + ': „' + stary[f] + '” → „' + nowy[f] + '”').join('\n')
        + (d.tylkoStary ? '\n\nTylko tam, gdzie jest stary adres. Inne zostawia i pokaże w podsumowaniu.' : '\n\nUWAGA: nadpisze też tam, gdzie adres jest inny niż stary!')
        + '\nNadawcy (Tenemont) ani niczego innego nie rusza. Strony nie przełączaj w trakcie.')) return;
      o.remove();
      if (d.zapiszHurt) {
        const HH = hurtownie(); HH[klucz] = HH[klucz] || {}; HH[klucz].kurier = Object.assign({}, HH[klucz].kurier || {}, Object.fromEntries(zmieniane.map(f => [f, nowy[f]])));
        pisz(L_H, HH); log('📍 zapisane w danych hurtowni ' + klucz + ': ' + adrTekst(nowy));
      }
      pisz(L_AD, { lista, i: 0, wyniki: [], d, start: Date.now(), host: location.host });
      log('📍 START zmiany adresu (' + klucz + '): ' + lista.length + ' integracji');
      rysujPanel(); adresBieg();
    };
  }

  async function startAdres(lista) {
    if (zad()) return alert('Najpierw niech skończy zadanie Nowe sklepy (albo je zatrzymaj).');
    if (czytaj(L_OS, null)) return alert('Trwa zmiana osoby kontaktowej – poczekaj, aż skończy.');
    if (czytaj(L_PB, null)) return alert('Trwa ustawianie pobierania co 1 min – poczekaj, aż skończy.');
    const stare = czytaj(L_AD, null);
    if (stare) {
      if (adPracuje) return alert('Zmiana adresu właśnie leci w tej karcie – zobacz panel.');
      const ile = Math.min(stare.i, stare.lista.length) + '/' + stare.lista.length;
      if (confirm('Jest niedokończona zmiana adresu (' + ile + ') – pewnie przerwana (inne konto Base, zamknięta karta).\n\nOK = dokończ od ' + ile + '\nAnuluj = wyczyść i zacznij od nowa')) {
        log('📍 wznawiam niedokończoną zmianę adresu: ' + ile); rysujPanel(); return adresBieg();
      }
      localStorage.removeItem(L_AD); localStorage.removeItem('sndAdresStart'); log('📍 wyczyszczone niedokończone zadanie'); rysujPanel();
    }
    if (!naStronie('/list_integrations.php')) { localStorage.setItem('sndAdresStart', '1'); log('📍 przechodzę na listę integracji…'); idz('/list_integrations.php'); return; }
    if (!await czekajNaFunkcje('openIntegrationSettings')) return alert('Nie wczytała się lista integracji');
    await czekaj(1000);
    if (lista && lista.length) {                           // powtórka błędów z podsumowania
      const w = czytaj(L_AD_W, null); if (!w) return alert('Brak danych poprzedniej zmiany');
      pisz(L_AD, { lista, i: 0, wyniki: [], d: w.d, start: Date.now(), host: location.host });
      log('📍 powtórka: ' + lista.length + ' integracji'); rysujPanel(); return adresBieg();
    }
    oknoAdres();
  }
  let adPracuje = false;
  async function adresBieg() {
    if (adPracuje) return; adPracuje = true; bezOkienek();
    try {
      if (!await czekajNaFunkcje('openIntegrationSettings')) { log('📍 nie wczytała się lista integracji – odśwież stronę'); return; }
      await czekaj(1500);
      for (;;) {
        const j = czytaj(L_AD, null); if (!j) return;
        if (j.stop || j.i >= j.lista.length) break;
        const it = j.lista[j.i];
        let wyn;
        try { wyn = await zmienAdresJednej(it, j.d); } catch (e) { wyn = { stan: 'blad', info: 'błąd: ' + (e && e.message || e) }; }
        const j2 = czytaj(L_AD, null); if (!j2) return;
        j2.wyniki.push({ ...it, ...wyn }); j2.i++; pisz(L_AD, j2);
        log('📍 ' + (wyn.stan === 'zmienione' ? '✔' : wyn.stan === 'blad' ? '❌' : '·') + ' ' + it.nazwa.slice(0, 50) + ' – ' + (wyn.info || wyn.stan));
        rysujPanel();
      }
      const j = czytaj(L_AD, null); if (!j) return;
      await zamknijModal();
      pisz(L_AD_W, { ...j, koniec: Date.now() }); localStorage.removeItem(L_AD);
      const ile = st => j.wyniki.filter(w => w.stan === st).length;
      log('📍 KONIEC: zmienione ' + ile('zmienione') + ', już było ' + ile('juz') + ', inny adres ' + ile('inna') + ', błędy ' + ile('blad') + (j.stop ? ' (zatrzymane)' : ''));
      powiadom('Adres magazynu WzA – koniec', 'zmienione ' + ile('zmienione') + ', błędy ' + ile('blad'), ile('blad') ? 4 : 3);
      rysujPanel(); oknoAdresWynik();
    } finally { adPracuje = false; }
  }
  async function zmienAdresJednej(it, d) {
    let m = null;
    const otworz = async () => {
      await zamknijModal(); await czekaj(500);
      W.openIntegrationSettings('allegrokurier', it.id);
      const x = await czekajNa(oknoWza, 30000); await czekaj(1500);
      m = x && x.querySelector('[id="pickup_street"]') ? x : null;
      return m;
    };
    const czytajPola = () => Object.fromEntries(AD_POLA.map(([f, id]) => [f, ((m && m.querySelector('[id="' + id + '"]')) || {}).value || '']));
    if (!await otworz()) { await zamknijModal(); return { stan: 'blad', info: 'nie otworzyło się okno Wysyłam z Allegro (z adresem odbioru)' }; }
    let teraz = czytajPola();
    const bylo = adrTekst(teraz);
    const taki = a => rowneAd('ulica', a.ulica, teraz.ulica) && rowneAd('miasto', a.miasto, teraz.miasto);
    if (d.zmieniane.every(f => rowneAd(f, teraz[f], d.nowy[f]))) { await zamknijModal(); return { stan: 'juz', info: 'już było ' + adrTekst(d.nowy) }; }
    if (d.tylkoStary && !taki(d.stary)) { await zamknijModal(); return { stan: 'inna', info: 'inny adres: „' + bylo + '” – nie ruszam' }; }
    const el0 = m.querySelector('[id="pickup_street"]'), f0 = el0.closest('form');
    const pane = el0.closest('.tab-pane, [role=tabpanel]');
    if (pane && pane.id && !widoczny(el0)) { const a = m.querySelector('a[href="#' + pane.id + '"], [data-target="#' + pane.id + '"], [data-bs-target="#' + pane.id + '"]'); if (a) a.click(); await czekaj(700); }
    const braki = [];
    for (const f of d.zmieniane) {
      const id = (AD_POLA.find(x => x[0] === f) || [])[1], el = id && m.querySelector('[id="' + id + '"]');
      if (!el) { braki.push(id || f); continue; }
      el.value = f === 'telefon' ? telefon(d.nowy[f]) : d.nowy[f]; zmien(el);
    }
    if (braki.length === d.zmieniane.length) { await zamknijModal(); return { stan: 'blad', info: 'brak pól: ' + braki.join(', ') }; }
    const zap = f0 && [...f0.querySelectorAll('button, input[type=submit], input[type=button], a.btn')].find(x => /^\s*Zapisz\s*$/i.test(x.textContent || x.value));
    if (!zap) { await zamknijModal(); return { stan: 'blad', info: 'brak przycisku Zapisz' }; }
    zap.click(); await czekaj(4000);
    if (!await otworz()) return { stan: 'blad', info: 'nie otworzyło się okno do sprawdzenia' };
    teraz = czytajPola();
    const zle = d.zmieniane.filter(f => !rowneAd(f, teraz[f], d.nowy[f]));
    await zamknijModal();
    return zle.length ? { stan: 'blad', info: 'po zapisie nie zgadza się: ' + zle.map(f => f + '=„' + teraz[f] + '”').join('; ') + (braki.length ? ' (brak pól: ' + braki.join(', ') + ')' : '') }
                      : { stan: 'zmienione', info: bylo + ' → ' + adrTekst(d.nowy) };
  }
  function oknoAdresWynik() {
    const j = czytaj(L_AD_W, null); if (!j) return alert('Brak wyniku');
    document.querySelectorAll('.snd-adw-okno').forEach(x => x.remove());
    const kol = { zmienione: ['✅', 'zmienione', '#7ee2a8'], juz: ['✔', 'już było', '#90caf9'], inna: ['➖', 'inny adres – nie ruszone', '#ffb74d'], blad: ['❌', 'błąd', '#ff8a87'] };
    const ile = st => j.wyniki.filter(w => w.stan === st).length;
    const reszta = j.lista.length - j.wyniki.length;
    const o = nakladka(`<div style="font-size:17px;font-weight:bold;margin-bottom:6px">📍 Adres magazynu „Wysyłam z Allegro” (${esc(j.d.klucz)}) – podsumowanie${j.stop ? ' <span style="color:#ffb74d">(zatrzymane)</span>' : ''}</div>
      <div style="margin-bottom:8px;opacity:.85">${esc(adrTekst(j.d.stary))} → <b>${esc(adrTekst(j.d.nowy))}</b></div>
      <div style="margin-bottom:10px">${Object.entries(kol).map(([k, [i, t, c]]) => '<span style="color:' + c + ';margin-right:14px">' + i + ' ' + t + ': <b>' + ile(k) + '</b></span>').join('')}${reszta ? '<span style="opacity:.7">· nie sprawdzone: ' + reszta + '</span>' : ''}</div>
      <div style="max-height:55vh;overflow:auto;background:#0f1720;border-radius:6px;padding:8px;font:12px/1.6 ui-monospace,Menlo,monospace">
        ${j.wyniki.slice().sort((a, b) => ['blad', 'inna', 'zmienione', 'juz'].indexOf(a.stan) - ['blad', 'inna', 'zmienione', 'juz'].indexOf(b.stan)).map(w => '<div>' + kol[w.stan][0] + ' ' + esc(w.nazwa) + ' <span style="color:' + kol[w.stan][2] + '">– ' + esc(w.info || '') + '</span></div>').join('')}</div>
      <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px">
        ${ile('blad') || reszta ? `<button id="adw-powt" style="${przycisk('#6a1b9a')}">🔁 Powtórz błędy${reszta ? ' + nie sprawdzone' : ''}</button>` : ''}
        <button id="adw-zamknij" style="${przycisk('#555')}">Zamknij</button></div>`);
    o.classList.add('snd-adw-okno');
    o.querySelector('#adw-zamknij').onclick = () => o.remove();
    const pw = o.querySelector('#adw-powt'); if (pw) pw.onclick = () => { const zrob = new Set(j.wyniki.map(w => w.id)); o.remove(); startAdres([...j.wyniki.filter(w => w.stan === 'blad').map(({ id, nazwa }) => ({ id, nazwa })), ...j.lista.filter(x => !zrob.has(x.id))]); };
  }

  // 🔎 zrzut mapowania wagi dla Claude (strona Parametry Allegro katalogu)
  function zrzutWagi() {
    const skr = (t, n = 2500) => String(t || '').replace(/\s+/g, ' ').slice(0, n);
    const out = ['URL: ' + location.pathname + location.search, 'wersja: ' + (typeof GM_info !== 'undefined' ? GM_info.script.version : '?')];
    const wiersze = [...document.querySelectorAll('tr')].filter(r => /waga/i.test(r.textContent));
    out.push('tr.paramMappingRow: ' + document.querySelectorAll('tr.paramMappingRow').length + ', wiersze z „waga”: ' + wiersze.length);
    for (const r of wiersze.slice(0, 3)) {
      out.push('--- WIERSZ id=' + r.id + ' class=' + r.className + '\nTEKST: ' + skr(r.innerText, 400));
      out.push('POLA: ' + [...r.querySelectorAll('input,select')].map(i => (i.id || i.name || i.className) + '=' + (i.type === 'checkbox' ? i.checked : skr(i.value, 40))).join(' | '));
      out.push('HTML: ' + skr(r.outerHTML, 3000));
    }
    const ed = document.getElementById('row_-1') || document.querySelector('[id^="editor"]');
    if (ed) out.push('--- EDYTOR: ' + skr(ed.outerHTML, 3000));
    out.push('PRZYCISKI: ' + [...document.querySelectorAll('button')].filter(widoczny).map(b => skr(b.textContent, 30)).filter(Boolean).slice(0, 30).join(' | '));
    out.push('ID z initial*/editor*: ' + [...document.querySelectorAll('[id^="initial"],[id^="editor"]')].slice(0, 40).map(e => e.id + '=' + skr(e.value, 20)).join(' | '));
    out.push('LOG: ' + czytaj(L_LOG, []).filter(l => /waga|mapowanie/i.test(l)).slice(-15).join(' // '));
    const t = out.join('\n');
    (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => alert('Skopiowane – wklej Claude'), () => prompt('Skopiuj i wklej Claude:', t));
  }

  // ---------- start ----------
  rysujPanel();
  if (czytaj(L_OS, null) && naStronie('/list_integrations.php')) setTimeout(zmianaOsoby, 2500);
  else if (localStorage.getItem('sndOsobaStart') && naStronie('/list_integrations.php')) { localStorage.removeItem('sndOsobaStart'); setTimeout(() => startZmianaOsoby(), 2500); }
  const pbZap = czytaj(L_PB, null);
  if (pbZap && naStronie('/list_integrations.php') && (!pbZap.host || pbZap.host === location.host)) setTimeout(pobieranieBieg, 2500);
  else if (pbZap && pbZap.host && pbZap.host !== location.host) log('⏱ niedokończone zadanie jest z ' + pbZap.host + ' – tutaj nie wznawiam');
  else if (localStorage.getItem('sndPobierStart') && naStronie('/list_integrations.php')) { localStorage.removeItem('sndPobierStart'); setTimeout(() => startPobieranie(), 2500); }
  const adZap = czytaj(L_AD, null);
  if (adZap && naStronie('/list_integrations.php') && (!adZap.host || adZap.host === location.host)) setTimeout(adresBieg, 2500);
  else if (adZap && adZap.host && adZap.host !== location.host) log('📍 niedokończona zmiana adresu jest z ' + adZap.host + ' – tutaj nie wznawiam');
  else if (localStorage.getItem('sndAdresStart') && naStronie('/list_integrations.php')) { localStorage.removeItem('sndAdresStart'); setTimeout(() => startAdres(), 2500); }
  const mcZap = czytaj(L_MC, null);
  if (mcZap && naStronie('/list_integrations.php') && (!mcZap.host || mcZap.host === location.host)) setTimeout(mnoznikBieg, 2500);
  else if (mcZap && mcZap.host && mcZap.host !== location.host) log('💰 niedokończone czyszczenie mnożnika jest z ' + mcZap.host + ' – tutaj nie wznawiam');
  else if (localStorage.getItem('sndMnoznikStart') && naStronie('/list_integrations.php')) { localStorage.removeItem('sndMnoznikStart'); setTimeout(() => startMnoznik(), 2500); }
  const stZap = czytaj(L_ST, null);
  if (stZap && naStronie('/list_integrations.php') && (!stZap.host || stZap.host === location.host)) setTimeout(stanBieg, 2500);
  else if (stZap && stZap.host && stZap.host !== location.host) log('0️⃣ niedokończone sprawdzanie stanu jest z ' + stZap.host + ' – tutaj nie wznawiam');
  else if (localStorage.getItem('sndStanStart') && naStronie('/list_integrations.php')) { localStorage.removeItem('sndStanStart'); setTimeout(() => startStan(), 2500); }
  const czZap = czytaj(L_CZ, null);
  if (czZap && naStronie('/list_integrations.php') && (!czZap.host || czZap.host === location.host)) setTimeout(czasBieg, 2500);
  else if (czZap && czZap.host && czZap.host !== location.host) log('🚚 niedokończona zmiana czasu wysyłki jest z ' + czZap.host + ' – tutaj nie wznawiam');
  else if (localStorage.getItem('sndCzasStart') && naStronie('/list_integrations.php')) { localStorage.removeItem('sndCzasStart'); setTimeout(() => startCzas(), 2500); }
  const ndZap = czytaj(L_ND, null);
  if (ndZap && naStronie('/list_integrations.php') && (!ndZap.host || ndZap.host === location.host)) setTimeout(nadBieg, 2500);
  else if (localStorage.getItem('sndNadawcaStart') && naStronie('/list_integrations.php')) { localStorage.removeItem('sndNadawcaStart'); setTimeout(() => startNadawca(), 2500); }
  if (zad() && !zad().pauza) setTimeout(silnik, 2500);
})();