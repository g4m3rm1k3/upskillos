---
title: How can one operation hide and reveal?
makes: A scrambler with a key, and a first way to break it
minutes: 30
need: XOR compares two bits and gives 1 where they are different. A letter is a number, and a number is eight bits.
---

You want to send a message that only one person can read. You both know a **key**, a secret word. Now you need a rule that mixes the message with the key, so that

- the result says nothing without the key, and
- with the key, the message can be brought back **exactly**.

There's an operation that does both. You used it in the CRC: XOR. Read it another way now: **the key says for each bit whether to flip it**. A 1 in the key means flip, and a 0 means leave it.

```figure
name: XorTwice
caption: Click bits in the key. The hidden byte changes at once. The last row stays the letter, whatever you do. Why?
```

Flip a light switch twice, and it is where it was. That's the whole reason:

`(message XOR key) XOR key = message`

```ask
id: xor-back
question: A byte 72 was hidden with the key 75, and the result is 3. What is 3 XOR 75?
answer: 72
hint: You did XOR with 75 once. Now you do it a second time.
why: The second XOR with the same key undoes the first. You don't even have to work it out.
```

```ask
id: why-not-or
question: Why can't you use OR (`|`) for hiding?
right: If the key has a 1, the result is always 1, and nobody can say what the message had there
wrong: OR is slower => Both take the same time.
wrong: OR gives numbers that are too big => It stays in eight bits.
hint: Try both values of the message bit with a key bit of 1.
why: 0 OR 1 and 1 OR 1 are both 1, so the information is gone. XOR gives 1 and 0, two different results, and so it can be undone.
```

```drill
xorbits
```

## A key for a long message

A message is longer than a word. The simple way is to begin again with the key each time it's used up.

```figure
name: ScrambleText
caption: Change the key you open it with, one letter at a time. Watch which letters of the message come out right.
```

```ask
id: half-a-key
question: The key is BIRD, and somebody tries BIRX. What do they see?
right: Three of every four letters are right
wrong: Nothing that makes sense, because the key is wrong => Each letter of the key does its work alone. Three of them are right.
wrong: The first three letters, then garbage => The key begins again after four letters.
hint: Which letters of the message does the fourth letter of the key touch?
why: That is bad news. A good method gives garbage if a single bit of the key is wrong. Here you can guess the key letter by letter, and see each time whether you're right.
```

There's another weak spot. If hidden = message XOR key, then **hidden XOR message = key**. Whoever knows a piece of the message, such as "Dear " at the start, has that piece of the key.

## Now in code

```task
scrambler
```

**What to keep:** XOR with a key flips certain bits, and doing it again flips them back. That makes hiding easy. How safe it is depends entirely on the key, and a short key that repeats isn't safe. The next lesson shows it by breaking one.
