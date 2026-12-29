import { combineRgb } from '@companion-module/base'
import { ALL_STRIPS } from './actions.js'
import { EFFECTS } from './effects.js'
import { POWER_STYLE } from './feedbacks.js'

const WHITE = combineRgb(255, 255, 255)
const BLACK = combineRgb(0, 0, 0)
const COLOR_TEMPERATURES = [2700, 3000, 3200, 3400, 4000, 5000, 6000]
const COLORS = { red: combineRgb(255, 0, 0), green: combineRgb(0, 255, 0), blue: combineRgb(0, 0, 255) }

const local = (name) => ({ isExpression: true, value: `$(local:${name})` })

const button = (name, text, actionId, options, { bgcolor = BLACK, size = 18, release } = {}) => ({
	type: 'simple',
	name,
	style: { text, size, color: WHITE, bgcolor },
	steps: [{ down: [{ actionId, options }], up: release ? [{ actionId: release, options: {} }] : [] }],
	feedbacks: [],
})

const template = (preset, variableName, startupValue) => ({
	...preset,
	localVariables: [{ variableType: 'simple', variableName, startupValue }],
})

/** @param {import('./main.js').default} instance */
export function getPresets(instance) {
	const strips = instance.getStripChoices()
	const effects = instance.config.experimental ? instance.customEffects : []
	const presets = {}

	const power = (key, text, onoff) => {
		presets[`${key}_all`] = button(`Power ${text} All Strips`, `Power\n${text} ALL`, 'power', {
			strip: ALL_STRIPS,
			onoff,
			transition: 1000,
		})
		const strip = { isExpression: true, value: '$(local:number) - 1' }
		const preset = button(`Power ${text}`, `Power\n${text} $(local:number)`, 'power', {
			strip,
			onoff,
			transition: 1000,
		})
		preset.feedbacks.push({
			feedbackId: 'powerState',
			options: { strip, option: onoff === 0 ? 0 : 1 },
			style: POWER_STYLE,
		})
		presets[key] = template(preset, 'number', 1)
		return {
			id: key,
			name: `Power ${text}`,
			type: 'template',
			presetId: key,
			templateVariableName: 'number',
			templateValues: strips.map(({ id, label }) => ({ name: label, value: id + 1 })),
		}
	}
	const powerGroups = [power('power_on', 'ON', 1), power('power_off', 'OFF', 0), power('power_toggle', 'TOGGLE', 2)]

	const fade = (direction) =>
		button(
			`Brightness ${direction}`,
			`Brightness ${direction}`,
			`brightness${direction}`,
			{ strip: ALL_STRIPS, rate: 50 },
			{ size: 14, release: `brightness${direction}Stop` },
		)
	presets.brightness_up = fade('Up')
	presets.brightness_down = fade('Down')
	presets.brightness = template(
		button('Brightness', '$(local:level)%', 'brightness', {
			strip: ALL_STRIPS,
			brightness: local('level'),
			transition: 0,
		}),
		'level',
		100,
	)
	presets.color_temp = template(
		button('Color Temperature', '$(local:kelvin)K', 'colorTemp', {
			strip: ALL_STRIPS,
			colortemp: local('kelvin'),
			transition: 0,
		}),
		'kelvin',
		3200,
	)
	for (const [name, color] of Object.entries(COLORS))
		presets[`color_${name}`] = button(
			name[0].toUpperCase() + name.slice(1),
			'',
			'colorPicker',
			{ strip: ALL_STRIPS, color, transition: 0 },
			{ bgcolor: color },
		)

	const effectButtons = (prefix, actionId, list) =>
		list.map(({ id, label }) => {
			presets[`${prefix}_${id}`] = button(label, label, actionId, { strip: ALL_STRIPS, effect: id }, { size: 14 })
			return `${prefix}_${id}`
		})
	const structure = [
		{
			id: 'power',
			name: 'Power',
			definitions: [
				{
					id: 'power_all',
					name: 'All strips',
					type: 'simple',
					presets: ['power_on_all', 'power_off_all', 'power_toggle_all'],
				},
				...powerGroups,
			],
		},
		{
			id: 'brightness',
			name: 'Brightness',
			definitions: [
				{ id: 'brightness_fade', name: 'Up and down', type: 'simple', presets: ['brightness_up', 'brightness_down'] },
				{
					id: 'brightness_levels',
					name: 'Levels',
					type: 'template',
					presetId: 'brightness',
					templateVariableName: 'level',
					templateValues: Array.from({ length: 10 }, (_, i) => ({ name: `${i + 1}0%`, value: (i + 1) * 10 })),
				},
			],
		},
		{
			id: 'color_temperature',
			name: 'Color Temperature',
			definitions: [
				{
					id: 'color_temperatures',
					name: 'Color Temperature',
					type: 'template',
					presetId: 'color_temp',
					templateVariableName: 'kelvin',
					templateValues: COLOR_TEMPERATURES.map((value) => ({ name: `${value}K`, value })),
				},
			],
		},
		{ id: 'colors', name: 'Set Colors', definitions: Object.keys(COLORS).map((name) => `color_${name}`) },
		{ id: 'effects', name: 'Predefined Effects', definitions: effectButtons('effect', 'setEffect', EFFECTS) },
	]
	if (effects.length)
		structure.push({
			id: 'custom_effects',
			name: 'Custom Effects',
			definitions: effectButtons(
				'custom',
				'setCustomEffect',
				effects.map(({ id, name }) => ({ id, label: name })),
			),
		})
	return { structure, presets }
}
