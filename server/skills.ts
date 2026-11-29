import { createTool } from '@mastra/core/tools'
import { z } from 'zod'
import type { Stage } from '../src/case.ts'
import { sources, type SourceId } from '../src/sources.ts'

export const skills: Record<Stage, { name: string; instruction: string }> = {
  intake: {
    name: 'Lähtötietojen tarkastus v2',
    instruction:
      'Vertaa tarkoitusta, tietoryhmiä, käsittelyketjua ja valvontaa. Erota tyhjä kenttä, nimenomainen ei, ristiriita ja pelkkä suunnitelma. Arvioi annettujen vastausten sisältöä, alustavuutta ja mahdollisia ristiriitoja. Nimeä ensisijainen huomiota vaativa lomakekohta, siihen liittyvä toinen vastaus sekä tarkka korjaus tai täydennys. Kun säilytys- ja poistokuvaus puuttuu, sano se suoraan ja pyydä määrittämään säilytysaika tai poistoperuste. Jos se on kuvattu, älä oleta säilytysajan puuttuvan. Jos annetut tiedot eivät riitä sisältöhavaintoon, sano se ja kysy idean tarkentamisesta.',
  },
  screen: {
    name: 'DPIA-kynnyksen seulonta v2',
    instruction:
      'Arvioi rekisteröityjen asemaa, tietojen luonnetta, laajuutta, tarkoitusta ja päätösten vaikutusta yhdessä. Kerro, miten haavoittuvan ryhmän mahdollisuus ymmärtää käsittelyä tai hakea oikaisua vaikuttaa kokonaisarvioon, jos ryhmä on ilmoitettu. Erota varmistetut rinnakkaiset käyttötarkoitukset puuttuvasta näytöstä. Selitä annetun screening-tuloksen perusteet ja epävarmuus. Pidä GDPR:n korkean riskin kynnys ja tekoälysäädöksen käyttökielto erillään. Kasvokuvasta ei yksin seuraa tunnistamiseen käytettävien erityisten biometristen tietojen käsittelyä. Älä päättele tekoälysäädöksen suuririskisen järjestelmän luokkaa. Kerro mitä lisätietoa rekisterinpitäjä tarvitsee ennen perusteltua ratkaisua.',
  },
  risk: {
    name: 'Henkilöriskin ja suojatoimen luonnostelu v2',
    instruction:
      'Muodosta ketju virhetilanteesta yksilölle aiheutuvaan seuraukseen. Kohdenna suojatoimi ilmoitetulle ryhmälle ja kuvaa, miten sen toimivuutta kokeillaan ryhmän näkökulmasta. Ehdota tähän ideaan soveltuva suoja, testitapa ja vastuurooli. Jos tunnistat toisen itsenäisen riskin, nimeä myös se ja oma jatkotoimi. Nimeä jäljelle jäävä epävarmuus. Pidä suunniteltu suoja ja todennettu tulos erillään.',
  },
}
import type { IndexedRef } from '../src/review.ts'
export function lawSearch(allowed: SourceId[], hits: IndexedRef[]) {
  return createTool({
    id: 'lawSearch',
    description:
      'Hae tapauksen ja vaiheen julkisen lakikohdan tiivistelmä ja virallinen viite ennen kuin perustat siihen johtopäätöksen. Käytä lähteen id:tä.',
    inputSchema: z.object({ id: z.string() }),
    execute: async ({ id }) => {
      const key = allowed.find((x) => x === id)
      return key
        ? {
            id: key,
            ...sources[key],
            provisions: hits
              .filter((h) => h.kind === 'law' && h.topic === key)
              .map((h) => ({ section: h.section, url: h.url, text: h.excerpt })),
          }
        : { error: 'Valitse tapauksen mukana annettu lähdetunnus.' }
    },
  })
}
