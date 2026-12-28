---
title: Building a tower defence game with specs and simulated players
date: "2026-12-28T12:00:00.000Z"
description: How Frontier Defense went from one map to a small roguelite in five days, with written specs, no game engine and a neural network that tests the balance
---

Over the Christmas days I built a game: [Frontier Defense](https://martinlechner1.github.io/frontier-defense/), a tower defence game set in the wild west. Outlaws ride along a trail to rob the bank, and you hire gunslingers, dynamite throwers and lasso cowboys to stop them. It runs in the browser on phones and PCs, even offline. The [source is on GitHub](https://github.com/martinlechner1/frontier-defense).

![The final battle: a crowd of outlaws and stagecoaches rides towards the bank, past lasso cowboys and other towers](./hideout.png "The final battle of a run, played by the AI")

I didn't write the code. [Claude Code](https://claude.com/claude-code) did, and I reviewed exactly zero lines of it. What I did was give specific instructions, look at the specs before anything was built, and play a lot. Automated tests, simulations and playing had to catch what a code review would normally find.

The first playable version was committed late on 23 December, and the game was online the next morning. This post is about what happened in between and in the days after.

## Spec driven

I used [Spec Kit](https://github.com/github/spec-kit), which splits the work into fixed steps: a constitution with the principles of the project, then a spec, a plan and a list of tasks for every feature. The most important rule of my constitution is the first one:

> The project owner MUST explicitly approve the spec. Silence is not approval.

A feature usually started with one or two sentences from me. "For the overworld map we want a bit deeper decisions, the pathing should be more similar to Slay the Spire" is one example. Claude asked about what was unclear and wrote a spec with user stories, acceptance scenarios and numbered requirements. I read it, changed what I didn't like, and only then was it built. There are 13 specs by now, with about 20,000 words. Small fixes and changes to single values went without a new one.

The specs became even more useful later on. Many requirements are backed by automated tests, so they keep guarding decisions from days before. For example, I wanted to give the armoured outlaws and their boss more armour. A test failed, because an earlier spec says that a simple gunslinger must do at least 40 percent of his damage to every wanted boss. When I shortened the range of the Marksman, another test pointed out that three building spots on two maps broke the rules for good placement. We kept the armour as it was and moved the spots.

Specs don't tell you whether a game is fun, though. The first version did what its spec said, and my feedback was: "It's not yet fun". For that, there is no way around playing.

## Engine and runtime

There is no game engine. I also thought about an iOS app, but I wanted to do without a Mac, so we went for the web first. The game draws simple moving shapes, and the canvas of the browser is enough for that. Buttons and menus are plain HTML. All the art is drawn by code.

The other choices are just as boring, on purpose:

- **TypeScript and [Deno](https://deno.com)** for everything: type checks, tests, formatting and bundling. There isn't a single runtime dependency, and the JavaScript of the whole game is about 45 kilobytes when compressed.
- **Static files on GitHub Pages**, with a small service worker for playing offline. There are no accounts and no server.
- **Content as data**: towers, outlaws, maps and prices are JSON files, which are validated when they are loaded. Changing the balance means changing a number.

The decision that paid off the most is to keep the rules apart from the drawing. The simulation knows nothing about the browser. It advances in fixed ticks of 1/60 of a second, and all randomness comes from a seed. The same seed and the same commands always lead to the same result. This makes the rules easy to test and the 4x speed safe. It also means that a computer can play whole battles without a screen, in a fraction of a second. The next section depends on that.

It didn't save us from the browser itself. On a Samsung phone, the map stayed blank while all tests were green. The canvas stretched its container, which then asked for a larger canvas, on every single frame. Since then, [Playwright](https://playwright.dev) plays the finished game in Chromium and WebKit, at the sizes of several phones, before every release.

## AI players and the balance

Balancing a game like this by hand is hard. A run takes about half an hour, and what you buy at the first stop may only matter at the last one. So I asked whether an AI could learn to play it. By now there are two of them.

### The first AI: trial and error

The first AI learned by trial and error, separately for battles and for the choices between them. It was good enough for tuning. After my first playtests, I found the late game too easy and always had too much money. The AI could confirm it: it won 91 percent of its runs and had about $2,700 left before the last wave of the final battle. A script then adjusted the values, let the AI play 1,000 runs, trained it again, and repeated this until the targets were met. In the end, it won 73 percent and had about $300 left.

### The advanced AI: two neural networks

The first AI had a blind spot. It learned battles and the choices between them separately, so it couldn't see how an upgrade in town pays off three battles later. I wanted to know how every single choice changes the chance of winning the whole run. That is exactly what the advanced AI learns.

It consists of two small neural networks, one for the overworld and one for the battles. They look at the situation after each possible choice, for example "train this gunslinger", "build a dynamite thrower over there" or "save the money", and estimate the chance of winning the run from there. The AI takes the option with the best chance. It only sees what a player can see, so it doesn't know what a mystery hides or which waves come after the next one. The idea is the one behind [TD-Gammon](https://en.wikipedia.org/wiki/TD-Gammon), which taught itself backgammon in the nineties.

Nobody showed it a strategy. It learns by playing: at a decision, the game is copied, several options are played to the end, and the results become examples for the networks. This works because the simulation is fast and always gives the same result for the same choices.

By today's standards, the networks are tiny. Together they have about 31,000 weights, and 400 lines of our own TypeScript are enough to run and train them, without a machine learning library or a graphics card. A tiny Intel NUC did the training, mostly overnight. In the first hour, the AI didn't win a single test run. After four hours it won about half of them, and after 27 hours and hundreds of thousands of practice runs, it won **91 percent** of 1,000 runs on all 13 maps. The first AI won 67 percent of the same runs.

### What it says about the balance

The win rate alone isn't that interesting, though. You can also forbid the AI to use an upgrade and see what happens in a few hundred runs:

| Runs won by the advanced AI | Before the changes | After the changes |
| --------------------------- | ------------------ | ----------------- |
| Everything allowed          | 92%                | 93%               |
| Without Powder keg          | 51%                | 84%               |
| Without Nitro               | 92%                | 86%               |
| Without Marksman            | 31%                | 54%               |

Before, Powder keg was close to a must, and nobody needed Nitro, the other upgrade of the dynamite thrower. I made Powder keg and Marksman weaker and Nitro stronger, and let the AI train for another night. Now both dynamite upgrades do about the same share of the damage, and a run without Powder keg is no longer a coin toss.

I don't trust the AI blindly. It only knows what it has tried. The first AI wins just as often without Marksman, so some of that dependency is a habit of the advanced one and not a flaw in the game. And my own favourite plan, Shotgun Pete with every buff I can get plus a few lasso cowboys to slow the outlaws down, is something it almost never tries. The simulations show me where to look, but I still decide by playing.

## What came after the first version

![The first version: one map, a few gunslingers and three bandits](./first-version.png "The first playable version, with one map and one tower")

The first version had one map, one tower and ten waves. Most of what makes the game interesting came later, and nearly all of it from playing it:

- **Upgrades**: Gunslingers and dynamite throwers turn into specialists, and every tower can be trained to three stars.
- **An overworld**: A run is now a journey with 15 stops. You choose your way between battles, towns, camps and mysteries, and wanted gangs with their own bosses are harder but reward a permanent buff.
- **Separate money**: At first, the gold in the vault was both your life and your money, so you simply bought everything in town. With nuggets as a currency of their own, shopping is a decision.

![The overworld with several paths between battles, towns and mysteries](./overworld.png "Choosing the next stop on the overworld")

Other changes were about the user experience and not the rules:

- **A tutorial**: New players who had never played a tower defence game felt lost. A short practice battle now shows them what to tap. It's optional, so nobody has to sit through it.
- **Scoring**: A won run earns up to three stars, depending on how much gold the outlaws got away with. Three stars mean they got none. That's a reason to play again after the first win.
- **Stats**: Every tower shows its damage, range and rate of fire, so upgrades are easier to compare. After a run, a summary shows how it went, including how many outlaws you stopped and which tower did the most damage.

The maps grew from 1 to 13. When I asked for more, the spec for them started with an honest look at the existing ones: they differed more in their looks than in how you play them. So every new map had to ask for a different way of building. The Bayou has only eight spots, which makes you upgrade instead of build. Main Street is short, so there is little time. On Twin Forks, the outlaws come on two trails at once. The simulated players also helped here: they played many versions of the maps, and we picked layouts that were neither trivial nor impossible.

![Twin Forks, where outlaws come on two trails that meet in the middle](./twin-forks.png "Twin Forks, the first map with two trails")

## What I take away

Writing the code was not the bottleneck. The hard parts were deciding what the game should be, and finding out whether a change made it better. The specs helped with the first, and playtests and simulations with the second. Without fast feedback, I would have ended up with a lot of code and a boring game.

The best feedback doesn't come from a simulation anyway: several people in my family and among my friends are already hooked. My kids just call the game "Texas".

[Give it a try](https://martinlechner1.github.io/frontier-defense/) and let me know if you make it past the Black Hat Gang.
