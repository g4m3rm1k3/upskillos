---
title: "How a Language Model Writes: Tokens, Prediction and Fluent Mistakes"
runtime: python
---

Ask an AI assistant for a function and it writes one, fluently, often correctly, sometimes calling a library function that doesn't exist, with the same confidence either way. Module 1.7 met this as a sourcing problem: an assistant's answer is a lead, not a primary source. This module explains *why*, from the mechanics. A language model does one thing, over and over: given the text so far, it produces the chances of each possible next piece of text, picks one, adds it, and repeats. Everything else follows from that loop: what it can see, what it knows, why its output varies, and why it can be fluently wrong. Real models are enormous, but the loop is small enough to build. This lesson builds a toy one in Kit, trained on a single text every Python has, and uses it to see each part of the loop for real.

**By the end you can:**

- Explain what a token is, how a tokenizer is learned (byte-pair encoding), and what it does to text and code.
- Describe next-token prediction and sampling, and what temperature changes.
- Explain the context window, and what attention does, at a high level.
- Tell training from inference, say what a knowledge cutoff is, and explain why a model produces fluent text that is false.

**You need:** 01-01-01 (bytes and UTF-8), 01-01-02 (determinism), 01-09-03 (seeds). Commands run inside `kit`. The files go in a new folder, `kit/lm`.

## A text every Python has

A model needs text to learn from. Python ships one: `import this` prints "The Zen of Python", nineteen lines of design advice that have been the same in every Python 3. Try it:

```
.venv/bin/python -c "import this"
```

(On Windows, `.venv/Scripts/python`.) It prints the Zen, starting `The Zen of Python, by Tim Peters` and `Beautiful is better than ugly.` The text is short (856 characters), so everything the toy model does can be checked by eye. That's why it's here. Real models learn from a large fraction of the text that has ever been published.

## Pieces, not letters and not words {#why-pieces}

A model doesn't read letters or words. It reads **tokens**: pieces of text from a fixed list, its **vocabulary**, each replaced by a number. Why pieces? Look at what the two obvious choices cost:

```trace python Letters or words?
text = "to be or not to be that is the question"
later = "to be brave"

letters = list(text)
words = text.split()
print("letters:", len(letters), "steps,", len(set(letters)), "kinds")
print("words:  ", len(words), "steps,", len(set(words)), "kinds")

for word in later.split():
    if word not in set(words):
        print("no number for the word:", word)
for letter in later:
    if letter not in set(letters):
        print("no number for the letter:", letter)
> Which of the two makes the model do more steps for the same text?
> However many words you put on the list, what will somebody type tomorrow?
```

With letters, nothing is ever missing for long, since there are few of them, but every text is a long row of steps. With words, texts are short, but the list is never finished: names, typing mistakes, `take_flag`. Pieces are the way out. Common words get a piece of their own, and anything else is spelled with smaller ones.

One detail makes sure that *nothing* is ever missing: start with the 256 possible bytes. Every text in every language is a row of bytes (01-01-01), so the worst that can happen to a strange word is that it's spelled out byte by byte.

```predict
question: The toy tokenizer you're about to build starts with 256 bytes and adds 60 pieces. How many different tokens can it produce?
answer: 316
explain: 256 + 60. Each piece that's learned adds one number to the list and takes none away. Real vocabularies are built the same way, with tens of thousands of pieces or more.
```

## Merge the commonest pair {#merge-the-commonest-pair}

Which pieces should be on the list? The ones that save the most. The common method is **byte-pair encoding** (BPE), brought to language models by Sennrich, Haddow and Birch's paper "Neural Machine Translation of Rare Words with Subword Units" (2015, revised 2016), whose abstract describes "a segmentation based on the byte pair encoding compression algorithm". Find the pair of neighbours that occurs most often, make it one piece, and do it again:

```trace python Three merges by hand
tokens = list("aaabdaaabac")
print(len(tokens), tokens)

for round_number in range(3):
    counts = {}
    for i in range(len(tokens) - 1):
        pair = (tokens[i], tokens[i + 1])
        counts[pair] = counts.get(pair, 0) + 1
    best = min(counts, key=lambda pair: (-counts[pair], pair))
    joined = []
    i = 0
    while i < len(tokens):
        if tuple(tokens[i:i + 2]) == best:
            joined.append(tokens[i] + tokens[i + 1])
            i += 2
        else:
            joined.append(tokens[i])
            i += 1
    tokens = joined
    print(len(tokens), tokens, "merged", best, "seen", counts[best])
> In the third round a pair of pieces that were made earlier is merged. How long can a piece get?
> In the first round `aa` was seen 4 times. How many tokens did it save, and why not 4?
```

**Why the commonest pair?** Because of what one merge buys. It costs one place on the list, always. It takes away one token each time the pair is replaced. So the pair that's replaced most often shortens the text most for the same price.

**Why does it say "on a tie, the one that sorts first"?** Without a rule, two runs could choose differently, and then the same text would get different numbers. A model is trained on the numbers. If they moved, everything it learned would be about something else.

```predict
question: The text is "aaaa". The pair (a, a) is found 3 times. After merging it, how many tokens are left?
answer: 2
explain: The three pairs share letters: 1-2, 2-3 and 3-4. Once 1 and 2 have been joined, 2 can't be used again, so 3 and 4 make the other pair. The count says how often a pair is seen, which is a good guide to how much it saves, and not quite the same.
```

## The training text, in a file {#the-training-text}

Now build it, on a real text. Create the folder `lm` inside `kit`, and in it `lm/tokens.py`. It starts by getting hold of the Zen:

```python file=kit/lm/tokens.py
import codecs
import contextlib
import io
import itertools

# The Zen of Python: the text "import this" prints, the same in every Python 3.
# Importing the module prints it, so catch that output; the module keeps the
# text in ROT13, a simple letter code, which codecs decodes.
with contextlib.redirect_stdout(io.StringIO()):
    import this
ZEN = codecs.decode(this.s, "rot13")
```

Importing `this` prints the Zen (that's how `import this` works), so the import happens with standard output redirected into nowhere. `itertools` is for later. Save it, and ask for the length (on Windows, `.venv/Scripts/python`):

```
.venv/bin/python -c "import sys; sys.path.insert(0, 'lm'); from tokens import ZEN; print(len(ZEN), len(ZEN.encode('utf-8')))"
```

It prints `856 856`: as many bytes as characters, so every character in it is an ASCII one (01-01-01).

```check
run "cd kit; .venv/Scripts/python -c \"import sys; sys.path.insert(0, 'lm'); from tokens import ZEN; print(len(ZEN), len(ZEN.encode('utf-8')))\"" stdout="856 856" -- lm/tokens.py should have the Zen in ZEN: 856 characters.
```

## Replace a pair {#replace-a-pair}

Next, the part of the trace that walks along the tokens and joins. Two blank lines, then:

```python edit=kit/lm/tokens.py mode=append
# Replace every occurrence of the pair in tokens with the two joined.
def merge(tokens, pair):
    result = []
    i = 0
    while i < len(tokens):
        if i + 1 < len(tokens) and (tokens[i], tokens[i + 1]) == pair:
            result.append(tokens[i] + tokens[i + 1])
            i += 2
        else:
            result.append(tokens[i])
            i += 1
    return result
```

It walks with a number rather than with `for token in tokens`, because the step isn't always the same: 2 after a pair, 1 otherwise. That's also what keeps a letter from being used twice.

```check
run "cd kit; .venv/Scripts/python -c \"import sys; sys.path.insert(0, 'lm'); from tokens import merge; print(merge([b'a', b'a', b'a'], (b'a', b'a')), merge([b'x'], (b'x', b'y')))\"" stdout="[b'aa', b'a'] [b'x']" -- merge joins a pair where it finds one, from the left, and leaves the rest.
```

## Learn the merges {#learn-the-merges}

And the loop that decides which pair to join, each time over. Append it as before:

```python edit=kit/lm/tokens.py mode=append
# Byte-pair encoding: start with every byte as a token, then repeatedly find
# the pair of neighbouring tokens that occurs most often, and make it one
# new token. Returns the merges learned, most frequent first.
def train(text, merges):
    tokens = [bytes([b]) for b in text.encode("utf-8")]
    learned = []
    for _ in range(merges):
        counts = {}
        for pair in itertools.pairwise(tokens):
            counts[pair] = counts.get(pair, 0) + 1
        # The most frequent pair; on a tie, the one that sorts first, so
        # that every run learns the same merges.
        best = min(counts, key=lambda pair: (-counts[pair], pair))
        learned.append(best)
        tokens = merge(tokens, best)
    return learned
```

`itertools.pairwise(tokens)` gives each token with its neighbour. `counts` is a tally, as in 01-01-04. `min` with `(-counts[pair], pair)` picks the largest count, and on a tie the pair that sorts first: a tuple is compared by its first part, and by its second only when the first parts are equal (01-04-05).

```check
run "cd kit; .venv/Scripts/python -c \"import sys; sys.path.insert(0, 'lm'); from tokens import ZEN, train; print(train(ZEN, 2))\"" stdout="[(b' ', b't'), (b's', b' ')]" -- train should learn " t" first and "s " second: both occur 21 times, and the space sorts first.
```

## Tokens

Two things are missing. A new text has to be split with what was learned, and the program needs something to do when it's run. Replace `lm/tokens.py` with the whole of it:

```python file=kit/lm/tokens.py
import codecs
import contextlib
import io
import itertools
import sys

# The Zen of Python: the text "import this" prints, the same in every Python 3.
# Importing the module prints it, so catch that output; the module keeps the
# text in ROT13, a simple letter code, which codecs decodes.
with contextlib.redirect_stdout(io.StringIO()):
    import this
ZEN = codecs.decode(this.s, "rot13")


# Replace every occurrence of the pair in tokens with the two joined.
def merge(tokens, pair):
    result = []
    i = 0
    while i < len(tokens):
        if i + 1 < len(tokens) and (tokens[i], tokens[i + 1]) == pair:
            result.append(tokens[i] + tokens[i + 1])
            i += 2
        else:
            result.append(tokens[i])
            i += 1
    return result


# Byte-pair encoding: start with every byte as a token, then repeatedly find
# the pair of neighbouring tokens that occurs most often, and make it one
# new token. Returns the merges learned, most frequent first.
def train(text, merges):
    tokens = [bytes([b]) for b in text.encode("utf-8")]
    learned = []
    for _ in range(merges):
        counts = {}
        for pair in itertools.pairwise(tokens):
            counts[pair] = counts.get(pair, 0) + 1
        # The most frequent pair; on a tie, the one that sorts first, so
        # that every run learns the same merges.
        best = min(counts, key=lambda pair: (-counts[pair], pair))
        learned.append(best)
        tokens = merge(tokens, best)
    return learned


# Split text into tokens with the learned merges, applied in the order learned.
def encode(text, learned):
    tokens = [bytes([b]) for b in text.encode("utf-8")]
    for pair in learned:
        tokens = merge(tokens, pair)
    return tokens


if __name__ == "__main__":
    learned = train(ZEN, 60)
    print("first merges:", [(a + b).decode() for a, b in learned[:8]])
    for text in sys.argv[1:]:
        tokens = encode(text, learned)
        print(len(tokens), "tokens:", [t.decode("utf-8", "replace") for t in tokens])
```

`encode` applies the merges *in the order they were learned*, and that matters. The fifth piece, `' th'`, is made of the first, `' t'`, and an `h`. Look for it before `' t'` exists, and you'd never find it.

Save it, and tokenize a few things:

```
.venv/bin/python lm/tokens.py "Explicit is better than implicit." strawberry "def main():"
```

```
first merges: [' t', 's ', ' i', '.\n', ' th', 'er', 'e ', 'le']
11 tokens: ['E', 'xp', 'lic', 'it', ' is better tha', 'n', ' i', 'mp', 'lic', 'it', '.']
9 tokens: ['s', 't', 'r', 'a', 'w', 'b', 'er', 'r', 'y']
10 tokens: ['d', 'e', 'f', ' ', 'm', 'a', 'in', '(', ')', ':']
```

Read what 60 merges learned. `' is better tha'` is one token, because the Zen says "is better than" seven times. `strawberry` isn't in the Zen, so it stays almost letter by letter. Python code is mostly unfamiliar text here, so it splits into small pieces. A real tokenizer is learned the same way from vastly more text, including a great deal of code, with tens of thousands of merges or more. So common words and common code are a token or two, and rare words, names, and unusual spellings break into several.

**Break it.** In `train`, take away the minus sign: `(counts[pair], pair)`. Now it picks the *rarest* pair every time. Run it on `strawberry` again, and guess first.

```predict
question: What happens to the 9 tokens of strawberry?
choice: It gets longer: 10, one for every letter
choice: It stays the same
choice: It gets shorter
answer: It gets longer: 10, one for every letter
explain: Sixty places on the list have gone to pairs that occur once, such as a line break followed by a C. None of them helps anywhere else. The whole Zen takes 796 tokens with these merges and 454 with the right ones. Both programs run without any complaint, and both give a list of 60 merges.
```

Put the minus sign back.

That has consequences you'll meet. A model sees `strawberry` as a few tokens, not as letters, which is why questions like "how many r's?" can trip it: it never saw the letters one by one. Limits and prices are counted in tokens, not characters or words. And text unlike its training data (rare languages, unusual identifiers, long numbers) takes more tokens to say the same thing.

```check
run "cd kit; .venv/Scripts/python lm/tokens.py strawberry" stdout="9 tokens: ['s', 't', 'r', 'a', 'w', 'b', 'er', 'r', 'y']" -- lm/tokens.py should learn 60 merges from the Zen and split strawberry into 9 tokens.
run "cd kit; .venv/Scripts/python lm/tokens.py \"Explicit is better than implicit.\"" stdout="' is better tha'" -- A phrase the Zen repeats becomes one token.
```

## Training is counting {#training-is-counting}

Now the loop itself. To keep the output readable, this toy predicts whole words, not tokens; the idea is the same. **Training** is learning, from text, what tends to come next. Here it's just counting which word follows which. Create `lm/predict.py`:

```python file=kit/lm/predict.py
import itertools

from tokens import ZEN

# The words of the Zen, in order: the training text.
WORDS = ZEN.split()


# Training: count, for each word, which words follow it, and how often.
def train(words):
    follows = {}
    for word, after in itertools.pairwise(words):
        counts = follows.setdefault(word, {})
        counts[after] = counts.get(after, 0) + 1
    return follows
```

Save it, and look at what training learned about one word:

```
.venv/bin/python -c "import sys; sys.path.insert(0, 'lm'); from predict import train, WORDS; print(train(WORDS)['is'])"
```

```
{'better': 7, 'often': 1, 'hard': 1, 'easy': 1}
```

After "is", the Zen has "better" seven times, and "often", "hard" and "easy" once each. Those counts are the whole model. A real model's are billions of numbers (its **parameters**) in a neural network that computes the chances from the entire text so far, not just the last word. They're set by training on enormous amounts of text, then fixed. The loop that uses them is this one.

```check
run "cd kit; .venv/Scripts/python -c \"import sys; sys.path.insert(0, 'lm'); from predict import train, WORDS; print(train(WORDS)['is'])\"" stdout="{'better': 7, 'often': 1, 'hard': 1, 'easy': 1}" -- train should count what follows each word of the Zen.
```

## Why the counts are the right answer {#why-the-counts-are-right}

"Better" followed "is" 7 times in 10, so the model says 0.7. That feels right, but why is it *best*? And what does a big network do, which has no table to count in?

It needs a way to say how wrong a guess is. Take the chance the model gave to the word that really came, and call the **surprise** the number of times you'd have to halve 1 to get there: a chance of 1 is no surprise at all, 1/2 is 1, 1/4 is 2, 1/8 is 3. Now try some answers for "better", and see how surprised the model is on average by those ten places in the text:

```trace python Which chance surprises least?
import math

def surprise(chance):
    return -math.log2(chance)

best = None
for tenths in (5, 6, 7, 8, 9):
    better = tenths / 10
    other = 1 - better
    average = (7 * surprise(better) + 3 * surprise(other)) / 10
    print(better, "average surprise", round(average, 3))
    if best is None or average < best[0]:
        best = (average, better)
print("least at", best[1])
> Say 0.9, and seven times you're pleased. What do the other three cost?
> Change the 7 and the 3 to 5 and 5. Where is the lowest place now?
```

The lowest average is exactly at the proportion in the text. Say more, and the three other times cost too much. Say less, and you pay a little seven times.

That gives a second way to get there, without a table: start with any numbers at all, change each of them a little in the direction that lowers the average surprise, and do it again, billions of times. That is how a real model is trained. It can use the whole text before the word, where a table would need a row for every text there could ever be. But look at what is being rewarded: *not being surprised by the training text*. Nowhere does it say "true".

```predict
question: A model gives a chance of 0 to a word, and then that word comes. How large is the surprise?
choice: 0
choice: Without limit
answer: Without limit
explain: You can go on halving 1 for ever and never reach 0. So "impossible" is a claim that training punishes without mercy, and a real model never gives anything a chance of exactly 0. Every token can always come, however silly. It's only unlikely.
```

## Predicting the next word

**Inference** is using what was learned to produce new text, without learning any more: look up the last word, choose what follows it, add it, and repeat. Replace `lm/predict.py`:

```python file=kit/lm/predict.py
import itertools
import random
import sys

from tokens import ZEN

# The words of the Zen, in order: the training text.
WORDS = ZEN.split()


# Training: count, for each word, which words follow it, and how often.
def train(words):
    follows = {}
    for word, after in itertools.pairwise(words):
        counts = follows.setdefault(word, {})
        counts[after] = counts.get(after, 0) + 1
    return follows


# The chances of each next word after word, at a temperature: 1 keeps the
# counts' proportions; below 1 sharpens them toward the most common word;
# above 1 flattens them toward all being equal.
def chances(follows, word, temperature):
    counts = follows[word]
    weights = {after: count ** (1 / temperature) for after, count in counts.items()}
    total = sum(weights.values())
    return {after: weight / total for after, weight in weights.items()}


# Inference: start from a word and keep choosing a next word. Temperature 0
# means always the most likely word (ties: the first alphabetically).
def generate(follows, start, length, temperature, rng):
    words = [start]
    while len(words) < length and words[-1] in follows:
        if temperature == 0:
            counts = follows[words[-1]]
            words.append(min(counts, key=lambda after: (-counts[after], after)))
        else:
            options = chances(follows, words[-1], temperature)
            words.append(rng.choices(list(options), weights=list(options.values()))[0])
    return " ".join(words)


if __name__ == "__main__":
    follows = train(WORDS)
    temperature = float(sys.argv[1]) if len(sys.argv) > 1 else 1.0
    seed = int(sys.argv[2]) if len(sys.argv) > 2 else 1
    rng = random.Random(seed)
    print(generate(follows, "Beautiful", 14, temperature, rng))
```

Two functions are new. `chances` turns counts into chances, and has a setting, the temperature, that the next steps explain. `generate` is the loop. Save it, and run it at temperature 0, which always picks the most likely next word:

```
.venv/bin/python lm/predict.py 0
```

```
Beautiful is better than *right* now. If the implementation is better than *right* now.
```

Run it twice: the same text, every time. Picking the most likely word is deterministic (01-01-02), and it loops. After "is" the answer is always "better", so the same path comes round again. Repetition at low temperature is a real failure of real models too.

It's more than bad luck here. The next word depends only on the last one. The Zen has 96 different words, so within 97 words one of them must come round again, and from there everything after it is the same as last time.

```predict
question: Somebody gives the toy model the last two words to look at, at temperature 0. Can it still get caught in a loop?
choice: No: with two words it knows where it is
choice: Yes, but the loop can be longer
answer: Yes, but the loop can be longer
explain: There are more pairs of words than words, but still a limited number, so in the end a pair must come back. A program whose next step depends only on a limited state must repeat (01-01-02). What breaks the circle is chance, or a state that includes everything written so far.
```

```check
run "cd kit; .venv/Scripts/python lm/predict.py 0" stdout="Beautiful is better than *right* now. If the implementation is better than *right* now." -- At temperature 0, the model always picks the most likely word.
```

## The likeliest word isn't the likeliest sentence {#likeliest-word-likeliest-sentence}

Temperature 0 always takes the best next word. You'd think that gives the best sentence. It doesn't have to. The chance of a whole sentence is the chances of its steps **multiplied**: if 6 in 10 texts begin with "the", and 35 in 100 of *those* go on with "cat", then 0.6 × 0.35 of all of them begin "the cat".

```trace python One word at a time, or the whole way?
first = {"the": 0.6, "a": 0.4}
then = {
    "the": {"cat": 0.35, "dog": 0.33, "cow": 0.32},
    "a": {"bird": 0.9, "fish": 0.1},
}

word = max(first, key=first.get)
after = max(then[word], key=then[word].get)
print("word by word:", word, after, round(first[word] * then[word][after], 3))

best = ("", 0)
for word in first:
    for after in then[word]:
        chance = first[word] * then[word][after]
        print("  ", word, after, round(chance, 3))
        if chance > best[1]:
            best = (word + " " + after, chance)
print("whole way:   ", best[0], round(best[1], 3))
> Where did the word-by-word way go wrong, and could it have known?
> There are 5 sentences of two words here. With 50,000 tokens to choose from each time, how many are there of ten?
```

"The" was the better first step, and led to a place where nothing is likely. Trying every sentence would show that, and there are far too many of them. So a model commits to each token as it writes it, and can't go back. That's worth remembering when an answer starts badly: everything after a wrong first step is a continuation of the wrong first step. Starting again is often better than asking for a repair.

```predict
question: A model is 99% sure of each token, and an answer is 100 tokens long. What is the chance, in percent, of exactly that answer? Give a whole number.
answer: 37
explain: 0.99 multiplied by itself 100 times is 0.366. Even when every step is nearly certain, a long text is one of many it might have written. (01-09-03 had the same sum for a test that fails now and then.)
```

## Sampling and temperature

Instead of always taking the most likely word, a model can **sample**: choose at random, in proportion to the chances. The **temperature** reshapes the chances first. `chances` raises each count to the power 1 / temperature and scales the results to add up to 1:

```
.venv/bin/python -c "import sys; sys.path.insert(0, 'lm'); from predict import chances, train, WORDS; f = train(WORDS); [print(t, {k: round(v, 2) for k, v in chances(f, 'is', t).items()}) for t in (0.5, 1, 2)]"
```

```
0.5 {'better': 0.94, 'often': 0.02, 'hard': 0.02, 'easy': 0.02}
1 {'better': 0.7, 'often': 0.1, 'hard': 0.1, 'easy': 0.1}
2 {'better': 0.47, 'often': 0.18, 'hard': 0.18, 'easy': 0.18}
```

At 1, the chances are the counts' proportions (7 of 10). Lower sharpens them toward the favourite, and higher flattens them toward all equal: more variety, and more unlikely choices. Sampling uses a random number generator, and with a fixed **seed** (01-09-03) the same choices come out every run:

```
.venv/bin/python lm/predict.py 1 1
.venv/bin/python lm/predict.py 1 2
```

```
Beautiful is hard to guess. There should be a bad idea. Namespaces are one
Beautiful is easy to break the implementation is better than nested. Sparse is better
```

Run either line again and you get the same text. Change the seed and you get a different text. The assistants you use sample, usually at a temperature above 0, and usually without a fixed seed you can set. That's why the same question can get different answers on two tries. It's **non-determinism by design**, and the reason one answer is a sample, not a measurement.

```predict
question: At temperature 2, what happens to the chance of the word that came first at temperature 0?
choice: It goes up
choice: It goes down, and the rare words become likelier
choice: It stays the same
answer: It goes down, and the rare words become likelier
explain: A temperature above 1 flattens the chances: 'better' falls from 0.7 to 0.47 and each rare word rises from 0.1 to 0.18. High temperature trades reliability for variety; that's why code is usually generated at low temperature.
```

```check
run "cd kit; .venv/Scripts/python lm/predict.py 1 1" stdout="Beautiful is hard to guess. There should be a bad idea. Namespaces are one" -- With seed 1, sampling at temperature 1 gives the same text every run.
run "cd kit; .venv/Scripts/python -c \"import subprocess, sys; run = lambda seed: subprocess.run([sys.executable, 'lm/predict.py', '1', seed], capture_output=True, text=True).stdout; print(run('1') == run('1'), run('1') == run('2'))\"" stdout="True False" -- The same seed gives the same text; a different seed, a different one.
```

## Why a power? {#why-a-power}

`chances` raises each count to the power 1 / temperature. Why that, and not, say, a multiplication? Try it. Multiply all the counts by 3, and after scaling to a sum of 1 nothing has changed: 21 to 3 is still 7 to 1. To make a favourite stronger you must change the *odds*, and a power does:

```trace python What a power does to seven to one
for temperature in (0.25, 0.5, 1, 2, 10):
    power = 1 / temperature
    better = 7 ** power
    rare = 1 ** power
    share = better / (better + 3 * rare)
    print("temperature", temperature, "| odds", round(better, 2), "to 1 | better gets", round(share, 3))
> Which temperature leaves everything as it was counted?
> Try 0.05, and 1000. Which two ways of choosing does the setting run between?
```

As the temperature falls towards 0, the odds grow beyond any limit, and the favourite always wins. As it rises, the odds go to 1 to 1, and every word is as likely as any other. At exactly 0 you'd have to divide by 0, which is why `generate` treats it on its own.

```predict
question: Two words have odds of 7 to 1. At temperature 0.5, what are the odds? Give the number before "to 1".
answer: 49
explain: 1 / 0.5 is 2, and 7 to the power 2 is 49. At 0.25 the power is 4, and they're 2401 to 1.
```

(If you read about real models you'll find "divide the scores by the temperature, then exponentiate". It's the same rule. The scores a network gives are the logarithms of such weights, and dividing a logarithm by T is the same as raising to the power 1 / T.)

## Choosing by chance {#choosing-by-chance}

How do you *do* something with a chance of 0.7? Lay the chances end to end on a strip from 0 to 1, take a random number between 0 and 1, and see where on the strip it lands:

```trace python Where does the number land?
import random

strip = {"better": 0.7, "often": 0.1, "hard": 0.1, "easy": 0.1}
rng = random.Random(4)
for _ in range(6):
    spot = rng.random()
    end = 0
    for word, chance in strip.items():
        end += chance
        if spot < end:
            print(round(spot, 3), "lands in", word)
            break
> Which numbers give "hard"?
> Change the seed from 4 to 5. Then change it back. What do you get?
```

A word with a longer piece of strip is hit more often, in exact proportion. And "random" here is a calculation: from the seed, `random` works out a row of numbers that *look* like chance (01-09-03). The same seed gives the same row, so the same words.

## What the model can see

The toy model sees exactly one word, the last one. Everything before it is invisible, which is why its sentences drift: each word fits the one before, and the whole doesn't fit together. A real model sees much more: its **context window**, a limit on how many tokens it can take in at once, counting both what you give it and what it writes. Today's windows hold many thousands of tokens, enough for long documents and many source files. But a window is still a limit. Text that doesn't fit isn't seen at all, and a conversation that grows past it loses its beginning.

Inside the window, a real model doesn't weigh everything equally. **Attention**, the mechanism at the heart of the Transformer (Vaswani and others, "Attention Is All You Need", 2017), lets each position draw on every earlier position, with learned weights that say how relevant each one is to predicting what comes next. That's how a model connects a variable's use to its definition fifty lines up. It's also why what's *in* the context matters so much. The model's next tokens are a continuation of exactly that text. An example right next to where it's writing (an existing function in the same file, a test beside the code) pulls the continuation toward its style and its mistakes, often more than a rule stated somewhere else in a document. If you want code written a certain way, the strongest signal you can give is nearby code that already does it.

```predict
question: The README says "indent with tabs". Your tool sent the model the file you're editing, which is indented with spaces, and not the README. What will the new code have?
choice: Tabs, because that's the rule
choice: Spaces
answer: Spaces
explain: The rule isn't in the text it's continuing, so for the model it doesn't exist. The file is, and every line of it is an example. Even with the README sent along, the lines right beside the work pull hard.
```

## Attention, in numbers {#attention-in-numbers}

"Draws on every earlier position, with weights" can be worked out by hand. Each position carries a few numbers that say what it has to offer. The place that's being written has a few that say what it's looking for. Multiply them in pairs and add up: the sum is large where the two agree. Then turn the sums into shares, as with the counts.

Here the model is in the middle of `if count > limit:` and could use the value of `limit`. Two numbers are enough: "I define something" and "I'm about `limit`":

```trace python Who has what I'm looking for?
import math

wanted = (2, 1)     # above all a definition, and about limit
offers = {
    "limit = 5": (1, 2),
    "name = 'a'": (1, 0),
    "print(limit)": (0, 2),
}

scores = {}
for line, offer in offers.items():
    scores[line] = wanted[0] * offer[0] + wanted[1] * offer[1]
print(scores)

total = sum(math.exp(score) for score in scores.values())
for line, score in scores.items():
    print(line, "gets", round(math.exp(score) / total, 2), "of the attention")
> Two lines score the same, for different reasons. Which reasons?
> Add fifty more lines with an offer of `(0, 1)`. What happens to the share of `limit = 5`?
```

Nobody writes those numbers. A real model has thousands for each token, set by training like everything else. And no line gets a share of zero. Fill the context with things that have nothing to do with the question, and each of them takes a crumb. It's one reason why more context isn't always better.

It also explains why a window has a limit at all. Every token looks at every token before it, so the work grows with the number of *pairs*.

```predict
question: You make a context twice as long. About how many times as many pairs of tokens are there to compare?
answer: 4
explain: 1000 tokens have about half a million pairs, and 2000 have about two million: each of twice as many tokens looks back at twice as many. (Real systems keep earlier results and take short cuts, but this is the hill they're climbing.)
```

## Training, inference, and what a model knows

The toy model was trained once, when `train` counted. Using it never changes the counts. A real model is the same: trained once, at great cost, then used many times (inference) with its parameters fixed. Two things follow.

- **A knowledge cutoff.** Everything a model knows comes from its training data, which was collected up to some date. Libraries released, functions renamed, and events that happened after it are unknown to it, unless they're put into its context (01-11-03, retrieval). It may not know where its knowledge ends, and will happily describe an old version of an API as current (01-07-01's version matching applies to models too).
- **No learning from you.** Correcting a model in a conversation changes its *context*, not its parameters. Start a new conversation and the correction is gone (01-11-02).

```predict
question: On Monday you tell a model that a function was renamed, and it uses the new name from then on. On Tuesday you start a new conversation. Which name does it use?
choice: The new one: it was corrected
choice: The old one
answer: The old one
explain: On Monday your correction was part of the text it was continuing. Its parameters, where the old name sits, never changed. (Some products save notes and put them back into the next conversation. That's more context, not learning.)
```

Ask the toy model about a word that isn't in its training text:

```
.venv/bin/python -c "import sys; sys.path.insert(0, 'lm'); from predict import train, WORDS; print(train(WORDS).get('Rust'))"
```

It prints `None`: nothing was ever learned about "Rust". A real model rarely stops so honestly. Given something unfamiliar, it continues with whatever is likeliest, which brings us to the last part.

## Fluent and false

Look again at seed 1's output: "Beautiful is hard to guess. There should be a bad idea." It reads like the Zen. Every pair of neighbouring words in it does occur in the Zen. Check whether the sentence itself does:

```
.venv/bin/python -c "import sys; sys.path.insert(0, 'lm'); from predict import WORDS; print('Beautiful is hard to guess' in ' '.join(WORDS))"
```

It prints `False`. The Zen never says beauty is hard to guess, or that there should be a bad idea. The model wasn't trying to say anything true. It was choosing likely next words, and every choice was locally plausible. That's a **hallucination**, a word that suggests something rare and strange. It's neither: it's the model working exactly as designed, on a question where the likeliest continuation and the true one differ.

For a real model, the same thing happens wherever the training text is thin or misleading: an obscure library, a function that *ought* to exist because similar libraries have it, a version detail, a citation. The output is shaped like a right answer, because the model has seen thousands of right answers shaped like that. Nothing in the loop checks it against the world. That check is your job, and modules 1.7 to 1.10 are how: the primary source, the test that could fail, the experiment.

## Six hundred to one {#six-hundred-to-one}

How likely was that false sentence? You know how to work it out: multiply the steps.

```trace python The chance of a sentence that isn't there
steps = [
    ("Beautiful", "is", 1, 1), ("is", "hard", 1, 10), ("hard", "to", 1, 1),
    ("to", "guess.", 1, 5), ("guess.", "There", 1, 1), ("There", "should", 1, 1),
    ("should", "be", 1, 2), ("be", "a", 1, 3), ("a", "bad", 1, 2), ("bad", "idea.", 1, 1),
]
one_in = 1
for word, after, times, out_of in steps:
    one_in = one_in * out_of // times
    print(word, "->", after, "|", times, "in", out_of, "| so far one in", one_in)
> At which steps did the model have no choice at all?
> The Zen says "Although never is often better than right now". Does a step with 1 in 1 mean that it's true?
```

One in 600: this sentence was *un*likely. So why does the toy so often say something the Zen never said? Because there are so many of them. At every fork there's one way that stays on the original's path, and several that leave it. No false sentence is likely, and *some* false sentence nearly always is.

```predict
question: You ask a model for the year a little-known library was first released. It answers at once, in a full sentence. The training text hardly mentions the library. What do you have?
choice: The likeliest year, so probably the right one
choice: A sentence of the right shape, with a year that needed only to be likelier than the other years
answer: A sentence of the right shape, with a year that needed only to be likelier than the other years
explain: "It was first released in" is easy, since thousands of texts have it. After that a year must come, and some year always wins, even if by a hair. The ease of the sentence tells you nothing about the certainty of the year. Look it up (01-07-01).
```

**What else, and why not.**

| A model as … | What it's good for | Where it fails |
|---|---|---|
| A search engine | Finding the shape of an answer fast | It has no index of truth; it continues text |
| A database of facts | Common, often-repeated knowledge | Rare or recent facts, versions, numbers, citations |
| A pair programmer | Drafting code in the style of the code around it | Inventing APIs; copying the nearby example's mistakes |
| A deterministic tool | (Only at temperature 0, with everything else fixed) | Usually sampled: two runs, two answers |

## Your turn: how much does it copy?

With more context, a model's next word depends on more of the text before it. Does that make it more original, or less? Write `lm/copying.py` to measure it. Train two versions of the toy model, one that predicts from the last **one** word and one from the last **two**. Generate 200 texts of 8 words from each (seeds 0 to 199, temperature 1, starting from the Zen's first word or two). Print, for each, the percentage of texts that appear word for word in the Zen, as:

```
1 word(s) of context: N % copied from the Zen
2 word(s) of context: N % copied from the Zen
```

```predict
question: Commit yourself first. Which of the two will copy more?
choice: The one that sees one word
choice: The one that sees two
answer: The one that sees two
explain: The more of the text a step depends on, the fewer places in the Zen fit it, and the fewer ways there are to go on. How much more is what you're about to measure.
```

Then explain the result in a sentence or two: what does it say about a model trained on little text?

```hints
nudge: A model with two words of context has to count what follows each pair of words. Use a tuple of the last two words as the dictionary key.
concept: Generalise train to take a context length: for each position i, the key is tuple(words[i:i + context]) and the value counts words[i + context]. Generate from the first context words of the Zen. A text "appears word for word" if it's a substring of " ".join(WORDS).
shape: train(words, context) -> follows; generate(follows, context, length, rng) keeps choosing rng.choices(list(counts), weights=list(counts.values()))[0] while tuple(words[-context:]) is a key; copied(context) generates 200 texts with random.Random(seed) for seed in range(200) and returns the fraction found in the text.
answer: lm/copying.py:
~~~python
import itertools
import random

from predict import WORDS

TEXT = " ".join(WORDS)


# Count what follows each run of `context` words in the training text.
def train(words, context):
    follows = {}
    for i in range(len(words) - context):
        key = tuple(words[i : i + context])
        counts = follows.setdefault(key, {})
        counts[words[i + context]] = counts.get(words[i + context], 0) + 1
    return follows


# Generate up to `length` words from the first `context` words of the text,
# choosing each next word in proportion to how often it followed.
def generate(follows, context, length, rng):
    words = list(WORDS[:context])
    while len(words) < length and tuple(words[-context:]) in follows:
        counts = follows[tuple(words[-context:])]
        words.append(rng.choices(list(counts), weights=list(counts.values()))[0])
    return " ".join(words)


# How often a model's 8-word texts appear word for word in the training text.
def copied(context):
    follows = train(WORDS, context)
    texts = [generate(follows, context, 8, random.Random(seed)) for seed in range(200)]
    return sum(text in TEXT for text in texts) / len(texts)


if __name__ == "__main__":
    for context in (1, 2):
        print(context, "word(s) of context:", round(100 * copied(context)), "% copied from the Zen")
    print("pairs of words in the Zen:", len(set(itertools.pairwise(WORDS))))
~~~
It prints 32% for one word of context and 100% for two, then "pairs of words in the Zen: 126". With two words of context, every pair of words in so short a text is followed by only one word, so the model can only recite the Zen. With one word it can wander, and two-thirds of its texts are new (and, like "Beautiful is hard to guess", mostly false). A model that's large next to its training text memorises it. Real models are trained on so much text that they mostly generalise, and they still sometimes reproduce passages, especially ones that appear many times.
```

```check
run "cd kit; .venv/Scripts/python lm/copying.py" stdout="1 word(s) of context: 32 % copied from the Zen" -- With one word of context, about a third of the texts are copied.
run "cd kit; .venv/Scripts/python lm/copying.py" stdout="2 word(s) of context: 100 % copied from the Zen" -- With two words of context, the model only recites the Zen.
run "cd kit; .venv/Scripts/ruff check lm" stdout="All checks passed!" -- The lm files should pass Ruff.
run "cd kit; .venv/Scripts/python -c \"import subprocess; git = lambda *a: subprocess.run(['git', *a], capture_output=True, text=True); r = git('status', '--porcelain'); print('clean' if r.returncode == 0 and not r.stdout.strip() else r.stdout, git('cat-file', '-e', 'HEAD:lm/copying.py').returncode == 0)\"" stdout="clean True" -- Commit the lm folder.
```

**What these checks establish, and what they don't.** They check that your tokenizer, predictor and copying measurement give the outputs worked out here: the merges, the token splits, the deterministic and seeded texts, the copying rates. They can't check that the toy's lessons carry over to real models, and some don't. A real model computes its chances with a neural network over the whole context, not from counts after one word. Its tokenizer has vastly more merges, and it was trained on far more text. What carries over is the loop, which is the same: chances for the next token, a sample, repeat. So are the consequences this lesson drew from it: tokens rather than letters, sampling and seeds, a limited window, knowledge fixed at training, and fluency that is not truth. Treat any specific number you read about a real model (its window, its cutoff, its price) as a claim to check against the provider's own documentation, at the version you use.

## What you can do now

- A model reads **tokens**, pieces of text from a vocabulary learned by **byte-pair encoding**: common text is few tokens, rare text many.
- Merging the commonest pair shortens the text most for one more place on the list. Starting from bytes means no text is ever impossible to write down.
- Training lowers the average **surprise**, and the proportions in the text are where it's lowest. It rewards being unsurprised, not being right.
- It writes by **next-token prediction**: chances for each next token, one chosen, appended, repeated. **Temperature** sharpens or flattens the chances; **sampling** makes output vary unless the seed is fixed.
- It sees only its **context window**, and within it, **attention** weighs what's relevant. Nearby examples steer the continuation strongly.
- **Training** fixes what it knows; **inference** uses it. Knowledge ends at a **cutoff**, and corrections live only in the context.
- **Hallucination** is fluent continuation where the likely and the true differ. Nothing in the loop checks truth, so you do.

```predict
question: An assistant suggests calling requests.get_json(url), which looks right but doesn't exist in the requests library. Using this lesson, explain how a model produces a call like that, and how you'd catch it.
explain: The model continues with likely tokens: get_ and json both appear constantly near requests, and many libraries have a function shaped like get_json, so the name is a plausible continuation even though requests spells it requests.get(url).json(). Nothing in the loop checks the library. Catch it the way modules 1.7 to 1.9 taught: look the function up in the library's reference for your installed version (01-07-01), or run it: a test or a one-line experiment raises AttributeError at once.
```

**Next:** 01-11-02 is about where models fail when you instruct them: why instructions are followed imperfectly, what happens over long contexts, the difference between system and user prompts, prompt injection, and why a model remembers nothing between conversations unless it's given its memory.
