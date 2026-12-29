import assert from 'node:assert/strict'
import { once } from 'node:events'
import net from 'node:net'
import { test } from 'node:test'
import { LightStrip } from '../src/lightStrip.js'
import { UpgradeScripts } from '../src/upgrades.js'

const code = (data, key, next) => data.map((byte) => ([byte, key] = [byte ^ key, next(byte, byte ^ key)])[0])
const encrypt = (data) => code(data, 0xab, (_in, out) => out)
const decrypt = (data) => code(data, 0xab, (input) => input)

test('sends one request at a time, and keeps the state up to date', async (t) => {
	const light = { on_off: 1, mode: 'normal', hue: 120, saturation: 100, color_temp: 0, brightness: 40 }
	const requests = []
	let open = 0
	let mostOpen = 0
	const server = net
		.createServer((socket) => {
			mostOpen = Math.max(mostOpen, ++open)
			socket.on('close', () => open--)
			socket.on('data', (data) => {
				const message = JSON.parse(decrypt(data.subarray(4)).toString())
				requests.push(message)
				const [[module, methods]] = Object.entries(message)
				const [[method, parameters]] = Object.entries(methods)
				if (method === 'set_light_state') light.brightness = parameters.brightness
				const result = method === 'get_sysinfo' ? { err_code: 0, alias: 'Desk', light_state: light } : { err_code: 0 }
				const body = encrypt(Buffer.from(JSON.stringify({ [module]: { [method]: result } })))
				const length = Buffer.alloc(4)
				length.writeUInt32BE(body.length)
				socket.write(length)
				setTimeout(() => socket.write(body), 10)
			})
		})
		.listen(0, '127.0.0.1')
	await once(server, 'listening')
	const connect = net.Socket.prototype.connect
	// Strips always use port 9999
	t.mock.method(net.Socket.prototype, 'connect', function (_options, callback) {
		return connect.call(this, server.address().port, '127.0.0.1', callback)
	})

	const done = Promise.withResolvers()
	const strip = new LightStrip(
		{ host: '127.0.0.1' },
		{ onLog: () => {}, onChange: () => strip.brightness === 60 && done.resolve() },
	)
	t.after(() => {
		strip.destroy()
		server.close()
	})
	strip.turnOnWith({ brightness: 50 }, 0)
	strip.turnOnWith({ brightness: 60 }, 1000)
	await done.promise

	assert.equal(mostOpen, 1)
	assert.equal(strip.info.alias, 'Desk')
	assert.deepEqual(requests, [
		{ system: { get_sysinfo: {} } },
		{
			'smartlife.iot.lightStrip': { set_light_state: { ignore_default: 1, on_off: 1, transition: 0, brightness: 50 } },
		},
		{
			'smartlife.iot.lightStrip': {
				set_light_state: { ignore_default: 1, on_off: 1, transition: 1000, brightness: 60 },
			},
		},
	])
})

test('numbers saved as text are converted', () => {
	const value = (v) => ({ isExpression: false, value: v })
	const { updatedConfig, updatedActions } = UpgradeScripts[0](
		{ currentConfig: {} },
		{
			config: { stripcount: '2', interval: '' },
			actions: [
				{ actionId: 'brightness', options: { brightness: value(10), transition: value('$(custom:time)') } },
				{ actionId: 'power', options: { strip: value(0), onoff: value(1), transition: value('') } },
			],
			feedbacks: [],
		},
	)
	assert.deepEqual(updatedConfig, { stripcount: 2, interval: 0 })
	assert.deepEqual(updatedActions[0].options, {
		brightness: value(10),
		transition: { isExpression: true, value: '$(custom:time)' },
		strip: value(-1),
	})
	assert.deepEqual(updatedActions[1].options, { strip: value(0), onoff: value(1), transition: value(0) })
})
