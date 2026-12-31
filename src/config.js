import { MODELS } from './models.js'

export const DEFAULTS = {
	host: '',
	port: 8023,
	model: 'M-5000',
	polling_enabled: true,
	poll_interval: 500,
	rf_increment: 1.5,
	log_fader_move_enabled: true,
	range_errors_enabled: false,
}

export function getConfigFields() {
	return [
		{
			type: 'textinput',
			id: 'host',
			label: 'Address of the console or serial bridge',
			width: 6,
			default: DEFAULTS.host,
			minLength: 1,
		},
		{
			type: 'dropdown',
			id: 'model',
			label: 'Console Model',
			width: 6,
			default: DEFAULTS.model,
			choices: Object.entries(MODELS).map(([id, { label }]) => ({ id, label: label ?? id })),
		},
		{
			type: 'checkbox',
			id: 'polling_enabled',
			label: 'Ask the console for changes (needed for feedbacks)',
			width: 6,
			default: DEFAULTS.polling_enabled,
		},
		{
			type: 'number',
			id: 'poll_interval',
			label: 'Time between questions (ms)',
			width: 6,
			default: DEFAULTS.poll_interval,
			min: 300,
			max: 30_000,
			isVisibleExpression: '$(options:polling_enabled)',
		},
		{
			type: 'number',
			id: 'rf_increment',
			label: 'Relative Fader Increment (dB)',
			width: 6,
			default: DEFAULTS.rf_increment,
			min: 0,
			max: 15,
			step: 0.1,
		},
		{
			type: 'checkbox',
			id: 'log_fader_move_enabled',
			label: 'Move faders further at low levels',
			width: 6,
			default: DEFAULTS.log_fader_move_enabled,
		},
		{
			type: 'checkbox',
			id: 'range_errors_enabled',
			label: 'Log "out of range" errors',
			width: 6,
			default: DEFAULTS.range_errors_enabled,
		},
	]
}
