---
name: dpia-suojatoimet
description: Johda koodipohjan tunnistetuista henkilöriskeistä suojatoimet, niiden todennustavat ja jäännösriskin tarkistustehtävät. Käytä, kun käyttäjä pyytää DPIA-riskiluonnosta tai arvioi jo tunnistettua tietovirtaa.
---

Valitse arvioitava tietovirta ja merkitse työtilaan toteutuksen tiedosto ja rivi tai suunnitelman kohta. Erota nykyinen suoja, suunniteltu muutos ja toteutunut testinäyttö. Jos lähtötiedot ovat niukat, luonnostele todettavissa oleva osa ja pyydä puuttuva näyttö vastuuhenkilöltä.

Kutsu `dpia_risks` kenttien tiloilla ja luokituksilla. Pidä koodi, tiedostopolut, alkuperäiset dokumentit ja henkilötiedot pois MCP-kutsusta. Jos tulos koskee lapsiryhmää tai avustettua asiointia, kuvaa miten henkilö ymmärtää tietojensa käytön, saa apua tai pyytää korjausta. Merkittävässä automaattisessa ratkaisussa selvitä, kuka voi tosiasiallisesti oikaista päätöksen ja miten nopeasti. Mahdollinen oikeudellinen este käsitellään ennen etenemistä.

Käytä `law_lookup`-hakua olennaiseen kysymykseen. Esimerkiksi `measures` hakee suojatoimien perusteita ja `residual` ennakkokuulemisen kohdan. Siteeraa vain palautuneita lähteitä ja linkitä artiklaan tai pykälään. Jos lähde ei avaudu, merkitse viite tarkistettavaksi. Työkalun ehdottama yleinen riski tarvitsee projektinäytön tai merkinnän epävarmuudesta.

Kirjaa riskikohtaisesti tapahtuma, haitta henkilölle, toteutettu tai ehdotettu suoja, turvallinen synteettinen testi, vastuurooli ja avoin jäännösriski. Sovelluksen toimivuustesti ei yksin osoita käsittelyn oikeusperustetta. Rekisterinpitäjä arvioi jatkon ja tarpeen kuulla tietosuojavastaavaa tai valvontaviranomaista.
