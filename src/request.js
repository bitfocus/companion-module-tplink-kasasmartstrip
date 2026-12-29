import net from 'node:net'

const PORT = 9999
const TIMEOUT = 5000

function encrypt(text) {
	const data = Buffer.from(text)
	let key = 0xab
	for (let i = 0; i < data.length; i++) key = data[i] ^= key
	return data
}

function decrypt(data) {
	let key = 0xab
	return Buffer.from(
		data.map((byte) => {
			const plain = byte ^ key
			key = byte
			return plain
		}),
	).toString()
}

/** Sends one message over its own connection, which is how the Kasa app talks to a strip */
export function request(host, message, signal) {
	return new Promise((resolve, reject) => {
		const socket = new net.Socket()
		let received = Buffer.alloc(0)
		const finish = (settle, value) => {
			clearTimeout(timer)
			signal.removeEventListener('abort', abort)
			socket.destroy()
			settle(value)
		}
		const abort = () => finish(reject, signal.reason)
		const timer = setTimeout(() => finish(reject, new Error('The strip does not answer')), TIMEOUT)
		signal.addEventListener('abort', abort)
		socket.on('error', (err) => finish(reject, err))
		socket.on('close', () => finish(reject, new Error('The strip closed the connection')))
		socket.on('data', (chunk) => {
			received = Buffer.concat([received, chunk])
			if (received.length < 4 || received.length < 4 + received.readUInt32BE()) return
			try {
				finish(resolve, JSON.parse(decrypt(received.subarray(4, 4 + received.readUInt32BE()))))
			} catch (err) {
				finish(reject, err)
			}
		})
		socket.connect({ host, port: PORT }, () => {
			const body = encrypt(JSON.stringify(message))
			const length = Buffer.alloc(4)
			length.writeUInt32BE(body.length)
			socket.write(Buffer.concat([length, body]))
		})
	})
}
