# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-05

### Added

- First version of the ONE / Open Digital Education integration, created from the Gladys JavaScript template.
- Cloud connection to the ONE school portal (login and password of the parent account) and a read-only "ONE school portal" device: unread messages, unread liaison words, events today, next event.
- Scene triggers `new_schoolbook_word` and `new_message`, scene action `refresh_school_data`, dashboard widget `school_overview`, and a "Test the connection" button.
- Descriptions and texts in English, French, German and Spanish; the integration is declared for France (`countries`), cloud transport only.
- User documentation in `docs/en.md`, `docs/fr.md`, `docs/de.md`, `docs/es.md`, and a dedicated cover image.

### Removed

- The demonstration devices of the template (weather station, plug, light, switch, motion sensor, camera), the Open-Meteo example and their manifest entries, tests and documentation.

[Unreleased]: https://github.com/gboulvin/gladys-one-open-digital-education/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-one-open-digital-education/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-one-open-digital-education/releases/tag/v1.1.0
