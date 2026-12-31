import { DEFAULTS } from './config.js'

/** Options that were text, with the value for a text that is no number */
const NUMBERS = {
	scene_recall: { scene: 1 },
	scene_relativerecall: { scene: 1 },
	scene_store: { scene: 1 },
	usb_jump: { hour: 0, minute: 0, second: 0 },
}

// Companion counts how many of these have run, so only ever append to this list
export const UpgradeScripts = [
	// 2.0.0: some numbers were text, new settings were missing from older connections, and the level feedback used
	// the text of the button, which it can't read anymore
	(_context, { config, actions, feedbacks }) => {
		const result = { updatedConfig: null, updatedActions: [], updatedFeedbacks: [] }
		if (config) {
			delete config.polling_interval
			for (const [id, value] of Object.entries(DEFAULTS)) config[id] ??= value
			for (const id of ['port', 'poll_interval', 'rf_increment']) config[id] = Number(config[id]) || DEFAULTS[id]
			result.updatedConfig = config
		}
		for (const action of actions) {
			const numbers = action.actionId.endsWith('_relativefaderlevel')
				? { level: DEFAULTS.rf_increment }
				: NUMBERS[action.actionId]
			if (!numbers) continue
			for (const [id, fallback] of Object.entries(numbers)) {
				const option = action.options[id]
				if (typeof option?.value !== 'string' || option.isExpression) continue
				const value = Number(option.value.trim() || NaN)
				option.value = Number.isNaN(value) ? fallback : value
			}
			result.updatedActions.push(action)
		}
		for (const feedback of feedbacks) {
			if (!feedback.feedbackId.endsWith('_channel_level')) continue
			feedback.options.text ??= { isExpression: false, value: '' }
			result.updatedFeedbacks.push(feedback)
		}
		return result
	},
]
