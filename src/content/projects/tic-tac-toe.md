---
name: Tic Tac Toe
summary: Play a friend online, pass-and-play offline, or lose to the computer.
order: 5
year: "2022"
platform: Web
stack: [SvelteKit, TypeScript, Firebase]
status: Live
url: https://t3.hrvs.dev/
source: https://github.com/hrvsdev/tic-tac-toe
---

A small game, built to learn real-time multiplayer properly.

## How it works

Each online game is a shared record in Firebase's Realtime Database. Both players subscribe to it, so a move on one screen shows up on the other almost instantly. If a player drops off, they can rejoin the same game where it left off.

## Features

- Online games with a friend, with in-game chat.
- Pass-and-play on one device.
- A computer opponent.
- Music and sound effects throughout.
