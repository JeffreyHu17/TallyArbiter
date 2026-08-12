import { CommonModule } from '@angular/common'
import {
	AfterViewInit,
	ChangeDetectionStrategy,
	ChangeDetectorRef,
	Component,
	ElementRef,
	Input,
	NgZone,
	OnChanges,
	OnDestroy,
	SimpleChanges,
	ViewChild,
} from '@angular/core'
import Hls, { ErrorData } from 'hls.js'
import { VideoPreviewConfig } from 'src/app/_models/VideoPreviewConfig'
import { TranslatePipe } from 'src/app/_pipes/translate.pipe'

interface MediaMTXReaderConfig {
	url: string
	user?: string
	pass?: string
	token?: string
	onError?: (error: string) => void
	onTrack?: (event: RTCTrackEvent) => void
	onDataChannel?: (event: RTCDataChannelEvent) => void
}

interface MediaMTXReader {
	close(): void
}

declare global {
	interface Window {
		MediaMTXWebRTCReader: new (config: MediaMTXReaderConfig) => MediaMTXReader
	}
}

type PlaybackProtocol = 'whep' | 'hls'
type PlaybackStatus = 'connecting' | 'live' | 'reconnecting' | 'fallback' | 'error'

@Component({
	selector: 'app-video-preview',
	standalone: true,
	imports: [CommonModule, TranslatePipe],
	templateUrl: './video-preview.component.html',
	styleUrls: ['./video-preview.component.scss'],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VideoPreviewComponent implements AfterViewInit, OnChanges, OnDestroy {
	@Input({ required: true }) config!: VideoPreviewConfig
	@ViewChild('video') private videoRef!: ElementRef<HTMLVideoElement>

	public activeProtocol: PlaybackProtocol = 'whep'
	public status: PlaybackStatus = 'connecting'
	public errorMessage = ''

	private reader?: MediaMTXReader
	private hls?: Hls
	private viewReady = false
	private generation = 0
	private whepErrorCount = 0
	private hlsRecoveryCount = 0
	private connectionTimer?: ReturnType<typeof setTimeout>

	constructor(
		private zone: NgZone,
		private changeDetector: ChangeDetectorRef,
	) {}

	public ngAfterViewInit(): void {
		this.viewReady = true
		this.start('whep')
	}

	public ngOnChanges(changes: SimpleChanges): void {
		if (this.viewReady && changes.config) this.start('whep')
	}

	public ngOnDestroy(): void {
		this.generation += 1
		this.destroyPlayback()
	}

	public useProtocol(protocol: PlaybackProtocol): void {
		if (protocol === 'hls' && !this.config.hls_url) return
		this.start(protocol)
	}

	public reload(): void {
		this.start(this.activeProtocol)
	}

	public onPlaying(): void {
		this.clearConnectionTimer()
		this.updateState('live')
	}

	public onVideoError(): void {
		if (this.activeProtocol === 'hls' && !this.hls) {
			this.fail('Video preview connection lost.')
		}
	}

	private start(protocol: PlaybackProtocol): void {
		if (!this.viewReady || !this.config?.enabled) return

		this.generation += 1
		const generation = this.generation
		this.destroyPlayback()
		this.activeProtocol = protocol
		this.errorMessage = ''
		this.whepErrorCount = 0
		this.hlsRecoveryCount = 0
		this.updateState(protocol === 'whep' ? 'connecting' : 'fallback')

		if (protocol === 'whep') {
			this.startWhep(generation)
		} else {
			this.startHls(generation)
		}
	}

	private startWhep(generation: number): void {
		if (!window.MediaMTXWebRTCReader) {
			this.fail('WHEP playback is unavailable in this browser.')
			return
		}

		this.reader = new window.MediaMTXWebRTCReader({
			url: this.config.whep_url,
			onTrack: (event) => {
				this.zone.run(() => {
					if (generation !== this.generation) return
					const stream = event.streams[0] ?? new MediaStream([event.track])
					this.video.srcObject = stream
					void this.video.play().catch(() => undefined)
				})
			},
			onError: (error) => {
				this.zone.run(() => {
					if (generation !== this.generation) return
					this.whepErrorCount += 1
					this.errorMessage = error
					this.updateState('reconnecting')

					if (this.whepErrorCount >= 3 && this.config.hls_url) {
						this.start('hls')
					}
				})
			},
		})
	}

	private startHls(generation: number): void {
		const url = this.config.hls_url
		if (!url) {
			this.fail('No HLS fallback is configured.')
			return
		}
		this.connectionTimer = setTimeout(() => {
			this.zone.run(() => {
				if (generation !== this.generation || this.status === 'live') return
				this.fail('Video preview connection lost.')
			})
		}, 12000)

		if (this.video.canPlayType('application/vnd.apple.mpegurl')) {
			this.video.src = url
			this.video.load()
			void this.video.play().catch(() => undefined)
			return
		}

		if (!Hls.isSupported()) {
			this.fail('HLS playback is unavailable in this browser.')
			return
		}

		this.hls = new Hls({
			lowLatencyMode: true,
			backBufferLength: 30,
		})
		this.hls.on(Hls.Events.MANIFEST_PARSED, () => {
			if (generation !== this.generation) return
			void this.video.play().catch(() => undefined)
		})
		this.hls.on(Hls.Events.ERROR, (_event, data) => this.handleHlsError(data, generation))
		this.hls.loadSource(url)
		this.hls.attachMedia(this.video)
	}

	private handleHlsError(data: ErrorData, generation: number): void {
		if (generation !== this.generation || !data.fatal || !this.hls) return

		this.hlsRecoveryCount += 1
		if (data.type === Hls.ErrorTypes.NETWORK_ERROR && this.hlsRecoveryCount <= 2) {
			this.hls.startLoad()
			return
		}
		if (data.type === Hls.ErrorTypes.MEDIA_ERROR && this.hlsRecoveryCount <= 2) {
			this.hls.recoverMediaError()
			return
		}

		this.fail('Video preview connection lost.')
	}

	private destroyPlayback(): void {
		this.clearConnectionTimer()
		this.reader?.close()
		this.reader = undefined
		this.hls?.destroy()
		this.hls = undefined

		if (this.videoRef) {
			this.video.pause()
			this.video.removeAttribute('src')
			this.video.srcObject = null
			this.video.load()
		}
	}

	private fail(message: string): void {
		this.clearConnectionTimer()
		this.errorMessage = message
		this.updateState('error')
	}

	private clearConnectionTimer(): void {
		if (this.connectionTimer) clearTimeout(this.connectionTimer)
		this.connectionTimer = undefined
	}

	private updateState(status: PlaybackStatus): void {
		this.status = status
		this.changeDetector.markForCheck()
	}

	private get video(): HTMLVideoElement {
		return this.videoRef.nativeElement
	}
}
