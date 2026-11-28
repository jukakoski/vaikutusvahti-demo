# Vaikutusvahti

Tietosuoja-asiantuntija tarkistaa, mitä kuvitteellisesta tilavarausten muutoslokista tiedetään ennen varsinaista vaikutustenarviointia. Demo löytää lähtötietojen puutteet, näyttää näytön alkuperän ja tallentaa ihmisen perusteleman jatkotoimen. Kahdella valmiilla tapauksella voi kokeilla koko polun ilman tunnuksia.

[Avaa synteettinen demo](https://jukakoski.github.io/vaikutusvahti-demo/)

## Kokeile kahdessa minuutissa

1. Avaa **Puutteellinen luonnos**. Kolmessa viidestä kohdasta on kuvaus. Säilytysaika puuttuu ja suojaustoimen testinäyttö on epävarma. Avaa havainto nähdäksesi perustelun.
2. Valitse arvioijan rooli ja kirjaa täydennyspyyntö. Perustele esimerkiksi, kenen pitää toimittaa poistotestin näyttö. Vapaaseen perusteluun kuuluu vain harjoitustietoa.
3. Vaihda **Täydennettyyn luonnokseen**. Poistotesti ja pääsynrajaustesti ovat nyt lähteinä. Kirjaa siirto asiantuntijan jatkoarvioon, jos pidät lähtötietoja riittävinä.
4. Tarkista aikaleimatut tapahtumat ja tallenna historia JSON-muodossa. Sivun uudelleenlataus aloittaa uuden istunnon.

## Käynnistä paikallisesti

Käytä Node.js 24:ää (vähintään 24.14). Tarkistuksissa käytetään versiota 24.22.1.

```sh
npm ci --ignore-scripts
npm run build
npm start
```

Avaa http://127.0.0.1:4181. Pages ja paikallisen palvelimen oletustila käyttävät samoja viittä ennalta määrättyä näytön kohtaa. Vaihtoehtoinen Mastra-agentti pyytää kielimallia järjestämään avoimet kysymykset. Painike tulee näkyviin, kun palvelimen malliasetukset on annettu ja tarkastuksessa on puutteita.

| VV_PROVIDER | VV_BASE_URL | VV_MODEL | Lisäasetukset |
|---|---|---|---|
| compatible | Ylläpitäjän valitsema OpenAI-yhteensopiva v1-osoite | Mallin tunnus | VV_API_MODE=chat tai responses. HTTP sallitaan vain loopback-osoitteelle. |
| azure | https://OMA-RESURSSI.openai.azure.com/openai/v1 tai vastaava services.ai.azure.com | Foundry-deploymentin nimi | VV_API_MODE=chat tai responses. Palvelimen avain lähetetään api-key-otsakkeessa. |
| openrouter | Kiinteä OpenRouterin virallinen v1-osoite | Palvelussa käytettävä mallin tunnus | VV_ROUTER_ONLY on pakollinen pilkuilla eroteltu tarjoajien lista. Jokainen kutsu rajaa tarjoajat ja asettaa allow_fallbacks=false. |

Anna tarvittava VV_API_KEY paikallisen prosessin salaisuuksien hallinnan kautta. Tarkista endpoint, mallin saatavuus, reititys, sopimus ja kustannus ennen ensimmäistä ulkoista kutsua. Komento alla käyttää avaimetonta paikallista palvelinta, jonka käyttäjä käynnistää erikseen.

```sh
VV_PROVIDER=compatible VV_API_MODE=chat VV_BASE_URL=http://127.0.0.1:1234/v1 VV_MODEL=PAIKALLINEN_MALLI npm start
```

## Toteutus ja riskit

Codex tuotti sovelluskoodin, synteettiset kuvaukset, ohjeet ja testit. Ajonaikainen agentti saa palvelimen omista kahdesta tapauksesta johdetut avoimet kohdat. Se ei saa ihmisen kirjoittamaa perustelua. Selaimessa käyttöliittymä näyttää vain hyväksyttyihin tunnisteisiin liittyvät kysymykset. Asiantuntija arvioi aineiston paikkansapitävyyden, käsittelyn oikeusperustan, jäännösriskin ja jatkotoimen. Pelkkä lähdemerkintä voi antaa virheellisen turvallisuuden tunteen. Avaa lähdekuvaus ja pyydä todellinen näyttö ennen päätöstä.

Prototyypin historia on käyttäjän muokattavissa. Rooli valitaan demossa ilman tunnistautumista. Tuotantokäyttö vaatisi todennetut henkilöllisyydet, käyttöoikeudet, säilytyskäytännöt ja muutoksilta suojatun lokin. Seuraavassa kokeessa voitaisiin mitata tarkastukseen kuluva aika ja asiantuntijan löytämien kriittisten puutteiden osuus ennen laajempaa investointia.

[Arkkitehtuuri ja tiedon reititys](ADR.md) · [GDPR 35 artikla](https://eur-lex.europa.eu/eli/reg/2016/679/oj) · [Tietosuojavaltuutetun ohje](https://tietosuoja.fi/vaikutustenarviointi)

## Tarkistukset

```sh
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium --only-shell
npm run test:browser
npm audit --audit-level=high
```

GitHub Actions ajaa lisäksi Semgrepin projektisäännöillä ja Gitleaksin Git-historialle ja julkaistaville tiedostoille. Pages saa vain dist-kansion. Koekäytössä todennettiin paikallinen Qwen3-0.6B Chat Completions -reitti MLX:llä. OpenRouterin ja Azuren viestimuoto tarkistetaan simuloidulla HTTP-kuljetuksella. Pilvitilien toimivuus riippuu käyttäjän avaimesta ja deploymentista.

[Tarkistusten ajohistoria](https://github.com/jukakoski/vaikutusvahti-demo/actions)
