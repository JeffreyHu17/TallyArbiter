import { CommonModule } from '@angular/common'
import { Component, ChangeDetectionStrategy } from '@angular/core'
import { RouterModule } from '@angular/router'
import { trigger, transition, style, animate, state } from '@angular/animations'

import { WakeLockService } from './_services/wake-lock.service'
import { NavbarVisibilityService } from './_services/navbar-visibility.service'
import { connLostSnackbarService } from './_services/conn-lost-snackbar.service'
import { LocationBackService } from 'src/app/_services/locationBack.service'
import { DarkModeService } from './_services/darkmode.service'
import { AuthService } from './_services/auth.service'
import { ThemeSelectorComponent } from './_components/theme-selector/theme-selector.component'
import { LanguageSelectorComponent } from './_components/language-selector/language-selector.component'
import { TranslatePipe } from './_pipes/translate.pipe'
import { I18nService } from './_services/i18n.service'
import { configureConfirmableTranslations } from './_decorators/confirmable.decorator'

@Component({
	selector: 'app-root',
	standalone: true,
	imports: [CommonModule, RouterModule, ThemeSelectorComponent, LanguageSelectorComponent, TranslatePipe],
	templateUrl: './app.component.html',
	styleUrls: ['./app.component.scss'],
	changeDetection: ChangeDetectionStrategy.Eager,
	animations: [
		trigger('fade', [
			state('hidden', style({ opacity: 0 })),
			state('show', style({ opacity: 1 })),
			transition('hidden => show', [animate('0.2s')]),
			transition('show => hidden', [animate('0.2s')]),
		]),
	],
})
export class AppComponent {
	public showMenu = false

	constructor(
		private wakeLockService: WakeLockService,
		public navbarVisibilityService: NavbarVisibilityService,
		public connLostSnackbar: connLostSnackbarService,
		private locationBackService: LocationBackService,
		public darkModeService: DarkModeService,
		public authService: AuthService,
		public i18n: I18nService,
	) {
		wakeLockService.init()
		darkModeService.init()
		configureConfirmableTranslations((key) => i18n.translate(key))
	}
}
