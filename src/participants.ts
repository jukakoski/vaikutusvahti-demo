import type { Idea } from './case.ts'

// Only these field identifiers leave the browser. The participant description stays local.
export const participantFields = [
  ['childSubjects', 'data_subjects', 'supportSubjects'],
  ['childUsers', 'users', 'supportUsers'],
  ['childPurpose', 'purpose', 'supportPurpose'],
  ['childScale', 'scale', 'supportScale'],
] as const
export type ParticipantTag = (typeof participantFields)[number][0 | 2]

const child =
  /(?<!\p{L})(?:laps(?:i|ia|et|en|ena|ella|elle|ille|ilta|ista|iin)|lasta|lasten|alaikäi\p{L}*|alakoulu(?:lai|ikäi)\p{L}*|peruskoululai\p{L}*|päiväkotilap\p{L}*|esikoululai\p{L}*)(?!\p{L})/iu
const age = /(?<![\d–-])(?:alle\s+(\d{1,2})|(\d{1,2})(?:\s*[–-]\s*\d{1,2})?)\s*[- ]?vuotia/giu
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
// Indications for a contextual check, never a diagnosis or a decision based on age alone.
function includesSupportNeed(clause: string, narrative: boolean) {
  const limitedRights =
    /(?:ei|eivät)\s+(?:kykene|pysty)\s+itsenäisesti\s+käyttämään\s+oikeuksiaan/iu
  if (limitedRights.test(clause) && !clause.includes('?')) return true
  if (
    uncertainOrExcluded.test(clause) ||
    /ilman (?:avustajaa|tukea)|itsenäisesti asioiv/iu.test(clause)
  )
    return false
  const indirect =
    /(?:turvapaikanhakij(?:oiden|an)|muistisair(?:aiden|aan)|edunvalvonnassa olevien)\s+(?:ohjaaj|omaishoitaj|edustaj|hoitaj|avustaj|tukihenkil)/iu
  if (indirect.test(clause)) return false
  if (narrative && !participation.test(clause)) return false
  return /(?:tarvitse\p{L}*\s+(?:apua|tukea)|avustajaa\s+tarvitse)\s+(?:palvelussa\s+)?(?:asioin|oikeuksi|tietojen|tietojensa)|avustettua asiointia tarvitse|asiointi vaatii avustajan|edunvalvonnassa olev|turvapaikanhakij(?:at|a|oita)(?!\p{L})|muistisair(?:aat|as|aita)(?!\p{L})/iu.test(
    clause,
  )
}
export function participantTags(idea: Idea): ParticipantTag[] {
  const tags: ParticipantTag[] = []
  for (const [childTag, field, supportTag] of participantFields) {
    const value = idea[field]
    const clauses = (Array.isArray(value) ? value : [value ?? '']).flatMap((entry) =>
      entry.split(/[.;!\n]|,?\s+mutta\s+/iu),
    )
    if (clauses.some((clause) => includesChildren(clause, field === 'purpose'))) tags.push(childTag)
    if (clauses.some((clause) => includesSupportNeed(clause, field === 'purpose')))
      tags.push(supportTag)
  }
  return tags
}
export function childEvidenceField(tags: readonly string[]) {
  return participantFields.find(([tag]) => tags.includes(tag))?.[1]
}

export function supportEvidenceField(tags: readonly string[]) {
  return participantFields.find(([, , tag]) => tags.includes(tag))?.[1]
}
