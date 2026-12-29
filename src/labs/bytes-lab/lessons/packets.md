---
title: How does a file cross a network?
makes: Packets that survive a network which mixes, loses and damages them
minutes: 35
need: A header is a few bytes in front of the data that say what follows. A number from 0 to 65,535 fits in two bytes.
---

You send a photo to a friend. On the way it passes through your router, your provider and perhaps ten more machines, together with the data of a million other people. If the photo went as one long piece, everybody else would have to wait until it's through. And if one bit broke near the end, you'd have to send all of it again.

So it is cut into small pieces, **packets** of about 1,400 bytes. They travel on their own. Each machine on the way sends each packet on as soon as it can.

That helps, and it brings new trouble. A network may

- **lose** a packet, because a machine had too much to do and threw it away,
- **mix up** the order, because one packet took another way,
- **damage** one,
- bring one **twice**.

Try all four, first without reading on. What does the receiver need so that it can repair the message?

```figure
name: Network
caption: Turn on one kind of trouble after the other, then several. Watch which field of the header lets the receiver notice.
```

Each kind of trouble has a field in the header that answers it:

| Field | The question it answers |
|---|---|
| number | Where does this piece belong? And: did I get this one already? |
| of | How many must there be? Without it, nobody would notice that the **last** one is missing. |
| length | How many bytes are data? The last packet is mostly shorter. |
| check | Is it still what was sent? It is the sum of the data bytes, `% 256` to fit in one byte. |

```ask
id: last-one-lost
question: The header has a number but no "of". Packets 0, 1 and 2 arrive, and 3, the last one, is lost. What does the receiver think?
right: That the message is complete
wrong: That packet 3 is missing => It knows only the numbers it has seen. Nothing says that there was a 3.
wrong: That the order is wrong => 0, 1, 2 is in perfect order.
hint: What would make it look for a number 3?
why: A gap in the middle can be seen, but the end can't. Something has to say where the end is: a count, a total length, or a last packet with a mark.
```

```ask
id: header-bytes
question: A message of 5,000 bytes goes in packets with 1,000 bytes of data each, and every header has 6 bytes. How many bytes travel in all?
answer: 5030
hint: How many packets, and how many headers?
why: 5 packets, so 5 × 6 = 30 bytes of headers, and 5,000 + 30 = 5,030.
```

```drill
packetcount
```

A damaged packet is simply **thrown away**. From then on it is a lost one, and one plan is enough for both: the receiver asks for the missing numbers again.

```ask
id: packet-twice
question: Packet 2 arrives twice, both in good order. What should the receiver do?
right: Keep one. Both have the number 2, so they hold the same piece
wrong: Join both, since both are fine => Then a piece of the message is in it twice.
wrong: Throw both away and ask again => Nothing is wrong with them.
hint: What does the number say?
why: The number says which piece it is. If you put pieces into a dictionary under their numbers, a second one just takes the place of the first.
```

## Now in code

You write both ends. The lab's network in the middle mixes the packets and damages one.

```task
packets
```

**What to keep:** a network moves small packets and promises little. Numbers bring back the order and show gaps, a count shows a missing end, a check finds damage. Whatever is missing or damaged is asked for again.
