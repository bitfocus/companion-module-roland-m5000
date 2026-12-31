import assert from 'node:assert/strict'
import { once } from 'node:events'
import net from 'node:net'
import { setTimeout as sleep } from 'node:timers/promises'
import { test } from 'node:test'
import { RolandConsole, scaleStep } from '../src/console.js'
import { getModel } from '../src/models.js'
import { ACK, parseMessages } from '../src/protocol.js'

test('splits what the console sends', () => {
	assert.deepEqual(parseMessages('\x06\x06\x02MUS:I1,1;\x02ERR:5;\x06\x02FDS:I'), {
		messages: [ACK, ACK, 'MUS:I1,1', 'ERR:5', ACK],
		rest: '\x02FDS:I',
	})
})

test('steps are larger further down', () => {
	assert.equal(scaleStep(1.5, '0.0'), 1.5)
	assert.equal(scaleStep(1.5, 'INF'), 1.5)
	assert.equal(scaleStep(-1.5, '-40.0'), -4.1)
})

test('the channels depend on the model', () => {
	const kinds = (model, name) => getModel(model).scopes[name].map(({ kind }) => kind)
	assert.ok(kinds('M-5000', 'mute').includes('subgroup'))
	assert.ok(!kinds('M-200', 'mute').includes('subgroup'))
	assert.equal(getModel('M-480').scopes.pan.find(({ kind }) => kind === 'return').choices[1].id, 'R1R')
	assert.equal(getModel('M-5000').scopes.fader.find(({ kind }) => kind === 'user').choices[64].label, 'User 2: Fader 1')
})

test('toggles what the console reports, even after errors', async (t) => {
	const commands = []
	let muted = '1'
	const server = net
		.createServer((socket) => {
			socket.on('data', (data) => {
				for (const command of data.toString().split(';').filter(Boolean)) {
					commands.push(command.slice(1))
					if (command.startsWith('\x02CNQ:I1')) socket.write('\x02CNS:I1,"Vox, 1";')
					else if (command.startsWith('\x02CNQ')) socket.write('\x02ERR:5;')
					else if (command.startsWith('\x02MUQ')) socket.write(`\x02MUS:I1,${muted};`)
					else {
						muted = command.at(-1)
						socket.write('\x06')
					}
				}
			})
		})
		.listen(0, '127.0.0.1')
	await once(server, 'listening')
	const device = new RolandConsole(
		{ host: '127.0.0.1', port: server.address().port, logScale: true, logRangeErrors: false, channels: ['I1', 'I2'] },
		{ onStatus: () => {}, onLog: () => {}, onName: () => {}, onValue: () => {} },
	)
	t.after(() => {
		device.destroy()
		server.close()
	})
	for (let i = 0; i < 100 && commands.length < 2; i++) await sleep(10)
	await device.setSwitch('MU', 'I1', 'T')
	await device.setSwitch('MU', 'I1', 'T')
	await sleep(50)
	assert.equal(device.getName('I1'), 'Vox, 1')
	assert.deepEqual(commands.slice(2), ['MUQ:I1', 'MUC:I1,0', 'MUQ:I1', 'MUC:I1,1'])
})
