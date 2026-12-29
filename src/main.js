import { InstanceBase, InstanceStatus } from '@companion-module/base'
import { ALL_STRIPS, getActions } from './actions.js'
import { DEFAULT_STRIP_COUNT, getConfigFields } from './config.js'
import { getFeedbacks } from './feedbacks.js'
import { LightStrip } from './lightStrip.js'
import { getPresets } from './presets.js'
import { UpgradeScripts } from './upgrades.js'
import { getVariableDefinitions, getVariableValues } from './variables.js'

export { UpgradeScripts }

export default class KasaInstance extends InstanceBase {
	config
	/** The strips that have an address, by their index in the settings */
	strips = /** @type {Map<number, LightStrip>} */ (new Map())
	/** Effects that were saved with the experimental action */
	customEffects = []

	#names = ''

	async init(config) {
		await this.configUpdated(config)
	}

	async configUpdated(config) {
		await this.destroy()
		this.config = { ...config, stripcount: config.stripcount || DEFAULT_STRIP_COUNT }
		for (let i = 0; i < this.config.stripcount; i++) {
			const host = config[`host${i}`]
			if (!host) continue
			const strip = new LightStrip(
				{ host, alias: config[`alias${i}`], interval: config.interval },
				{
					onLog: (level, message) => this.log(level, `Strip #${i + 1}: ${message}`),
					onChange: () => this.#stripChanged(i),
				},
			)
			this.strips.set(i, strip)
		}
		this.setVariableDefinitions(getVariableDefinitions(this.config.stripcount))
		this.#define()
		this.#showStatus()
	}

	async destroy() {
		for (const strip of this.strips.values()) strip.destroy()
		this.strips.clear()
	}

	getConfigFields() {
		return getConfigFields()
	}

	getStripChoices() {
		return Array.from({ length: this.config.stripcount }, (_, id) => {
			const alias = this.strips.get(id)?.info?.alias
			return { id, label: `Strip #${id + 1}${alias ? ` (${alias})` : ''}` }
		})
	}

	getStrips(id) {
		if (id === ALL_STRIPS) return [...this.strips.values()]
		const strip = this.strips.get(id)
		if (!strip) this.log('warn', `Strip #${id + 1} has no address in the settings`)
		return strip ? [strip] : []
	}

	stopFades() {
		for (const strip of this.strips.values()) strip.stopFade()
	}

	saveCustomEffect(effect) {
		if (!effect?.custom || this.customEffects.some(({ id }) => id === effect.id)) return
		this.customEffects.push(effect)
		this.#define()
	}

	#define() {
		this.#names = JSON.stringify(this.getStripChoices())
		this.setActionDefinitions(getActions(this))
		this.setFeedbackDefinitions(getFeedbacks(this))
		const { structure, presets } = getPresets(this)
		this.setPresetDefinitions(structure, presets)
	}

	#stripChanged(i) {
		if (this.#names !== JSON.stringify(this.getStripChoices())) this.#define()
		this.setVariableValues(getVariableValues(i + 1, this.strips.get(i)))
		this.checkFeedbacks('powerState', 'color')
		this.#showStatus()
	}

	#showStatus() {
		const strips = [...this.strips]
		const failed = strips.find(([, strip]) => strip.error)
		if (!strips.length) this.updateStatus(InstanceStatus.BadConfig, 'Enter the address of a strip')
		else if (failed) this.updateStatus(InstanceStatus.ConnectionFailure, `Strip #${failed[0] + 1}: ${failed[1].error}`)
		else if (strips.some(([, strip]) => !strip.info)) this.updateStatus(InstanceStatus.Connecting)
		else this.updateStatus(InstanceStatus.Ok)
	}
}
