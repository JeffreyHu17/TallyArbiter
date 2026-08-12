import { Config } from '../_models/Config'
import { VideoPreviewConfig } from '../_models/VideoPreviewConfig'

export const VideoPreviewDefaults: VideoPreviewConfig = {
	enabled: false,
	label: 'Return Feed',
	whep_url: '',
	hls_url: '',
}

function normalizeBrowserUrl(value: unknown, fieldName: string): string {
	if (typeof value !== 'string') throw new Error(`${fieldName} must be a string.`)

	const url = value.trim()
	if (url === '') return ''
	if (url.length > 2048) throw new Error(`${fieldName} is too long.`)

	let parsed: URL
	try {
		parsed = new URL(url)
	} catch {
		throw new Error(`${fieldName} must be an absolute URL.`)
	}

	if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
		throw new Error(`${fieldName} must use HTTP or HTTPS.`)
	}

	return url
}

export function normalizeVideoPreviewConfig(value: unknown): VideoPreviewConfig {
	if (!value || typeof value !== 'object' || Array.isArray(value)) {
		throw new Error('Video preview configuration must be an object.')
	}

	const input = value as Partial<VideoPreviewConfig>
	if (typeof input.enabled !== 'boolean') throw new Error('Video preview enabled must be a boolean.')
	if (typeof input.label !== 'string') throw new Error('Video preview label must be a string.')

	const label = input.label.trim()
	if (label.length === 0 || label.length > 100) {
		throw new Error('Video preview label must be between 1 and 100 characters.')
	}

	const result = {
		enabled: input.enabled,
		label,
		whep_url: normalizeBrowserUrl(input.whep_url, 'WHEP URL'),
		hls_url: normalizeBrowserUrl(input.hls_url, 'HLS URL'),
	}

	if (result.enabled && result.whep_url === '') {
		throw new Error('A WHEP URL is required when video preview is enabled.')
	}

	return result
}

export function getVideoPreviewConfig(config: Config): VideoPreviewConfig {
	try {
		return normalizeVideoPreviewConfig(config.video_preview ?? VideoPreviewDefaults)
	} catch {
		return { ...VideoPreviewDefaults }
	}
}
