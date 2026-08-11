import { Pipe, PipeTransform } from '@angular/core'
import { I18nService, TranslationParams } from '../_services/i18n.service'

@Pipe({
	name: 'translate',
	standalone: true,
	pure: false,
})
export class TranslatePipe implements PipeTransform {
	constructor(private readonly i18n: I18nService) {}

	public transform(key: string | null | undefined, fallback?: string, params?: TranslationParams): string {
		return this.i18n.translate(key, fallback, params)
	}
}
