---
title: How can a switch decide something?
makes: Every gate, built out of a single kind
minutes: 35
need: 1 means on and 0 means off. AND, OR and XOR compare two bits, as in the lesson on switches in one byte.
---

In this whole lab, `a & b` and `a ^ b` simply worked. Who does the work? In the end it's a piece of silicon that knows nothing about numbers. It only has switches.

The switch in question is a **transistor**. It's like a light switch, with one difference: **no finger presses it, but another wire**. If there is a 1 on that wire, the switch is closed and current gets through. So the result of one switch can press the next one. That's all the magic there is, and there are billions of them in your computer.

Put two in a row, and look at what the output does.

```figure
name: NandGate
caption: Go through all four settings. Before each click, say what the output will be.
```

The output is 0 only if **both** are 1. That is the opposite of AND, "not and", and it is called **NAND**. A small circuit that turns bits into a bit is a **gate**.

A gate is described completely by its table. With two inputs there are only four rows, so you can check **every case there is**. You can't do that with many things in life.

```ask
id: three-inputs
question: A gate has three inputs. How many rows does its table have?
answer: 8
hint: Each input doubles the number of rows.
why: 2 × 2 × 2 = 8. It is the counting from the first lesson of this lab again.
```

## One kind is enough

Here's something surprising: **out of NAND alone you can build every other gate**, and so a whole computer. Factories like that. They only have to be very good at one thing.

```figure
name: Circuit
props: {"kind": "NOT"}
caption: Follow the coloured wires from the switches to the lamp. Go from NOT to XOR, and try all the settings in each.
```

```ask
id: nand-same
question: You join both inputs of a NAND to the same wire. Which gate do you get?
right: NOT, because it gives 0 for 1 and 1 for 0
wrong: AND, because both inputs are equal => Look at the table: 1 and 1 gives 0. AND would give 1.
wrong: Nothing useful => It turns a bit round, and you need that all the time.
hint: Only the first and the last row of the table can happen.
why: With equal inputs only 00 and 11 are left. They give 1 and 0, so the bit is turned round.
```

```ask
id: or-from-nand
question: Why do you turn both inputs round for OR?
right: OR is 0 only if both are 0. Turned round, that is "both are 1", and exactly then NAND gives 0
wrong: Because NAND is already an OR => For 1 and 1 NAND gives 0, and OR gives 1.
wrong: So that the current is strong enough => It's about the table, not about the strength.
hint: When does each of the two give a 0?
why: "Not (neither a nor b)" is the same as "a or b". You often need this trick in programs too: `not (not a and not b)` can be written as `a or b`.
```

```drill
truth
```

## Now in code

You get `nand` and nothing else. At the end you build `choose`, a gate that picks one of two wires. It's the `if` of the hardware.

```task
gatekit
```

**What to keep:** a transistor is a switch that is pressed by a wire. Two of them make a NAND, and NANDs make every other gate. A gate's table has few rows, so you can check all of them. From here on, you may forget the transistors and think in gates.
