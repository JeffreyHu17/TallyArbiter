import Swal, { SweetAlertOptions } from 'sweetalert2'

type ConfirmTranslator = (key: string) => string

let translate: ConfirmTranslator = (key) => key

export function configureConfirmableTranslations(translator: ConfirmTranslator): void {
	translate = translator
}

export function Confirmable(text: string, focusCancel: boolean = true, customOptions: SweetAlertOptions = {}) {
	return (target: Object, propertyKey: string, descriptor: PropertyDescriptor) => {
		const originalMethod = descriptor.value
		const defaultConfig = {
			title: 'Confirmation',
			text: text,
			showCancelButton: true,
			confirmButtonColor: '#2a70c7',
			focusCancel: focusCancel,
		}
		const config: SweetAlertOptions = { ...defaultConfig, ...customOptions }
		descriptor.value = async function (...args: any[]) {
			const translatedConfig: SweetAlertOptions = {
				...config,
				title: typeof config.title === 'string' ? translate(config.title) : config.title,
				text: typeof config.text === 'string' ? translate(config.text) : config.text,
				confirmButtonText:
					typeof config.confirmButtonText === 'string' ? translate(config.confirmButtonText) : translate('OK'),
				cancelButtonText:
					typeof config.cancelButtonText === 'string' ? translate(config.cancelButtonText) : translate('Cancel'),
			}
			const res = await Swal.fire(translatedConfig)
			if (res.isConfirmed) {
				const result = originalMethod.apply(this, args)
				return result
			}
		}
		return descriptor
	}
}
