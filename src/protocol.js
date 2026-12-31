export const STX = '\x02'
export const ACK = '\x06'
export const ERROR = 'ERR:'

/**
 * Splits what was received into messages. Successful commands are only confirmed with ACK, anything else is
 * between STX and a semicolon.
 * @returns {{ messages: string[], rest: string }} rest is the start of an incomplete message
 */
export function parseMessages(text) {
	const messages = []
	let position = 0
	while (position < text.length) {
		if (text[position] === ACK) messages.push(ACK)
		if (text[position] !== STX) {
			position++
			continue
		}
		const end = text.indexOf(';', position)
		if (end < 0) break
		messages.push(text.slice(position + 1, end))
		position = end + 1
	}
	return { messages, rest: text.slice(position) }
}
