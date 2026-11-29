# Vaikutusvahti

Vaikutusvahti on prototyyppi (PoC), joka auttaa tietosuoja-asiantuntijaa arvioimaan henkilötietojen käsittelyä digitaalisissa palveluissa ja tietojärjestelmissä. Arvioitava ratkaisu voi olla esimerkiksi ilman tekoälyä toimiva ajanvarausjärjestelmä tai tekoälyä hyödyntävä palvelu.

Demossa arvioija kuvaa synteettisen tapauksen. Työkalu tunnistaa puuttuvia ja ristiriitaisia lähtötietoja, seuloo tietosuojan vaikutustenarvioinnin (DPIA) tarvetta ja luonnostelee suojatoimia tunnistetuille riskeille. Vaikutusvahdin tekoälyavustaja perustelee havaintoja ja esittää tarkentavan kysymyksen. Rekisterinpitäjä vastaa lopullisesta päätöksestä.

## Demovideo

<a href="https://www.youtube.com/watch?v=Dg_bjC-Xi9I"><img src="https://i.ytimg.com/vi/Dg_bjC-Xi9I/maxresdefault.jpg" alt="Katso Vaikutusvahdin demovideo YouTubessa" width="640"></a>

[▶ Katso YouTubessa (4:56)](https://www.youtube.com/watch?v=Dg_bjC-Xi9I)

## Kokeile kolmessa minuutissa

Avaa sovellus ja kirjaudu demon salasanalla. [vaikutusvahti.aisoft.fi](https://vaikutusvahti.aisoft.fi/)

1. Valitse **Harjoitustapaus**-valikosta **Vuoron tunnetulkki**. Tässä esimerkissä työnantaja haluaa päätellä työntekijöiden tunteita kamerakuvasta.
2. Paina **Arvioi lähtötiedot**. Etsi tuloksista lakivaroitus **Selvitä tunteiden päättelyn kielto** ja avaa sen lainkohta.
3. Valitse **Arvioijan rooli**. Kirjoita **Perustelu ja jatkotoimi** -kenttään, mitä tapauksessa pitäisi selvittää, ja paina **Kirjaa tarkistus**. Voit nyt tulostaa tarkistetun yhteenvedon.

<details>
<summary>Palvelindemon, paikallisversion ja mobiilinäkymän käyttöohjeet</summary>

1. Kirjaudu palvelindemoon sovitulla salasanalla. Selain muistaa kirjautumisen 90 päivää. Valitse keramiikkapajan paikkavaihto, tuo synteettinen JSON tai valitse **Uusi tapaus**. Tarkasta 18 kenttää. Totuusarvoissa erotetaan *Ei annettu*, *Kyllä* ja *Ei*. Lista-arvoja voi lisätä ja poistaa riveittäin. Kentän vieressä oleva infokuvake näyttää täyttöohjeen ja esimerkin hiirellä, näppäimistöllä tai napauttamalla.
2. Täytä vasemman palstan **Syötä lähtötiedot** -lomake. Sama lomake on käytettävissä kaikissa vaiheissa. Keskellä näkyy valitun vaiheen tulos ja oikealla sen avustaja. Säädä palstojen kokoa vetämällä jakajaa tai kohdistamalla siihen näppäimistöllä ja painamalla nuolinäppäintä. Puhelimessa valitset vaiheen ylhäältä ja vaihdat Lomake- ja Tulokset-välilehtien välillä. Avaa avustaja alareunasta. Pienennä se seurataksesi arvioinnin etenemistä lomakkeelta tai avaa valmistunut arvio painikkeesta **Näytä tulos**. Paina **Arvioi lähtötiedot**. Yksi annettu vastaus riittää osittaiseen arvioon. Täydennä erikseen luetellut pakolliset kohdat, kun tieto on saatavilla. Arvioinnin aikana lomake lukittuu ja näet lähdehaun, arvion laatimisen ja viitetarkistuksen etenemisen. Avustaja näyttää työvaiheiden keston ja kokonaisajan. Valmistuneen ajon työvaiheista voit verrata mitattua aikaa omaan arvioosi saman luonnoksen tekemisestä käsin. Jonotus sisältyy palvelimen kokonaisaikaan. Vertailu rajautuu luonnoksen laatimiseen. Verkkodemossa saat AI-avustajan perustelun, tarkentavan kysymyksen ja kyseisen ajon tokenikulut. Hinta-arvio käyttää syötteelle 0,11 euroa ja vastaukselle 0,55 euroa miljoonaa tokenia kohti. Paikallisessa työpöydässä voit valita myös sääntöarvion. Avaa havainnon lakikohta. Tarkista seuraava tehtävä ja sen vastuurooli. Kokeile myös tunnetulkkia ja avustushakemuksen automaattiratkaisua. Niissä ilmenee eri oikeudellinen este.
3. Toisen välilehden ylin tulos kertoo, onko DPIA:n tarpeesta selviä viitteitä, jääkö arvio auki tai jäivätkö selvät viitteet tunnistamatta. Tulos perustuu lomakkeen seulontakriteereihin. AI-avustaja perustelee havaintoja ja rekisterinpitäjä tekee lopullisen ratkaisun. Siirry mihin tahansa vaiheeseen. Kirjaa tuloksen yhteydessä tarkistajan rooli, perustelu ja jatkotoimi. Varoituskolmio kertoo avoimesta havainnosta ja vihreä tarkistusmerkki siitä, ettei vaiheessa tunnistettu varoituksia. Ihmisen tekemä tarkistus näkyy erikseen. Tulosta tarkistettu yhteenveto tai tallenna se tulostusikkunasta PDF-tiedostoksi. Muutos lähtötietoihin vanhentaa aikaisemmat tulokset. Tulosta ennen sivun päivittämistä. Sivun päivitys tyhjentää tapauksen ja tarkistukset, ja kirjautuminen säilyy.

</details>

## Tekninen kuvaus

UpCloudissa React-frameworkilla toteutettu työpöytä näyttää sääntöjen tunnistamat havainnot, mallin kirjoittaman perustelun ja tarkentavan kysymyksen. Paikallisessa versiossa arvioinnin hoitaa oman koneen Node.js-palvelin, joka voi hakea lähteitä myös paikallisista PDF-liitteistä. [Paikallinen käynnistys](#paikallinen-täysi-versio) · [CI/CD ja julkaisun tarkistukset](#cicd-ja-julkaisun-tarkistukset)

### UpCloudin arkkitehtuuri ja tietovirrat

Kun arvioija avaa osoitteen `vaikutusvahti.aisoft.fi`, nginx vastaanottaa HTTPS-pyynnön ja välittää sen UpCloud-palvelimen web-kontille. Myös koodiavustajan pyynnöt polkuun `/api/mcp` kulkevat nginxin kautta. Docker Compose ajaa UpCloudissa kolmea sovelluskonttia. Web tavoittaa sekä OpenRouterin että sisäverkon palvelut. MCP- ja RAG-kontit ovat vain Composen sisäisessä `search`-verkossa. [Konttikuvien rakennus](Dockerfile) · [Palvelut ja verkot](compose.yaml)

```mermaid
flowchart TB
    browser["Arvioijan selain"] -->|"/api/assess · istunto"| proxy["nginx<br/>vaikutusvahti.aisoft.fi"]
    client["Codex tai Claude Code"] -->|"/api/mcp · bearer-tunniste"| proxy
    proxy -->|"välittää pyynnön"| web
    subgraph host["UpCloud"]
        web["Web-kontti<br/>Next.js ja Mastra"] -->|"välittää MCP-kutsun"| mcp["MCP-kontti<br/>Koodiavustajan työkalut"]
        web -->|"arvion lähdehaku"| rag["RAG-kontti<br/>Sisäinen lähdehaku"]
        mcp -->|"lakihaku"| rag
    end
    web -->|"mallipyyntö"| router["OpenRouter"]
    router --> bedrock["Amazon Bedrock<br/>eu-west-1"]
```

1. **Selain rajaa syötteen.** Kun arvioija painaa **Arvioi lähtötiedot**, selain lähettää valitun vaiheen, kenttien tilat ja ennalta määritellyt luokat. Valmiin julkisen esimerkin tunnus antaa palvelimelle mahdollisuuden käyttää sen koko tekstiä. Itse kirjoitetun tai tuodun tapauksen vapaa teksti sekä tarkistajan perustelu jäävät selaimeen. [Profiilin muodostus](src/profile.ts) · [Istunnon ja pyynnön tarkistus](cloud/app/api/assess/route.ts)
2. **Säännöt tunnistavat puutteet.** Esimerkiksi tyhjä **Säilytys ja poisto** -kenttä tuottaa täydennyspyynnön. Mastran työnkulku pyytää RAG-kontilta havaintoon liittyvät lähteet. Malli saa sallitut lakiviitteet ja niihin liittyviä otteita. [Arviointisäännöt](src/review.ts) · [Työnkulku](server/workflow.ts)
3. **Malli perustelee, ihminen tarkistaa.** Web-palvelin kutsuu palvelinavaimella OpenRouterin yleistä yhdyskäytävää. Malli on `anthropic/claude-haiku-5.5` ja ainoa sallittu tarjoajareitti on `amazon-bedrock/eu-west-1`. Palvelin tarkistaa vastauksen rakenteen ja lähdetunnuksen. Virheelliseen vastaukseen voidaan pyytää yksi korjaus samalla reitillä. Jos tarkistus epäonnistuu uudelleen, selain näyttää virheen. Arvioija näkee sääntöhavainnot ja mallin perustelun, avaa lähteen ja kirjaa oman jatkotoimensa. [Mallikutsu ja vastauksen tarkistus](server/provider.ts) · [OpenRouterin tarjoajareitit](https://eu.openrouter.ai/api/v1/models/anthropic/claude-haiku-5.5/endpoints)

### RAG-kontin lähdehaku

Vaikutusvahdin RAG (retrieval-augmented generation) on projektin oma Node.js- ja TypeScript-palvelu. Se tekee sääntö- ja sanahakua muistissa olevasta JSON-indeksistä ilman vektoritietokantaa tai upotusmallia. Vain web- ja MCP-konteilla on sovelluksessa yhteys hakurajapintaan. Indeksin aineisto on julkista, ja suojatut asiakasrajapinnat voivat palauttaa siitä otteita. Yksityisten PDF-liitteiden haku kuuluu paikallisversioon. [RAG-palvelun toteutus](server/rag-service.ts) · [Paikallisten liitteiden haku](server/library.ts)

Python-skripti jäsentää Suomen säädökset pykäliksi, EU-säädökset artikloiksi ja verkko-ohjeet otsikoiduiksi tekstijaksoiksi. Se tallentaa tekstit, tunnisteet ja lähdeosoitteet indeksiin. RAG-kontti lukee indeksin käynnistyessään palvelimen hakemistosta, johon sillä on vain lukuoikeus. Jos tiedostoa ei ole, kontti käyttää kuvan mukana tulevaa 17 lainkohdan aloitusindeksiä. [Indeksointi](scripts/index-sources.py) · [Aloitusindeksi](server/public-law.json)

```mermaid
flowchart TB
    laws["Finlex ja EU-säädökset"] --> indexer["Python-indeksointi"]
    guides["Julkiset verkko-ohjeet"] --> indexer
    indexer --> file["rag-index/index.json"]
    file -->|"luku käynnistyessä"| rag["RAG-kontin muisti"]
    rag --> search["/search · arvioinnin lähteet"]
    rag --> lookup["/lookup · lakikohdan haku"]
    search --> review["Otteet ja viitteet<br/>web- tai MCP-kontille"]
    lookup --> citation["Lainkohta ja linkki<br/>MCP-kontille"]
```

`/search` saa arviointivaiheen ja rajatun profiilin. Haku valitsee ensin havaintotyyppiin liitetyt lainkohdat ja pisteyttää muut kohdat suomenkielisten sanojen alkuosien perusteella. Käyttöliittymä voi näyttää myös täydentävien verkko-ohjeiden otsikot ja linkit. Mallin lähdetyökalu saa vain arvioon valittuja lakikohtia. MCP:n `law_lookup` käyttää `/lookup`-reittiä, jolla kohdan voi hakea aiheella tai suoraan säädöksen ja pykälän tai artiklan tunnuksilla. [Hakualgoritmi](server/index.ts) · [Mallin lähdetyökalu](server/skills.ts)

**Lakimuutos tulee hakuun ylläpitäjän päivityksellä.** Projektissa ei ole ajastettua lakiseurantaa. Watchtower päivittää konttikuvia, ja erillinen indeksitiedosto säilyy palvelimella. Uusinta-ajossa indeksoija tarkistaa Finlexin ilmoittaman ajantasaversion päiväyksen ladatun XML:n tiedoista. EU-säädösten versiot on lukittu päivättyihin CELEX-tunnuksiin. Uuden EU-version käyttöönotto edellyttää myös tunnusten vaihtoa indeksoijassa ja haussa sekä siihen liittyvien sääntöjen, lähdeviitteiden ja aloitusindeksin tarkistamista. [Indeksin päivitysohje](#julkisen-rag-indeksin-päivitys)

### MCP koodiavustajalle

Vaikutusvahti-plugin antaa koodiavustajalle neljä työkalua Model Context Protocol (MCP) -rajapinnan kautta. `dpia_intake`, `dpia_screen` ja `dpia_risks` käyttävät samoja arviointisääntöjä kuin työpöytä. `law_lookup` palauttaa indeksistä esimerkiksi GDPR:n 35 artiklan otteen ja virallisen linkin. Koodiavustaja tutkii projektin omassa työtilassaan ja lähettää arviointiin vain kenttien tilat ja luokat. Next.js välittää pyynnön MCP-kontille, joka tarkistaa tunnisteen ja palauttaa havainnot ja viitteet. Asiakkaan oma avustaja kirjoittaa raportin ja lisää koodiviitteet. Tämä reitti toimii ilman OpenRouter-kutsua. [MCP-työkalujen toteutus](mcp/tools.mjs) · [Pluginin asennus ja käyttö](mcp/README.md)

## Paikallinen täysi versio

Tarvitset Node.js 24:n (vähintään 24.14). Peruskäynnistys toimii mukana toimitetulla julkisten lakikohtien indeksillä.

```sh
npm ci --ignore-scripts
npm run build
npm start
```

Avaa [paikallinen työpöytä](http://127.0.0.1:4181/). Anna OpenRouter-avain omassa päätteessä komennolla `npm run avain` tai aseta palvelinprosessin `OPENROUTER_API_KEY`. Paikallinen avaintiedosto luodaan käyttöoikeudella 0600. Käytä vain synteettisiä tapauksia.

**Paikallinen lähdekirjasto.** Asenna Python 3.10+ ja `python3 -m pip install -r scripts/requirements.txt` omaan virtuaaliympäristöön. Aseta `.env.local`-tiedostoon `VV_LEGAL_PDF` ja `VV_ETHICS_PDF` paikallisten PDF-tiedostojen absoluuttisiksi poluiksi. Tarvittaessa aseta `VV_PYTHON` virtuaaliympäristön Pythonin poluksi. Aja `npm run index` ja käynnistä palvelin uudelleen. Indeksointi lukee eettisen liitteen julkiset viitelinkit, ajantasaiset Finlex-pykälät sekä EU:n julkaisutoimiston lakitekstit. Indeksi sijaitsee tämän koneen ohitetussa `.local-data`-hakemistossa. Liitesivut luetaan muistiin käynnistettäessä. [Lähdehaun ja mallireitin toteutus](ADR.md)

## Testit ja rajat

100 itsenäisen synteettisen tapauksen kokeessa verrattiin oikean mallin kirjoittamaa arviota ja sovelluksen rakenteisia havaintoja etukäteen kirjattuihin odotuksiin. Raportissa on osuvuus, puuttuvat ja ylimääräiset löydökset, kestot sekä kustannusarvio. [Benchmark v2 ja päättelytasojen vertailu](docs/benchmark/RAPORTTI-V2.md) · [Ensimmäinen benchmark](docs/benchmark/RAPORTTI.md) · [Uusinta-ajo ja ihmisen sokkoarviointi](tests/benchmark/README.md)

Codex toteutti sovelluksen, itse kirjoitetut esimerkit ja testit. TypeScript, Next.js, React ja shadcn/ui:n Radix-välilehdet muodostavat käyttöliittymän. Yksityisen tiedoston ja muistiinpanon tuontikoe ajetaan vain paikallisesti antamalla testiprosessille `VV_TEST_CASE` ja `VV_TEST_NOTE`.

**Toteutunut koestus 29.11.2026.** Kaikki kolme vaihetta suoritettiin oikealla Haiku 5.5 -mallilla. UpCloudin selaintestissä uusi synteettinen idea sai kolme HTTP 200 -vastausta ja kolme avattavaa lakiviitettä. Verkkopyynnöistä tarkastettiin, että lomakkeen vapaa koeteksti jäi selaimeen. Ihmistarkistukset näkyivät PDF-tulosteessa 3/3. Erillisessä paikallisessa testissä verrattiin tuonnin kaikkia 18 arvoa alkuperäiseen tiedostoon. Mallireitin ensitestissä erillinen EU-yhdyskäytävä vaati toisen tilaustason ja lyhyt tulosteraja katkaisi vastauksia. Nykyinen reitti ja tulosteraja koestettiin korjausten jälkeen. Testi osoittaa teknisen toiminnan. Mallin oikeudellista osumatarkkuutta ei mitattu.

Suurin riski on liian varma arvio niukasta kuvauksesta. Sanastohaku voi ohittaa merkityksen tai löytää epärelevantin kohdan. Malli voi tulkita oikeankin lähteen väärin. Demossa käyttäjä valitsee tarkistajan roolin ja kirjaa perustelun itse. Seuraavassa kokeessa riippumaton tietosuoja-asiantuntija vertaisi varoituksia ja perusteluja omiin arvioihinsa sekä mittaisi puuttuvien kriittisten havaintojen osuuden.

## Docker Compose

Aja projektihakemistossa seuraavat komennot. Ensimmäinen komento kysyy demon salasanan ja uudella palvelimella myös OpenRouter-avaimen piilotetusti. Salasanasta tallentuu scrypt-tiiviste. Istunto käyttää 90 päivän salattua HttpOnly-evästettä. Säilytä palvelimen omat asetukset ja istuntosalaisuus suojatussa `.env`-tiedostossa.

```sh
python3 scripts/configure-host.py --https-host oma.verkkotunnus.fi
docker compose up -d --build --wait
```

UpCloud-demossa nginx välittää pyynnöt web-palvelulle. Omassa asennuksessa ohjaa HTTPS-välityspalvelin web-palvelun porttiin 3000, välitä alkuperäinen `Host` ja `X-Forwarded-Proto` ja osoita verkkotunnuksen DNS välityspalvelimeen. Vaihtoehtoisesti oma asennus voi hoitaa varmenteen itse. Anna tällöin asetuskomennolle lisäksi `--own-proxy` ja ohjaa domainin portit 80 ja 443 tälle koneelle. UpCloudin demopalvelin käyttää alla kuvattua automaattista julkaisua.

### Julkisen RAG-indeksin päivitys

Aja seuraavat komennot palvelimella Compose-tiedostojen hakemistossa, kun Python-riippuvuudet on asennettu. Uusi indeksi rakennetaan ensin eri tiedostoon kymmenestä Suomen säädöksestä, kahdesta EU-säädöksestä ja seitsemästä verkko-ohjeesta. Komentoketju vaihtaa käytössä olevan indeksin vasta, kun kaikki lähteet on luettu onnistuneesti. RAG-kontin uudelleenkäynnistys lataa uuden sisällön muistiin. [Indeksoitavat verkko-ohjeet](scripts/public-guides.txt)

```sh
python3 scripts/index-sources.py --public-only --output rag-index/index.next.json &&
  chmod 755 rag-index && chmod 644 rag-index/index.next.json &&
  mv rag-index/index.next.json rag-index/index.json &&
  docker compose restart rag
```

Indeksin `updated` kertoo muodostamisajan. Kun kontti on käynnistynyt, tarkista ladattujen lähdekohtien määrä komennolla `docker compose exec -T rag node -e "fetch('http://127.0.0.1:8080/healthz').then(r => r.text()).then(console.log)"`. Muuttuneen lainkohdan voit tarkistaa hakemalla sen MCP:n `law_lookup`-työkalulla ja vertaamalla otetta viralliseen lähteeseen.

## CI/CD ja julkaisun tarkistukset

GitHub Actions ajaa tarkistukset muutosehdotuksille, haaraan työnnetyille muutoksille ja käsin käynnistetyille ajoille. Dependabotin omat haarat tarkistetaan muutosehdotuksen kautta. Julkaisu edellyttää päähaaran (`main`) ajoa ja edeltävien tarkistusten onnistumista. Työpöydän **Julkaisun tarkistukset** avaa kyseisen version ajon. [Työnkulun määrittely](.github/workflows/verify.yml) · [Tarkistusten ajohistoria](https://github.com/jukakoski/vaikutusvahti-demo/actions)

```mermaid
flowchart TB
    quality["Laatu ja selaintestit"] --> security["Tietoturvatarkistukset"]
    security -->|"main"| images["Kolmen konttikuvan rakennus ja koekäyttö"]
    images --> registry["Kuvat GitHub Container Registryyn"]
    registry --> pages["Actions julkaisee erillisen Pages-koosteen"]
    registry --> watch["UpCloudin Watchtower hakee muuttuneet kuvat"]
```

| Vaihe              | Mitä tarkistetaan ennen etenemistä                                                                                                                                                                                                                                                                                                                       |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Laatu              | ESLint, TypeScript, yksikkötestit ja MCP–RAG-integraatiotesti. Kaikki kolme Next.js-versiota rakennetaan. Playwright testaa Chromiumissa muun muassa kirjautumisen, tuonnin, mobiilinäkymän ja Pages-version toiminnan. Mallireitti testataan simuloiduilla vastauksilla.                                                                                |
| Tietoturva         | `npm audit` tarkistaa sovelluksen ja MCP:n riippuvuudet. Vähintään korkean vakavuuden löydös pysäyttää ajon. Semgrep etsii projektin säännöillä muun muassa vaarallista HTML:n käsittelyä ja avainten päätymistä selainkoodiin. Gitleaks tarkistaa sekä Git-historian että rakennetun Pages-sivuston sisällön (`dist/`). [Semgrep-säännöt](.semgrep.yml) |
| Konttien koekäyttö | Actions käynnistää `web`-, `rag`- ja `mcp`-kuvat, tarkistaa niiden terveysreitit ja varmistaa, että indeksissä on lähteitä ja kirjautumissivu aukeaa. Tunnistettu `law_lookup`-kutsu kulkee web-kontin kautta MCP:lle ja RAG:lle. Testi edellyttää, että vastauksesta löytyy GDPR:n 35 artiklan linkki.                                                  |

Actions julkaisee kuvat ensin commit-kohtaisilla tunnisteilla. Päivittyvät tunnisteet `web`, `rag` ja `mcp` siirretään uuteen versioon vain, jos commit on yhä päähaaran kärjessä. UpCloudissa Watchtower tarkistaa 60 sekunnin välein nämä kolme merkittyä konttia. Päivitykseen voi liittyä lyhyt käyttökatko. Palvelinasetukset ja istuntoavain säilyvät palvelimella ja julkinen hakuindeksi erillisessä hakemistossa. [Julkaisun Compose-asetukset](compose.release.yaml)

Asenna palvelimelle molemmat Compose-tiedostot, palvelimen oma suojattu `.env` ja julkinen hakuindeksi. Käynnistä jakelu seuraavasti.

```sh
docker compose -f compose.yaml -f compose.release.yaml up -d --no-build --wait
docker compose -f compose.yaml -f compose.release.yaml logs --tail=20 watchtower
```

Watchtower käyttää Dockerin hallintaliitäntää, mikä antaa sille laajat oikeudet palvelimella. Sen oma versio on lukittu kuvan tiivisteeseen. Rajaus tunnisteella ja sovelluskohtaisella nimellä pitää muut palvelut automaattipäivityksen ulkopuolella. Edelliseen julkaisuun voi palata pysäyttämällä Watchtowerin, valitsemalla saman aiemman commitin tunnisteet `web-<sha>`, `rag-<sha>` ja `mcp-<sha>` ja luomalla sovelluskontit uudelleen.

Dependabot tarkistaa viikoittain npm-, Python-, Docker-, Compose- ja GitHub Actions -riippuvuudet. Ylläpitäjä voi avata hälytyksestä tai päivitysehdotuksesta tiketin, liittää siihen korjattavan version ja antaa työn agentille. Muutosehdotukset käyvät läpi saman laatu- ja tietoturvatarkistuksen. [Riippuvuuksien päivitysehdotukset](https://github.com/jukakoski/vaikutusvahti-demo/pulls?q=is%3Apr+author%3Aapp%2Fdependabot)

Demon ylätunnisteessa näkyy hyvinvointialueen julkisella verkkosivustolla käyttämä tunnus alkuperäisissä väreissään. [Päijät-Hämeen hyvinvointialue](https://paijatha.fi/)
