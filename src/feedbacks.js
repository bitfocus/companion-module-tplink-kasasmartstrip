import { combineRgb } from '@companion-module/base'
import { getColor } from './variables.js'

export const POWER_STYLE = { color: combineRgb(255, 255, 255), bgcolor: combineRgb(255, 0, 0) }

/** @param {import('./main.js').default} instance */
export function getFeedbacks(instance) {
	const stripField = {
		type: 'dropdown',
		id: 'strip',
		label: 'Strip',
		default: 0,
		choices: instance.getStripChoices(),
	}
	return {
		powerState: {
			type: 'boolean',
			name: 'Power State',
			description: 'Active when the strip is on or off',
			defaultStyle: POWER_STYLE,
			options: [
				stripField,
				{
					type: 'dropdown',
					id: 'option',
					label: 'State',
					default: 1,
					choices: [
						{ id: 0, label: 'Off' },
						{ id: 1, label: 'On' },
					],
				},
			],
			callback: ({ options }) => instance.strips.get(options.strip)?.info?.light_state?.on_off === options.option,
		},
		color: {
			type: 'advanced',
			name: 'Show Strip Color',
			description: 'Gives the button the current color of the strip',
			affectedProperties: ['bgcolor'],
			options: [stripField],
			callback: ({ options }) => {
				const color = getColor(instance.strips.get(options.strip))
				return color ? { bgcolor: combineRgb(color.r, color.g, color.b) } : {}
			},
		},
	}
}
