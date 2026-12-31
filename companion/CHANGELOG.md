# Changelog

All notable changes to this module are documented here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this module uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [2.0.0]

Requires Companion 5.1 or later. Existing buttons keep working.

### Added

- The M-380 can be selected as the model.
- Hostnames can be used as the address, and variables and expressions in options.
- Presets for every channel instead of only the first one of each kind.

### Changed

- Moved to the current Companion module API.
- The channel level feedback shows the name of the channel, or a text that you enter in the feedback, above the level. It can no longer add the level to the text of the button.
- Toggles and relative fader moves ask the console for the current state first, so they also work with polling turned off.

### Fixed

- Connections without saved settings for the relative fader stopped the module.
- These actions did nothing: mute of aux channels, pan and fader levels of matrix channels, and all actions for the returns of the M-480.
- Reconnecting mixed up the answers of the console.

## [1.0.3]

- Last release for Companion 2.
