'use client'
import { useState } from 'react'
import * as Tooltip from '@radix-ui/react-tooltip'
import * as Popover from '@radix-ui/react-popover'
import { Info, X } from 'lucide-react'
import type { Key } from '../src/case'

const guidance = {
  case_id: ['Anna idealle lyhyt tunnus, jolla se löytyy myöhemmin.', 'KOKEILU-07'],
  service_name: [
    'Anna idealle nimi, joka kertoo, mitä palvelu tekee.',
    'Kurssipalautteiden ryhmittelijä',
  ],
  purpose: [
    'Kerro, kuka käyttää tulosta, mihin tehtävään ja miksi.',
    'Kurssisuunnittelija etsii palautteesta toistuvia kehitystoiveita.',
  ],
  users: ['Luettele palvelua käyttävät roolit omille riveilleen.', 'Kurssisuunnittelija'],
  data_subjects: [
    'Keitä käsiteltävät tiedot koskevat? Anna yksi ihmisryhmä riville.',
    'Kurssille osallistuneet aikuiset',
  ],
  personal_data: [
    'Mitä henkilöön yhdistettäviä tietoja käsitellään? Kirjoita tietotyypit omille riveilleen.',
    'Ilmoittautumistunnus',
  ],
  special_categories: [
    'Käsitelläänkö esimerkiksi terveyttä tai uskonnollista vakaumusta koskevia tietoja?',
    'Kyllä, jos palautteessa käsitellään osallistujan terveystietoja.',
  ],
  vulnerable_data_subjects: [
    'Onko mukana ihmisiä, joiden voi olla vaikea vaikuttaa tietojensa käsittelyyn?',
    'Kyllä, jos tiedot koskevat alaikäisiä osallistujia.',
  ],
  automated_decision_making: [
    'Tekeekö järjestelmä itse henkilöä koskevan ratkaisun? Kuvaa ihmisen osuus seuraavassa kohdassa.',
    'Kyllä, jos järjestelmä ratkaisee osallistumisoikeuden itsenäisesti.',
  ],
  human_review: [
    'Ehtiikö ihminen tarkistaa tuloksen ja muuttaa sitä ennen käyttöä?',
    'Kyllä, jos suunnittelija tarkistaa jokaisen ehdotuksen ennen lähettämistä.',
  ],
  data_sources: [
    'Mistä järjestelmistä tai aineistoista tiedot tulevat? Lisää yksi lähde riville.',
    'Kurssin palautelomake',
  ],
  recipients: [
    'Kuka saa nähdä lähtötiedot tai tulokset? Nimeä vastaanottava rooli tai organisaatio.',
    'Koulutuksen järjestäjän palautetiimi',
  ],
  retention: [
    'Kerro, kuinka pitkään tiedot säilytetään, mistä aika lasketaan ja miten poistaminen tapahtuu.',
    'Väliaikainen luonnos poistetaan automaattisesti seitsemän päivän kuluttua luonnista.',
  ],
  model_service: [
    'Nimeä ideassa suunniteltu mallipalvelu. Lisää palveluntarjoaja ja käyttöympäristö, jos ne ovat tiedossa.',
    'DeepSeek tai Claude Haiku. Jos valinta on avoin, voit kirjata molemmat vaihtoehdoiksi.',
  ],
  training_use: [
    'Saako palveluntarjoaja käyttää annettuja tietoja mallin kouluttamiseen? Valitse Ei annettu, jos ehto on selvittämättä.',
    'Ei, jos kokeilun sopimuksessa on suljettu koulutuskäyttö pois.',
  ],
  cross_border_transfer: [
    'Kerro, siirtyvätkö tiedot ETA-alueen ulkopuolelle tai voiko niihin päästä sieltä. Kirjaa avoimet selvitykset.',
    'Palvelimen sijainti on tiedossa, tukipalvelun pääsy selvitetään.',
  ],
  scale: [
    'Arvioi ihmisten määrä, ajanjakso ja toimipaikat. Kerro, jos kyseessä on arvio.',
    'Kaksi kurssikeskusta ja arviolta 300 osallistujaa lukukaudessa.',
  ],
  open_questions: [
    'Mikä täytyy vielä selvittää ennen päätöstä? Kirjoita yksi kysymys riville.',
    'Kuka tarkistaa, että väliaikaiset luonnokset poistuvat ajallaan?',
  ],
} satisfies Record<Key, [string, string]>

export const HelpProvider = Tooltip.Provider

export function FieldHelp({ field, label }: { field: Key; label: string }) {
  const [pinned, setPinned] = useState(false)
  const [description, example] = guidance[field]
  const content = (
    <>
      <p>{description}</p>
      <p>
        <strong>Esimerkki</strong>
        <br />
        {example}
      </p>
    </>
  )
  return (
    <Popover.Root open={pinned} onOpenChange={setPinned}>
      <Tooltip.Root>
        <Tooltip.Trigger asChild>
          <Popover.Trigger asChild>
            <button
              type="button"
              className="field-help-trigger"
              aria-label={'Ohje kentälle ' + label}
            >
              <Info size={17} aria-hidden="true" />
            </button>
          </Popover.Trigger>
        </Tooltip.Trigger>
        {!pinned && (
          <Tooltip.Portal>
            <Tooltip.Content
              className="field-help-content"
              side="top"
              sideOffset={3}
              collisionPadding={10}
              hideWhenDetached
            >
              {content}
              <Tooltip.Arrow className="field-help-arrow" />
            </Tooltip.Content>
          </Tooltip.Portal>
        )}
      </Tooltip.Root>
      <Popover.Portal>
        <Popover.Content
          className="field-help-content"
          aria-label={'Ohje kentälle ' + label}
          side="top"
          sideOffset={3}
          collisionPadding={10}
          hideWhenDetached
        >
          <header>
            <b>{label}</b>
            <Popover.Close className="field-help-close" aria-label="Sulje kentän ohje">
              <X size={18} aria-hidden="true" />
            </Popover.Close>
          </header>
          {content}
          <Popover.Arrow className="field-help-arrow" />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
