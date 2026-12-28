# How I built NULL//DIVINITY

I gave a machine that can stop time a wristwatch. That raised a question I could test before I could explain the rest of the game. When the universe stops, which hand keeps moving?

[Play](https://null-divinity.vercel.app/) · [Read my prompts](PROMPTS.md) · [Inspect the original plan](docs/PLAN.md) · [Rebuild the release](BUILD-PROVENANCE.md)

## What I asked Astra to do

I started by asking Astra 6.3 in Codex to plan a first-person game about a cybernetic god. The opening image was specific. An inverted city hangs over a broken sphere. A sun is going out. Two mechanical hands come up, a radio counts 7,429 previous endings and the debris stops in midair. I wanted control almost immediately.

The [plan dated 26 December 2026](docs/PLAN.md) records the original route, intended timings, engineering choices and risks. I then pushed for a longer game with distinct objectives, an immersive view from the suit and enough mechanical detail to withstand a close look. I asked for parallel agents. Codex worked on individual voyages, the mechanics that connect them, rendering and automation. The [voyage registry](src/voyage/route.ts) and [scenery registry](src/voyage/map.ts) show where those pieces meet. My role was to set the direction, ask for those changes, review the experience and decide when to stop changing the game.

The rest of this account walks through design decisions that survived in the release. I can verify them in the code and tests. I have no reliable measurement of human hours, total agent calls or development cost.

## A rule small enough to wear

The [flight loop](src/flight.ts) advances the pilot in steps no longer than 10 ms. Each step also gets a second duration for the world. Multiply it by zero and the pilot can fly around a suspended wreck. Make it negative and the wreck travels back along its recorded path.

That gives the [watch](src/dial.ts) a useful job. At normal speed its two hands turn together. Freeze time and the suit hand passes the world hand. Hold it near the helmet and you can hear the difference. In The Photon Sea a third hand follows a skiff closer to the black hole.

I wanted the mechanism to make sense under the camera. The [high-detail gears](src/escapement.ts) have 96 involute teeth across five wheels. One [test](tests/escapement.test.ts) checks the clearance between the profiles. Another [set of checks](tests/dial.test.ts) follows the values on the face. Mechanical clearance and a readable answer to “is time stopped?” belong to the same feature.

## Decide what the player can undo

An indiscriminate rewind would take back a rescue every time the player wanted another try at a shot. [History](src/history.ts) instead keeps positions, velocities, firing state and damage for selected objects, within 360 samples and 5.8 seconds of world time. Grip a loose panel and it stays in your hand. Reverse the action around it and you can carry it to a better place to throw. A completed objective remains complete.

I used the same principle in combat. You can [bank nine shots](src/gravity.ts) in stopped time. Each keeps its origin, age and intended point of contact. When the right age becomes active, the game tests the line again. If a plate has drifted into the way, it can catch the shot. The [Custodian](src/combat.ts) turns this idea back on you. Its last shell remembers up to six of your firing positions over 4.3 suit seconds. Reversing the scenery leaves that memory intact. The player has a reason to move after firing.

## Give each voyage its own problem

Fifteen chapters grew around nine home stages and six excursions. A [crossing](src/voyage/crossing.ts) saves the home frame and clock, clears transient shots and restores the approach when the trip is over. That made room for different scales and rules.

- **Pelagos** tests relative motion. A mirror has to match a moving socket in position and velocity. Pulling the rim spins the habitat. At the engineer's window, [a tap sequence](src/voyage/pelagos/signal.ts) goes out on the pilot's clock and an answering lamp runs on local time.
- **The Hollow Saint** turns an instrument into a corridor. A [pluck](src/voyage/pellicle/frame.ts) sends waves both ways along a fibre. They reflect off the ends. The player learns when to let go by seeing what even a weak release does.
- **The Exodus** asks the player to lead 2,048 families through ice and fire. Each [skiff](src/voyage/shoal/fleet.ts) has motion, heat and a path through the split. A spatial grid limits neighbour searches. Rendering can simplify distant hulls without changing who survives.
- **Ione** puts a planet on the end of a tether. A [planar velocity Verlet solver](src/voyage/vespers/kepler.ts) advances the orbit. Pull, release, then try a burn near the high point. The trajectory has to satisfy bounds on both apses and eccentricity.
- **The Palimpsest** records two flights, including a carried weight and hand gestures. Their [echoes](src/voyage/parallax/track.ts) align around a crossing. Take the long way around and the echo takes it too.
- **The Photon Sea** makes the delay between a skiff and its visible image part of the puzzle. Get the clocks 2.34 seconds apart, catch the light shift and [fire at the delayed image](src/voyage/umbra/sim.ts).

## Render a gravity well you can approach

The [opening sky](src/sky.ts) can treat the observer as far away. Up close, the size of the shadow and the path through the disk change with the observer's radius. I used a second [ray table](src/voyage/umbra/rays.ts) there. It samples 27 radii and 384 launch angles, with extra angular density near the photon orbit. A fourth-order Runge–Kutta step integrates each Schwarzschild light path. The shader looks for intersections along it.

A device can meet the WebGL 2 minimum for 3D textures and still fail to hold a 384-wide volume. The fallback stores layers in a 2D array. A [test](tests/umbra-paths.test.ts) compares both layouts and checks selected paths against a finer integration. Disk twist and the clock puzzle use separate approximations. The goal was to make the effect of moving toward the hole readable from the opening view through to the delayed shot.

[The rendering notes](AUDIT-RENDERING.md) give the exact table sizes, graphics budgets, shadow filters and sound cues. [The gameplay notes](AUDIT-GAMEPLAY.md) cover the complete route and its recovery rules.

## Bring the answer home

The radio says each light is a family. The number on the watch therefore changes during the rescue. At the far end of the game the [harbour](src/harbour.ts) passes that tally to the [refuge windows](src/shaders/refuge.frag). The extra flight to return a paper bird matters too. Look inside the launch for it.

There is one last timing test. Near the relic, the game lets you move, look and wait. Use your hands and the count starts over. It takes 6.6 uninterrupted seconds to give this universe a different ending.

## Check it with a pilot, then show it

I used [scripted controls](tools/director.ts) to run a complete campaign through the simulation, including the optional encounters. The [runner](tools/odyssey.ts) checks for stalls and invalid numbers, then asserts the outcome. In the release check the pilot entered the coda at 726.417 simulated seconds from the start of the test, including a 1.2-second lead-in. The rescued count was 2,048, the bird was back and there were zero deaths. A separate run of **261 tests** across 35 files passed. Browser tests cover actual graphics, audio startup and controls through the opening of Pelagos. The scripted time measures the route this pilot flew.

My [last creative instruction](PROMPTS.md) was to keep the finished game intact and redo the gameplay reveal. The capture harness advances the game by 1/60 second per frame and renders a clean view. That lets a long draw take as much time as it needs. A 14.25-second opening leads to short mechanical demonstrations, an eight-second fight and the horizon crossing. The edit reorders chapters and ends with a quiet close view of the launch. It runs 67.6 seconds. The final 1080p master contains 4,056 distinct picture fingerprints on a uniform 60 Hz timeline. The capture used in-engine builds with scripted piloting and a separate audio mix. Its cadence is independent of real-time browser performance.

## Which version this repository contains

This is a cleaned reconstruction of the released source. Later development had moved beyond the finalized files. I used the preserved snapshots and build records, then compared every emitted byte with the original web and portable versions. [Build provenance](BUILD-PROVENANCE.md) records the one renderer difference between those targets and the commands to verify them. The original plan records goals. The two audits describe the game you can play.
