import { combineRgb, splitRgb } from '@companion-module/base'
import colorsys from 'colorsys'
import { EFFECTS } from './effects.js'

export const ALL_STRIPS = -1

const number = (id, label, min, max, defaultValue) => ({
	type: 'number',
	id,
	label,
	min,
	max,
	default: defaultValue,
})

const transitionField = number('transition', 'Transition Time (ms)', 0, 3_600_000, 0)
const rateField = number('rate', 'Time per 1% step (ms)', 1, 60_000, 500)

/** @param {import('./main.js').default} instance */
export function getActions(instance) {
	const strips = instance.getStripChoices()
	const stripField = {
		type: 'dropdown',
		id: 'strip',
		label: 'Strip',
		default: ALL_STRIPS,
		choices: [...strips, { id: ALL_STRIPS, label: 'All Strips' }],
	}
	const slider = (...args) => ({ ...number(...args), range: true })
	const setColor = (options, hue, saturation, brightness) => {
		const light = { mode: 'normal', hue, saturation, color_temp: 0, brightness }
		for (const strip of instance.getStrips(options.strip)) strip.turnOnWith(light, options.transition)
	}
	const fade = (name, step) => ({
		name,
		options: [stripField, rateField],
		callback: ({ options }) => {
			instance.stopFades()
			for (const strip of instance.getStrips(options.strip)) strip.startFade(step, options.rate)
		},
	})
	const stopFade = (name) => ({ name, options: [], callback: () => instance.stopFades() })

	const actions = {
		power: {
			name: 'Power On/Off',
			options: [
				stripField,
				{
					type: 'dropdown',
					id: 'onoff',
					label: 'On/Off',
					default: 1,
					choices: [
						{ id: 0, label: 'Off' },
						{ id: 1, label: 'On' },
						{ id: 2, label: 'Toggle' },
					],
				},
				transitionField,
			],
			callback: ({ options }) => {
				for (const strip of instance.getStrips(options.strip)) {
					if (options.onoff === 2) strip.togglePower(options.transition)
					else strip.setPower(options.onoff === 1, options.transition)
				}
			},
		},
		brightness: {
			name: 'Set Brightness',
			options: [stripField, slider('brightness', 'Brightness', 0, 100, 100), transitionField],
			callback: ({ options }) => {
				for (const strip of instance.getStrips(options.strip))
					strip.turnOnWith({ brightness: options.brightness }, options.transition)
			},
		},
		brightnessUp: fade('Brightness Up Continuously', 1),
		brightnessUpStop: stopFade('Brightness Up Stop'),
		brightnessDown: fade('Brightness Down Continuously', -1),
		brightnessDownStop: stopFade('Brightness Down Stop'),
		colorTemp: {
			name: 'Set White Color Temperature',
			options: [stripField, slider('colortemp', 'Color Temperature (K)', 2500, 6500, 3200), transitionField],
			callback: ({ options }) => {
				for (const strip of instance.getStrips(options.strip))
					strip.turnOnWith({ color_temp: options.colortemp }, options.transition)
			},
		},
		colorPicker: {
			name: 'Set To Color by Picker',
			options: [
				stripField,
				{ type: 'colorpicker', id: 'color', label: 'Color', default: combineRgb(255, 255, 255) },
				transitionField,
			],
			callback: ({ options }) => {
				const { h, s, v } = colorsys.rgbToHsv(splitRgb(options.color))
				setColor(options, h, s, v)
			},
		},
		colorHsv: {
			name: 'Set To Color by Hue, Saturation, Brightness',
			options: [
				stripField,
				number('hue', 'Hue', 0, 360, 0),
				number('saturation', 'Saturation', 0, 100, 100),
				number('brightness', 'Brightness', 0, 100, 100),
				transitionField,
			],
			callback: ({ options }) => setColor(options, options.hue, options.saturation, options.brightness),
		},
		setEffect: {
			name: 'Set Predefined Lighting Effect',
			options: [
				stripField,
				{
					type: 'dropdown',
					id: 'effect',
					label: 'Effect',
					default: EFFECTS[0].id,
					choices: EFFECTS.map(({ id, label }) => ({ id, label })),
				},
			],
			callback: ({ options }) => {
				const effect = EFFECTS.find(({ id }) => id === options.effect)
				if (effect) for (const strip of instance.getStrips(options.strip)) strip.setEffect(effect.data)
			},
		},
	}

	if (instance.config.experimental) {
		const effects = instance.customEffects
		actions.saveCustomEffect = {
			name: 'Save Current Custom Lighting Effect to Memory (Experimental)',
			description: 'Saved effects are forgotten when the connection restarts',
			options: [{ ...stripField, default: 0, choices: strips }],
			callback: ({ options }) => {
				for (const strip of instance.getStrips(options.strip))
					instance.saveCustomEffect(strip.info?.lighting_effect_state)
			},
		}
		actions.setCustomEffect = {
			name: 'Set Custom Lighting Effect (Experimental)',
			options: [
				stripField,
				{
					type: 'dropdown',
					id: 'effect',
					label: 'Effect',
					default: effects[0]?.id ?? 'default',
					choices: effects.length
						? effects.map(({ id, name }) => ({ id, label: name }))
						: [{ id: 'default', label: 'No Custom Effects Saved' }],
				},
			],
			callback: ({ options }) => {
				const effect = effects.find(({ id }) => id === options.effect)
				if (effect) for (const strip of instance.getStrips(options.strip)) strip.setEffect(effect)
			},
		}
	}
	return actions
}
