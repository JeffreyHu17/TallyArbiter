import { Injectable } from '@angular/core'
import { BehaviorSubject } from 'rxjs'

export type AppLocale = 'en-US' | 'zh-CN'
export type TranslationParams = Record<string, string | number>

type TranslationDictionary = Record<string, string>

const DEFAULT_LOCALE: AppLocale = 'en-US'
const STORAGE_KEY = 'tallyarbiter-locale'
const SUPPORTED_LOCALES: AppLocale[] = ['en-US', 'zh-CN']

@Injectable({
	providedIn: 'root',
})
export class I18nService {
	private readonly dictionaries = new Map<AppLocale, TranslationDictionary>()
	private readonly dictionaryLoads = new Map<AppLocale, Promise<void>>()
	private readonly localeSubject = new BehaviorSubject<AppLocale>(DEFAULT_LOCALE)

	public readonly locale$ = this.localeSubject.asObservable()

	public get locale(): AppLocale {
		return this.localeSubject.value
	}

	public async initialize(): Promise<void> {
		const locale = this.getInitialLocale()
		await this.loadDictionary(DEFAULT_LOCALE)

		try {
			await this.loadDictionary(locale)
			this.applyLocale(locale)
		} catch (error) {
			console.error(`Could not initialize locale ${locale}; falling back to ${DEFAULT_LOCALE}.`, error)
			this.applyLocale(DEFAULT_LOCALE)
		}
	}

	public async setLocale(locale: AppLocale): Promise<void> {
		if (!SUPPORTED_LOCALES.includes(locale)) return

		await this.loadDictionary(locale)
		localStorage.setItem(STORAGE_KEY, locale)
		this.applyLocale(locale)
	}

	public async toggleLocale(): Promise<void> {
		await this.setLocale(this.locale === 'zh-CN' ? 'en-US' : 'zh-CN')
	}

	public translate(key: string | null | undefined, fallback?: string, params: TranslationParams = {}): string {
		if (!key) return ''

		const parameterizedMessage = this.normalizeParameterizedMessage(key)
		key = parameterizedMessage.key
		params = { ...parameterizedMessage.params, ...params }

		const currentDictionary = this.dictionaries.get(this.locale) || {}
		const defaultDictionary = this.dictionaries.get(DEFAULT_LOCALE) || {}
		const translated = currentDictionary[key] ?? defaultDictionary[key] ?? fallback ?? key

		return translated.replace(/\{\{\s*([\w.-]+)\s*\}\}/g, (match, paramName: string) => {
			const value = params[paramName]
			return value === undefined ? match : String(value)
		})
	}

	private getInitialLocale(): AppLocale {
		const storedLocale = localStorage.getItem(STORAGE_KEY) as AppLocale | null
		if (storedLocale && SUPPORTED_LOCALES.includes(storedLocale)) return storedLocale

		return navigator.language.toLowerCase().startsWith('zh') ? 'zh-CN' : DEFAULT_LOCALE
	}

	private normalizeParameterizedMessage(message: string): { key: string; params: TranslationParams } {
		const patterns: Array<{ pattern: RegExp; key: string; names: string[] }> = [
			{
				pattern: /^Your new password must be at least (\d+) characters long\.$/,
				key: 'Your new password must be at least {{count}} characters long.',
				names: ['count'],
			},
			{
				pattern: /^Too many attemps! Please try (.+) later\.$/,
				key: 'Too many attempts! Please try {{time}} later.',
				names: ['time'],
			},
			{
				pattern: /^Property "(.+)" is missing\. Default value: empty array \[\]$/,
				key: 'Property "{{path}}" is missing. Default value: empty array []',
				names: ['path'],
			},
			{
				pattern: /^Property "(.+)" is missing\. This will be added with default values\.$/,
				key: 'Property "{{path}}" is missing. This will be added with default values.',
				names: ['path'],
			},
			{
				pattern: /^Property "(.+)" is missing\. Default value: (.+)$/,
				key: 'Property "{{path}}" is missing. Default value: {{value}}',
				names: ['path', 'value'],
			},
			{
				pattern: /^Missing required property "(.+)"\. Default value: (.+)$/,
				key: 'Missing required property "{{property}}". Default value: {{value}}',
				names: ['property', 'value'],
			},
		]

		for (const entry of patterns) {
			const match = message.match(entry.pattern)
			if (!match) continue

			return {
				key: entry.key,
				params: Object.fromEntries(entry.names.map((name, index) => [name, match[index + 1]])),
			}
		}

		return { key: message, params: {} }
	}

	private async loadDictionary(locale: AppLocale): Promise<void> {
		if (this.dictionaries.has(locale)) return
		const pendingLoad = this.dictionaryLoads.get(locale)
		if (pendingLoad) return pendingLoad

		const load = (async () => {
			const response = await fetch(`assets/i18n/${locale}.json`)
			if (!response.ok) {
				throw new Error(`Could not load translations for ${locale}: HTTP ${response.status}`)
			}

			this.dictionaries.set(locale, (await response.json()) as TranslationDictionary)
		})()

		this.dictionaryLoads.set(locale, load)
		try {
			await load
		} finally {
			this.dictionaryLoads.delete(locale)
		}
	}

	private applyLocale(locale: AppLocale): void {
		document.documentElement.lang = locale
		this.localeSubject.next(locale)
	}
}
