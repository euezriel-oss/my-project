import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { PhoneInput } from '@/components/PhoneInput'
import { getCountry, normalizePhone, phoneCountries, phoneStorageCandidates, sanitizePhoneInput, splitE164 } from '@/lib/phone'

describe('international telephone normalization', () => {
  it('normalizes Philippine local, international, and spaced formats to one E.164 value', () => {
    for (const value of ['0977 186 2707', '+63 977 186 2707', '639771862707', '9771862707']) {
      expect(normalizePhone(value)).toBe('+639771862707')
    }
  })

  it('accepts international numbers and explicit country selection', () => {
    expect(normalizePhone('+1 (202) 555-0123')).toBe('+12025550123')
    expect(normalizePhone('020 7183 8750', 'GB')).toBe('+442071838750')
    expect(normalizePhone('03 1234 5678', 'JP')).toBe('+81312345678')
  })

  it('rejects letters, misplaced plus signs, impossible lengths, and invalid Philippine mobiles', () => {
    for (const value of ['0977abc2707', '++639771862707', '0977+1862707', '+123', '+1234567890123456', '08771862707']) {
      expect(normalizePhone(value)).toBeNull()
    }
  })

  it('covers the full ITU calling-code range including small territories', () => {
    expect(phoneCountries.length).toBeGreaterThan(200)
    for (const [code, dial] of [['FR', '33'], ['IS', '354'], ['FJ', '679'], ['WS', '685'], ['LI', '423'], ['CX', '61'], ['VA', '39']] as const) {
      expect(getCountry(code)?.dialCode).toBe(dial)
    }
  })

  it('resolves shared calling codes by exact E.164 prefix', () => {
    expect(normalizePhone('+1 268 464 1234')).toBe('+12684641234')
    expect(splitE164('+12684641234')?.country.code).toBe('AG')
    expect(splitE164('+12424551234')?.country.code).toBe('BS')
    expect(splitE164('+12025550123')?.country.code).toBe('US')
    expect(normalizePhone('+61891641234', 'CX')).toBe('+61891641234')
    expect(normalizePhone('+673 812 3456')).toBe('+6738123456')
    expect(normalizePhone('+423 234 5678')).toBe('+4232345678')
  })

  it('rejects NANP numbers with an invalid area code even in non-US territories', () => {
    expect(normalizePhone('+1 068 464 1234')).toBeNull()
    expect(normalizePhone('+12680641234')).toBeNull()
  })

  it('provides legacy lookup candidates so conversion cannot create duplicate accounts', () => {
    expect(phoneStorageCandidates('+639771862707')).toEqual(expect.arrayContaining(['+639771862707', '09771862707', '639771862707', '9771862707']))
    expect(phoneStorageCandidates('+12025550123')).toEqual(['+12025550123'])
  })

  it('blocks non-telephone characters without stripping them into a different number', () => {
    expect(sanitizePhoneInput('09a77-186 (2707)')).toBe('0977-186 (2707)')
    expect(sanitizePhoneInput('+63 977 186 2707')).toBe('+63 977 186 2707')
    expect(sanitizePhoneInput('++63977')).toBe('+63977')
  })
})

describe('shared PhoneInput', () => {
  it('defaults to the Philippines with a labelled country selector and inline error wiring', () => {
    const markup = renderToStaticMarkup(<PhoneInput id="register-phone" label="Phone number" onChange={() => {}} required />)
    expect(markup).toContain('aria-label="Country"')
    expect(markup).toContain('value="PH" selected=""')
    expect(markup).toContain('🇵🇭 Philippines (+63)')
    expect(markup).toContain('type="tel"')
    expect(markup).toMatch(/inputmode="tel"/i)
    expect(markup).toMatch(/autocomplete="tel-national"/i)
    expect(markup).toContain('aria-describedby="register-phone-error"')
  })

  it('shows a supplied E.164 number using its country and national number', () => {
    const markup = renderToStaticMarkup(<PhoneInput id="profile-phone" label="Phone number" defaultValue="+442071838750" onChange={() => {}} />)
    expect(markup).toContain('value="GB" selected=""')
    expect(markup).toContain('value="02071838750"')
  })

  it('renders one selectable option per ISO country code', () => {
    const markup = renderToStaticMarkup(<PhoneInput id="contact-phone" label="Phone number" onChange={() => {}} />)
    const values = [...markup.matchAll(/<option value="([A-Z]{2})"/g)].map((match) => match[1])
    expect(values).toHaveLength(new Set(values).size)
    expect(values.filter((code) => code === 'DO')).toHaveLength(1)
    expect(values.filter((code) => code === 'PR')).toHaveLength(1)
    expect(values.filter((code) => code === 'RU')).toHaveLength(1)
  })

  it('uses canonical dial codes for countries with multiple prefix rows', () => {
    expect(getCountry('DO')?.dialCode).toBe('>1809')
    expect(getCountry('PR')?.dialCode).toBe('>1787')
    expect(getCountry('RU')?.dialCode).toBe('7')
  })

  it('formats selector candidates as valid E.164 without internal prefix markers', () => {
    const markup = renderToStaticMarkup(<PhoneInput id="contact-phone" label="Phone number" defaultValue="+18095551234" onChange={() => {}} />)
    expect(markup).toContain('value="DO" selected=""')
    expect(markup).not.toContain('+>')
    expect(normalizePhone('5551234', 'DO')).toBe('+18095551234')
    expect(normalizePhone('5551234', 'PR')).toBe('+17875551234')
    expect(normalizePhone('4955551234', 'RU')).toBe('+74955551234')
  })
})
