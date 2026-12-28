---
title: Where is the letter in a file?
makes: A function that finds the number inside text
minutes: 15
need: A byte is eight bits, and can stand for a number from 0 to 255.
---

Open a text file and you see letters. But a file holds bytes, and a byte is a pattern of ons and offs. So where is the letter?

It isn't there. What's there is a **number**, and the number is a position in a list that people agreed on. One of those lists is called **ASCII**, from the 1960s. It has 128 characters, numbered from 0 to 127. Number 104 is `h` and number 105 is `i`, so the file `hi` is the two bytes 104 and 105.

The shape you see on the screen is not in the file either. The program looks up picture number 104 in a font and draws it.

So for one letter there are three different things, and it helps to keep them apart:

1. **The byte in the file:** 01101000
2. **The number it stands for:** 104
3. **The character on that line of the list:** h

## The list has a plan

It looks like a jumble until you write the numbers as bits. Seven bits are enough for 128 characters. Cut them after the second one: the left part chooses a **column** of 32 characters, and the right part chooses the **row**.

```figure
name: Ascii
props: {"value": 104}
caption: Click a character, then click the one beside it in the next column. Watch which bits change.
```

Now the choices make sense:

- The first column has no letters in it. Those are instructions to a printing machine, such as "start a new line" (10). They aren't drawn, but they are characters like any other and take a byte.
- `A` is 65 and not 1, so that it stands on row 1 of its column: A is row 1, B is row 2, and so on.
- `a` stands beside `A`, exactly 32 further. So a capital and a small letter differ in **one bit**, the one worth 32.

```ask
id: g-to-capital
question: Small g is number 103. What number is capital G?
answer: 71
hint: The columns are 32 apart, and the capitals come first.
why: 103 − 32 = 71. Switching off one bit turns the small letter into the capital. That is no accident: the people who made the list wanted it to be this easy.
```

## The digit 7 is not the number 7

The digits are on the list too, as characters. `0` is number 48, `1` is 49, and `7` is 55. So a file that contains the text `7` holds the byte 55, and a file that contains the byte 7 shows nothing readable at all.

```ask
id: seven
question: A file holds the text 42. Which bytes are in it?
right: 52 and 50
wrong: 42 => That is one byte, and it stands for the character on line 42, which is an asterisk. The text 42 is two characters.
wrong: 4 and 2 => Those are the numbers four and two. The characters 4 and 2 are on lines 52 and 50 of the list.
hint: The character 0 is number 48.
why: The character 4 is 48 + 4 = 52 and the character 2 is 48 + 2 = 50. It is two characters, so two bytes.
```

This is why a program that reads `42` from a file or a keyboard can't add 1 to it straight away. It has received two characters, and has to work out the number they spell.

```drill
letterbits
```

## Now in code

```task
read_number
```

**What to keep:** a file never holds letters. It holds numbers that stand for positions in a list. The digits you type are characters on that list as well, 48 to 57.
