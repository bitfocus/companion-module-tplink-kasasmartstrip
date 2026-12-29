# Changelog

All notable changes to this module are documented here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this module uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [2.0.0]

Requires Companion 5.1 or later. Existing buttons keep working.

### Added

- Hostnames can be used as the address of a strip.

### Changed

- Moved to the current Companion module API.
- Numbers use number fields, which can use variables and expressions. Saved values are converted.
- The strip settings appear as soon as the strip count is changed.
- Variables and feedbacks update after every command, also when the update interval is 0.
- Brightness Up and Down for all strips starts from each strip's own brightness.

### Fixed

- A strip gets one request at a time, so quick button presses and brightness changes no longer overload it.
- An error on one strip no longer stops the updates of all strips.
- The status shows which strip can't be reached.
- Effects are set only on the chosen strip.
- The transition time works for power on, off and toggle.
- The ready-made buttons for brightness, color temperature and colors work. They had no strip chosen.
- The ready-made buttons for a single strip show the power state of that strip.

## [1.0.0]

- Last release for Companion 2.
