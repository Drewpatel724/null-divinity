# Media, credits and scope of permissions

The [MIT license](LICENSE) applies to the project's original code and accompanying written documentation, including my creative prompts, to the extent I control those rights. It does not cover the media folders, brand marks, referenced works or third-party components.

## Game assets and presentation media

For files in `assets/` and `media/`, the project contributors grant permission, to the extent they hold the rights, to copy, adapt and redistribute those files as part of this game, its forks and remixes, and to use the images and gameplay footage to demonstrate or discuss the project. Keep this notice with redistributions and credit NULL//DIVINITY. Standalone distribution of the music, voices or effects as a sample library requires separate permission. The title and marks identify this project. No right to suggest endorsement is granted.

- The models, materials, hand articulation and effects are built in code. The [star field generator](tools/firmament.cpp) produces the distant sky. The supplied WebP is the build input. The three `molt-*.webp` files are responsive stills from the game's renderer. The [capture utility](tools/curtain.mjs) shows the process.
- The 14 MP3 files are the game's mastered score, voice and effects assets. The project used generated audio from OpenAI's Sound tool as well as [procedural sound](src/chime.ts). The game plays the bundled files locally. No voice or audio API is called during play.
- The cover uses the game's own title drawing and opening scene. The stills and silent animated excerpt are from the gameplay reveal. The [development account](HOW_IT_WAS_BUILT.md) describes how the footage was captured.

## Runtime components

| Component | Version | License |
| --- | --- | --- |
| Three.js | 0.180.0 | MIT |
| Space Grotesk through Fontsource | 6.0.0 | SIL Open Font License 1.1 |
| Oxanium through Fontsource | 6.0.0 | SIL Open Font License 1.1 |
| IBM Plex Mono through Fontsource | 6.0.0 | SIL Open Font License 1.1, reserved name Plex |

The [full notices](THIRD-PARTY-NOTICES.txt) travel with the static site and are embedded in the portable HTML. The build reads them from the installed packages. Keep them with redistributed builds. Respect reserved font names if modifying font files. Development dependencies are described in [package-lock.json](package-lock.json) and retain their individual licenses.
