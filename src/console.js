import { InstanceStatus, TCPHelper } from '@companion-module/base'
import { ACK, ERROR, parseMessages, STX } from './protocol.js'

const ANSWER_TIMEOUT = 3000
const ERRORS = { 0: 'syntax error', 2: 'busy', 5: 'out of range', 6: 'unknown reason' }
const OUT_OF_RANGE = '5'

/** Categories that are asked for again and again while a feedback needs them */
export const Watch = { Mute: 'MU', Phantom: 'PT', Eq: 'EQ', Fader: 'FD' }

export class RolandConsole {
	/** @type {Map<string, string>} */
	names = new Map()

	#tcp
	#events
	#logRangeErrors
	#logScale
	#received = ''
	/** The console answers in order, so this tells which command an answer belongs to */
	#pending = []
	/** @type {Map<string, string>} the last answers by question, like MUQ:I1 */
	#values = new Map()
	/** @type {Map<string, string>} questions by the id of the feedback that needs them */
	#watched = new Map()
	#pollTimer

	/**
	 * @param {{ host: string, port: number, pollInterval?: number, logScale: boolean, logRangeErrors: boolean,
	 *   channels: string[] }} options channels whose names are read after connecting
	 * @param {{ onStatus: Function, onLog: Function, onName: Function, onValue: Function }} events
	 */
	constructor({ host, port, pollInterval, logScale, logRangeErrors, channels }, events) {
		this.#events = events
		this.#logScale = logScale
		this.#logRangeErrors = logRangeErrors
		if (!host) {
			events.onStatus(InstanceStatus.BadConfig, 'Enter the address of the console or serial bridge')
			return
		}
		events.onStatus(InstanceStatus.Connecting)
		this.#tcp = new TCPHelper(host, port)
		this.#tcp.on('status_change', (status, message) => events.onStatus(status, message))
		this.#tcp.on('error', (err) => events.onLog('debug', `Network error: ${err.message}`))
		this.#tcp.on('connect', () => {
			this.#received = ''
			this.#dropPending()
			for (const channel of channels) this.send(`CNQ:${channel}`)
		})
		this.#tcp.on('data', (data) => this.#receive(data.toString()))
		if (pollInterval) this.#pollTimer = setInterval(() => this.#poll(), pollInterval)
	}

	destroy() {
		clearInterval(this.#pollTimer)
		this.#dropPending()
		this.#tcp?.destroy()
	}

	/** Names don't change often, so they are only read once */
	getName(channel) {
		return this.names.get(channel) ?? ''
	}

	/**
	 * Keeps a value up to date for a feedback
	 * @returns {string | undefined} undefined until the console has answered
	 */
	watch(feedbackId, category, channel) {
		const question = `${category}Q:${channel}`
		this.#watched.set(feedbackId, question)
		return this.#values.get(question)
	}

	unwatch(feedbackId) {
		this.#watched.delete(feedbackId)
	}

	/** @param {'0' | '1' | 'T'} state */
	async setSwitch(category, channel, state) {
		if (state === 'T') {
			const current = await this.#ask(`${category}Q:${channel}`)
			if (current === undefined) return
			state = current === '1' ? '0' : '1'
		}
		this.send(`${category}C:${channel},${state}`)
	}

	/** @param {number} step in dB */
	async moveFader(channel, step) {
		const level = this.#logScale ? await this.#ask(`FDQ:${channel}`) : undefined
		this.send(`RFC:${channel},${scaleStep(step, level)}`)
	}

	/** @returns {boolean} */
	send(command, onAnswer) {
		if (!this.#tcp?.isConnected) {
			this.#events.onLog('warn', 'Not connected, so the command was not sent')
			return false
		}
		this.#pending.push({ command, onAnswer })
		this.#events.onLog('debug', `Sending: ${command}`)
		this.#tcp
			.sendAsync(`${STX}${command};`)
			.catch((err) => this.#events.onLog('warn', `Command failed: ${err.message}`))
		return true
	}

	/** @returns {Promise<string | undefined>} undefined if there was no answer */
	#ask(question) {
		return new Promise((resolve) => {
			const timer = setTimeout(() => {
				this.#events.onLog('warn', `The console did not answer ${question}`)
				resolve(undefined)
			}, ANSWER_TIMEOUT)
			const answered = (value) => {
				clearTimeout(timer)
				resolve(value)
			}
			if (!this.send(question, answered)) answered(undefined)
		})
	}

	#poll() {
		if (!this.#tcp.isConnected) return
		const waiting = new Set(this.#pending.map(({ command }) => command))
		for (const question of new Set(this.#watched.values())) if (!waiting.has(question)) this.send(question)
	}

	#dropPending() {
		for (const { onAnswer } of this.#pending.splice(0)) onAnswer?.(undefined)
	}

	#receive(text) {
		const { messages, rest } = parseMessages(this.#received + text)
		this.#received = rest
		for (const message of messages) {
			if (message === ACK) this.#pending.shift()
			else if (message.startsWith(ERROR)) this.#handleError(message.slice(ERROR.length))
			else this.#handleAnswer(message)
		}
	}

	#handleError(code) {
		const { command, onAnswer } = this.#pending.shift() ?? {}
		// The console also reports this for main faders, although it moves them
		if (code !== OUT_OF_RANGE || this.#logRangeErrors)
			this.#events.onLog('error', `The console refused ${command ?? 'a command'}: ${ERRORS[code] ?? `error ${code}`}`)
		onAnswer?.(undefined)
	}

	#handleAnswer(message) {
		const [, category, channel, value] = message.match(/^(..)S:([^,]*),?(.*)$/s) ?? []
		if (!category) {
			this.#pending.shift()
			this.#events.onLog('debug', `Unexpected answer: ${message}`)
			return
		}
		const question = `${category}Q:${channel}`
		const index = this.#pending.findIndex(({ command }) => command === question)
		// Anything asked before it will not be answered anymore
		const answered = this.#pending.splice(0, index + 1)
		const last = answered.pop()
		for (const { onAnswer } of answered) onAnswer?.(undefined)

		if (category === 'CN') {
			this.names.set(channel, value.replace(/^"|"$/g, ''))
			this.#events.onName(channel)
		} else if (Object.values(Watch).includes(category) && this.#values.get(question) !== value) {
			this.#values.set(question, value)
			this.#events.onValue([...this.#watched].filter(([, watched]) => watched === question).map(([id]) => id))
		}
		last?.onAnswer?.(value)
	}
}

/**
 * Faders are not linear, so further down a larger step is needed for the same movement
 * @param {number} step in dB
 * @param {string | undefined} level in dB, or INF
 */
export function scaleStep(step, level) {
	const round = (value) => Math.round(value * 10) / 10
	const scaled = round(step * Math.exp(Math.log10(Math.abs(Number(level) / 4))))
	return Math.abs(scaled) > Math.abs(step) ? scaled : round(step)
}
