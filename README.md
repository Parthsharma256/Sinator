# SINATOR

![screenshot](Screenshots/Screenshot_20261213-001903_Chrome.jpg)

*PS:see more ss in screenshot/*

A LITERAL SIN.... I mean a Sine wave generator!! I mean everything LIKE EVERY \*\*\*\*\*\*\* THING *(T&C apply please read the README carefully)* is a Sine wave.

From bassline to chord, bell, organ, and pad—all are sine waves. No audio files, no mp3s, no samples, nothing. JUST PURE MATH AND SINE!

# Try on
https://sinator-three.vercel.app
or run locally (steps at end of README).

## Stats for nerds

In 1822, Joseph Fourier proved that ANY sound in the universe can be built by adding pure sine waves together. Stack a fundamental (1×) with faster overtones (2×, 3×, 7×) and let each fade at its own speed and BOOM! Your brain swears it just heard the school bell ring or your crush say "I like you" to you.... or maybe not....

## How it came to be

I was watching YouTube for "research purposes" when I found this: https://youtu.be/Qr3VsZYQy4s

And Zan literally made a game using sine, so it would be a sin for me not to use sine in my project. So here's the result!!!

## Challenges I faced

So, here's the thing: Sine is math and I SUCK at math, so this literally took me hours to understand—and I may have relied on Gemini a bit too much, but it was all worth it\~\~

## Real world use case

**NONE**, literally none. +\_+

okay not exactly none but it's not worth it I would just say that...

## Features

* **X-Ray / Deconstruct Scope (`X`)** — Separates the audio into 8 color-coded sine waves live on screen so you can watch the math happen in real time.

* **4-Track, 16-Step Sequencer & 8-Partial Fourier Sculptor** — The **Sequencer (`1`)** lets you paint a beat across Kick, Bass, Chords, and Lead (locked to a musical scale so you literally can't hit a bad note). The **Fourier Sculptor (`2`)** lets you drag 8 harmonic pillars up and down to morph naked sine waves into totally different instruments like a mad scientist.

* **8 Pure-Sine Patches + 4 Starter Grooves** — 808 Sine Kick, Warm Sub Bass, Rhodes E-Piano, Drawbar Organ, Glass Bell, Wood Marimba, Hollow Flute, and Shimmer Pad, plus 4 ready-to-play grooves—all built strictly from sine waves.

* **Zero-Backend Export & Sharing** — No servers, no logins, no cloud nonsense. Hit **Export .wav** to download a crisp audio loop straight from your browser, **Rec .webm** to record a video of the X-Ray waves dancing with your beat, or **Share URL** to cram your entire song into one link you can dump straight into Discord.

## Running Locally

1. Download the project as a `.zip` file.

2. Extract all the files into a single folder.

3. Open your terminal inside that folder and run:

```
python3 -m http.server 8080

```

*(If port `8080` is busy, swap it for `3000`, `5500`, or `8000`.)*

4. Open Chrome, Brave, or Firefox and go to `http://localhost:8080`.

5. Smash **Play** (or `Space`), hit **X-Ray Deconstruct** (`X`), and question reality.

## Keyboard Shortcuts

* `Space` — Play / Pause

* `X` — Toggle X-Ray / Deconstruct scope

* `1` / `2` — Switch between Sequencer and Fourier Sculptor

* `A` — Audition active track / sculpted patch

* `R` — Start / Stop `.webm` video + audio recording

* `?` — Open the **What's Happening?** walkthrough

* `Ctrl/Cmd + Z` / `Ctrl/Cmd + Y` — Undo / Redo
