# Vaikutusvahti

Tietosuoja-asiantuntijan työpöytä synteettisen idean alustavaan arviointiin. Haastattelussa itsenäisesti arvioitava minimidemo on lähtötietojen keruu ja puutteiden tunnistus. Seulonta sekä riskien ja suojatoimien luonnostelu ovat kokeiltavia jatkovaiheita. Ihminen tarkistaa lähteet ja perustelee seuraavan toimen. Rekisterinpitäjä vastaa päätöksestä.

[Avaa GitHub Pagesin staattinen demo](https://jukakoski.github.io/vaikutusvahti-demo/)

## Kokeile kolmessa minuutissa

1. Valitse keramiikkapajan paikkavaihto, tuo synteettinen JSON tai valitse **Uusi tapaus**. Tarkasta 18 kenttää. Totuusarvoissa erotetaan *Ei annettu*, *Kyllä* ja *Ei*. Lista-arvoja voi lisätä ja poistaa riveittäin.
2. Paina **Arvioi lähtötiedot**. Palvelinversiossa AI arvioi tapausta. Sääntöarvio on erikseen nimetty vaihtoehto. Avaa havainnon lakikohta. Tarkista seuraava tehtävä ja sen vastuurooli. Kokeile myös tunnetulkkia ja avustushakemuksen automaattiratkaisua. Niissä ilmenee eri oikeudellinen este.
3. Siirry mihin tahansa vaiheeseen. Kirjaa tuloksen yhteydessä tarkistajan rooli, perustelu ja jatkotoimi. Vihreä merkki kertoo nykyversion AI-arvion ihmistarkistuksesta. Tulosta tarkistettu yhteenveto tai tallenna se tulostusikkunasta PDF-tiedostoksi. Muutos lähtötietoihin vanhentaa aikaisemmat tulokset. Sivun päivitys tyhjentää istunnon.

## Paikallinen täysi versio

Tarvitset Node.js 24:n (vähintään 24.14). Peruskäynnistys toimii mukana toimitetulla julkisten lakikohtien indeksillä.

```sh
npm ci --ignore-scripts
npm run build
npm start
```

Avaa [paikallinen työpöytä](http://127.0.0.1:4181/). Anna OpenRouter-avain omassa päätteessä komennolla `npm run avain` tai aseta palvelinprosessin `OPENROUTER_API_KEY`. Paikallinen avaintiedosto luodaan käyttöoikeudella 0600. Käytä vain harjoitustietoja.

**Paikallinen lähdekirjasto.** Asenna Python 3.10+ ja `python3 -m pip install -r scripts/requirements.txt` omaan virtuaaliympäristöön. Aseta `.env.local`-tiedostoon `VV_LEGAL_PDF` ja `VV_ETHICS_PDF` paikallisten PDF-tiedostojen absoluuttisiksi poluiksi. Tarvittaessa aseta `VV_PYTHON` virtuaaliympäristön Pythonin poluksi. Aja `npm run index` ja käynnistä palvelin uudelleen. Indeksointi lukee eettisen liitteen julkiset viitelinkit, ajantasaiset Finlex-pykälät sekä EU:n julkaisutoimiston lakitekstit. Indeksi sijaitsee tämän koneen ohitetussa `.local-data`-hakemistossa. Liitesivut luetaan muistiin käynnistettäessä. [Lähdehaun ja mallireitin toteutus](ADR.md)

## Julkaisutasot

| Versio | Arviointi | Lähteet ja tiedonkulku |
|---|---|---|
| Paikallinen | Mastra, kolme vaiheohjetta, Claude Haiku 5.5 tai erikseen valittu sääntöarvio | Oma selain ja loopback-palvelin käsittelevät tapausta. Mallille lähtee julkinen esimerkki tai rajattu luokitus sekä julkista lakitietoa. |
| GitHub Pages | Sääntöpohjainen staattinen demo | Selain hoitaa tuonnin, vaiheet, tarkistukset ja tulostuksen. |
| Next.js-palvelinjulkaisu | Reaaliaikainen AI suojatulla palvelinreitillä | Selain muodostaa tuonnista luokituksen. Palvelin hyväksyy valmiin esimerkin tunnuksen tai rajatut luokitukset. Julkaistava lakihakemisto sisältää vain julkisia säädöskohtia. |

Palvelinjulkaisun komennot ovat `npm run build:hosted` ja `npm run start:hosted`. Anna palvelimelle salaisuuksina `OPENROUTER_API_KEY` sekä `VV_DEMO_ACCESS` (demon käyttökoodi). `VV_PUBLIC_ORIGIN` määrittää tarvittaessa julkisen HTTPS-osoitteen välityspalvelimen takana. Malli on lukittu tunnukseen `anthropic/claude-haiku-5.5`, OpenRouterin yleiseen yhdyskäytävään ja tarjoajaan `amazon-bedrock/eu-west-1`. Varareitit on estetty. [OpenRouterin EU-mallin päätepisteet](https://eu.openrouter.ai/api/v1/models/anthropic/claude-haiku-5.5/endpoints)

## Testit ja rajat

Codex toteutti sovelluksen, itse kirjoitetut esimerkit ja testit. TypeScript, Next.js, React ja shadcn/ui:n Radix-välilehdet muodostavat käyttöliittymän. Mastra hoitaa lähdehaun ja varsinaisen malliarvion palvelimella. GitHub Actions ajaa lintin, tyypityksen, yksikkö- ja selaintestit, riippuvuusauditoinnin, Semgrepin sekä Gitleaksin Git-historialle ja Pages-koosteelle. Yksityisen tiedoston ja muistiinpanon tuontikoe ajetaan vain paikallisesti antamalla testiprosessille `VV_TEST_CASE` ja `VV_TEST_NOTE`. [Tarkistusten ajohistoria](https://github.com/jukakoski/vaikutusvahti-demo/actions)

Suurin riski on liian varma arvio niukasta kuvauksesta. Sanastohaku voi ohittaa merkityksen tai löytää epärelevantin kohdan. Malli voi tulkita oikeankin lähteen väärin. Rooli ja tarkistus ovat harjoituksen omia kirjauksia. Seuraavassa kokeessa riippumaton tietosuoja-asiantuntija vertaisi varoituksia ja perusteluja omiin arvioihinsa sekä mittaisi puuttuvien kriittisten havaintojen osuuden.

## Docker Compose

Tee palvelimelle käyttöoikeudella 0600 luettava `.env` ja anna siinä `OPENROUTER_API_KEY` ja `VV_DEMO_ACCESS`. Aja samassa hakemistossa `docker compose up -d --build`. Sovellus kuuntelee portissa 3000. Ohjaa oman domainin HTTPS-liikenne porttiin 3000 ja välitä alkuperäinen Host-otsake tai määritä `VV_PUBLIC_ORIGIN`. Käyttökoodi suojaa maksullista mallireittiä. Julkinen HTTP-osoite näyttää lomakkeen ja sääntöarvion. Käyttökoodin voi lähettää HTTPS-yhteydellä tai SSH-tunnelin kautta paikallisosoitteesta.

Pienen palvelimen kuorman keventämiseksi kuvan voi rakentaa toisella koneella kohteen arkkitehtuurille, siirtää komennolla `docker save` ja ladata palvelimella komennolla `docker load`. Käynnistä valmis kuva komennolla `docker compose up -d --no-build`. Malliavain annetaan vasta käynnistyksessä. Dockerin rakennuskonteksti sisältää erikseen luetellut sovellustiedostot.

**Toteutunut koestus 29.11.2026.** Kaikki kolme vaihetta suoritettiin oikealla Haiku 5.5 -mallilla. UpCloudin selaintestissä uusi synteettinen idea sai kolme HTTP 200 -vastausta ja kolme avattavaa lakiviitettä. Verkkopyynnöistä tarkastettiin, että lomakkeen vapaa koeteksti jäi selaimeen. Ihmistarkistukset näkyivät PDF-tulosteessa 3/3. Erillisessä paikallisessa testissä verrattiin tuonnin kaikkia 18 arvoa alkuperäiseen tiedostoon. Mallireitin ensitestissä erillinen EU-yhdyskäytävä vaati toisen tilaustason ja lyhyt tulosteraja katkaisi vastauksia. Nykyinen reitti ja tulosteraja koestettiin korjausten jälkeen. Testi osoittaa teknisen toiminnan. Mallin oikeudellista osumatarkkuutta ei mitattu.
