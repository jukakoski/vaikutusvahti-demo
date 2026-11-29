# Vaikutusvahti-plugin koodipohjan DPIA-arviointiin

Avaa tarkasteltava projekti Codexissa tai Claude Codessa ja pyydä esimerkiksi **”Käytä Vaikutusvahtia. Arvioi tämän palvelun DPIA-tarve ja näytä havainnoille koodiviitteet, lainkohdat ja seuraavat tehtävät.”** Yksi plugin sisältää kaksi suomenkielistä skilliä ja valmiin MCP-yhteyden. Käyttäjän koodiavustaja tutkii työtilan. Vaikutusvahdin palvelin vastaanottaa vain lomakekenttien tilat ja etukäteen määritellyt luokat.

## Asennus Codexiin

```sh
codex plugin marketplace add jukakoski/vaikutusvahti-demo
codex plugin add vaikutusvahti@vaikutusvahti-tools
```

Avaa uusi Codex-istunto asennuksen jälkeen. Tarkista listalta `vaikutusvahti@vaikutusvahti-tools`. Pluginin molemmat skillit ja palvelinyhteys tulevat samassa paketissa. [Codex-pluginien paketointi](https://developers.openai.com/plugins/build/plugins)

## Asennus Claude Codeen

```sh
claude plugin marketplace add jukakoski/vaikutusvahti-demo
claude plugin install vaikutusvahti@vaikutusvahti-tools
```

Avaa uusi istunto. Tarkista yhteys komennolla `/mcp`. Arvioinnin voi käynnistää esimerkiksi komennolla `/vaikutusvahti:dpia-koodikatselmus`. [Claude Coden pluginien käyttö](https://code.claude.com/docs/en/plugins)

## Yhteyden tunniste

MCP-yhteys käyttää omaa bearer-tunnistetta. Anna `VAIKUTUSVAHTI_MCP_TOKEN` asiakasohjelman prosessiympäristössä. Pidä tunniste paikallisessa salaisuuksien säilössä. Selainkirjautuminen ja OpenRouter-avain ovat erillisiä.

Demon omistajan Macilla tunniste on käyttäjälle rajatussa tiedostossa `~/.config/vaikutusvahti/mcp-token`. Repon mukana tuleva käynnistin lukee sen kohdeohjelman ympäristöön. Käytä käynnistimen absoluuttista polkua, kun työskentelet toisessa projektissa. Esimerkissä korvataan `/polku` omalla hakemistolla.

```sh
cd /polku/arvioitavaan-projektiin
/polku/vaikutusvahti/mcp/with-token codex
# Tai käynnistä Claude Code
/polku/vaikutusvahti/mcp/with-token claude
```

Graafinen Codex tarvitsee saman ympäristömuuttujan käynnistyessään. Kun sovellus on suljettu, sen voi käynnistää Macilla komennolla `/polku/vaikutusvahti/mcp/with-token /Applications/Codex.app/Contents/MacOS/ChatGPT`. Muussa ympäristössä toimita tunniste hyväksytyn salaisuuksien hallinnan kautta.

## Palvelimen työkalut

| Työkalu | Mitä asiakas saa |
|---|---|
| `dpia_intake` | Puuttuvat tiedot ja ristiriidat, niihin liittyvät kentät, lähteet ja selvitystehtävät. |
| `dpia_screen` | Alustava DPIA-taso, perustelut, selvitettävät asiat ja vastuuroolit. |
| `dpia_risks` | Henkilöön kohdistuvat riskit, ehdotetut suojatoimet, testaus ja jäännösriskin selvitys. |
| `law_lookup` | Julkisesta indeksistä haettu lain nimi, artikla tai pykälä, ote sekä virallinen linkki. Hae aiheella `{"topic":"dpia"}` tai suoraan kohdalla `{"act":"gdpr","section":"28"}`. Suomalaiseen säädökseen käy esimerkiksi `{"act":"2004/759","section":"3"}`. |

Esimerkiksi `dpia_intake` voi saada syötteen `{"fields":{"data_subjects":"described","vulnerable_data_subjects":false},"concepts":["childSubjects"]}`. Se palauttaa korjauspyynnön ja lakilähteen. Koodiavustaja lisää tiedosto- ja riviviitteet vasta käyttäjälle annettavaan raporttiin. Tyhjä kenttä jää antamatta ja nimenomainen kielteinen vastaus säilyy arvona `false`. Skilleissä ohjataan erottamaan todettu toteutus, suunnitelma ja avoin kysymys. Käytä koodiavustajaa projektissa vain, jos sen oma tietojenkäsittely on sallittu.

## Toteutus ja paikallinen ajo

MCP toimii omassa Express-kontissa ja käyttää Streamable HTTP -protokollaa. Next.js välittää palvelinversion polun `/api/mcp` sisäverkossa MCP-palveluun. MCP käyttää yhteisiä vaiheiden arviointisääntöjä ja RAG-kontin julkista indeksiä. Arvion kirjoittaa asiakkaan tekoäly. Palvelin toimii ilman mallipalvelun avainta, säilyttää arviointipyynnöt vain käsittelyn ajan ja palauttaa lähdepalvelun katkoksen työkalun virheenä. Ulkoiseen MCP-yhteyteen ei kuulu yksityisiä liitteitä. Pages tarjoaa selaindemon.

Aja projektin juuressa Node 24:llä `npm ci --prefix mcp --ignore-scripts` ja `npm --prefix mcp test`. Testi käynnistää oikean RAG-palvelun ja MCP-palvelimen paikallisesti sekä käyttää SDK:n HTTP-asiakasta. Compose-pinossa MCP-tunnisteen SHA-256-tiiviste tulee palvelimen `.env`-tiedoston muuttujaan `VV_MCP_TOKEN_SHA256`. Luo uuteen asennukseen satunnainen tunniste esimerkiksi komennolla `openssl rand -hex 32` suljetussa salaisuuksien käsittely-ympäristössä. Laske tiiviste tunnisteen merkeistä ilman rivinvaihtoa. Vaihda tunniste vaihtamalla tiiviste, luomalla MCP-kontti uudelleen ja päivittämällä asiakkaan tunniste.

Julkaisussa GitHub Actions testaa MCP-yhteyden, tarkistaa riippuvuudet ja Semgrep-havainnot sekä rakentaa erillisen `mcp`-kuvan. UpCloudissa Watchtower seuraa tätä kuvaa minuutin välein. Laajan indeksin saatavuus määrää, mihin suoriin pykälähakuihin palvelu voi vastata. Puuttuva osuma näkyy `found: false` -tuloksena.
