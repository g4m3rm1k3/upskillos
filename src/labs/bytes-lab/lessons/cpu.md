---
title: How does a processor follow a program?
makes: A small processor, and a program for it that multiplies
minutes: 60
need: Memory is a row of numbered cells with a byte in each. An adder can add and subtract, and a byte wraps round at 256.
---

You have an adder, and you have a memory. Now something is missing that says **what to do next**.

The idea is as simple as it is great: **write the instructions as numbers, too, and put them into the same memory**. 4 can mean "add", 7 can mean "print". A program is a row of bytes, like a text or a picture.

Our processor knows eight instructions. Each takes two bytes, a code and a number:

| Code | Name | It does |
|---|---|---|
| 0 | HALT | stop |
| 1 | SET n | the hand holds the number n |
| 2 | LOAD n | the hand holds what is **at address** n |
| 3 | STORE n | write what is in the hand to address n |
| 4 | ADD n | add what is at address n |
| 5 | SUB n | take away what is at address n |
| 6 | JUMPNZ n | "jump if not zero": if the hand isn't 0, go on at address n |
| 7 | PRINT | print what is in the hand |

The **hand** is a single byte that the processor keeps with it (its real name is accumulator, a register). It also remembers the **address of the next instruction** (the program counter). It has nothing else.

And all it ever does is this:

1. **Fetch** the two bytes at the address.
2. Move the address on by 2.
3. **Decode**: which instruction is that code?
4. **Execute** it. Then back to 1.

```figure
name: Processor
props: {"program": "count down"}
caption: Go through it step by step, and say before each step what the hand will hold. Then try the other two programs.
```

```ask
id: how-a-loop
question: There's no instruction for "repeat". How does the count-down make a loop?
right: JUMPNZ changes the address of the next instruction, so that it goes on further up
wrong: The processor notices that the lines belong together => It only ever sees one instruction and an address.
wrong: The program is in memory several times => It is there once. Look at the bytes.
hint: What does JUMPNZ change, if the hand isn't 0?
why: Every `while`, `for` and `if` in every language becomes such a jump in the end. An `if` jumps over something, and a loop jumps back.
```

```ask
id: set-or-load
question: What is the difference between SET 20 and LOAD 20?
right: SET takes the number 20 itself, and LOAD takes whatever is at address 20
wrong: None, both put 20 into the hand => LOAD does that only if there happens to be a 20 at address 20.
wrong: SET writes to memory, and LOAD reads => SET doesn't touch the memory. STORE writes.
hint: The number after LOAD is an address.
why: Mixing up a thing and the place where it is, is one of the most common mistakes near the machine. In C, the place is called a pointer.
```

```drill
runit
```

## Bytes are bytes

```ask
id: data-as-code
question: What happens if the processor reaches the place where your data is?
right: It takes the data for instructions and carries them out
wrong: It stops, because data isn't a program => It can't tell. Both are numbers.
wrong: It jumps over them => It only jumps where a JUMPNZ tells it to.
hint: What does a byte say about what it is?
why: That's why the HALT stands before the data. Many attacks on computers work exactly so: somebody sends "a name", which is really a program, and gets the processor to go on there. Today's processors can mark parts of the memory as "never carry this out".
```

It's the thought of the very first lesson: a byte means nothing until somebody picks a rule. Here the rule is made of gates.

## Now in code: the processor

```task
processor
```

## And a program for it

It can't multiply. No matter. That's what programs are for.

```task
multiply
```

## All the way down

Take one line of Python that you wrote at the start of this lab: `print("é")`. You can now follow it all the way.

- `é` is number 233. UTF-8 cuts this into two slots and packs it into the bytes 195 and 169.
- The bytes lie at addresses in memory, each bit in a tiny cell.
- The line itself is bytes as well. The Python program reads it, and Python is a row of instructions that a processor fetches, decodes and executes.
- Each instruction opens some gates and closes others. The adder works out an address. The gates are made of NANDs, and those of switches.
- At the other end the bytes become dots with red, green and blue, and you see a letter.

At no point does the machine know what an `é` is. **At each layer, somebody chose a rule**, and the next layer trusts it. If you ever invent something of your own, a file format, a way to compress, a protocol, then that's what you'll be doing: choosing a rule so well that others can trust it.

**What to keep:** a program is bytes in memory. A processor fetches, decodes and executes, one small step after the other, and a jump makes loops and decisions. Everything above it, up to Python, is made out of this.
