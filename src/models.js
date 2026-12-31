/** How many channels of each kind a console has. The mains are listed by id, as their names differ. */
export const MODELS = {
	'M-5000': {
		input: 128,
		aux: 64,
		subgroup: 64,
		mixminus: 64,
		matrix: 64,
		monitor: 2,
		dca: 24,
		mutegroup: 8,
		userSets: 3,
		usersPerSet: 64,
		mains: ['MA1', 'MA2'],
		lamp: true,
	},
	'M-480': {
		input: 48,
		return: 6,
		aux: 16,
		matrix: 8,
		dca: 24,
		mutegroup: 8,
		userSets: 1,
		usersPerSet: 72,
		mains: ['MAL', 'MAR', 'MAC'],
		lamp: true,
	},
	'M-400': {
		input: 48,
		aux: 16,
		matrix: 8,
		dca: 8,
		mutegroup: 8,
		userSets: 1,
		usersPerSet: 72,
		mains: ['MAL', 'MAR', 'MAC'],
		lamp: true,
	},
	'M-380': {
		input: 48,
		aux: 16,
		matrix: 8,
		dca: 8,
		mutegroup: 8,
		userSets: 1,
		usersPerSet: 72,
		mains: ['MAL', 'MAR', 'MAC'],
		lamp: true,
	},
	'M-300': {
		input: 32,
		aux: 8,
		matrix: 4,
		dca: 4,
		mutegroup: 4,
		userSets: 1,
		usersPerSet: 32,
		mains: ['MAL', 'MAR', 'MAC'],
	},
	'M-200': {
		label: 'M-200i',
		input: 32,
		aux: 8,
		matrix: 4,
		dca: 8,
		mutegroup: 4,
		userSets: 1,
		usersPerSet: 32,
		mains: ['MAL', 'MAR'],
	},
}

const KINDS = {
	input: ['I', 'Channel'],
	subgroup: ['SG', 'Subgroup'],
	aux: ['AX', 'Aux'],
	mixminus: ['MM', 'Mix Minus'],
	matrix: ['MX', 'Matrix'],
	monitor: ['MON', 'Monitor'],
	dca: ['DCA', 'DCA'],
	mutegroup: ['MG', 'Mute Group'],
	return: ['R', 'Return'],
}
const MAINS = {
	MA1: 'Main 1',
	MA2: 'Main 2',
	MAL: 'Main Left',
	MAR: 'Main Right',
	MAC: 'Main Centre',
}

/** Which kinds of channels have a function */
const FUNCTIONS = {
	phantom: ['input', 'user', 'returnmono'],
	eq: ['input', 'aux', 'matrix', 'main', 'user', 'subgroup', 'mixminus'],
	pan: ['input', 'aux', 'matrix', 'user', 'subgroup', 'returnmono'],
	mute: ['input', 'aux', 'matrix', 'dca', 'user', 'main', 'subgroup', 'mixminus', 'return', 'mutegroup'],
	fader: ['input', 'aux', 'matrix', 'main', 'dca', 'user', 'subgroup', 'mixminus', 'monitor', 'return'],
	auxsend: ['input', 'user', 'return', 'returnmono'],
}

/**
 * @param {string} modelId
 * @returns the channels of the console, as choices for a dropdown, for every kind and function it has
 */
export function getModel(modelId) {
	const model = MODELS[modelId] ?? MODELS['M-5000']
	const channels = {
		main: model.mains.map((id) => ({ id, label: MAINS[id] })),
		user: Array.from({ length: model.userSets * model.usersPerSet }, (_, i) => ({
			id: `U${i + 1}`,
			label: `User ${Math.floor(i / model.usersPerSet) + 1}: Fader ${(i % model.usersPerSet) + 1}`,
		})),
	}
	for (const [kind, [prefix, name]] of Object.entries(KINDS))
		if (model[kind])
			channels[kind] = Array.from({ length: model[kind] }, (_, i) => ({
				id: `${prefix}${i + 1}`,
				label: `${name} ${i + 1}`,
			}))
	if (channels.return)
		channels.returnmono = channels.return.flatMap(({ id, label }) =>
			['L', 'R'].map((side) => ({ id: id + side, label: label + side })),
		)

	/** Phantom power and pan of returns are set for each side, but were always called "return" */
	const ids = (name, kind) => (kind === 'returnmono' && name !== 'auxsend' ? 'return' : kind)
	const scopes = Object.fromEntries(
		Object.entries(FUNCTIONS).map(([name, kinds]) => [
			name,
			kinds
				.filter((kind) => channels[kind])
				.map((kind) => ({ kind: ids(name, kind), name: kind.toUpperCase(), choices: channels[kind] })),
		]),
	)
	return { scopes, auxes: channels.aux, hasLamp: !!model.lamp }
}
