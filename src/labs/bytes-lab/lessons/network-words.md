---
title: IP, TCP, UDP, HTTP: which does what?
makes: The question a browser asks, a reader for the answer, and the time it takes
minutes: 35
need: A packet has a header and data. Eight bits are a byte. "\r\n" are the bytes 13 and 10, a line end.
---

You open a page with a picture of a cat. Your browser has a question of one line: *give me /cat.jpg*. To get there it needs an answer to four different questions, and each one has its own set of rules, a **protocol**.

Think of envelopes. The question goes into an envelope. This goes, closed, into a bigger one. Each envelope is opened by the one it's meant for, and nobody looks into the others.

```figure
name: Envelopes
caption: Click on each envelope. The innermost is what you want, the outermost only gets as far as your router.
```

A technical word for this is **layers**. Each one uses the one below and doesn't care how it works. That's why your browser needs no change when you go from a cable to Wi-Fi.

```ask
id: who-reorders
question: Two packets overtake each other on the way. Who puts them in order?
right: TCP on the receiving computer, because it numbers the bytes
wrong: IP, because it knows the way => IP looks after one packet at a time. It doesn't know that two belong together.
wrong: The browser, because it needs the picture => It gets a stream in the right order and never notices.
hint: Which envelope has numbers for the bytes?
why: You built this yourself in the lesson on packets. TCP does that for every program, so that none has to do it itself.
```

```ask
id: when-udp
question: In a video call a packet with 20 milliseconds of sound is lost. Why do such programs often use UDP, which doesn't ask again?
right: The sound would come too late. A tiny gap is better than waiting
wrong: Because UDP loses fewer packets => It loses just as many. It only does nothing about it.
wrong: Because sound doesn't fit into TCP => Any bytes do.
hint: What would the others hear while the packet is sent again?
why: TCP would hold back everything that came later until the lost piece is there. For a file that is right, and for live sound it isn't.
```

## HTTP is text you can read

This is a whole question, exactly as it goes out. Each line ends with `\r\n`, and an **empty line** says that the header is over.

```
GET /cat.jpg HTTP/1.1
Host: example.com

```

And the answer:

```
HTTP/1.1 200 OK
Content-Type: image/jpeg
Content-Length: 48213

(48,213 bytes of a JPEG)
```

You know every part of it. `Content-Length` is the length in front, from the last lesson. `Content-Type` says by which rule to read the bytes. And 200 means "here it is", where 404 means "there's no such thing here".

```ask
id: body-type
question: The answer has the right bytes of a picture, but says Content-Type: text/plain. What will you probably see?
right: Strange characters, because the browser reads the bytes as text
wrong: The picture, because the bytes are right => The bytes don't say what they are. The label does.
wrong: Nothing, because the length is wrong => The length is still right.
hint: What does a byte mean before somebody names a rule?
why: It is the question of this whole lab: bytes mean nothing until a rule is named. (Some browsers look at the first bytes, find the mark of a JPEG file and guess. That's the mystery file from the lesson on files.)
```

**HTTPS**, with an S, is the same HTTP inside one more envelope, one that is scrambled. The next part is about that.

## How long does it take?

Two numbers, and people mix them up all the time.

- **Bandwidth** is how many bits a second go through the line. It is given in mega**bits**, and files are measured in mega**bytes**. So **divide by 8**: a line with 100 megabits a second moves 12.5 megabytes a second.
- **Latency** is the delay: how long a single bit is under way, however fast the line is.

```figure
name: Trip
caption: Find a thing for which a faster line helps a lot, and one for which it doesn't help at all.
```

```ask
id: forty-megabits
question: Your line has 40 megabits a second. How many seconds does a file of 100 megabytes take, without the delay?
answer: 20
hint: How many megabytes a second is that?
why: 40 ÷ 8 = 5 megabytes a second, and 100 ÷ 5 = 20 seconds.
```

```drill
transfer
```

## Now in code

A web page isn't allowed to open a raw connection, so nothing is sent here. But what your `request` makes are exactly the bytes that a server understands.

```task
web
```

At home you can really send them, with Python's `socket`:

```python
import socket

with socket.create_connection(("example.com", 80)) as line:
    line.sendall(request("example.com", "/"))
    data = b""
    while piece := line.recv(4096):      # a stream: pieces, until the end
        data = data + piece
print(read_answer(data)[0])              # 200
```

**What to keep:** each layer answers one question. IP finds the computer. TCP finds the program and gives it a stream in order. HTTP says what you want. Bandwidth is counted in bits, and small things mostly wait for the latency.
