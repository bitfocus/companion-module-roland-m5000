import { InstanceBase } from '@companion-module/base'
import { getActions } from './actions.js'
import { DEFAULTS, getConfigFields } from './config.js'
import { RolandConsole } from './console.js'
import { getFeedbacks } from './feedbacks.js'
import { getModel } from './models.js'
import { getPresets } from './presets.js'
import { UpgradeScripts } from './upgrades.js'

export { UpgradeScripts }

/** What a channel without a name is called */
const NO_NAME = 'empty'

export default class RolandInstance extends InstanceBase {
	/** @type {RolandConsole | undefined} */
	device

	async init(config) {
		await this.configUpdated(config)
	}

	async configUpdated(savedConfig) {
		await this.destroy()
		const config = { ...DEFAULTS, ...savedConfig }
		const model = getModel(config.model)
		const channels = model.scopes.mute.flatMap(({ choices }) => choices)
		this.setActionDefinitions(getActions(this, model, config))
		this.setFeedbackDefinitions(getFeedbacks(this, model))
		this.setVariableDefinitions(
			Object.fromEntries(channels.map(({ id, label }) => [`name_${id}`, { name: `${label} Name` }])),
		)
		this.setVariableValues(Object.fromEntries(channels.map(({ id }) => [`name_${id}`, NO_NAME])))
		const { structure, presets } = getPresets(this.label, model, config)
		this.setPresetDefinitions(structure, presets)

		this.device = new RolandConsole(
			{
				host: config.host,
				port: config.port,
				pollInterval: config.polling_enabled ? config.poll_interval : undefined,
				logScale: config.log_fader_move_enabled,
				logRangeErrors: config.range_errors_enabled,
				channels: channels.map(({ id }) => id),
			},
			{
				onStatus: (status, message) => this.updateStatus(status, message),
				onLog: (level, message) => this.log(level, message),
				onName: (channel) => this.setVariableValues({ [`name_${channel}`]: this.device.getName(channel) }),
				onValue: (feedbackIds) => {
					if (feedbackIds.length) this.checkFeedbacksById(...feedbackIds)
				},
			},
		)
		this.checkAllFeedbacks()
	}

	async destroy() {
		this.device?.destroy()
		this.device = undefined
	}

	getConfigFields() {
		return getConfigFields()
	}
}
