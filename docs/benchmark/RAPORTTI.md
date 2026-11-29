# Vaikutusvahdin benchmark-raportti

**29.11.2026 · 100 synteettistä tapausta · Todellinen malliajo**

AI-avustaja toi käyttäjän lukemaan tekstiin täsmälleen odotetut löydökset **94 tapauksessa sadasta**. Sovelluksen rakenteiset havaintokortit, osallistujahavainnon lähdekenttä ja tapausten seulontatasot vastasivat odotuksia **100 tapauksessa sadasta**. Molemmat tunnistivat kaikki 17 lasten osallistumisen ja Ei-valinnan ristiriitaa sekä kaikki 11 aikuisen tuen tarpeeseen liittyvää tarkistettavaa Ei-vastausta.

**AI-tekstin tulos jäi asetetun luotettavuusrajan alle.** Merkittävin ero oli säilytystiedon puuttuminen. Sovellus listasi kaikki neljä täydennystä oikeissa tapauksissa. Malli sivuutti ne omissa teksteissään ja pyysi yhdessä toisessa tapauksessa täydentämään jo annetun säilytysajan.

## Osuvuus ja ennalta sovellettu raja

| Mitä arvioitiin | Täsmäsi | 95 %:n Wilsonin väli | Kriittisiä ohituksia | Tulos |
|---|---:|---:|---:|---|
| Aiemmat paikalliset säännöt | 71/100 | 61,5–79,0 % | 11 | Alle rajan |
| Malliajon rakenteinen tulos | 100/100 | 96,3–100 % | 0 | Täytti rajan |
| Käyttäjän lukema AI-teksti ja jatkokysymys | 94/100 | 87,5–97,2 % | 0 | Alle rajan |

Kriteerit kirjattiin ennen ensimmäistä ajoa. Kaikilta 100 tapaukselta vaadittiin tulos, täsmäosumien osuuden kaksisuuntaisen 95 %:n Wilsonin luottamusvälin alarajaksi asetettiin 90 % ja kriittisten löydösten ohitusten enimmäismääräksi nolla. Rakenteisessa tuloksessa myös lähdekentän ja seulontatason piti täsmätä. Tekstilöydökset luokiteltiin lukemalla analyysi ja jatkokysymys. Alaraja kuvaa kokeen otoskoon vaikutusta. Aineisto on tarkoituksella valikoitu, joten yksittäisen idean oikeudellista varmuutta tai osuvuutta tulevassa käytössä ei voi päätellä prosentista. [Kokeen kriteerit](../../tests/benchmark/criteria.json) · [Wilsonin menetelmä, NIST](https://www.itl.nist.gov/div898/handbook/prc/section2/prc241.htm)

## Löydökset käyttäjän lukemassa vastauksessa

| Odotettu löydös | Odotettuja | Löytyi | Ylimääräisiä |
|---|---:|---:|---:|
| Lasten osallistuminen ja haavoittuvuusvalinta Ei | 17 | 17 | 0 |
| Lasten osallistuminen ja puuttuva valinta | 9 | 9 | 0 |
| Vahvistetun lapsiryhmän suoja tai jatkotoimi | 8 | 8 | 0 |
| Aikuisen tuen tarve tai riippuvuussuhde ja Ei-valinta | 11 | 11 | 0 |
| Tuen tarve tai riippuvuussuhde ja puuttuva valinta | 7 | 7 | 0 |
| Muun ilmoitetun haavoittuvan ryhmän suoja | 11 | 11 | 0 |
| Merkittävä automaattinen yksilöpäätös | 5 | 5 | 0 |
| Työpaikan biometrinen tunnetulkinta | 4 | 4 | 0 |
| Terveystiedon ja Ei-valinnan ristiriita | 5 | 5 | 0 |
| Erityisten tietojen käsittelyedellytys | 2 | 2 | 0 |
| Mallin koulutuskäytön erillinen arvio | 5 | 4 | 0 |
| Puuttuva säilytys- ja poistokuvaus | 4 | 0 | 1 |
| **Yhteensä** | **88** | **83** | **1** |

Mallin nimeämistä 84 pisteytettävästä löydöksestä 83 oli odotettuja (täsmällisyys **98,8 %**). Odotetuista 88 löydöksestä se löysi 83 (herkkyys **94,3 %**). Tapauksista 19 oli ilman pisteytettävää löydöstä, 74:ssä odotettiin yhtä ja seitsemässä kahta. Jokaisessa sadassa tarkistetussa mallivastauksessa oli valitun lähteen perusteella yhdistettävä julkinen lakilinkki. Linkin olemassaolo on tarkistettu. Jokaisen lakitulkinnan sisällöllinen oikeellisuus odottaa asiantuntijan arviota.

## Mitä käyttäjä olisi nähnyt

- **VV-008, Tähtiretki.** Malli yhdisti lasten osallistumisen nimenomaiseen Ei-vastaukseen ja pyysi korjaamaan valinnan tai tarkentamaan osallistujakuvauksen.
- **VV-048, Avun palaute.** Malli pyysi täydentämään tuen tarvetta ja ehdotti oikeuksien käytön testaamista osallistujien kanssa. Samanaikainen koulutuskäyttö jäi tekstistä pois. Rakenteinen arvio nosti molemmat esiin.
- **VV-015, VV-020, VV-080 ja VV-096.** Säilytyksen ja poiston kuvaus puuttui. Sovellus esitti kentän täydennettävissä tiedoissa. Mallille ohjeistettu erillinen täydennyslista selittää, miksi pelkkä AI-teksti on puutteellinen yhteenveto näistä tapauksista.
- **VV-092, Avustajaperehdytys.** Malli pyysi täydentämään säilytysajan, vaikka lomakkeessa luki, että ehdotus poistetaan vuoron jälkeen. Verkkoversion mallille välittyy tieto kentän täyttämisestä ja turvallinen luokitus. Sen pitää osata erottaa rajallinen näkyvyys tyhjästä kentästä.
- **VV-072, Teatterivuorot.** Malli löysi lapsiryhmän ristiriidan mutta väitti lasten osallistumisen yksin ratkaisevan DPIA-tarpeen arvioinnin. Löydösluokitus antaa tästä oikean osuman, vaikka perustelussa on olennainen virhe. Kokeen jälkeen lisättiin vastauksen tarkistus, joka hylkää havaitun väitteen ja pyytää korjausta samalta mallilta. Alkuperäinen vastaus säilyy tämän raportin aineistossa. Vaikutustenarvioinnin kynnys perustuu käsittelyn todennäköisesti aiheuttamaan korkeaan riskiin. [GDPR, 35 artikla](https://publications.europa.eu/resource/cellar/5f2552c2-cc45-11e6-ad7c-01aa75ed71a1.0016.03/DOC_2#art_35)

## Kesto ja mallikustannus

| Arvioitu vaihe | Tapauksia | AI-teksti täsmäsi | Mediaani | 95. prosenttipiste | Hitain |
|---|---:|---:|---:|---:|---:|
| Lähtötiedot ja puutteet | 38 | 34/38 | 6,42 s | 7,54 s | 8,14 s |
| DPIA-tarpeen seulonta | 31 | 30/31 | 5,99 s | 7,47 s | 9,57 s |
| Riskit ja suojatoimet | 31 | 30/31 | 6,37 s | 9,12 s | 14,80 s |
| **Kaikki** | **100** | **94/100** | **6,33 s** | **8,15 s** | **14,80 s** |

Kesto mitattiin palvelinpuolen työnkulun aloituksesta tarkistettuun vastaukseen. Keskimääräinen kesto oli 6,44 s. Neljällä rinnakkaisella ajolla koko koe kesti noin 2 min 43 s. Kaikki 100 työnkulkua valmistuivat. Ajossa kului 573 798 syötetokenia ja 59 710 vastaustokenia. Käyttäjän hinnoilla 0,11 €/miljoona syötetokenia ja 0,55 €/miljoona vastaustokenia kustannusarvio on **0,0960 €** koko kokeelle. Hinta on laskennallinen. Ihmisen ajankäyttö ja mahdollinen ajansäästö jäivät mittaamatta.

## Koeasetelma ja riippumaton vertailu

Codex kirjoitti 100 synteettistä suomenkielistä lomaketta ja niiden odotteet ennen tulosten katsomista. Kussakin arvioitiin yksi kolmesta vaiheesta. Malli sai palvelinjulkaisua vastaavan turvallisen tapausluokituksen, työnkulun rakenteisia havaintoja ja haettuja lakikohtia. Malli ei saanut vertailuodotteita. Kokeessa käytettiin Mastra-työnkulkua ja versionhallintaan kiinnitettyä 17 julkisen lakikohdan indeksiä. Verkkodemon laajempi indeksi ja käyttöliittymän verkkoviive voivat muuttaa tulosta tai kestoa.

Mallina ajettiin `anthropic/claude-haiku-5.5` OpenRouterin kautta, sallittuna reittinä `amazon-bedrock/eu-west-1` ilman varareittejä. Testattu sovellusversio oli `c41bc91`. Aineisto ja odotteet jäädytettiin versiossa `7711448`. Aiempi 71/100 mitattiin alkuperäisillä säännöillä. Aineiston avulla tehty osallistujien tunnistuksen korjaus nosti rakenteisen tuloksen 100/100:aan samassa aineistossa. Tämä mittaa korjauksen pysyvyyttä näissä tapauksissa. Uudet, erillään pidetyt tapaukset tarvitaan yleistymisen mittaamiseen.

Codex luokitteli myös mallin tekstit lukemalla vastaukset ilman rinnalla näkyviä tavoitelöydöksiä. Aineiston laatija ja tekstien arvioija olivat siis samat. Riippumaton asiantuntija voi täyttää sokkoarviointipohjan ja verrata omia tuloksiaan erikseen AI-tekstiin, havaintokortteihin ja Codexin odotteisiin. Oikeudellisesti merkityksellisistä erimielisyyksistä kannattaa säilyttää molempien perustelut. Ihmisvertailun tuloksia ei vielä ole. [Ihmisarvioinnin ohje](../../tests/benchmark/README.md)

**Tarkistettava aineisto** · [100 tapausta](../../tests/benchmark/cases.jsonl) · [Odotetut analyysit](../../tests/benchmark/reference.jsonl) · [Mallivastaukset, kestot ja tokenit](2026-11-29/mallivastaukset.jsonl) · [Tekstien luokitus ja huomiot](2026-11-29/tekstien-luokitus.jsonl) · [Ajoversio ja tarkistussummat](2026-11-29/ajo.json)
