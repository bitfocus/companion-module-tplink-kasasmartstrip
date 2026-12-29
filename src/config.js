export const DEFAULT_STRIP_COUNT = 10
export const MAX_STRIP_COUNT = 30

export function getConfigFields() {
	const fields = [
		{
			type: 'number',
			id: 'stripcount',
			label: 'Number of strips',
			width: 6,
			default: DEFAULT_STRIP_COUNT,
			min: 1,
			max: MAX_STRIP_COUNT,
		},
		{
			type: 'number',
			id: 'interval',
			label: 'Update interval (ms)',
			description: 'How often to ask the strips for their state. 0 only asks after a command.',
			width: 6,
			default: 0,
			min: 0,
			max: 3_600_000,
		},
	]
	for (let i = 0; i < MAX_STRIP_COUNT; i++) {
		const isVisibleExpression = `$(options:stripcount) > ${i}`
		fields.push(
			{
				type: 'textinput',
				id: `host${i}`,
				label: `Strip #${i + 1} address`,
				width: 6,
				default: '',
				isVisibleExpression,
			},
			{
				type: 'textinput',
				id: `alias${i}`,
				label: `Strip #${i + 1} alias`,
				tooltip: 'Renames the strip. Leave empty to keep its name.',
				width: 6,
				default: '',
				isVisibleExpression,
			},
		)
	}
	fields.push({
		type: 'checkbox',
		id: 'experimental',
		label: 'Experimental features',
		description: 'Actions for custom lighting effects. They may not work with your strip, or may cause it to lock up.',
		width: 12,
		default: false,
	})
	return fields
}
