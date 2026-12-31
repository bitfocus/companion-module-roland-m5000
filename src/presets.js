import { combineRgb } from '@companion-module/base'

const WHITE = combineRgb(255, 255, 255)
const RED = combineRgb(255, 0, 0)

/** @param {string} label of the connection, for its variables */
export function getPresets(label, model, { rf_increment: increment }) {
	const presets = {}
	const channel = { isExpression: true, value: '$(local:channel)' }
	const add = (id, name, choices, style, action, feedbacks) => {
		presets[id] = {
			type: 'simple',
			name,
			style: { size: 18, color: WHITE, bgcolor: 0, ...style },
			steps: [{ down: [action], up: [] }],
			feedbacks,
			localVariables: [{ variableType: 'simple', variableName: 'channel', startupValue: choices[0].id }],
		}
		return {
			id,
			name,
			type: 'template',
			presetId: id,
			templateVariableName: 'channel',
			templateValues: choices.map((choice) => ({ name: choice.label, value: choice.id })),
		}
	}

	const mute = ({ kind, name, choices }) =>
		add(
			`${kind}_mute`,
			`${name}: mute${kind === 'mutegroup' ? '' : ' and level'}`,
			choices,
			{ text: `$(${label}:name_$(local:channel))` },
			{ actionId: `${kind}_channel_mute`, options: { channel, switch: 'T' } },
			[
				{ feedbackId: `${kind}_channel_mute`, options: { channel }, style: { color: WHITE, bgcolor: RED } },
				...(kind === 'mutegroup' ? [] : [{ feedbackId: `${kind}_channel_level`, options: { channel, text: '' } }]),
			],
		)
	const fader = ({ kind, name, choices }, id, direction, text, level) =>
		add(
			`${kind}_${id}`,
			`${name}: fader ${direction}`,
			choices,
			{ text, size: 44 },
			{ actionId: `${kind}_channel_relativefaderlevel`, options: { channel, level } },
			[],
		)

	const { mute: muteScopes, fader: faderScopes } = model.scopes
	const kinds = [...new Set([...muteScopes, ...faderScopes].map(({ kind }) => kind))]
	const structure = kinds.map((kind) => {
		const muteScope = muteScopes.find((scope) => scope.kind === kind)
		const faderScope = faderScopes.find((scope) => scope.kind === kind)
		return {
			id: kind,
			name: (muteScope ?? faderScope).name,
			definitions: [
				...(muteScope ? [mute(muteScope)] : []),
				...(faderScope
					? [fader(faderScope, 'up', 'up', '▲', increment), fader(faderScope, 'down', 'down', '▼', -increment)]
					: []),
			],
		}
	})
	return { structure, presets }
}
