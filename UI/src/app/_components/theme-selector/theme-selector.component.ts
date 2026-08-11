import { CommonModule } from '@angular/common'
import { Component, Input, ChangeDetectionStrategy } from '@angular/core'
import { DarkModeService } from '../../_services/darkmode.service'
import { TranslatePipe } from 'src/app/_pipes/translate.pipe'

@Component({
	selector: 'app-theme-selector',
	standalone: true,
	imports: [CommonModule, TranslatePipe],
	templateUrl: './theme-selector.component.html',
	changeDetection: ChangeDetectionStrategy.Eager,
	styleUrls: ['./theme-selector.component.scss'],
})
export class ThemeSelectorComponent {
	@Input() selector_style: string = 'icon'

	constructor(public darkModeService: DarkModeService) {}
}
