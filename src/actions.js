import { Watch } from './console.js'

const LEVEL = '(INF, -80.0 to 10.0)'
const PAN = '(L100 to L1, C, R1 to R100)'
const MAX_SCENE = 300

export function getActions(instance, model, { rf_increment: increment }) {
	const send = (command) => void instance.device?.send(command)
	const dropdown = (id, label, choices) => ({ type: 'dropdown', id, label, default: choices[0].id, choices })
	const text = (id, label, initial, more) => ({
		type: 'textinput',
		id,
		label,
		default: initial,
		useVariables: true,
		...more,
	})
	const number = (id, label, initial, min, max, more) => ({
		type: 'number',
		id,
		label: `${label} (${min} - ${max})`,
		default: initial,
		min,
		max,
		...more,
	})
	const state = (withToggle, initial) => ({
		type: 'dropdown',
		id: 'switch',
		label: withToggle ? 'On/Off/Toggle' : 'On/Off',
		default: initial,
		choices: [
			{ id: '1', label: 'On' },
			{ id: '0', label: 'Off' },
			...(withToggle ? [{ id: 'T', label: 'Toggle' }] : []),
		],
	})
	const simple = (name, command) => ({ name, options: [], callback: () => send(command) })

	const actions = {}
	const forChannels = (functionName, suffix, name, options, callback) => {
		for (const scope of model.scopes[functionName])
			actions[`${scope.kind}_channel_${suffix}`] = {
				name: `${scope.name} ${name}`,
				options: [dropdown('channel', 'Channel', scope.choices), ...options],
				callback: ({ options }) => callback(options),
			}
	}
	const switchAction = (functionName, suffix, name, category) =>
		forChannels(
			functionName,
			suffix,
			name,
			[state(true, 'T')],
			(options) => void instance.device?.setSwitch(category, options.channel, options.switch),
		)
	switchAction('phantom', 'phantompower', 'Channel Phantom Power', Watch.Phantom)
	switchAction('eq', 'eq', 'Channel EQ', Watch.Eq)
	switchAction('mute', 'mute', 'Channel Mute', Watch.Mute)
	forChannels('pan', 'pan', 'Channel Pan', [text('pan', `Pan ${PAN}`, 'C')], ({ channel, pan }) =>
		send(`PNC:${channel},${clean(pan)}`),
	)
	forChannels(
		'fader',
		'faderlevel',
		'Channel Fader Level',
		[text('level', `Fader level in dB ${LEVEL}`, '0')],
		({ channel, level }) => send(`FDC:${channel},${clean(level)}`),
	)
	forChannels(
		'fader',
		'relativefaderlevel',
		'Channel Relative Fader Level',
		[number('level', 'Relative fader level in dB', increment, -99.9, 99.9, { step: 0.1 })],
		({ channel, level }) => void instance.device?.moveFader(channel, level),
	)
	forChannels(
		'auxsend',
		'auxsendpanlevel',
		'Channel Aux Send/Aux Pan Level',
		[
			dropdown('aux', 'Aux Channel', model.auxes),
			text('auxsendlevel', `Aux Send Level in dB ${LEVEL}`, '0'),
			text('auxpan', `Aux Pan ${PAN}`, 'C'),
		],
		({ channel, aux, auxsendlevel, auxpan }) => send(`AXC:${channel},${aux},${clean(auxsendlevel)},${clean(auxpan)}`),
	)

	const brightness = (name, command) => ({
		name,
		options: [number('brightness', 'Brightness Level', 75, 0, 100, { range: true })],
		callback: ({ options }) => send(`${command}:${options.brightness}`),
	})
	const scene = number('scene', 'Scene number, up to 299 on V-Mixers', 1, 0, MAX_SCENE)
	const sceneName = text('name', 'Scene name', '1', { maxLength: 32 })
	const memory = number('memory', 'M-48 memory number, 0 is off', 1, 0, 16, { range: true })
	const time = (id, label) => number(id, label, 0, 0, 59)
	return {
		...actions,
		panel_brightness: brightness('PANEL Brightness', 'PBC'),
		display_brightness: brightness('DISPLAY Brightness', 'DBC'),
		...(model.hasLamp && { lamp_brightness: brightness('LAMP Brightness', 'LBC') }),
		monitordimmer_onoff: {
			name: 'Monitor Dimmer On/Off',
			options: [state(false, '0')],
			callback: ({ options }) => send(`DMC:${options.switch}`),
		},
		scene_recall: {
			name: 'Recall Scene',
			options: [scene],
			callback: ({ options }) => send(`SCC:${options.scene}`),
		},
		scene_relativerecall: {
			name: 'Recall Relative Scene',
			options: [number('scene', 'Relative scene number', 1, -299, 299)],
			callback: ({ options }) => send(`RSC:${options.scene}`),
		},
		scene_store: {
			name: 'Store Scene',
			options: [scene, sceneName, memory],
			callback: ({ options }) => send(`SSC:${options.scene},${options.name},${options.memory}`),
		},
		scene_create: {
			name: 'Create Scene',
			options: [sceneName, memory],
			callback: ({ options }) => send(`SNC:${options.name},${options.memory}`),
		},
		usb_start: simple('Start USB Recording', 'RTC:P'),
		usb_stop: simple('Stop USB Recording', 'RTC:S'),
		usb_pause: simple('Pause USB Recording', 'RTC:R'),
		usb_jump: {
			name: 'Jump to USB Recording Location',
			options: [number('hour', 'Hour', 0, 0, 99), time('minute', 'Minute'), time('second', 'Second')],
			callback: ({ options }) => send(`RLC:${options.hour}h${options.minute}m${options.second}s`),
		},
		usb_song: {
			name: 'Set USB Recording Song',
			options: [
				text('song', 'Song', '0', {
					description:
						'0 to 999 for a song number, +1 or -1 to move by songs, N for the next and P for the previous song',
				}),
			],
			callback: ({ options }) => send(`RIC:${clean(options.song)}`),
		},
		userdefinedstring: {
			name: 'User String',
			options: [
				text('ustring', 'Command', '0', { description: 'Sent as it is, for example MUC:I1,1 to mute the first input' }),
			],
			callback: ({ options }) => options.ustring && send(options.ustring),
		},
	}
}

const clean = (text) => String(text).trim().toUpperCase()
