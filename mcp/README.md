# Vaikutusvahti-plugin koodipohjan DPIA-arviointiin

Avaa tarkasteltava projekti Codexissa tai Claude Codessa ja pyydä esimerkiksi **”Käytä Vaikutusvahtia. Arvioi tämän palvelun DPIA-tarve ja näytä havainnoille koodiviitteet, lainkohdat ja seuraavat tehtävät.”** Yksi plugin sisältää kaksi suomenkielistä skilliä ja valmiin MCP-yhteyden. Käyttäjän koodiavustaja tutkii työtilan. Vaikutusvahdin palvelin vastaanottaa vain lomakekenttien tilat ja etukäteen määritellyt luokat.

## Asennus Codexiin

```sh
codex plugin marketplace add jukakoski/vaikutusvahti-demo
codex plugin add vaikutusvahti@vaikutusvahti-tools
```

Pluginin molemmat skillit ja palvelimen osoite tulevat samassa paketissa. [Aseta MCP-tunniste Codexiin](#mcp-tunniste-codexissa) ja avaa sitten uusi istunto. [Codex-pluginien paketointi](https://developers.openai.com/plugins/build/plugins)

## Asennus Claude Codeen

```sh
claude plugin marketplace add jukakoski/vaikutusvahti-demo
claude plugin install vaikutusvahti@vaikutusvahti-tools
```

[Aseta MCP-tunniste Claude Codeen](#mcp-tunniste-claude-codessa) ja tarkista yhteys komennolla `/mcp`. Arvioinnin voi käynnistää esimerkiksi komennolla `/vaikutusvahti:dpia-koodikatselmus`. [Claude Coden pluginien käyttö](https://code.claude.com/docs/en/plugins)

## Yhteyden tunniste

### MCP-tunniste Codexissa

Tallenna tunniste omalla koneellasi tiedostoon `~/.codex/.env`. Plugin määrittää ympäristömuuttujan nimen `VAIKUTUSVAHTI_MCP_TOKEN`, ja Codex lähettää sen arvon Vaikutusvahdin palvelimelle bearer-tunnisteena. Sama tiedosto käy paikalliselle Codex-työpöytäsovellukselle ja Codex CLI:lle. [Codexin MCP-tunnistautuminen](https://learn.chatgpt.com/docs/extend/mcp?surface=cli)

1. Pyydä Vaikutusvahdin ylläpitäjältä palvelimen MCP-tunniste. Jos olet tallentanut sen jo tiedostoon `~/.config/vaikutusvahti/mcp-token`, käytä samaa tunnistetta.
2. Avaa Macin Pääte ja aja nämä komennot. Viimeinen avaa tiedoston muokattavaksi.

   ```sh
   mkdir -p "$HOME/.codex"
   touch "$HOME/.codex/.env"
   chmod 600 "$HOME/.codex/.env"
   nano "$HOME/.codex/.env"
   ```

3. Lisää alla oleva rivi tai päivitä saman muuttujan aiempi rivi. Korvaa `OMA_MCP_TUNNISTE` saamallasi tunnisteella. Tallenna nanossa painamalla `Ctrl+O` ja `Enter`. Sulje editori painamalla `Ctrl+X`.

   ```dotenv
   VAIKUTUSVAHTI_MCP_TOKEN=OMA_MCP_TUNNISTE
   ```

4. Sulje työpöytäsovellus kokonaan painamalla `Cmd+Q` ja avaa se uudelleen Dockista. Jos käytät Codex CLI:tä, käynnistä uusi `codex`-istunto. Avaa paikallinen Codex-keskustelu ja tarkista `/mcp`-komennolla, että Vaikutusvahti ja sen `law_lookup`-työkalu näkyvät. Voit kokeilla yhteyttä pyytämällä hakemaan GDPR:n 35 artiklan Vaikutusvahdin `law_lookup`-työkalulla.

Jos käytössäsi on oma `CODEX_HOME`, sijoita `.env` sen osoittamaan hakemistoon. Pidä tunniste käyttäjäkohtaisessa tiedostossa projektirepon ulkopuolella.

### MCP-tunniste Claude Codessa

Tallenna ylläpitäjältä saamasi MCP-tunniste yhdelle riville tiedostoon `~/.config/vaikutusvahti/mcp-token`. Käynnistin `mcp/with-token` lukee tunnisteen ja asettaa ympäristömuuttujan Claude Codelle. Jos käytät omaa `XDG_CONFIG_HOME`-hakemistoa, käynnistin etsii tiedostoa sen alta.

```sh
token_dir="${XDG_CONFIG_HOME:-$HOME/.config}/vaikutusvahti"
mkdir -p "$token_dir"
chmod 700 "$token_dir"
touch "$token_dir/mcp-token"
chmod 600 "$token_dir/mcp-token"
nano "$token_dir/mcp-token"
```

Käynnistä Claude Code arvioitavassa projektissa. Korvaa esimerkin polut omilla poluillasi.

```sh
cd /polku/arvioitavaan-projektiin
/polku/vaikutusvahti/mcp/with-token claude
```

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
