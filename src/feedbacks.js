import { combineRgb } from '@companion-module/base'
import { Watch } from './console.js'

const WHITE = combineRgb(255, 255, 255)
const RED = combineRgb(255, 0, 0)
const ORANGE = combineRgb(255, 170, 0)

export function getFeedbacks(instance, model) {
	const feedbacks = {}
	const channelOption = (choices) => ({
		type: 'dropdown',
		id: 'channel',
		label: 'Channel',
		default: choices[0].id,
		choices,
	})
	const unsubscribe = ({ id }) => instance.device?.unwatch(id)
	const stateFeedback = (functionName, suffix, name, category, bgcolor) => {
		for (const scope of model.scopes[functionName])
			feedbacks[`${scope.kind}_channel_${suffix}`] = {
				type: 'boolean',
				name: `${scope.name} ${name}`,
				description: `True while it is on`,
				defaultStyle: { color: WHITE, bgcolor },
				options: [channelOption(scope.choices)],
				callback: ({ id, options }) => instance.device?.watch(id, category, options.channel) === '1',
				unsubscribe,
			}
	}
	stateFeedback('mute', 'mute', 'Channel Mute', Watch.Mute, RED)
	stateFeedback('eq', 'eq', 'Channel Eq', Watch.Eq, ORANGE)
	stateFeedback('phantom', 'phantompower', 'Channel Phantom Power', Watch.Phantom, ORANGE)
	for (const scope of model.scopes.fader)
		feedbacks[`${scope.kind}_channel_level`] = {
			type: 'advanced',
			name: `${scope.name} Channel Level`,
			description: 'Shows the fader level as the text of the button',
			affectedProperties: ['text'],
			options: [
				channelOption(scope.choices),
				{
					type: 'textinput',
					id: 'text',
					label: 'Text above the level',
					description: 'Shows the name of the channel if this is empty',
					default: '',
					useVariables: true,
				},
			],
			callback: ({ id, options }) => {
				const level = instance.device?.watch(id, Watch.Fader, options.channel)
				if (level === undefined) return {}
				const text = options.text || instance.device.getName(options.channel)
				return { text: text ? `${text}\\n${level}` : level }
			},
			unsubscribe,
		}
	return feedbacks
}
