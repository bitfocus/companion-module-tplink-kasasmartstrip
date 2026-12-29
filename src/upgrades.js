import { FixupNumericOrVariablesValueToExpressions } from '@companion-module/base'
import { DEFAULT_STRIP_COUNT } from './config.js'

const NUMBER_OPTIONS = {
	power: ['transition'],
	brightness: ['transition'],
	brightnessUp: ['rate'],
	brightnessDown: ['rate'],
	colorTemp: ['transition'],
	colorPicker: ['transition'],
	colorHsv: ['hue', 'saturation', 'brightness', 'transition'],
}

// What the old module did when these were left empty
const EMPTY_VALUES = { transition: 0, rate: 1 }

// Companion counts how many of these have run, so only ever append to this list
export const UpgradeScripts = [
	// 2.0.0: numbers were text, which could contain variables, and the ready-made buttons had no strip option
	(_context, { config, actions }) => {
		const result = { updatedConfig: null, updatedActions: [], updatedFeedbacks: [] }
		if (typeof config?.stripcount === 'string' || typeof config?.interval === 'string') {
			config.stripcount = parseInt(config.stripcount) || DEFAULT_STRIP_COUNT
			config.interval = parseInt(config.interval) || 0
			result.updatedConfig = config
		}
		for (const action of actions) {
			const ids = NUMBER_OPTIONS[action.actionId]
			if (!ids) continue
			const before = JSON.stringify(action.options)
			for (const id of ids) {
				const option = action.options[id]
				if (!option) continue
				if (option.value !== '') action.options[id] = FixupNumericOrVariablesValueToExpressions(option)
				else if (id in EMPTY_VALUES) option.value = EMPTY_VALUES[id]
			}
			action.options.strip ??= { isExpression: false, value: -1 }
			if (JSON.stringify(action.options) !== before) result.updatedActions.push(action)
		}
		return result
	},
]
