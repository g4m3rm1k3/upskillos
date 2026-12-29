---
title: Where does one message end?
makes: A receiver that never joins two messages and never cuts one
minutes: 30
need: int.from_bytes(b, "big") turns bytes into a number. A stream is read piece by piece, and a piece can end anywhere.
---

You write a chat program. You send `HELLO`, then `WORLD`. At home on your computer it works. At a friend's, one message arrives: `HELLOWORLD`. Or `HEL`, and then `LOWORLD`.

Nothing is broken. The connection between two programs (it's called TCP, and more about it comes in the next lesson) is a **stream**. It promises that every byte arrives, once, and in the right order. It promises **nothing about where one of your messages ends**. You called "send" twice, and the stream only got ten bytes.

```figure
name: Borders
caption: Let the bytes arrive piece by piece. Then put the length in front, and change how many bytes come at a time.
```

```ask
id: why-it-worked
question: Why did it seem to work at home?
right: Each small message happened to arrive in one piece, because the way was short and nothing else was going on
wrong: At home TCP keeps messages apart => It never does. It only looked that way.
wrong: The friend's computer has a mistake => It did what TCP promises.
hint: What does the stream promise, and what doesn't it?
why: This is the nastiest kind of mistake: one that only shows under load or far away. So test your receiver with pieces of 1 byte, of 3, and with everything at once.
```

## Put the length in front

You need a rule of your own that says where a message ends. You know two from the lesson on records: a mark at the end, or the length in front. The length works for any bytes, because no byte is forbidden inside. Here it always takes 4 bytes, the big part first.

```ask
id: largest-message
question: The length takes only 1 byte. What is the longest message you can send?
answer: 255
hint: What is the largest number in one byte?
why: Eight ones are 255. With four bytes it is over 4 billion.
```

The receiver keeps everything that hasn't been used yet in a **buffer** (a place where bytes wait) and asks, each time something arrives:

1. Are there 4 bytes? If not, wait.
2. Read the length. Is the **whole** message there? If not, wait.
3. Take the message out of the buffer. **Then go back to 1**, because another one may be waiting behind it.

```ask
id: why-again
question: What goes wrong if you leave out the "go back to 1"?
right: If two messages arrive at once, the second one stays in the buffer until something else arrives
wrong: The first message is cut off => That one was taken out whole.
wrong: Nothing, the next arrival takes care of it => And if the other side is now waiting for your answer? Then nothing will ever arrive.
hint: Two messages come in one piece. How many do you take?
why: Both sides wait for each other, and the program hangs, but only sometimes. A `while` instead of an `if` prevents it.
```

```drill
stillneeded
```

## Never trust the length

The four bytes come from outside. Somebody can send a length of 4 billion and then nothing more, and your program would wait and collect. A real receiver has a limit: anything longer than, say, a million bytes ends the connection.

## Now in code

The lab lets your stream arrive in pieces of 1, 2, 3, 7 and 100 bytes.

```task
borders
```

**What to keep:** a stream has bytes in it, not messages. You mark the borders yourself, best with the length in front. The receiver keeps what isn't complete and takes out all that is.
