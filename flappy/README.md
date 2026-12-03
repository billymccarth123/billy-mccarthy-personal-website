# Flappy Billy: Play my life

A small canvas game that walks through Billy's life. You start outside a Dublin
hospital at age 0. Every pillar is one entry from the main site's timeline, in
the same order, and your age goes up as you pass each one. After the last
milestone there is a glowing door. Fly through it and the contact details open.

## Where the content comes from

- Pillars come from `../data.js`, the same file the website uses. If you add,
  remove or reorder timeline entries there, the game updates to match.
- `milestones.js` only holds game tweaks: shorter sign text (`SIGN`) and pillar
  style (`THEME`), both keyed by entry id. The plot-twist entry is skipped.
- The contact links at the door come from `links` in `data.js`. They show email
  and LinkedIn, plus Instagram and Otto once those are filled in.

## Continue after crashing (the "ad break")

On the game-over screen, "Continue from age X" opens Billy's CV as an ad. A
10-second countdown runs, and only while the tab is visible. After that you can
carry on from the obstacle you hit, with your score and age kept. You can do
this as many times as you like. The CV text is written into `index.html`
(the `.cv` article). The phone number and home address are left out on purpose.

## Photo

Put a square face photo at `assets/billy.png`. Until then, the player is an
orange "B" badge.

## URL options

- `?autopilot` makes the game play itself, which is handy for testing.
- `?preview` is autopilot with no buttons or screens, and it loops. The "Play my
  life" section on the main site embeds this and pauses it when it scrolls off
  screen (via `postMessage({flappy: "hide" | "show"})`).

## Controls

Space, Up arrow, click or tap to fly · P or Esc to pause · M to toggle sound
(sound is muted by default).

## Embed elsewhere

```html
<iframe src="/flappy/" title="Flappy Billy" style="width:100%;aspect-ratio:16/10;border:0"></iframe>
```

## Tuning

`DIFF` at the top of `game.js` sets the speed, gap size and how fast they
tighten. `doorGap` sets the size of the final door.
