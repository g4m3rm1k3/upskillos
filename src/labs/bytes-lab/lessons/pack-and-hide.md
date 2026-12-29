---
title: Compress first or scramble first?
makes: A tool that packs, hides and guards a message, and opens only what nobody has changed
minutes: 40
need: Packing finds patterns and repeated pieces. Hiding is XOR with a key. A check is worked out from the data, before and after.
---

You want a message to be small **and** secret. There are two steps, packing and scrambling. Does the order matter?

Think about it before you look. What does packing need? What does good scrambling leave behind?

```figure
name: PackOrder
caption: The same text in both orders. Then take the short key that repeats. Why does packing late work a bit there?
```

```ask
id: which-first
question: Why does packing after good scrambling save nothing?
right: Scrambled bytes look like noise, and there is no pattern left to pack
wrong: Because scrambling makes the message longer => XOR gives exactly as many bytes as before.
wrong: Because a packing program doesn't have the key => It doesn't need one. It would pack any pattern it finds.
hint: What did you learn about packing noise?
why: Good scrambling removes all patterns. That is what makes it good, and it makes packing useless. So **pack first, then scramble**. If a scrambled file can still be packed well, the scrambling is bad.
```

## The same key twice

A real method makes a long stream of key bytes from a short key. But the same key always gives the same stream. If you hide two messages with it, somebody who knows the first can read the second.

```drill
samekey
```

So a **number** is mixed in that is used only once. It is sent along openly, in front of the message. It isn't secret. It only has to be a new one each time. (Its name is **nonce**, for "number used once".)

```ask
id: open-number
question: The number is sent openly. Why doesn't that help a stranger?
right: The stream is worked out from the key and the number, and they don't have the key
wrong: It does help, but only a little => It gives them nothing they could count or try.
wrong: Because nobody notices it => You should always expect that everybody sees everything except the key.
hint: What do you need in order to make the stream?
why: Good methods are public down to the last step. Only the key is secret. Then thousands of people can look for mistakes in the method.
```

## Changed without being read

Now something that surprises nearly everybody. **You can change a hidden message without being able to read it.** If you flip a bit in the hidden bytes, the same bit is flipped in the message.

```figure
name: Tamper
caption: Somebody who guesses that it says PAY 10 can turn it into another amount. Try it, then send it with a check.
```

A CRC wouldn't help, because anybody can work out a new one. You need a check with the **key** in it. It is made from a **hash**, a check so long and so well mixed that nobody can find data to fit it. SHA-256 is the best known, with 32 bytes. If you mix the key into it, you have a check that only the two of you can make (its name is **MAC**, or here HMAC).

```ask
id: check-before-open
question: What should the receiver do first?
right: Work out the check. Open the message only if it fits
wrong: Open it, and then see whether it makes sense => Then your program already works with data that a stranger made.
wrong: Either order is fine => People have broken real systems by watching how a program reacts to damaged messages.
hint: Do you want to work with data that somebody else has changed?
why: If the check doesn't fit, nothing in the message can be trusted, not even its length. So you throw it away unopened.
```

## Now in code

```task
sealed
```

Look at a sealed message as a whole. You know every byte: 8 for a number, the big part first. Then a packed text, scrambled. Then 32 for a check.

## For real secrets, don't use this

You've built the true plan: packing, a stream, a number used once, a check with a key. But a real method is attacked by people who measure how long your program takes, or what it does with half a message. So for anything that matters, use a tested library. In Python, that is `cryptography`:

```python
from cryptography.fernet import Fernet

key = Fernet.generate_key()          # random, not a word somebody can guess
hidden = Fernet(key).encrypt(b"Meet me at ten")
print(Fernet(key).decrypt(hidden))
```

```ask
id: own-method
question: You've changed the method a little, and nobody else knows how. Is that safer?
right: No. Nobody has tested it, and somebody who gets your program can read how it works
wrong: Yes, since a stranger has to find out the method first => They will. Then the only thing left is how good it is, and that you don't know.
wrong: Yes, if you change it often => Then you have many untested methods.
hint: Who has looked for mistakes in your method?
why: A method is trusted because many people tried to break it for years and failed. You understand it well enough now to use such a library in the right way.
```

One more thing. If a stranger can put text of their own into your message and see how long the packed result is, the length gives away what else is in there. That was a real attack on web pages. So secret and foreign text aren't packed together.

**What to keep:** pack, then scramble, then add a check with the key, and never use the same stream twice. You can now read what a tested library does. For real secrets, use one.
