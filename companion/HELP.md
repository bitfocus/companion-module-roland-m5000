# Roland M-5000 and V-Mixer

Controls the Roland M-5000 audio console over the network, and the V-Mixers M-200i, M-300, M-380, M-400 and M-480 through a serial bridge.

## Setup

**M-5000**: connect it to the network. It listens on TCP port 8023 and only accepts one connection at a time.

**V-Mixers**: connect the RS-232 port of the console to a computer or adapter that passes TCP port 8023 on to the serial port, for example with [VMXProxy](https://github.com/JamesCC/VMXProxyPy). You may need a null modem cable. The serial settings of the bridge and the console have to match.

## Configuration

- **Address**: the IP address or hostname of the console, or of the serial bridge. Use 127.0.0.1 if the bridge runs on the same computer.
- **Console Model**: decides which channels and actions there are.
- **Ask the console for changes**: needed for feedbacks. Only the channels that are used in feedbacks are asked for.
- **Relative Fader Increment**: the default for new relative fader actions and the presets.
- **Move faders further at low levels**: makes relative fader steps larger when the fader is low, where the scale is compressed.
- **Log "out of range" errors**: the console reports these when a fader is at its end, for channels without a name, and by mistake for main faders.

## Actions

- Phantom power, EQ and mute: on, off or toggle
- Fader level, relative fader level, pan, aux send level and pan
- Recall, store and create scenes
- Brightness of the display, panel and lamp
- Monitor dimmer
- USB recorder: start, stop, pause, jump to a time or song
- **User String**: sends any command from the remote control protocol.

## Feedbacks

- Phantom power, EQ and mute are on.
- **Channel Level** replaces the text of the button with the name of the channel, or a text of your own, and the fader level.

## Variables

- `name_` followed by the channel, like `name_I1`: the name of the channel. Names are read once after connecting. Channels without a name show `empty`.
