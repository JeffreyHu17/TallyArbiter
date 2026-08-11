import { ChangeDetectionStrategy, Component } from '@angular/core'
import { I18nService } from '../../_services/i18n.service'
import { TranslatePipe } from '../../_pipes/translate.pipe'

@Component({
	selector: 'app-language-selector',
	standalone: true,
	imports: [TranslatePipe],
	templateUrl: './language-selector.component.html',
	styleUrls: ['./language-selector.component.scss'],
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class LanguageSelectorComponent {
	constructor(public readonly i18n: I18nService) {}
}
