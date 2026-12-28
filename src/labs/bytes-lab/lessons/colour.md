---
title: What do the three bytes of a colour stand for?
makes: Functions that read and write colours, and turn them grey
minutes: 20
need: One byte holds a number from 0 to 255. Two hex digits write one byte: the left digit counts 16s, and A to F are 10 to 15.
---

With one bit a dot is lit or dark. To make it half as bright you need more patterns. Give each dot a whole **byte**, and it can have 256 shades, from 0 for black to 255 for white. That is a grey picture, like an old photo.

And colour? Look closely at a screen again. Every dot is three tiny lamps side by side: a **red**, a **green** and a **blue** one. They are so small that your eye mixes them. So a colour is three amounts of light, and each amount gets a byte.

```figure
name: Mixer
props: {"colour": [255, 136, 0]}
caption: Move the three lights. Try to make yellow yourself before you press the button.
```

Why these three? Because of your eyes, and not because of physics. You have three kinds of colour sensors, and each of them reacts most to about one of these lights. Three lamps are enough to set off the three sensors in nearly every mixture.

```ask
id: yellow
question: Which lights make yellow on a screen?
right: Red and green, with no blue
wrong: Red and blue => Together they give a purplish pink called magenta.
wrong: Yellow has its own light => There are only three lamps: red, green and blue. Try it in the figure.
hint: Turn blue down to 0 in the figure and move the other two.
why: Red light and green light together set off your eye in the same way as yellow light. This is not like paint. Paint takes light away, and lamps add it. That is also why all three together give white.
```

## Reading #FF8800

On web pages colours are written like `#FF8800`. It is the three bytes in hex, two digits each, in the order red, green, blue:

| `FF` | `88` | `00` |
|---|---|---|
| red 255 | green 136 | blue 0 |

All of the red, about half of the green, no blue: orange. The `#` only says "a colour follows".

```ask
id: white-hex
question: What colour is #FFFFFF?
right: White, because all three lights are fully on
wrong: Black, because everything is used up => That is how paint works. Lamps add light, so more is brighter.
wrong: A very strong blue => The last two digits are blue, but red and green are fully on too.
hint: Read it two digits at a time.
why: 255, 255, 255. When all three amounts are equal there is no colour, only a grey. White is the brightest grey, and #000000 is the darkest.
```

```drill
hexcolour
```

## How big is a photo?

Three bytes for each dot. A picture for a full screen has 1920 × 1080 dots, which is about two million:

1920 × 1080 × 3 = **6,220,800 bytes**

A photo file of that size is usually ten times smaller. How that is possible is what the parts about compression are for.

```ask
id: photo-bytes
question: A small colour picture is 100 dots wide and 50 high. How many bytes are its dots?
answer: 15000
hint: How many dots, and how many bytes for each?
why: 100 × 50 = 5000 dots, with 3 bytes each: 15,000 bytes.
```

## From colour to grey

To make a photo grey, each dot needs one brightness in place of three lights. The average of the three looks wrong: grass comes out too dark and a blue sky too bright. Your eye is much more sensitive to green light than to blue. At the same amount, green *looks* about five times as bright.

So the three lights get different shares. A widely used set is 299 parts red, 587 parts green and 114 parts blue, out of 1000:

grey = (299 × red + 587 × green + 114 × blue) // 1000

```ask
id: why-shares
question: Why do the three shares add up to exactly 1000?
right: So that white stays white, and any grey keeps its brightness
wrong: So that the sum fits in a byte => The sum before dividing is far bigger than a byte. What matters is what comes out after dividing.
wrong: It is chance => Try it with 255, 255, 255 and see what comes out.
hint: Put 255 in for all three. What do you get?
why: With all three at 255 you get 255 × 1000 // 1000 = 255. If the shares added up to less, every picture would become darker. If they added up to more, white wouldn't fit in a byte.
```

## Now in code

```task
colour
```

**What to keep:** a colour is three amounts of light, red, green and blue, one byte each. Hex writes them with two digits each. Equal amounts make grey, and the eye counts green most.
