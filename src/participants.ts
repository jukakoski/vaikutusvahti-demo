import type { Idea } from './case.ts'

// Only these field identifiers leave the browser. The participant description stays local.
export const participantFields = [
  ['childSubjects', 'data_subjects'],
  ['childUsers', 'users'],
  ['childPurpose', 'purpose'],
  ['childScale', 'scale'],
] as const
export type ParticipantTag = (typeof participantFields)[number][0]

const child =
  /(?<!\p{L})(?:laps(?:i|ia|et|en|ena|ella|elle|ille|ilta|ista|iin)|lasta|lasten|alaikäi\p{L}*|alakoulu(?:lai|ikäi)\p{L}*|peruskoululai\p{L}*|päiväkotilap\p{L}*|esikoululai\p{L}*)(?!\p{L})/iu
const age =
  /(?<![\d–-])(?:alle\s+(\d{1,2})|(\d{1,2})(?:\s*[–-]\s*\d{1,2})?)\s*[- ]?vuotia/giu
const uncertainOrExcluded =
  /\?|(?<!\p{L})(?:ei|eivät|eikä|ehkä|jos|mahdollisesti|poisluettuina)(?!\p{L})|ilman\s+(?:lapsia|alaikäisiä)|lukuun ottamatta|pois lukien|(?:rajattu|suljettu)\s+(?:pois|ulos)|\b0\s+(?:lasta|alaikäistä)/iu
const adultReferences =
  /(?:lasten|lapsen|alaikäisten|alaikäisen|lapsia|lapsille)\s+(?:(?:kanssa|parissa)\s+)?(?:huoltaj|vanhemm|opettaj|ohjaaj|työskentel|hoitaj)\p{L}*|(?:aikuiset|täysi-ikäiset)\s+lapset/giu
const participation =
  /osallistu|rekisteröi|käyttäj|asiakka|varaaj|(?:lasten|lapsen|alaikäisten)\s+(?:henkilö)?tieto|lapsille\s+(?:suunnat|tarkoitet)|(?:lapsi|lapset)\s+(?:käytt|varaa|ilmoitta)/iu

function includesChildren(clause: string, narrative: boolean) {
  if (uncertainOrExcluded.test(clause)) return false
  const participants = clause.replace(adultReferences, '')
  if (narrative && !participation.test(participants)) return false
  if (child.test(participants)) return true
  return Array.from(participants.matchAll(age)).some(([, under, years]) =>
    under ? Number(under) <= 18 : Number(years) < 18,
  )
}
export function participantTags(idea: Idea): ParticipantTag[] {
  return participantFields
    .filter(([, field]) => {
      const value = idea[field]
      const entries = Array.isArray(value) ? value : [value ?? '']
      return entries.some((entry) =>
        entry
          .split(/[.;!\n]|,?\s+mutta\s+/iu)
          .some((clause) => includesChildren(clause, field === 'purpose')),
      )
    })
    .map(([tag]) => tag)
}
export function childEvidenceField(tags: readonly string[]) {
  return participantFields.find(([tag]) => tags.includes(tag))?.[1]
}
