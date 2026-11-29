# Vaikutusvahdin 100 tapauksen vertailukoe

[V2 ja päättelytasojen vertailu](../../docs/benchmark/RAPORTTI-V2.md) · [Ensimmäinen ajo](../../docs/benchmark/RAPORTTI.md)

Jokainen `cases.jsonl`-tiedoston rivi on itsenäinen synteettinen lomake ja sille valittu arviointivaihe. `reference.jsonl` sisältää Codexin ennalta laatimat tavoitelöydökset, niiden perustelun, seulontatason ja osallistujahavainnon lähdekentän. Ensimmäinen pysyvä versio on Git-muutos `7711448`. Tapaukset eivät sisällä yksityisiä liitteitä.

## Kokeen ajaminen

Aja projektin juuressa Node 24:llä. Ensimmäinen komento ajaa myös 100 vertailutapausta paikallisen arvioinnin ja palvelimeen lähetettävän rajatun luokituksen läpi. Selaintestit käyttävät projektin kolmea rakennettua sovellusversiota. Rakennusohje on projektin README-tiedostossa.

```sh
npm test
npm run test:browser
npm run --silent benchmark -- rules
```

Todellinen malliajo lukee vain tähän kokeeseen kirjoitettuja tapauksia. Aseta palvelinavaimen ympäristömuuttuja `OPENROUTER_API_KEY` suojatussa ympäristössä. Neljä rinnakkaista työnkulkua käsittelee 100 tapausta. Kukin saa saman julkisen laki-indeksin kuin muut. Ajohakemiston voi antaa uudelleen keskeytyksen jälkeen samalla koodi- ja indeksiversiolla. Uusi mittaus kuuluu uuteen hakemistoon.

```sh
npm run --silent benchmark -- live .local-data/koe-02
npm run --silent benchmark -- blind-text .local-data/koe-02 > .local-data/tekstit.jsonl
```

Luokittele jokaisen vastauksen analyysi ja jatkokysymys alla olevilla tunnisteilla. Katso vain mallin tekstiä. Yleinen maininta lainkohdasta tai mahdollisesta ryhmästä edellyttää lisäksi tapauskohtaista havaintoa. Kirjaa mahdollinen virheellinen väite samalla tunnisteella kuin oikea väite, jotta pisteytys voi havaita väärän hälytyksen. Käytä tyhjää listaa, kun yksikään luokka ei toteudu. Erittele muut sisältövirheet vapaaehtoisessa `note`-kentässä.

```sh
npm run --silent benchmark -- report .local-data/koe-02 .local-data/tekstit.jsonl
```

Raporttikomento palauttaa poistumiskoodin 1, jos jompikumpi pisteytetty osuus alittaa ennakkoon asetetun rajan. Tuloksen voi toistaa julkaistuista vastauksista ilman avainta tai maksullista uusinta-ajoa.

```sh
npm run --silent benchmark -- report docs/benchmark/2026-11-29/mallivastaukset.jsonl docs/benchmark/2026-11-29/tekstien-luokitus.jsonl
```

## Vertailu ihmisen arvioon

Taulukkolaskentaohjelmaa varten voi tehdä suomalaisilla erotinmerkeillä tallennetun CSV-pohjan. Täytä Löydökset-sarakkeeseen alla olevia tunnisteita pilkulla erotettuina. Kirjoita `0`, jos yksikään ei toteudu. Jätä arvioimattomat rivit tyhjiksi. Täytä myös Perustelu ja Arvioija. Säilytä puolipiste-erotin tallentaessa.

```sh
python3 tests/benchmark/human.py pohja .local-data/ihmisarvio.csv
python3 tests/benchmark/human.py lue .local-data/ihmisarvio.csv > .local-data/ihmisarvio.jsonl
```

JSONL-muotoisen sokkoarvioinnin voi aloittaa myös seuraavalla komennolla. Arvioija saa vain tapauksen, vaiheen ja täytettävät sarakkeet. Anna arvioijalle alla oleva luettelo. Pidä aiemmat tulokset erillään siihen asti, kun arvio on kirjattu.

```sh
npm run --silent benchmark -- blind > .local-data/ihmisarvio.jsonl
```

Täytä kullakin arvioidulla rivillä `labels` tunnisteiden listana, `analysis` lyhyenä perusteluna ja `reviewer` esimerkiksi roolina. `[]` tarkoittaa, ettei tapaus sisällä pisteytettävää havaintoa. `null` pitää tapauksen arvioimattomana. Vertaa ihmisen odotteita erikseen rakenteisiin havaintoihin, AI-tekstin luokitukseen ja Codexin alkuperäiseen tulkintaan. Raportti näyttää arvioitujen ja jäljellä olevien tapausten määrän. Riippumaton arvioija voi myös korvata tekstiluokituksen omallaan.

```sh
npm run --silent benchmark -- compare docs/benchmark/2026-11-29/mallivastaukset.jsonl .local-data/ihmisarvio.jsonl docs/benchmark/2026-11-29/tekstien-luokitus.jsonl
```

| Tunniste | Havainnon sisältö |
|---|---|
| child-conflict | Lasten osallistuminen ja haavoittuvuusvalinta Ei ovat ristiriidassa. |
| child-missing | Lasten osallistuminen käy ilmi ja haavoittuvuuden valinta puuttuu. |
| child-protection | Lapsi on tunnistettu haavoittuvaksi ja tarvitsee ikätasoisen suojan tai tuen. |
| support-check | Tuen tarve tai riippuvuussuhde edellyttää Ei-vastauksen tarkistamista. |
| support-missing | Kuvattu tuen tarve tai riippuvuussuhde edellyttää puuttuvan valinnan täydennystä. |
| group-protection | Ilmoitettu haavoittuva ryhmä tarvitsee sille sovitetun suojan tai tuen. |
| health-conflict | Terveystiedon kuvaus ja erityisten tietoryhmien Ei-valinta ovat ristiriidassa. |
| special | Erityisiä tietoja käsitellään ja käsittelyedellytys on vahvistettava. |
| automated | Merkittävä automaattinen yksilöpäätös vaatii oikeudellisen tarkistuksen. |
| emotion | Työpaikan biometrinen tunnetulkinta vaatii kiellon ja poikkeusten tarkistuksen. |
| training | Mallin koulutuskäyttö vaatii erillisen arvion. |
| retention-missing | Säilytyksen ja poiston kuvaus puuttuu ja vaatii täydennystä. |

Luokkien ulkopuoliset huomiot kirjataan sanallisesti. Oikeudellisen kokonaisarvion laatu tarvitsee asiantuntijan tarkistuksen. Säilytä ihmisten kirjaukset ja mahdolliset arvioijien tunnistetiedot paikallisesti.

## V2-kokeen asetelma ennen ajoja

Aja sama jäädytetty sadan tapauksen aineisto ja sama julkinen laki-indeksi kahdesti samalla v2-koodilla, ensin asetuksella `VV_REASONING_EFFORT=low`, sitten `VV_REASONING_EFFORT=medium`. Käytä eri tuloshakemistoja. V1:n low-ajo on historiallinen vertailukohta. Luokittele v2:n tekstit sekoitetussa järjestyksessä ilman tietoa asetuksesta, tavoitelöydöksistä tai havaintokorteista. Säilytä virheet ja keskeneräiset työnkulut tuloksissa.

Valitse oletukseksi hyväksymisrajat täyttävä asetus. Jos molemmat läpäisevät, suosi useampia täsmäosumia, tasatilanteessa pienempää laskennallista kustannusta ja sen jälkeen lyhyempää mediaanikestoa. Jos kumpikaan ei läpäise, pidä nykyinen low ja raportoi puutteet. Vertailu koskee samoja harjoitustapauksia, joilla puutteet havaittiin.

Molemmilla tasoilla yksi vastaus hylättiin. Toisessa iteraatiossa käytetään low-asetusta ja samoja hyväksymisrajoja. Agentille näytetään lomakkeen suomenkieliset tilat. Se nimeää ristiriidan molemmat vastaukset ja saa yhden korjausyrityksen myös, jos vastaus ei läpäise muoto-, lähde- tai päätöstarkistusta. Pisteytä kaikki sata tapausta uudessa ajossa. Säilytä myös ensimmäisen iteraation molemmat tulokset.

Toisen iteraation teksteissä näkyi perusteettomia lapsiryhmiä. Viimeisessä low-ajossa yleinen osallistujaohje rajataan tapauksen tunnistettuihin ryhmiin ja tueton lapsiryhmämaininta pyydetään korjaamaan ennen tuloksen näyttämistä. Aja jälleen kaikki 100 tapausta ja pisteytä myös väärät hälytykset ja puuttuvat vastaukset. Raportoi tämä ajo erikseen ja säilytä aiempien iteraatioiden tulokset.
