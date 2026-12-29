import { request } from './request.js'

const REFRESH_DELAY = 500
const RETRY_DELAY = 10_000

const LIGHT = 'smartlife.iot.lightStrip'
const EFFECT = 'smartlife.iot.lighting_effect'
const SYSTEM = 'smartlife.iot.common.system'

export class LightStrip {
	/** The strip's own description of itself, from `get_sysinfo` */
	info
	/** @type {string | undefined} */
	error

	#host
	#alias
	#interval
	#events
	#abort = new AbortController()
	#queue = []
	#busy = false
	#changed = false
	#refreshTimer
	#fadeTimer

	/**
	 * @param {{ host: string, alias?: string, interval?: number }} options
	 * @param {{ onLog: Function, onChange: Function }} events
	 */
	constructor({ host, alias, interval = 0 }, events) {
		this.#host = host
		this.#alias = alias
		this.#interval = interval
		this.#events = events
		this.refresh()
	}

	get brightness() {
		const light = this.info?.light_state
		// While the strip is off, the brightness it will turn on with is in dft_on_state
		return light?.brightness ?? light?.dft_on_state?.brightness
	}

	destroy() {
		this.stopFade()
		this.#queue = []
		this.#abort.abort()
		clearTimeout(this.#refreshTimer)
	}

	refresh() {
		this.#add(() => this.#getInfo())
	}

	setPower(on, transition) {
		this.#setLight({ on_off: on ? 1 : 0, transition })
	}

	togglePower(transition) {
		this.#add(async () => {
			await this.#getInfo()
			await this.#sendLight({ on_off: this.info.light_state.on_off ? 0 : 1, transition })
		})
	}

	/** @param {{ brightness?: number, color_temp?: number, mode?: string, hue?: number, saturation?: number }} light */
	turnOnWith(light, transition) {
		this.#setLight({ on_off: 1, transition, ...light })
	}

	setEffect(effect) {
		this.#add(() => this.#send(EFFECT, 'set_lighting_effect', effect))
	}

	/** Changes the brightness by `step` every `interval` ms, or slower if the strip can't keep up */
	startFade(step, interval) {
		this.stopFade()
		this.#fadeTimer = setInterval(() => {
			if (this.#busy) return
			const brightness = this.brightness + step
			if (brightness >= 0 && brightness <= 100) this.turnOnWith({ brightness }, 0)
			else this.stopFade()
		}, interval)
	}

	stopFade() {
		clearInterval(this.#fadeTimer)
	}

	#setLight(light) {
		this.#add(() => this.#sendLight(light))
	}

	async #sendLight(light) {
		await this.#send(LIGHT, 'set_light_state', { ignore_default: 1, ...light })
		const { transition: _, ...state } = light
		if (this.info) this.info.light_state = { ...this.info.light_state, ...state }
	}

	async #getInfo() {
		this.info = await this.#send('system', 'get_sysinfo', {})
		const alias = this.#alias
		this.#alias = undefined
		if (alias && alias !== this.info.alias) {
			await this.#send(SYSTEM, 'set_dev_alias', { alias })
			this.info.alias = alias
		}
	}

	async #send(module, method, parameters) {
		if (method !== 'get_sysinfo') this.#changed = true
		const reply = await request(this.#host, { [module]: { [method]: parameters } }, this.#abort.signal)
		const result = reply[module]?.[method] ?? reply[module]
		if (!result || result.err_code) throw new Error(result?.err_msg ?? 'The strip did not accept the command')
		return result
	}

	/** Strips stop responding when they get several requests at once */
	async #add(task) {
		this.#queue.push(task)
		clearTimeout(this.#refreshTimer)
		if (this.#busy) return
		this.#busy = true
		for (let next; (next = this.#queue.shift());) {
			try {
				await next()
				this.error = undefined
			} catch (err) {
				if (this.#abort.signal.aborted) return
				this.#failed(err)
			}
			this.#events.onChange()
		}
		this.#busy = false
		this.#scheduleRefresh()
	}

	#failed(err) {
		this.stopFade()
		if (this.error !== err.message) this.#events.onLog('error', err.message)
		if (this.#queue.length) this.#events.onLog('warn', 'The commands that were waiting are not sent')
		this.#queue = []
		this.error = err.message
	}

	#scheduleRefresh() {
		let delay = this.#interval
		if (this.error) delay = Math.max(this.#interval, RETRY_DELAY)
		else if (this.#changed) delay = REFRESH_DELAY
		this.#changed = false
		if (delay) this.#refreshTimer = setTimeout(() => this.refresh(), delay)
	}
}
