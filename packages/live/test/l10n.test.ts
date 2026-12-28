import { describe, expect, test } from 'vitest'
import {
  LOCALE_STORAGE_KEY,
  SHARED_LANG_KEY,
  SUPPORTED_LOCALES,
  formatLanguageCookie,
  isSupportedLocale,
  loadLocale,
  messageKeys,
  resolveLocale,
  saveLocale,
  translate,
} from '../src/l10n'

const placeholdersOf = (text: string): string[] => [...text.matchAll(/\{([^}]+)\}/g)].map((match) => match[1]).sort()

describe('WireScope localization', () => {
  test('exposes the unified 13 locales with canonical native names', () => {
    expect(SUPPORTED_LOCALES).toEqual([
      { code: 'ja', nativeName: '日本語' },
      { code: 'ja-Hira', nativeName: 'にほんご' },
      { code: 'en', nativeName: 'English' },
      { code: 'it', nativeName: 'Italiano' },
      { code: 'es', nativeName: 'Español' },
      { code: 'fr', nativeName: 'Français' },
      { code: 'de', nativeName: 'Deutsch' },
      { code: 'nl', nativeName: 'Nederlands' },
      { code: 'sv', nativeName: 'Svenska' },
      { code: 'pt-BR', nativeName: 'Português (Brasil)' },
      { code: 'hi', nativeName: 'हिन्दी' },
      { code: 'zh-TW', nativeName: '繁體中文' },
      { code: 'zh-CN', nativeName: '简体中文' },
    ])
    for (const entry of SUPPORTED_LOCALES) {
      expect(isSupportedLocale(entry.code)).toBe(true)
    }
    expect(isSupportedLocale('pt-br')).toBe(false)
    expect(isSupportedLocale('ko')).toBe(false)
  })

  test('resolves all 13 supported locales from browser language preferences', () => {
    expect(resolveLocale(['ja-JP', 'en-US'])).toBe('ja')
    expect(resolveLocale(['ja-Hira'])).toBe('ja-Hira')
    expect(resolveLocale(['en-GB'])).toBe('en')
    expect(resolveLocale(['it-IT'])).toBe('it')
    expect(resolveLocale(['es-419'])).toBe('es')
    expect(resolveLocale(['fr-FR'])).toBe('fr')
    expect(resolveLocale(['de-DE'])).toBe('de')
    expect(resolveLocale(['nl-NL'])).toBe('nl')
    expect(resolveLocale(['sv-SE'])).toBe('sv')
    expect(resolveLocale(['pt-BR'])).toBe('pt-BR')
    expect(resolveLocale(['pt-PT'])).toBe('pt-BR')
    expect(resolveLocale(['hi-IN'])).toBe('hi')
    expect(resolveLocale(['zh-TW'])).toBe('zh-TW')
    expect(resolveLocale(['zh-HK'])).toBe('zh-TW')
    expect(resolveLocale(['zh-Hant'])).toBe('zh-TW')
    expect(resolveLocale(['zh-CN'])).toBe('zh-CN')
    expect(resolveLocale(['zh-Hans-SG'])).toBe('zh-CN')
    expect(resolveLocale(['ko-KR', 'ja-JP'])).toBe('ja')
  })

  test('falls back to English for unsupported languages', () => {
    expect(resolveLocale(['ko-KR'])).toBe('en')
    expect(resolveLocale(['ru-RU'])).toBe('en')
    expect(resolveLocale([])).toBe('en')
  })

  test('persists and restores locale selection safely across cookie and localStorage', () => {
    const store = new Map<string, string>()
    const cookies: string[] = []
    const storage = {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, value)
      },
    }
    expect(loadLocale(storage, ['de-DE'])).toBe('de')
    saveLocale(storage, 'pt-BR', {
      location: { protocol: 'https:', hostname: 'wirescope.mc-remote.com' },
      setCookie: (value) => {
        cookies.push(value)
      },
    })
    expect(store.get(SHARED_LANG_KEY)).toBe('pt-BR')
    expect(store.get(LOCALE_STORAGE_KEY)).toBe('pt-BR')
    expect(cookies).toEqual([
      'mc_remote_lang=pt-BR; Path=/; Max-Age=31536000; SameSite=Lax; Domain=.mc-remote.com; Secure',
    ])
    expect(loadLocale(storage, ['de-DE'])).toBe('pt-BR')

    // Priority: URL -> mc_remote_lang Cookie -> localStorage (shared then legacy) -> navigator -> en
    expect(
      loadLocale(storage, ['de-DE'], {
        search: '?lang=fr',
        cookie: 'mc_remote_lang=it',
      }),
    ).toBe('fr')
    expect(
      loadLocale(storage, ['de-DE'], {
        search: '?locale=zh-tw',
        cookie: 'mc_remote_lang=it',
      }),
    ).toBe('zh-TW')
    expect(
      loadLocale(storage, ['de-DE'], {
        cookie: 'other=1; mc_remote_lang=pt-br',
      }),
    ).toBe('pt-BR')
    expect(
      loadLocale(storage, ['de-DE'], {
        cookie: 'mc_remote_lang=ja-hira',
      }),
    ).toBe('ja-Hira')

    // Explicit unsupported locale falls back to en instead of lower-priority sources
    expect(loadLocale(storage, ['ja-JP'], { search: '?lang=ko' })).toBe('en')
    expect(loadLocale(storage, ['ja-JP'], { cookie: 'mc_remote_lang=ko' })).toBe('en')
    store.set(SHARED_LANG_KEY, 'unknown')
    expect(loadLocale(storage, ['sv-SE'])).toBe('en')

    // Legacy localStorage key still works when shared key is absent
    store.clear()
    store.set(LOCALE_STORAGE_KEY, 'zh-CN')
    expect(loadLocale(storage, ['sv-SE'])).toBe('zh-CN')

    expect(formatLanguageCookie('ja-Hira', { protocol: 'http:', hostname: '192.168.1.26' })).toBe(
      'mc_remote_lang=ja-Hira; Path=/; Max-Age=31536000; SameSite=Lax',
    )
    expect(formatLanguageCookie('es', { protocol: 'http:', hostname: '127.0.0.1' })).toBe(
      'mc_remote_lang=es; Path=/; Max-Age=31536000; SameSite=Lax',
    )
    expect(formatLanguageCookie('it', { protocol: 'https:', hostname: 'localhost' })).toBe(
      'mc_remote_lang=it; Path=/; Max-Age=31536000; SameSite=Lax; Secure',
    )
    expect(formatLanguageCookie('ja', { protocol: 'file:', hostname: '' })).toBeNull()

    const broken = {
      getItem: () => {
        throw new Error('blocked')
      },
      setItem: () => {
        throw new Error('blocked')
      },
    }
    expect(loadLocale(broken, ['zh-TW'])).toBe('zh-TW')
    expect(() =>
      saveLocale(broken, 'ja', {
        location: { protocol: 'https:', hostname: 'wirescope.mc-remote.com' },
        setCookie: () => {
          throw new Error('blocked')
        },
      }),
    ).not.toThrow()
  })

  test('provides complete non-empty messages with matching placeholders across all 13 locales', () => {
    for (const entry of SUPPORTED_LOCALES) {
      for (const key of messageKeys) {
        const value = translate(entry.code, key)
        expect(value.trim().length, `${entry.code}.${key}`).toBeGreaterThan(0)
        const expected =
          (entry.code === 'ja' || entry.code === 'ja-Hira') && key === 'statusObserving'
            ? ['count']
            : placeholdersOf(translate('en', key))
        expect(placeholdersOf(value), `${entry.code}.${key} placeholders`).toEqual(expected)
      }
      expect(translate(entry.code, 'directionSentUnconfirmed'), `${entry.code} separator`).toMatch(/[·・]/u)
    }
  })

  test('provides Japanese UI text and interpolates observation counts', () => {
    expect(translate('ja', 'emptyTitle')).toBe('観測対象を待っています')
    expect(translate('ja', 'documentTitle')).toBe('WireScope・ライブ画面')
    expect(translate('ja', 'statusObserving', { count: 2 })).toBe('2 本のストリームを観測中')
    expect(translate('en', 'statusObserving', { count: 2, streams: 'streams' })).toBe('Observing 2 streams')
    expect(translate('ja', 'streamMain')).toBe('メインストリーム')
    expect(translate('ja', 'fieldWorldConstants')).toBe('世界定数')
    expect(translate('ja', 'fieldDimensionConstants')).toBe('次元ごとの定数')
    expect(translate('en', 'fieldDimensionConstants')).toBe('Dimension constants')
    expect(translate('ja', 'fieldDimension')).toBe('初期次元')
    expect(translate('ja', 'fieldOrigin')).toBe('初期原点')
    expect(translate('ja', 'columnTime')).toBe('時刻')
    expect(translate('en', 'columnTime')).toBe('Time')
    expect(translate('ja', 'historyWindowTruncated', { count: 12 })).toContain('12 件')
    expect(translate('ja', 'statusDirectNavigation')).toBe(
      'ScratchやPythonなど、接続中の観測元からWireScopeを開いてください。',
    )
    expect(translate('ja', 'endBackpressure')).toBe('データ流量が観測可限界を超えたため、観測を終了しました。')
    expect(translate('en', 'statusDirectNavigation')).toBe(
      'Open WireScope from a connected source, such as Scratch or Python.',
    )
    expect(translate('en', 'streamEnded')).toBe('ended')
    expect(translate('ja', 'streamEnded')).toBe('終了')
    expect(translate('ja', 'directionSentUnconfirmed')).toBe('送信済み・結果未確認')
    expect(translate('en', 'directionSentUnconfirmed')).toBe('Sent · unconfirmed')
  })

  test('provides an easy Japanese Hiragana locale with bunsetsu spacing and zero kanji', () => {
    expect(translate('ja-Hira', 'subtitle')).toBe('ライブ がめん・みるだけ')
    expect(translate('ja-Hira', 'emptyTitle')).toBe('みる あいてを まって います')
    expect(translate('ja-Hira', 'statusDirectNavigation')).toBe(
      'Scratch や Python など、つないで いる つうしんの あいてから WireScope を ひらいて ください。',
    )
    expect(translate('ja-Hira', 'endBackpressure')).toBe('データが はやすぎたので、みるのを やめました。')
    expect(translate('ja-Hira', 'streamEnded')).toBe('おわり')
    expect(translate('ja-Hira', 'directionSentUnconfirmed')).toBe('おくった・けっか まだ')
    expect(translate('ja-Hira', 'fieldDimensionConstants')).toBe('せかいごとの きまった かず')
    for (const key of messageKeys) {
      expect(translate('ja-Hira', key)).not.toContain('かんさつ')
      expect(translate('ja-Hira', key)).not.toMatch(/[\u3400-\u9fff]/u)
    }
  })
})
