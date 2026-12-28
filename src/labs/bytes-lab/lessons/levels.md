---
title: What is lost when a sound is measured?
makes: The same tune in 8, 4 and 2 bits, to compare by ear
minutes: 25
need: A sound is a list of heights from −1 to 1, thousands for each second. With n bits you have 2ⁿ patterns.
---

A height can be anything: 0.3, or 0.30001. But a sample gets a fixed number of bits, and bits have only so many patterns. With 3 bits there are 8. So every height has to become **one of eight**.

Spread the eight evenly from −1 to 1, and call them **levels**. Each height goes to the nearest one.

```figure
name: Levels
caption: The thin curve is the real wave and the dots are what is stored. Take bits away and listen to the difference.
```

What you hear with few bits is a hiss or a buzz on top of the tune. It is the difference between what was measured and what was stored, played along with the sound. It is called **noise**.

```ask
id: more-bits
question: You go from 8 bits a sample to 9. What happens to the gap between two levels?
right: It becomes about half as wide
wrong: It becomes one ninth narrower => One more bit doubles the number of patterns. It doesn't add one level.
wrong: It stays the same, but louder sounds fit => The range from −1 to 1 stays. The new levels go in between.
hint: How many levels are there with 8 bits, and how many with 9?
why: 256 levels become 512 in the same space, so the gaps are half as wide, and so is the error. Each extra bit halves the noise. With the 16 bits of a CD you can't hear it any more.
```

## From a height to a level, by hand

Take 2 bits. The levels are 0, 1, 2 and 3, so the highest is `top` = 3. Store the height 0.3:

1. Heights begin at −1 and levels at 0, so **move** it up: 0.3 + 1 = 1.3. Now it is between 0 and 2.
2. **Halve** it: 0.65. Now it is between 0 and 1, a share of the way up.
3. **Stretch** it to the levels: 0.65 × 3 = 1.95.
4. **Round**: level 2.

To get the height back, go the other way: 2 ÷ 3 = 0.667, times 2 = 1.333, minus 1 = **0.333**. You put in 0.3 and got 0.333. Nobody can tell from the 2 what it was before.

```drill
tolevel
```

## Too loud

What if somebody shouts, and the height should be 1.7? There is no level for it. The best a recorder can do is to store the highest level it has. The tops of the wave are cut flat. That is called **clipping**, and it sounds harsh. Choose "too loud" in the figure to hear it.

```ask
id: turn-down
question: A recording was clipped. Can you repair it by turning the volume down afterwards?
right: No. The flat tops only become lower flat tops
wrong: Yes, the tops then fit again => They would have fitted if the sound had been turned down before it was stored. Now the numbers for the tops are gone.
wrong: Yes, if there are enough bits => More bits give finer levels between −1 and 1, but none above 1.
hint: Two different loud heights were stored as the same number.
why: Every height above 1 became the same level. Different things turned into the same number, and nothing says which was which.
```

Too quiet is bad as well. A wave that only goes from −0.1 to 0.1 uses a few levels in the middle, and wastes the rest. So people who record set the volume with care: as loud as it can be without being cut.

## Now in code

```task
levels
```

**What to keep:** storing a sample means rounding it to a level. The error is at most half a gap, each extra bit halves it, and it can't be undone. Whatever is beyond the highest level is cut flat.
