# Päätös · staattinen demo ja paikallinen mallipalvelin

## Rajaus

DPIA:n valmistelija näkee havaintokohtaiset lähteet ja voi pyytää puuttuvan tiedon omistajalta. Käytössä on viisi valmiiksi luokiteltua näyttökohtaa. Vapaamuotoisten asiakirjojen tulkinta vaatisi erillisen aineiston, riskinarvioinnin ja validoinnin. GDPR:n 35(7)(a–d) näkyy tarkoituksen, suhteellisuuden, henkilölle aiheutuvan riskin ja suojaustoimen kentissä. Tarpeellisuutta havainnollistetaan myös säilytysajalla. Työkalu tekee näiden kenttien läsnäolon tarkistuksen. DPIA:n tarve, kuulemiset, jäljelle jäävän riskin hyväksyntä sekä tarvittava ennakkokuuleminen ovat rekisterinpitäjän ja asiantuntijoiden jatkoprosessia.

## Komponentit ja datavirta

```mermaid
flowchart TD
  P[GitHub Pages tai paikallinen selain] --> F[Synteettinen tapaus ja lähteet]
  F --> Q[Sääntöpohjaiset havainto- ja kysymysrivit]
  Q --> H[Ihmisen arvio ja perustelu]
  H --> A[Istunnon tapahtumat ja JSON-vienti]
  F -->|Paikallinen painike lähettää tapaustunnuksen| N[Loopback Node-palvelin]
  N --> M[Mastra-agentti]
  M -->|Synteettiset puutteet| L[Etukäteen valittu LLM-reitti]
  L --> V[JSON-järjestyksen tarkistus]
  V --> Q
```

GitHub Pages tarjoaa staattisia tiedostoja. Paikallinen Node-prosessi pitää salaisuuden ja reititysvalinnan palvelimella. Julkisella sivulla ei ole mallikutsua, tunnusten syöttökenttää, analytiikkaa tai pysyvää selaintallennusta. GitHub käsittelee verkkosivun tarjoamisen yhteydessä omat käyttölokinsa. Ihmisarvio pysyy selaimen muistissa, ellei käyttäjä itse tallenna JSON-tiedostoa.

Mastra 1.86.0 ja OpenAI-mallisovitin 3.0.147 yhdistävät yhteensopivan Chat Completions- tai Responses-rajapinnan samaan käyttötapaukseen. Agentilla ei ole tiedosto-, haku-, julkaisu- tai hyväksyntätyökaluja. Se näkee ainoastaan avointen kenttien tunnisteet, tilat, kysymykset ja synteettiset kuvaukset. Kutsu kestää enintään 40 sekuntia. Täydellinen tapaus ei käynnistä mallia. Vastaus saa vaihtaa vain tunnettujen kysymysten järjestystä. Puuttuvat, vieraat tai toistuvat tunnisteet hylätään. Virhetilanne palauttaa selaimen sääntöpohjaiseen näkymään.

## Luottamusrajat ja kompromissit

- Paikallinen palvelin sitoutuu loopback-osoitteeseen. Se tarkistaa Host- ja Origin-otsakkeet, sisällön tyypin, rungon koon ja tapaustunnuksen. Samanaikaisia mallikutsuja voi olla yksi. Käyttäjän vapaata tekstiä, URL-osoitetta, mallia tai tarjoajaa ei hyväksytä selaimesta palvelimen asetuksiksi.
- Ylläpitäjän konfiguroima HTTPS-osoite saa avaimen ja synteettiset kentät. Virheellinen osoite voi paljastaa avaimen. Käytä rajattua avainta, varmista osoitteen omistaja ja kustannusrajat sekä kierrätä avain tarvittaessa. HTTP ja avaimeton käyttö on rajattu paikalliselle palvelulle. Uudelleenohjaukset on estetty. Palvelimen virhe ei välitä palveluntarjoajan virherunkoa selaimelle.
- OpenRouter saa pyynnön välittäjänä ja valitsee vain sallitut tarjoajat. Estetty fallback ja Responses-parametri store=false eivät yksin takaa säilytysaikaa, EU-sijaintia tai käsittelysopimusta. Azure-reitillä resurssi, deployment ja sen alue ovat ylläpitäjän valintoja. Muulle yhteensopivalle palvelulle sopimus on tarkistettava erikseen.
- Mastra kasvattaa palvelinriippuvuuksia tässä pienessä kokeessa. Sen arvoa arvioidaan mittaamalla, muuttaako kysymysten priorisointi asiantuntijan ajankäyttöä tai havaintojen laatua. Sääntöpohjainen vaihtoehto toimii ilman mallikuluja vertailukohtana.
- CI:n tarkistusjobilla on vain lukuoikeus. Vasta hyväksytyn main-haaran jälkeen erillinen Pages-julkaisu saa pages:write- ja id-token:write-oikeudet. Testien, lokien, lähdekoodin, raporttien ja asetusten sijasta ladattava julkaisuarkisto sisältää kolme selaintiedostoa.

[GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) · [Mastran agentit](https://mastra.ai/docs/agents/overview) · [OpenRouterin reititys](https://openrouter.ai/docs/guides/routing/provider-selection) · [Microsoft Foundryn v1-rajapinta](https://learn.microsoft.com/en-us/azure/foundry/openai/api-version-lifecycle)
