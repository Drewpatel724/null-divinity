# Reproducing the competition build

I wanted reviewers to be able to change a shader, build the project and know where their version first diverged from the game they played. The reference files in [release.sha256](release.sha256) cover all 25 members of the original web archive and the separate, self-contained HTML file.

## Rebuild and verify

Use a clean checkout with LF line endings. I checked the release on Linux with Node.js 24.22.3, npm 11.19.1, TypeScript 5.9.3 and esbuild 0.28.2. From the repository root, run the following.

```sh
npm ci
npm test
npm run build
sha256sum --check release.sha256
```

On macOS, use `shasum -a 256 -c release.sha256` for the last step. On Windows, WSL with a Linux checkout can run the commands above. The checksum check expects the default output paths. A new ZIP may carry different timestamps and compression settings, so the manifest compares each unpacked file individually.

| Target | Reference | Result |
| --- | --- | --- |
| Hosted game | 25 files, 23,745,387 bytes uncompressed | Every file matched byte for byte |
| Portable game | `NULL-DIVINITY.html`, 31,066,974 bytes | Matched byte for byte |

The build writes local output. A rebuild does not publish or replace the hosted game.

## Why two Pelagos views exist

The release process built the web files first, then bundled the portable game. A visibility optimization for the rotating habitat landed between those two passes. I preserved both paths in [the build script](tools/build.mjs).

* The web game uses [the original wheel renderer](src/voyage/pelagos/view.ts).
* The portable game uses [the alternate wheel renderer](src/voyage/pelagos/view.portable.ts). It calls [staticBatches](src/voyage/static-batches.ts) to select visible instances on the wheel. Both targets import the [same rescue simulation](src/voyage/pelagos/sim.ts).

The working tree continued to evolve after the release. To recover the competition version I started with a preserved source snapshot, used the recorded revisions for the sky, city, cloud and witness systems, and matched the remaining train, ending and input changes against the original build outputs. I excluded later experiments. The byte comparison verifies the emitted games. It cannot recover the original comments, whitespace or commit history.

## What the numbers count

The `src/` directory holds both targets and the shared type declarations. It contains 293 files and 42,130 physical lines including blank lines and comments. The 105 shader files comprise 70 fragment sources, 29 vertex sources and six shared GLSL files, totaling 8,709 lines. These counts describe source files. A program may combine several files, and it may have multiple compiled variants.

I checked esbuild's input graph separately. The web entry point resolves 289 files under `src/`, with 183 TypeScript files, 105 shader files and one stylesheet. The portable version resolves 290 under `src/` because of the extra culling module. The repository's test suite and dependencies are outside these counts.

To check the source totals on a Unix-like system, run the following from the repository root.

```sh
find src -type f | wc -l
find src -type f -print0 | xargs -0 cat | wc -l
find src -type f \( -name '*.frag' -o -name '*.vert' -o -name '*.glsl' \) -print0 | xargs -0 cat | wc -l
```
