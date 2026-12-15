/**
 * Shared international telephone handling for every phone entry point
 * (registration, client profile, booking details, contact inquiry, and
 * sub-admin accounts). Input is validated inline and on the server with the
 * same helpers; storage is always normalized to E.164 (`+<country code>
 * <national number>`).
 *
 * Country metadata ships with the app (free data, no external service):
 * ISO code, display name, dial code, and the national-number rules each
 * country needs beyond the E.164 envelope.
 */

export interface CountryPhone {
  code: string
  name: string
  dialCode: string
  /** Exact national pattern when known; otherwise the E.164 envelope only. */
  nationalPattern?: string
}

// Full ITU calling-code coverage. Rows are ISO code | display name | dial
// code | optional national pattern. A leading `>` in the dial code marks an
// exact full-prefix key for shared calling codes (NANP territories, Russia's
// +76/+77, Kazakhstan's +7 remainder): `+>1268` matches `+1268...` exactly.
// A plain dial code (e.g. `7` for Kazakhstan) acts as the shared-code fallback.
// Kazakhstan before Russia keeps the +76/+77 keys ahead of the +7 fallback.
// NANP rows share the North American national pattern.
const NANP = '[2-9]\\d{9}'
// NANP full-prefix territory rows: the dial key already encodes the area code,
// so the remaining national digits are the 7-digit subscriber number, which
// must start with [2-9] (NANP exchange codes never start with 0 or 1).
const NANP_SUBSCRIBER = '[2-9]\\d{6}'
const rows = `
AF|Afghanistan|93
AL|Albania|355
DZ|Algeria|213
AS|American Samoa|>1684|${NANP_SUBSCRIBER}
AD|Andorra|376
AO|Angola|244
AI|Anguilla|>1264|${NANP_SUBSCRIBER}
AG|Antigua and Barbuda|>1268|${NANP_SUBSCRIBER}
AR|Argentina|54
AM|Armenia|374
AW|Aruba|297
AU|Australia|61
AT|Austria|43
AZ|Azerbaijan|994
BS|Bahamas|>1242|${NANP_SUBSCRIBER}
BH|Bahrain|973
BD|Bangladesh|880
BB|Barbados|>1246|${NANP_SUBSCRIBER}
BY|Belarus|375
BE|Belgium|32
BZ|Belize|501
BJ|Benin|229
BM|Bermuda|>1441|${NANP_SUBSCRIBER}
BT|Bhutan|975
BO|Bolivia|591
BQ|Caribbean Netherlands|599
BA|Bosnia and Herzegovina|387
BW|Botswana|267
BR|Brazil|55
IO|British Indian Ocean Territory|246
VG|British Virgin Islands|>1284|${NANP_SUBSCRIBER}
BN|Brunei|673
BG|Bulgaria|359
BF|Burkina Faso|226
BI|Burundi|257
CV|Cape Verde|238
KH|Cambodia|855
CM|Cameroon|237
CA|Canada|1|${NANP}
KY|Cayman Islands|>1345|${NANP_SUBSCRIBER}
CF|Central African Republic|236
TD|Chad|235
CL|Chile|56
CN|China|86
CX|Christmas Island|61
CC|Cocos (Keeling) Islands|61
CO|Colombia|57
KM|Comoros|269
CG|Republic of the Congo|242
CD|DR Congo|243
CK|Cook Islands|682
CR|Costa Rica|506
CI|Ivory Coast|225
HR|Croatia|385
CU|Cuba|53
CW|Curacao|599
CY|Cyprus|357
CZ|Czechia|420
DK|Denmark|45
DJ|Djibouti|253
DM|Dominica|>1767|${NANP_SUBSCRIBER}
DO|Dominican Republic|>1809|${NANP_SUBSCRIBER}
DO|Dominican Republic|>1829|${NANP_SUBSCRIBER}
DO|Dominican Republic|>1849|${NANP_SUBSCRIBER}
EC|Ecuador|593
EG|Egypt|20
SV|El Salvador|503
GQ|Equatorial Guinea|240
ER|Eritrea|291
EE|Estonia|372
SZ|Eswatini|268
ET|Ethiopia|251
FK|Falkland Islands|500
FO|Faroe Islands|298
FJ|Fiji|679
FI|Finland|358
FR|France|33
GF|French Guiana|594
PF|French Polynesia|689
GA|Gabon|241
GM|Gambia|220
GE|Georgia|995
DE|Germany|49
GH|Ghana|233
GI|Gibraltar|350
GR|Greece|30
GL|Greenland|299
GD|Grenada|>1473|${NANP_SUBSCRIBER}
GP|Guadeloupe|590
GU|Guam|>1671|${NANP_SUBSCRIBER}
GT|Guatemala|502
GG|Guernsey|44|[1-9]\\d{8,9}
GN|Guinea|224
GW|Guinea-Bissau|245
GY|Guyana|592
HT|Haiti|509
VA|Vatican City|39
HN|Honduras|504
HK|Hong Kong|852
HU|Hungary|36
IS|Iceland|354
IN|India|91
ID|Indonesia|62
IR|Iran|98
IQ|Iraq|964
IE|Ireland|353
IM|Isle of Man|44|[1-9]\\d{8,9}
IL|Israel|972
IT|Italy|39
JM|Jamaica|>1876|${NANP_SUBSCRIBER}
JP|Japan|81
JE|Jersey|44|[1-9]\\d{8,9}
JO|Jordan|962
KZ|Kazakhstan|7
KE|Kenya|254
KI|Kiribati|686
XK|Kosovo|383
KW|Kuwait|965
KG|Kyrgyzstan|996
LA|Laos|856
LV|Latvia|371
LB|Lebanon|961
LS|Lesotho|266
LR|Liberia|231
LY|Libya|218
LI|Liechtenstein|423
LT|Lithuania|370
LU|Luxembourg|352
MO|Macau|853
MG|Madagascar|261
MW|Malawi|265
MY|Malaysia|60
MV|Maldives|960
ML|Mali|223
MT|Malta|356
MH|Marshall Islands|692
MQ|Martinique|596
MR|Mauritania|222
MU|Mauritius|230
YT|Mayotte|262
MX|Mexico|52
FM|Micronesia|691
MD|Moldova|373
MC|Monaco|377
MN|Mongolia|976
ME|Montenegro|382
MS|Montserrat|>1664|${NANP_SUBSCRIBER}
MA|Morocco|212
MZ|Mozambique|258
MM|Myanmar|95
NA|Namibia|264
NR|Nauru|674
NP|Nepal|977
NL|Netherlands|31
NC|New Caledonia|687
NZ|New Zealand|64
NI|Nicaragua|505
NE|Niger|227
NG|Nigeria|234
NU|Niue|683
NF|Norfolk Island|672
KP|North Korea|850
MK|North Macedonia|389
MP|Northern Mariana Islands|>1670|${NANP_SUBSCRIBER}
NO|Norway|47
OM|Oman|968
PK|Pakistan|92
PW|Palau|680
PS|Palestine|970
PA|Panama|507
PG|Papua New Guinea|675
PY|Paraguay|595
PE|Peru|51
PH|Philippines|63|9\\d{9}
PN|Pitcairn Islands|64
PL|Poland|48
PT|Portugal|351
PR|Puerto Rico|>1787|${NANP_SUBSCRIBER}
PR|Puerto Rico|>1939|${NANP_SUBSCRIBER}
QA|Qatar|974
RE|Reunion|262
RO|Romania|40
RU|Russia|>76
RU|Russia|>77
RU|Russia|7
RW|Rwanda|250
BL|Saint Barthelemy|590
SH|Saint Helena|290
KN|Saint Kitts and Nevis|>1869|${NANP_SUBSCRIBER}
LC|Saint Lucia|>1758|${NANP_SUBSCRIBER}
MF|Saint Martin|590
PM|Saint Pierre and Miquelon|508
VC|Saint Vincent and the Grenadines|>1784|${NANP_SUBSCRIBER}
WS|Samoa|685
SM|San Marino|378
ST|Sao Tome and Principe|239
SA|Saudi Arabia|966
SN|Senegal|221
RS|Serbia|381
SC|Seychelles|248
SL|Sierra Leone|232
SG|Singapore|65
SX|Sint Maarten|>1721|${NANP_SUBSCRIBER}
SK|Slovakia|421
SI|Slovenia|386
SB|Solomon Islands|677
SO|Somalia|252
ZA|South Africa|27
GS|South Georgia|500
KR|South Korea|82
SS|South Sudan|211
ES|Spain|34
LK|Sri Lanka|94
SD|Sudan|249
SR|Suriname|597
SJ|Svalbard and Jan Mayen|47
SE|Sweden|46
CH|Switzerland|41
SY|Syria|963
TW|Taiwan|886
TJ|Tajikistan|992
TZ|Tanzania|255
TH|Thailand|66
TL|Timor-Leste|670
TG|Togo|228
TK|Tokelau|690
TO|Tonga|676
TT|Trinidad and Tobago|>1868|${NANP_SUBSCRIBER}
TN|Tunisia|216
TR|Turkey|90
TM|Turkmenistan|993
TC|Turks and Caicos Islands|>1649|${NANP_SUBSCRIBER}
TV|Tuvalu|688
UG|Uganda|256
UA|Ukraine|380
AE|United Arab Emirates|971
GB|United Kingdom|44|[1-9]\\d{8,9}
US|United States|1|${NANP}
VI|U.S. Virgin Islands|>1340|${NANP_SUBSCRIBER}
UY|Uruguay|598
UZ|Uzbekistan|998
VU|Vanuatu|678
VE|Venezuela|58
VN|Vietnam|84
WF|Wallis and Futuna|681
EH|Western Sahara|212
YE|Yemen|967
ZM|Zambia|260
ZW|Zimbabwe|263
AX|Aland Islands|358
`.trim()

export const phoneCountries: CountryPhone[] = rows.split('\n').map((line) => {
  const [code, name, dialCode, nationalPattern] = line.split('|')
  return { code, name, dialCode, ...(nationalPattern ? { nationalPattern } : {}) }
})

const countriesByCode = new Map<string, CountryPhone>()
for (const country of phoneCountries) {
  const existing = countriesByCode.get(country.code)
  // Keep the first exact prefix, except where a later row is the shared-code fallback.
  if (!existing || (existing.dialCode.startsWith('>') && !country.dialCode.startsWith('>'))) {
    countriesByCode.set(country.code, country)
  }
}

// Match order: full-prefix territory rows (`>…`) before their bare fallback
// (e.g. NANP `>1268` before US/CA `1`), then longest dial code first (so
// +852 wins over +85). For the shared +44, only GB (the canonical row)
// accepts the bare prefix.
// Canonical country per shared dial code: the fallback row that accepts the
// bare prefix when no territory full-prefix key matches.
const canonicalByDial = new Map([['1', 'US'], ['44', 'GB'], ['7', 'RU'], ['61', 'AU'], ['39', 'IT'], ['47', 'NO'], ['358', 'FI'], ['590', 'FR'], ['599', 'NL'], ['262', 'FR'], ['212', 'MA'], ['64', 'NZ']])

function dialRank(country: CountryPhone): number {
  // Full-prefix territory rows (`>…`) sort before their bare fallback.
  const full = country.dialCode.startsWith('>') ? 0 : 1
  const canonical = canonicalByDial.get(country.dialCode) === country.code ? 0 : 1
  return full * 2 + canonical
}

const countriesByDial = [...phoneCountries].sort((a, b) => {
  const lengthDelta = b.dialCode.length - a.dialCode.length
  if (lengthDelta !== 0) return lengthDelta
  return dialRank(a) - dialRank(b)
})

function matchesDial(country: CountryPhone, internationalDigits: string): boolean {
  return internationalDigits.startsWith(country.dialCode.replace(/^>/, ''))
}

function resolveCountry(digits: string): CountryPhone | null {
  for (const country of countriesByDial) {
    if (!matchesDial(country, digits)) continue
    // +44 shared rows: only GB (the canonical row) accepts the bare prefix.
    if (country.dialCode === '44' && country.code !== 'GB') continue
    return country
  }
  return null
}

/** Display dial code for a country row (strips the internal `>` prefix). */
function displayDial(country: CountryPhone): string {
  return country.dialCode.replace(/^>/, '')
}

/** Effective dial code length used to slice the national number. */
function effectiveDialLength(country: CountryPhone): number {
  return displayDial(country).length
}

const DEFAULT_COUNTRY = 'PH'
export const defaultCountry = DEFAULT_COUNTRY

/** Unique country options: one per ISO code, preferring the first full-prefix row or the bare fallback when it appears later. */
export const phoneCountryOptions: CountryPhone[] = [...countriesByCode.values()]

export function getCountry(code: string): CountryPhone | null {
  return countriesByCode.get(code) ?? null
}

/** Flag emoji from the ISO regional indicator letters (no external assets). */
export function countryFlag(code: string): string {
  if (!/^[A-Z]{2}$/.test(code)) return '🌐'
  return String.fromCodePoint(...[...code].map((letter) => 0x1f1e6 + letter.charCodeAt(0) - 65))
}

export function formatDialCode(country: CountryPhone): string {
  return `${countryFlag(country.code)} ${country.name} (+${displayDial(country)})`
}

interface SplitPhone {
  country: CountryPhone
  national: string
}

/** Recognise a stored E.164 number so forms can show its country and national form. */
export function splitE164(value: string | undefined | null): SplitPhone | null {
  if (!value) return null
  const digits = value.replace(/[^\d+]/g, '')
  if (!value.trim().startsWith('+') || !/^\+\d{6,15}$/.test(digits)) return null
  const country = resolveCountry(digits.slice(1))
  if (!country) return null
  const national = digits.slice(1 + effectiveDialLength(country))
  if (national.length >= 4 && national.length <= 14) return { country, national }
  return null
}

/** Keep only telephone characters; a `+` is allowed only at the start. */
export function sanitizePhoneInput(raw: string): string {
  const cleaned = raw.replace(/[^\d\s().+-]/g, '')
  const plusIndex = cleaned.indexOf('+')
  if (plusIndex < 0) return cleaned
  if (plusIndex === 0) return `+${cleaned.slice(1).replace(/\+/g, '')}`
  return cleaned.slice(0, plusIndex + 1) + cleaned.slice(plusIndex + 1).replace(/\+/g, '')
}

function isPatternValid(country: CountryPhone, national: string): boolean {
  if (!country.nationalPattern) return true
  return new RegExp(`^(?:${country.nationalPattern})$`).test(national)
}

/**
 * Normalize any supported entry format to E.164. `raw` may be a local
 * national number (evaluated as `country`, default Philippines) or an
 * international `+<dial><national>` value. Invalid input returns null —
 * callers show one inline error; the same check runs on the server.
 */
export function normalizePhone(raw: string, countryCode: string = DEFAULT_COUNTRY): string | null {
  if (typeof raw !== 'string') return null
  const trimmed = raw.trim()
  if (!trimmed || !/^\+?[\d\s().-]+$/.test(trimmed)) return null

  let country = getCountry(countryCode)
  let national: string
  if (trimmed.startsWith('+')) {
    const digits = trimmed.slice(1).replace(/\D/g, '')
    const found = resolveCountry(digits)
    if (!found) return null
    country = found
    national = digits.slice(effectiveDialLength(found))
  } else {
    if (!country) return null
    const digits = trimmed.replace(/\D/g, '')
    if (country.code === 'PH' && /^639\d{9}$/.test(digits)) {
      national = digits.slice(2)
    } else {
      national = digits.replace(/^0/, '')
    }
  }
  if (national.length < 4 || national.length > 14) return null
  if (`+${displayDial(country)}${national}`.length > 15) return null
  if (!isPatternValid(country, national)) return null
  return `+${displayDial(country)}${national}`
}

/**
 * Every storage form an account could still carry for this number. Used by
 * duplicate checks during the one-time legacy conversion window; after the
 * conversion, E.164 is the only stored form and the unique index enforces it.
 */
export function phoneStorageCandidates(e164: string): string[] {
  const split = splitE164(e164)
  if (!split) return [e164]
  const candidates = new Set([e164])
  if (split.country.dialCode === '63') {
    candidates.add(`0${split.national}`)
    candidates.add(`63${split.national}`)
    candidates.add(split.national)
  }
  return [...candidates]
}
