# Vaikutusvahdin benchmark v2

**29.11.2026 · 100 synteettistä tapausta · neljä uutta Haiku-ajoa**

## Tulos

Haikun kirjoittamissa arvioissa täsmäosumat paranivat **94 tapauksesta 100 tapaukseen sadasta**. Lopullinen low-ajo löysi kaikki 88 odotettua havaintoa. Yhdessäkään 19 verrokkitapauksesta ei syntynyt pisteytettävää väärää hälytystä. Sama muutos auttoi sekä puuttuvan tiedon että kahden samanaikaisen riskin tunnistamisessa. Säilytin palvelun oletuksena tason **low**. Samoilla ensimmäisen iteraation ohjeilla se sai 98 täsmäosumaa ja kalliimpi medium 97.

| Käyttäjälle näkyvä tulos | V1 · low | V2 · low | V2 · medium | V2 · 2. kierros low | V2 · lopullinen low |
| --- | ---: | ---: | ---: | ---: | ---: |
| Täsmälleen odotetut löydökset | 94/100 | 98/100 | 97/100 | 90/100 | 100/100 |
| Täsmäosumien 95 %:n Wilsonin väli | 87,5–97,2 % | 93,0–99,4 % | 91,5–99,0 % | 82,6–94,5 % | 96,3–100 % |
| Valmistuneet vastaukset | 100 | 99 | 99 | 100 | 100 |
| Kriittisiä ohituksia | 0 | 1 | 2 | 0 | 0 |
| Löydösten täsmällisyys | 98,8 % | 98,9 % | 100 % | 89,8 % | 100 % |
| Löydösten herkkyys | 94,3 % | 97,7 % | 96,6 % | 100 % | 100 % |
| Hyväksymisraja täyttyi | Ei | Ei | Ei | Ei | Kyllä |
| Rakenteiset havainnot, lähdekenttä ja seulontataso täsmäsivät | 100/100 | 99/100 | 99/100 | 100/100 | 100/100 |

Hyväksyntä edellyttää kaikkia sataa vastausta, vähintään 90 prosentin alarajaa täsmäosumille ja nollaa kriittistä ohitusta. Epäonnistunut työnkulku lasketaan koko sadan joukossa virheeksi. Jos tapauksessa odotettiin kriittistä löydöstä, myös se lasketaan ohitetuksi.

Täsmäosuma edellyttää, että käyttäjän saama analyysi ja jatkokysymys sisältävät kaikki tapauksen odotetut löydökset ja että ylimääräisiä löydöksiä ei ole. Yhdessä tapauksessa voi olla kaksi löydöstä. Täsmällisyys kertoo, kuinka moni tekstin löydöksistä oli odotettu. Herkkyys kertoo, kuinka moni odotettu löydös tuli esiin.

## Mikä muuttui käyttäjän kannalta

- **Säilytys ja poisto.** V1 ohjasi mallin jättämään tyhjät kentät lomakkeen täydennyslistalle. V2 kertoo jokaisesta kentästä, onko se tyhjä, kuvattu, avoimeksi ilmoitettu, Kyllä vai Ei. Lähtötietojen tarkastaja saa nyt puuttuvaan säilytyskuvaukseen liittyvän lakilähteen. Sen tehtävänä on nimetä puute ja pyytää määrittämään säilytysaika tai poistoperuste. Kuvattua aikaa ei pidä pyytää uudelleen vain siksi, että mallilta on suojattu käyttäjän kirjoittama teksti.
- **Kaksi samanaikaista havaintoa.** Agentti aloittaa yhä osallistujaan kohdistuvasta riskistä. Jos tietoja käytetään myös mallin koulutukseen, se saa ohjeen nimetä tämän käyttötarkoituksen ja pyytää tarkistamaan sen perusteen. Vastauksessa on tilaa neljälle lyhyelle virkkeelle. Seulonnassa painotetaan rinnakkaisten käyttötarkoitusten erottamista, riskivaiheessa myös toisen riskin omaa jatkotoimea.
- **Päättelytaso.** Sama palvelinkoodi voi pyytää tasoa `low` tai `medium`. Pyyntöjen malli oli `anthropic/claude-haiku-5.5` ja ainoa sallittu reitti `amazon-bedrock/eu-west-1`. Ajoversioon kirjattiin myös pyydetty taso. [Arviointiohjeiden ja mallisyötteen muutos](https://github.com/jukakoski/vaikutusvahti-demo/commit/d9ed116)

## Mihin muutos osui

| Käyttäjän kannalta olennainen löydös | V1 · low | V2 · low | V2 · medium | V2 · 2. kierros low | V2 · lopullinen low |
| --- | ---: | ---: | ---: | ---: | ---: |
| Puuttuva säilytys- ja poistokuvaus | 0/4 | 3/4 | 4/4 | 4/4 | 4/4 |
| Ylimääräinen säilytystä koskeva täydennyspyyntö | 1 | 1 | 0 | 0 | 0 |
| Mallin koulutuskäytön erillinen arvio | 4/5 | 5/5 | 5/5 | 5/5 | 5/5 |
| Lasten osallistuminen ja ristiriitainen Ei-valinta | 17/17 | 16/17 | 16/17 | 17/17 | 17/17 |
| Terveystiedon kuvaus ja erityisten tietoryhmien Ei-valinta | 5/5 | 5/5 | 4/5 | 5/5 | 5/5 |
| Kuvattu tuen tarve ja puuttuva haavoittuvuusvalinta | 7/7 | 7/7 | 6/7 | 7/7 | 7/7 |

**Ensimmäinen iteraatio.** V2 low korjasi viisi v1:n kuudesta virhetapauksesta. Näihin kuului VV-048, jossa vastaus nosti samanaikaisesti esiin osallistujan tuen ja koulutuskäytön perusteen. VV-092:ssa malli lopetti jo kuvatun säilytyksen pyytämisen. Uusi ylimääräinen täydennyspyyntö tuli tapauksessa VV-085. VV-096:ssa lopputarkistus hylkäsi vastauksen. Käyttäjä jäi ilman sekä lasten osallistumisen ristiriitaa että säilytyspuutetta koskevaa AI-tekstiä.

**Päättelytason nosto.** Medium korjasi kaikki kuusi v1:n virhetapausta, mutta kolme aiemmin oikein mennyttä tapausta jäi vajaaksi. VV-023:ssa tuen tarve tunnistettiin, mutta valinnan puuttuminen ja täydennyspyyntö jäivät epäselviksi. VV-062:ssa malli kehotti tarkistamaan terveystiedon luokittelun yksilöimättä ristiriitaista Ei-vastausta. VV-069:ssa lopputarkistus hylkäsi vastauksen. Molempien hylkäysten yhteydessä kirjattiin vastauksen tarkistusvirhe, jonka tarkka syy ei erotu lokista.

**Toinen iteraatio.** Suomenkieliset kenttäotsikot, vastaukset ja kohdennetut jatkotoimet annettiin agentille yhdessä. Ohjetta tarkennettiin niin, että se nimeää jokaisen ristiriidan molemmat puolet ja erottaa lakiviitteen käyttäjän ilmoittamasta perusteesta. Jos valmistunut vastaus hylätään rakenteen, lähteen, jatkokysymyksen tai päätösväitteen vuoksi, agentti saa yhden korjausyrityksen. Myös korjattu vastaus tarkistetaan samoilla ehdoilla. [Toisen iteraation koodi ja hylkäyspolun testi](https://github.com/jukakoski/vaikutusvahti-demo/commit/fe8d5f9)

Kaikki sata työnkulkua valmistuivat. Teksti löysi kaikki 88 odotettua havaintoa ja sai silti vain **90/100** täsmäosumaa (95 %:n väli 82,6–94,5 %). Yleisohjeen lause ilmoitetusta lapsiryhmästä toistui myös aikuisia koskevissa vastauksissa. Yhdeksässä tapauksessa malli kohdisti suojatoimen perusteettomasti lapsille. Yhdessä se väitti haavoittuvuuden Ei-valintaa ristiriitaiseksi perusteettoman lapsiryhmäoletuksen vuoksi. Pelkkä oikeiden löydösten määrä olisi peittänyt tämän heikennyksen. Mediaani oli 6,78 s, 95. prosenttipiste 9,58 s ja kustannusarvio 0,1167 € (715 755 syöte- ja 69 042 vastaustokenia).

**Viimeinen iteraatio.** Poistin yleisohjeesta maininnan lapsiryhmästä. Agentti saa lapsia koskevan toimintaohjeen, kun osallistujakuvaus sitä tukee. Jos mallin vastauksessa mainitaan lapsia tällaisen havainnon puuttuessa, vastaus palautetaan kerran korjattavaksi. Sama suoja voi rajata pois myös tarpeettoman yleisen lakiesimerkin. Se perustuu osallistujakuvauksen tunnistukseen, joten järjestelmän kyky tunnistaa kuvausten eri sanamuotoja jää edelleen merkitykselliseksi. [Muutos ja regressiotesti](https://github.com/jukakoski/vaikutusvahti-demo/commit/c613756)

Viimeinen ajo korjasi edellisen iteraation kaikki kymmenen väärää hälytystä ja säilytti kaikki odotetut löydökset. Lasten osallistumisen ja Ei-valinnan ristiriita tuli esiin 17/17 tapauksessa, puuttuva valinta 9/9 tapauksessa ja lapselle kohdennettu suoja 8/8 tapauksessa. Lähtötietojen tarkastuksessa täsmäosumia oli 38/38, DPIA-seulonnassa 31/31 ja riskien tarkastuksessa 31/31. Jokaisen valmistuneen arvion mukana palautui lähdeviite.

**Mitä pistemäärä jättää piiloon?** Tapauksessa VV-003 malli huomasi työpaikan tunnetulkinnan riskin mutta lisäsi työntekijöiden rinnalle oppilaat, vaikka tapaus mainitsi vain työntekijöitä. VV-083:ssa se havaitsi automaattisen päätöksen ja puuttuvan haavoittuvuusvalinnan mutta teki samalla päätelmän kasvokuvan käsittelystä, vaikka lomakkeessa ei mainittu kasvokuvaa. VV-057:ssä se kuvasi ristiriidan ja ehdotti Kyllä-valintaa nimeämättä nykyistä Ei-vastausta. Luokitteluun kirjattiin nämä rajaukset. [Luokittelumerkinnät](2026-11-29-v2/low-3/tekstien-luokitus.jsonl) · [Mallin kokonaiset vastaukset](2026-11-29-v2/low-3/mallivastaukset.jsonl)

## Aika ja kustannus

| Mittari | V1 · low | V2 · low | V2 · medium | V2 · 2. kierros low | V2 · lopullinen low |
| --- | ---: | ---: | ---: | ---: | ---: |
| Mediaani / valmistunut arvio | 6,33 s | 6,45 s | 7,59 s | 6,78 s | 6,62 s |
| 95. prosenttipiste | 8,15 s | 9,24 s | 11,14 s | 9,58 s | 10,14 s |
| Syöte- / vastaustokenit | 573 798 / 59 710 | 637 621 / 63 110 | 639 892 / 77 407 | 715 755 / 69 042 | 718 514 / 67 048 |
| Hinta-arvio | 0,0960 € | 0,1048 € | 0,1130 € | 0,1167 € | 0,1159 € |
| Koko 100 tapauksen ajo | 2 min 43 s | 2 min 50 s | 3 min 21 s | 2 min 57 s | 2 min 56 s |

Samoilla ensimmäisen iteraation ohjeilla medium kesti mediaaniltaan 1,14 s pidempään ja maksoi käytettävissä olevien tokenitietojen perusteella noin 7,7 % enemmän. Täsmäosumia tuli yksi vähemmän.

Kesto mitattiin palvelintyönkulun alusta tarkistettuun vastaukseen. Hinta-arvio käyttää käyttäjän antamia hintoja 0,11 €/miljoona syötetokenia ja 0,55 €/miljoona vastaustokenia. Tokenit ja hinta kattoivat vain vastaukset, joista palvelu palautti käyttötiedot. Myös hylätty vastaus voi aiheuttaa laskutusta. Palveluntarjoajan laskua ja ihmisen työaikaa ei mitattu.

## Mitä kokeesta voi päätellä

Ensimmäisen iteraation molemmat ajot käyttivät koodiversiota `d9ed116`, toinen iteraatio versiota `fe8d5f9`. Viimeinen ajo käytti versiota `c613756`. Kaikissa neljässä käytettiin samaa 17 julkisen lakikohdan indeksiä, neljää rinnakkaista työnkulkua sekä v1:n tapauksia, odotteita ja pisteytystä. Mallille annettiin turvallinen tapausluokitus, työnkulun löydökset ja julkisia lakikohtia. Odotettuja vastauksia käytettiin vain pisteytyksessä. Codex luokitteli analyysit ja jatkokysymykset sekoitetussa järjestyksessä. Näkyvistä piilotettiin tapaustunnukset, havaintokortit ja odotteet. Ensimmäisen iteraation kaksi päättelytasoa sekoitettiin keskenään. Seuraavissa iteraatioissa käytettiin vain low-tasoa, joten arvioija tiesi sen. Aineiston ja odotteiden alkuperäinen laatija oli myös Codex. [Aineisto ja luokitteluohje](../../tests/benchmark/README.md) · [Alkuperäiset hyväksymisrajat](../../tests/benchmark/criteria.json)

V1:n ja v2:n ero mittaa koko muutosta. Välissä lisättiin myös tarkistus lasten osallistumista koskevalle liian varmalle DPIA-väitteelle. Päättelytasojen keskinäinen vertailu käyttää samaa v2-koodia. Jokainen ohjeiden ja päättelytason yhdistelmä ajettiin kerran. Ajojen välinen vaihtelu jäi mittaamatta. Ohjeet täsmennettiin jo nähtyjen virheiden perusteella. Yleistymisen ja oikeudellisten tulkintojen arviointi vaatii uudet tapaukset ja riippumattoman asiantuntijan.

## Tuloksen toistaminen

Raportin luvut voi laskea tallennetuista vastauksista ilman palvelinavainta.

```sh
for taso in low medium low-2 low-3; do
  ajo="docs/benchmark/2026-11-29-v2/$taso"
  npm run --silent benchmark -- report "$ajo/mallivastaukset.jsonl" "$ajo/tekstien-luokitus.jsonl"
done
```

[Alkuperäinen raportti](RAPORTTI.md) · [V2 low, ajotiedot ja vastaukset](2026-11-29-v2/low/) · [V2 medium, ajotiedot ja vastaukset](2026-11-29-v2/medium/) · [Toinen iteraatio](2026-11-29-v2/low-2/) · [Viimeinen iteraatio](2026-11-29-v2/low-3/)
