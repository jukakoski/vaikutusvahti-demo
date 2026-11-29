# Vaikutusvahti

Tietosuoja-asiantuntijan työpöytä synteettisen idean alustavaan arviointiin. Haastattelussa itsenäisesti arvioitava minimidemo on lähtötietojen keruu ja puutteiden tunnistus. Seulonta sekä riskien ja suojatoimien luonnostelu ovat kokeiltavia jatkovaiheita. Ihminen tarkistaa lähteet ja perustelee seuraavan toimen. Rekisterinpitäjä vastaa päätöksestä.

[Avaa GitHub Pagesin staattinen demo](https://jukakoski.github.io/vaikutusvahti-demo/)

## Kokeile kolmessa minuutissa

1. Kirjaudu palvelindemoon sovitulla salasanalla. Selain muistaa kirjautumisen 90 päivää. Valitse keramiikkapajan paikkavaihto, tuo synteettinen JSON tai valitse **Uusi tapaus**. Tarkasta 18 kenttää. Totuusarvoissa erotetaan *Ei annettu*, *Kyllä* ja *Ei*. Lista-arvoja voi lisätä ja poistaa riveittäin. Kentän vieressä oleva infokuvake näyttää täyttöohjeen ja esimerkin hiirellä, näppäimistöllä tai napauttamalla.
2. Täytä vasemman palstan **Syötä lähtötiedot** -lomake. Sama lomake on käytettävissä kaikissa vaiheissa. Keskellä näkyy valitun vaiheen tulos ja oikealla sen avustaja. Säädä palstojen kokoa vetämällä jakajaa tai kohdistamalla siihen näppäimistöllä ja painamalla nuolinäppäintä. Puhelimessa valitset vaiheen ylhäältä ja vaihdat Lomake- ja Tulokset-välilehtien välillä. Avaa avustaja alareunasta. Pienennä se seurataksesi arvioinnin etenemistä lomakkeelta tai avaa valmistunut arvio painikkeesta **Näytä tulos**. Paina **Arvioi lähtötiedot**. Yksi annettu vastaus riittää osittaiseen arvioon. Täydennä erikseen luetellut pakolliset kohdat, kun tieto on saatavilla. Arvioinnin aikana lomake lukittuu ja näet lähdehaun, arvion laatimisen ja viitetarkistuksen etenemisen. Avustaja näyttää työvaiheiden keston ja kokonaisajan. Valmistuneen ajon työvaiheista voit verrata mitattua aikaa omaan arvioosi saman luonnoksen tekemisestä käsin. Jonotus sisältyy palvelimen kokonaisaikaan. Vertailu rajautuu luonnoksen laatimiseen. Verkkodemossa saat AI-avustajan perustelun, tarkentavan kysymyksen ja kyseisen ajon tokenikulut. Hinta-arvio käyttää syötteelle 0,11 euroa ja vastaukselle 0,55 euroa miljoonaa tokenia kohti. Paikallisessa työpöydässä voit valita myös sääntöarvion. Avaa havainnon lakikohta. Tarkista seuraava tehtävä ja sen vastuurooli. Kokeile myös tunnetulkkia ja avustushakemuksen automaattiratkaisua. Niissä ilmenee eri oikeudellinen este.
3. Toisen välilehden ylin tulos kertoo, onko DPIA:n tarpeesta selviä viitteitä, jääkö arvio auki tai jäivätkö selvät viitteet tunnistamatta. Tulos perustuu lomakkeen seulontakriteereihin. AI-avustaja perustelee havaintoja ja rekisterinpitäjä tekee lopullisen ratkaisun. Siirry mihin tahansa vaiheeseen. Kirjaa tuloksen yhteydessä tarkistajan rooli, perustelu ja jatkotoimi. Varoituskolmio kertoo avoimesta havainnosta ja vihreä tarkistusmerkki siitä, ettei vaiheessa tunnistettu varoituksia. Ihmisen tekemä tarkistus näkyy erikseen. Tulosta tarkistettu yhteenveto tai tallenna se tulostusikkunasta PDF-tiedostoksi. Muutos lähtötietoihin vanhentaa aikaisemmat tulokset. Tulosta ennen sivun päivittämistä. Sivun päivitys tyhjentää tapauksen ja tarkistukset, ja kirjautuminen säilyy.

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
| Next.js-palvelinjulkaisu | Reaaliaikainen AI suojatulla palvelinreitillä | Selain muodostaa tuonnista luokituksen. Palvelin hyväksyy valmiin esimerkin tunnuksen tai rajatut luokitukset. Oma lähdehakukontti hakee lakikohtia ja julkisia taustaohjeita. Yksityiset liitteet avautuvat paikallisversiossa. |

Malli on lukittu tunnukseen `anthropic/claude-haiku-5.5`, OpenRouterin yleiseen yhdyskäytävään ja tarjoajaan `amazon-bedrock/eu-west-1`. Varareitit on estetty. [OpenRouterin EU-mallin päätepisteet](https://eu.openrouter.ai/api/v1/models/anthropic/claude-haiku-5.5/endpoints)

## Vaikutusvahti Codexiin ja Claude Codeen

Yksi asennettava plugin yhdistää koodipohjan DPIA-katselmuksen, suojatoimien arvioinnin ja MCP-yhteyden julkiseen lakihakuun. [Asennus ja käyttö](mcp/README.md)

## Testit ja rajat

100 itsenäisen synteettisen tapauksen kokeessa verrattiin oikean mallin kirjoittamaa arviota ja sovelluksen rakenteisia havaintoja etukäteen kirjattuihin odotuksiin. Raportissa on osuvuus, puuttuvat ja ylimääräiset löydökset, kestot sekä kustannusarvio. [Benchmark v2 ja päättelytasojen vertailu](docs/benchmark/RAPORTTI-V2.md) · [Ensimmäinen benchmark](docs/benchmark/RAPORTTI.md) · [Uusinta-ajo ja ihmisen sokkoarviointi](tests/benchmark/README.md)

Codex toteutti sovelluksen, itse kirjoitetut esimerkit ja testit. TypeScript, Next.js, React ja shadcn/ui:n Radix-välilehdet muodostavat käyttöliittymän. Mastra hoitaa lähdehaun ja varsinaisen malliarvion palvelimella. GitHub Actions ajaa lintin, tyypityksen, yksikkö- ja selaintestit, riippuvuusauditoinnin, Semgrepin sekä Gitleaksin Git-historialle ja Pages-koosteelle. Yksityisen tiedoston ja muistiinpanon tuontikoe ajetaan vain paikallisesti antamalla testiprosessille `VV_TEST_CASE` ja `VV_TEST_NOTE`. [Tarkistusten ajohistoria](https://github.com/jukakoski/vaikutusvahti-demo/actions)

Suurin riski on liian varma arvio niukasta kuvauksesta. Sanastohaku voi ohittaa merkityksen tai löytää epärelevantin kohdan. Malli voi tulkita oikeankin lähteen väärin. Rooli ja tarkistus ovat harjoituksen omia kirjauksia. Seuraavassa kokeessa riippumaton tietosuoja-asiantuntija vertaisi varoituksia ja perusteluja omiin arvioihinsa sekä mittaisi puuttuvien kriittisten havaintojen osuuden.

## Docker Compose

Aja projektihakemistossa seuraavat komennot. Ensimmäinen komento kysyy demon salasanan ja uudella palvelimella myös OpenRouter-avaimen piilotetusti. Salasanasta tallentuu scrypt-tiiviste. Istunto käyttää 90 päivän salattua HttpOnly-evästettä. Säilytä palvelimen omat asetukset ja istuntosalaisuus suojatussa `.env`-tiedostossa.

```sh
python3 scripts/configure-host.py --https-host oma.verkkotunnus.fi
docker compose up -d --build --wait
```

Ohjaa oma HTTPS-välityspalvelin web-palvelun porttiin 3000 ja välitä alkuperäinen Host sekä X-Forwarded-Proto. Osoita domainin DNS välityspalvelimeen. Vaihtoehtoisesti asennus voi hoitaa varmenteen itse. Anna tällöin asetuskomennolle lisäksi `--own-proxy` ja ohjaa domainin portit 80 ja 443 tälle koneelle. UpCloudin demopalvelin käyttää alla kuvattua automaattista julkaisua.

RAG-palvelu on sisäverkossa. Mukana tulee 17 virallisen lainkohdan aloitusindeksi. Muodosta verkkodemon laajempi indeksi julkisista lähteistä alla olevilla komennoilla Python-riippuvuuksien asennuksen jälkeen. Komento lukee seitsemän julkista verkko-osoitetta ja 12 säädöstä. Sovellus näyttää verkko-ohjeista lähteen ja otsikon. Anna lähdehakukontille indeksitiedoston lukuoikeus.

```sh
python3 scripts/index-sources.py --public-only --output rag-index/index.json
chmod 755 rag-index && chmod 644 rag-index/index.json
docker compose restart rag
```

**Toteutunut koestus 29.11.2026.** Kaikki kolme vaihetta suoritettiin oikealla Haiku 5.5 -mallilla. UpCloudin selaintestissä uusi synteettinen idea sai kolme HTTP 200 -vastausta ja kolme avattavaa lakiviitettä. Verkkopyynnöistä tarkastettiin, että lomakkeen vapaa koeteksti jäi selaimeen. Ihmistarkistukset näkyivät PDF-tulosteessa 3/3. Erillisessä paikallisessa testissä verrattiin tuonnin kaikkia 18 arvoa alkuperäiseen tiedostoon. Mallireitin ensitestissä erillinen EU-yhdyskäytävä vaati toisen tilaustason ja lyhyt tulosteraja katkaisi vastauksia. Nykyinen reitti ja tulosteraja koestettiin korjausten jälkeen. Testi osoittaa teknisen toiminnan. Mallin oikeudellista osumatarkkuutta ei mitattu.

## Automaattinen julkaisu UpCloudiin

Työpöydän alareunan **Julkaisun tarkistukset** avaa kyseisen version GitHub Actions -ajon. Päähaaran julkaisu etenee seuraavasti.

1. Laatutarkistus ajaa lintin, tyypityksen, yksikkötestit, kolme Next.js-koostetta ja selaintestit.
2. Tietoturvatarkistus ajaa Semgrepin projektin säännöillä, npm-riippuvuusauditoinnin ja Gitleaksin Git-historialle sekä staattiselle sivustolle. Epäonnistunut tarkistus pysäyttää julkaisun.
3. Actions rakentaa web- ja RAG-kuvat, käynnistää ne koetta varten ja julkaisee tarkistetut kuvat GitHubin konttirekisteriin. Kumpikin saa commit-kohtaisen tunnisteen sekä päivittyvän tunnisteen `web` tai `rag`. Pages saa erillisen staattisen koosteen.
4. UpCloudin Watchtower tarkistaa 60 sekunnin välein juuri Vaikutusvahdin kaksi merkittyä konttia. Se hakee muuttuneen kuvan ja luo vastaavan kontin uudelleen. Päivitykseen voi liittyä lyhyt käyttökatko. Istuntoavain ja palvelinasetukset säilyvät palvelimella ja julkinen hakuindeksi erillisessä hakemistossa.

Asenna palvelimelle molemmat Compose-tiedostot, palvelimen oma suojattu `.env` ja julkinen hakuindeksi. Käynnistä jakelu seuraavasti.

```sh
docker compose -f compose.yaml -f compose.release.yaml up -d --no-build --wait
docker compose -f compose.yaml -f compose.release.yaml logs --tail=20 watchtower
```

Watchtower käyttää Dockerin hallintaliitäntää, mikä antaa sille laajat oikeudet palvelimella. Sen oma versio on lukittu kuvan tiivisteeseen. Rajaus tunnisteella ja sovelluskohtaisella nimellä pitää muut palvelut automaattipäivityksen ulkopuolella. Edelliseen julkaisuun voi palata pysäyttämällä Watchtowerin ja valitsemalla molemmille kuville saman aiemman commitin tunnisteet `web-<sha>` ja `rag-<sha>`.

Dependabot tarkistaa viikoittain npm-, Python-, Docker-, Compose- ja GitHub Actions -riippuvuudet. Ylläpitäjä voi avata hälytyksestä tai päivitysehdotuksesta tiketin, liittää siihen korjattavan version ja antaa työn agentille. Muutosehdotukset käyvät läpi saman laatu- ja tietoturvatarkistuksen. [Riippuvuuksien päivitysehdotukset](https://github.com/jukakoski/vaikutusvahti-demo/pulls?q=is%3Apr+author%3Aapp%2Fdependabot)

Harjoitusdemon ylätunnisteessa näkyy hyvinvointialueen julkisella verkkosivustolla käyttämä tunnus alkuperäisissä väreissään. [Päijät-Hämeen hyvinvointialue](https://paijatha.fi/)
