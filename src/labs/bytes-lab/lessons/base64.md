---
title: How do bytes travel through a channel for text?
makes: A Base64 encoder and decoder
minutes: 25
need: A byte is eight bits. ASCII gives letters, digits and signs the numbers 0 to 127, and some of those are control codes such as a line end.
---

E-mail was made for text. An old mail system could cut off the eighth bit of each byte, change line ends, or stop at a byte 0. A photo sent through it arrived in pieces.

You can't change all those systems. So you change the photo: **write its bytes using only characters that everybody leaves alone**. Capital letters, small letters and digits are 62. Add `+` and `/` and you have **64**.

```ask
id: bits-each
question: With 64 different characters, how many bits can one character stand for?
answer: 6
hint: How many bits have 64 patterns?
why: 2 × 2 × 2 × 2 × 2 × 2 = 64. So a character of this kind carries 6 bits.
```

A byte has 8 bits, and a character carries 6. The smallest number of bits that fits both is **24: three bytes, or four characters**. So take three bytes, forget the borders between them, and cut the 24 bits every six.

```figure
name: Sixes
caption: The bits stay the same and in the same order. Only the cuts move. Then make it two letters, and one.
```

This is **Base64**. The characters stand for 0 to 63 in this order: `A` to `Z`, `a` to `z`, `0` to `9`, `+`, `/`.

If the data ends with a group that isn't full, zeros fill up the last slot, and one `=` for each missing byte says so.

```ask
id: how-much-longer
question: A photo of 3,000,000 bytes is sent as Base64. How many characters is that?
answer: 4000000
hint: Three bytes become four characters.
why: 1,000,000 groups of three, and four characters for each. It takes a third more room. That is the price for passing through.
```

```drill
sixslot
```

## Everybody can read it

`cGFzc3dvcmQ=` looks secret. It isn't. The rule is public, there is no key, and undoing it takes one line. It says `password`.

```ask
id: not-secret
question: A program stores passwords as Base64 "so that nobody can read them". What is wrong with that?
right: Encoding isn't hiding. Anybody can turn it back, because the rule has no secret in it
wrong: Nothing, as long as nobody sees the file => Then plain text would do as well. The Base64 adds no protection.
wrong: Base64 can't hold every password => It can hold any bytes.
hint: What would somebody need in order to read it?
why: An encoding makes data fit a channel. Encryption makes it unreadable without a key. They look alike and do entirely different jobs.
```

You meet Base64 in e-mail attachments, in pictures put straight into web pages, and in many login tokens.

## Now in code

```task
base64
```

**What to keep:** Base64 cuts bits every six instead of every eight, and writes each six as a safe character. It becomes a third longer, any bytes can pass through a channel for text, and nothing is hidden.
