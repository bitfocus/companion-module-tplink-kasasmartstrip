import { combineRgb } from '@companion-module/base'
import colorsys from 'colorsys'

const INFO = {
	sw_ver: ['sw_ver', 'SW Version'],
	hw_ver: ['hw_ver', 'HW Version'],
	model: ['model', 'Model'],
	deviceId: ['deviceId', 'Device ID'],
	oemId: ['oemId', 'OEM ID'],
	hwId: ['hwId', 'HW ID'],
	rssi: ['rssi', 'RSSI'],
	latitude: ['latitude_i', 'Latitude'],
	longitude: ['longitude_i', 'Longitude'],
	alias: ['alias', 'Alias'],
	description: ['description', 'Description'],
	mic_type: ['mic_type', 'MIC Type'],
	mic_mac: ['mic_mac', 'MIC MAC'],
}

const LIGHT = {
	mode: 'Mode',
	hue: 'Hue',
	saturation: 'Saturation',
	color_temp: 'Color Temperature',
	brightness: 'Brightness',
}

export function getVariableDefinitions(stripCount) {
	const definitions = {}
	for (let n = 1; n <= stripCount; n++) {
		const add = (id, name) => (definitions[`${id}${n}`] = { name: `Strip #${n}: ${name}` })
		add('status', 'Status')
		for (const [id, [, name]] of Object.entries(INFO)) add(id, name)
		add('power', 'Power State')
		for (const [id, name] of Object.entries(LIGHT)) add(id, name)
		add('current_effect', 'Current Effect')
		add('color_rgb', 'Current Color RGB')
		add('color_hex', 'Current Color Hex')
		add('color_decimal', 'Current Color Decimal')
	}
	return definitions
}

/** @returns {{ r: number, g: number, b: number } | undefined} */
export function getColor(strip) {
	const { hue, saturation, brightness } = strip?.info?.light_state ?? {}
	if (hue === undefined) return undefined
	return colorsys.hsv2Rgb(hue % 360, saturation, brightness)
}

/**
 * @param {number} n strip number, starting at 1
 * @param {import('./lightStrip.js').LightStrip} strip
 */
export function getVariableValues(n, strip) {
	const { info } = strip
	const values = {}
	if (strip.error) values.status = 'Error (see log)'
	else if (info) values.status = 'Connected'
	if (info) {
		for (const [id, [key]] of Object.entries(INFO)) values[id] = info[key]
		const light = info.light_state
		const color = light?.on_off ? getColor(strip) : undefined
		values.power = light?.on_off ? 'On' : 'Off'
		// The strip leaves these out while it is off
		for (const id of Object.keys(LIGHT)) values[id] = light?.on_off ? light[id] : undefined
		values.color_rgb = color && `${color.r},${color.g},${color.b}`
		values.color_hex = color && colorsys.rgbToHex(color)
		values.color_decimal = color && combineRgb(color.r, color.g, color.b)
		const effect = info.lighting_effect_state
		if (effect) values.current_effect = effect.enable ? effect.name : '(Off)'
	}
	return Object.fromEntries(Object.entries(values).map(([id, value]) => [`${id}${n}`, value]))
}
