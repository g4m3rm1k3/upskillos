// The nine lessons. Each has a table to play at first, what the learner needs to know with one worked
// example, and problems. A problem is written once and has several sets of numbers (`variants`):
// after seeing an answer the learner gets the next set, so a tick always means they worked it out.
//
// make(numbers) gives { ask, answer, hints, why, traps }: a trap is a wrong answer with a known cause.
// Text may hold `code` in backticks. lessons.test.js works out every answer a second way.
import { card, dealerOutcomes, deckWithout, DECK, handValue, hiLo, isFace, isRed, isTen, oneCardOdds, ROLLS } from './cards.js'

const SUIT_SIGN = { S: '♠', H: '♥', D: '♦', C: '♣' }
export const show = ids => ids.map(id => card(id).rank + SUIT_SIGN[card(id).suit]).join(', ')
const count = (list, test) => list.filter(test).length
const dollars = n => `${n < 0 ? '−' : ''}$${Math.abs(n).toFixed(2)}`
const pct = (n, places = 1) => `${(n * 100).toFixed(places)}%`

const CARD_GROUPS = {
  heart: { name: 'a heart', test: c => c.suit === 'H' },
  spade: { name: 'a spade', test: c => c.suit === 'S' },
  ace: { name: 'an ace', test: c => c.rank === 'A' },
  king: { name: 'a king', test: c => c.rank === 'K' },
  face: { name: 'a face card (J, Q or K)', test: isFace },
  red: { name: 'a red card', test: isRed },
  ten: { name: 'a ten-value card (10, J, Q or K)', test: isTen },
}
export const groupTest = id => CARD_GROUPS[id].test

export const LESSONS = [
  {
    id: 'count', title: 'Count every way it can happen', table: 'dice',
    question: 'Two dice are rolled. Why does 7 come up more often than 4?',
    play: 'Pick a sum and look at the green squares. Then roll 1,000 times and see whether the real rolls follow the same shape.',
    know: [
      'One die lands six ways. For each of them the second die lands six ways, so two dice land in `6 × 6 = 36` ways. Each square of the grid is one of them, and all 36 are equally likely.',
      'Because they are equally likely, the chance of something is a count: `squares you want ÷ all squares`.',
      'A roll of 1 then 3 and a roll of 3 then 1 are two different squares, even though both add up to 4.',
    ],
    example: 'The chance of a sum of 4. The squares are (1,3), (2,2) and (3,1): three of them. So the chance is `3/36 = 1/12`, about 8.3%.',
    problems: [
      {
        id: 'sum', variants: [{ s: 9 }, { s: 5 }, { s: 10 }, { s: 8 }],
        make: ({ s }) => {
          const ways = count(ROLLS, ([a, b]) => a + b === s)
          return {
            ask: `You roll two dice. What is the chance that they add up to ${s}?`, answer: ways / 36,
            hints: [`Start with the first die. For each number it shows, is there a number on the second die that makes ${s}?`, `There are ${ways} squares. Divide by all 36.`],
            why: `${ROLLS.filter(([a, b]) => a + b === s).map(r => `(${r})`).join(', ')} make ${s}. That is ${ways} of the 36 equally likely squares.`,
            traps: [{ value: 1 / 11, says: 'There are 11 possible sums, but they are not equally likely: 7 has six squares and 2 has one. Count squares, not sums.' }],
          }
        },
      },
      {
        id: 'at-least', variants: [{ k: 10 }, { k: 9 }, { k: 11 }],
        make: ({ k }) => {
          const ways = count(ROLLS, ([a, b]) => a + b >= k), only = count(ROLLS, ([a, b]) => a + b === k)
          return {
            ask: `What is the chance that two dice add up to ${k} or more?`, answer: ways / 36,
            hints: [`“${k} or more” means ${Array.from({ length: 13 - k }, (_, i) => k + i).join(', ')}. Count the squares of each.`, `Together they have ${ways} squares.`],
            why: `Add the squares for each sum from ${k} to 12: ${Array.from({ length: 13 - k }, (_, i) => count(ROLLS, ([a, b]) => a + b === k + i)).join(' + ')} = ${ways}. Out of 36.`,
            traps: [{ value: only / 36, says: `That is the chance of exactly ${k}. The higher sums count too.` }, { value: (ways - only) / 36, says: `That leaves out ${k} itself. “${k} or more” includes it.` }],
          }
        },
      },
      {
        id: 'one-shows', variants: [{ k: 6, exact: false }, { k: 2, exact: true }, { k: 5, exact: false }],
        make: ({ k, exact }) => ({
          ask: `What is the chance that ${exact ? 'exactly one' : 'at least one'} of the two dice shows a ${k}?`, answer: exact ? 10 / 36 : 11 / 36,
          hints: [`In the grid, “the first die is ${k}” is a whole row and “the second die is ${k}” is a whole column. How many squares are in each?`, `The row and the column share one square, (${k},${k}). ${exact ? 'Does it belong in “exactly one”?' : 'Don’t count it twice.'}`],
          why: exact ? `The row has 6 squares and so does the column. (${k},${k}) is in both and shows two ${k}s, so take it out of each: 5 + 5 = 10 of 36.` : `The row has 6 squares and the column 6, but (${k},${k}) is in both. 6 + 6 − 1 = 11 of 36.`,
          traps: exact ? [{ value: 11 / 36, says: `That is “at least one”: it includes (${k},${k}), which shows two.` }, { value: 12 / 36, says: `(${k},${k}) is in the row and in the column, and shows two ${k}s. Leave it out of both.` }]
            : [{ value: 12 / 36, says: `Close: (${k},${k}) is in the row and in the column, so 6 + 6 counts it twice.` }, { value: 10 / 36, says: `That leaves out (${k},${k}), which does show at least one ${k}.` }],
        }),
      },
    ],
  },
  {
    id: 'or-not', title: 'Not, and or', table: 'cards',
    question: 'Is a heart or a king more likely than you would get by adding the two chances?',
    play: 'Choose something to watch for and count its cards in the deck. Then clear the seen cards and count again.',
    know: [
      'A deck has 52 cards: four suits of 13. Hearts and diamonds are red. Each suit has an ace, 2 to 10, and three face cards: jack, queen, king.',
      '**Not.** Everything that is not a heart is the rest of the deck. So `chance of not A = 1 − chance of A`. It is often quicker to count what you don’t want.',
      '**Or.** Add the two groups, then take away the cards that are in both, because adding counted them twice: `A or B = A + B − both`.',
    ],
    example: 'A queen or a diamond. There are 4 queens and 13 diamonds, and the queen of diamonds is in both groups. `4 + 13 − 1 = 16` cards, so the chance is `16/52`, about 30.8%.',
    problems: [
      {
        id: 'not', variants: [{ g: 'face' }, { g: 'ace' }, { g: 'heart' }],
        make: ({ g }) => {
          const { name, test } = CARD_GROUPS[g], n = count(DECK, test)
          return {
            ask: `You draw one card from a full deck. What is the chance that it is not ${name}?`, answer: (52 - n) / 52,
            hints: ['How many cards in the deck are the thing you don’t want?', `There are ${n}. The rest of the 52 are what you want.`],
            why: `${n} cards are ${name}, so ${52 - n} are not. ${52 - n}/52 is the same as 1 − ${n}/52.`,
            traps: [{ value: n / 52, says: `That is the chance that it is ${name}. You want the rest of the deck.` }],
          }
        },
      },
      {
        id: 'or', variants: [{ a: 'heart', b: 'king' }, { a: 'spade', b: 'face' }, { a: 'ace', b: 'red' }],
        make: ({ a, b }) => {
          const A = CARD_GROUPS[a], B = CARD_GROUPS[b]
          const na = count(DECK, A.test), nb = count(DECK, B.test), both = count(DECK, c => A.test(c) && B.test(c))
          return {
            ask: `What is the chance that one card is ${A.name} or ${B.name}?`, answer: (na + nb - both) / 52,
            hints: [`Count each group: ${na} and ${nb}. Which cards are in both?`, `${both} ${both === 1 ? 'card is' : 'cards are'} in both groups, so adding counted ${both === 1 ? 'it' : 'them'} twice.`],
            why: `${na} + ${nb} − ${both} = ${na + nb - both} cards out of 52. The ${both} in both groups would otherwise be counted twice.`,
            traps: [{ value: (na + nb) / 52, says: 'You added the two groups. Some cards are in both, and you counted them twice.' }, { value: both / 52, says: 'That is the chance of being in both groups at once. “Or” means either one will do.' }],
          }
        },
      },
    ],
  },
  {
    id: 'in-a-row', title: 'In a row, and at least once', table: 'streak',
    question: 'Four rolls, and you win if any of them is a six. Would you take that bet?',
    play: 'Choose how many rolls make one try, then make 1,000 tries. Look at how often a try has at least one six.',
    know: [
      'Dice have no memory. What one roll does changes nothing about the next. Events like that are called **independent**.',
      'For independent events, “this and then that” multiplies. Out of all tries, 1/6 start with a six, and 1/6 of those go on to a second six: `1/6 × 1/6 = 1/36`.',
      '“At least once” can happen in many ways, but its opposite can happen in only one: never. So `at least once = 1 − never`.',
    ],
    example: 'At least one head in 3 coin flips. Never means tails, tails, tails: `1/2 × 1/2 × 1/2 = 1/8`. So at least one head is `1 − 1/8 = 7/8`, 87.5%.',
    problems: [
      {
        id: 'row', variants: [{ n: 4, w: 2, thing: 'heads', of: 'coin flips' }, { n: 3, w: 6, thing: 'sixes', of: 'rolls of a die' }, { n: 5, w: 2, thing: 'heads', of: 'coin flips' }],
        make: ({ n, w, thing, of }) => ({
          ask: `What is the chance of ${n} ${thing} in ${n} ${of}?`, answer: 1 / w ** n,
          hints: [`One of them has a chance of 1/${w}. Each one that follows keeps only 1/${w} of the tries that got that far.`, `Multiply 1/${w} by itself, ${n} times.`],
          why: `${Array(n).fill(`1/${w}`).join(' × ')} = 1/${w ** n}. Every extra one keeps 1/${w} of what was left.`,
          traps: [{ value: 1 / (w * n), says: `That divides by ${w} × ${n}. Each step keeps 1/${w} of the step before, so multiply 1/${w} by itself.` }, { value: n / w, says: 'You added the chances. “And then” multiplies.' }],
        }),
      },
      {
        id: 'at-least-once', variants: [{ n: 4 }, { n: 3 }, { n: 6 }],
        make: ({ n }) => ({
          ask: `You roll one die ${n} times. What is the chance of at least one six?`, answer: 1 - (5 / 6) ** n,
          hints: ['What is the chance that one roll is not a six?', `No six in ${n} rolls is 5/6 multiplied by itself ${n} times: ${((5 / 6) ** n).toFixed(4)}. You want the opposite.`],
          why: `Never rolling a six has chance (5/6)^${n} = ${((5 / 6) ** n).toFixed(4)}. Everything else has at least one: 1 − ${((5 / 6) ** n).toFixed(4)} = ${(1 - (5 / 6) ** n).toFixed(4)}.${n === 4 ? ' A little over half, so at even money this bet is slightly good for you. Gamblers in the 1600s knew it.' : ''}`,
          traps: [{ value: n / 6, says: `Adding 1/6 for each roll gives ${n}/6. By that rule six rolls would make a six certain, and they don’t: tries with two sixes get counted twice.` }, { value: (5 / 6) ** n, says: 'That is the chance of no six at all. You want the opposite.' }],
        }),
      },
      {
        id: 'memory', variants: [{ r: 6, pockets: 38 }, { r: 8, pockets: 37 }, { r: 10, pockets: 38 }],
        make: ({ r, pockets }) => ({
          ask: `A roulette wheel has ${pockets} pockets and 18 of them are red. Red has come up ${r} times in a row. What is the chance that the next spin is red?`, answer: 18 / pockets,
          hints: ['Does the ball know what happened on the last spin?', `The wheel has the same ${pockets} pockets as before.`],
          why: `The wheel has no memory, so the chance is 18/${pockets} on every spin. A long run is unlikely before it starts. Once it has happened, it says nothing about the next spin.`,
          traps: [{ value: (18 / pockets) ** (r + 1), says: `That is the chance of ${r + 1} reds in a row, seen from the start. ${r} of them have already happened.` }, { value: 0.5, says: `Nearly: the green pocket${pockets === 38 ? 's are' : ' is'} neither red nor black.` }],
        }),
      },
    ],
  },
  {
    id: 'seen-cards', title: 'Cards remember', table: 'cards',
    question: 'You have seen three cards leave the deck. What do you know now that you didn’t before?',
    play: 'Draw cards one at a time and watch the two numbers of the fraction. The bottom one always drops. When does the top one drop?',
    know: [
      'A dealt card doesn’t go back. The next chance is counted from the cards that are left, so it depends on what you have seen. This is called a **conditional** chance.',
      'Each seen card takes 1 off the bottom of the fraction. It takes 1 off the top only when it was one of the cards you want.',
      'To get two cards in a row, multiply as before, but use the smaller deck for the second card.',
    ],
    example: 'Two kings in a row: the first is `4/52`. If it was a king, 3 kings are left in 51 cards: `3/51`. Together `4/52 × 3/51 = 12/2652`, about 0.45%.',
    problems: [
      {
        id: 'next', variants: [{ seen: ['AH', '10S', '5D'], g: 'ten' }, { seen: ['KH', '4H', '9C', 'QS'], g: 'heart' }, { seen: ['AS', 'AD', '7C'], g: 'ace' }],
        make: ({ seen, g }) => {
          const { name, test } = CARD_GROUPS[g], all = count(DECK, test), left = deckWithout(seen), good = count(left, test)
          return {
            ask: `These cards have left the deck: ${show(seen)}. What is the chance that the next card is ${name}?`, answer: good / left.length,
            hints: [`How many cards are left in the deck?`, `${left.length} are left. The full deck had ${all} of the ones you want. How many of those have gone?`],
            why: `${left.length} cards are left. ${all - good} of the ${all} you want ${all - good === 1 ? 'has' : 'have'} gone, so ${good} remain: ${good}/${left.length}.`,
            traps: [{ value: all / 52, says: 'That is the chance for a full deck. Some cards have gone.' }, { value: all / left.length, says: 'The bottom is right. Now look at the top: some of the cards you want have gone too.' }, { value: good / 52, says: 'The top is right. The bottom is the number of cards left.' }],
          }
        },
      },
      {
        id: 'two', variants: [{ g: 'heart', plural: 'hearts' }, { g: 'ace', plural: 'aces' }, { g: 'ten', plural: 'ten-value cards (10, J, Q, K)' }],
        make: ({ g, plural }) => {
          const n = count(DECK, CARD_GROUPS[g].test)
          return {
            ask: `You are dealt two cards from a full deck. What is the chance that both are ${plural}?`, answer: (n * (n - 1)) / (52 * 51),
            hints: [`The first card: ${n}/52. Suppose it was one. What is left in the deck?`, `The second card: ${n - 1}/51. Multiply the two.`],
            why: `${n}/52 × ${n - 1}/51 = ${n * (n - 1)}/2652. The second fraction is smaller than the first, because the first card used one up.`,
            traps: [{ value: (n / 52) ** 2, says: 'You used the full deck for both cards. After the first one there are 51 left, and one fewer of the kind you want.' }],
          }
        },
      },
      {
        id: 'blackjack', variants: [{ g: 'ten', name: 'a ten-value card (10, J, Q or K)' }, { g: 'king', name: 'a king' }, { g: 'face', name: 'a face card (J, Q or K)' }],
        make: ({ g, name }) => {
          const n = count(DECK, CARD_GROUPS[g].test), one = (4 * n) / (52 * 51)
          return {
            ask: `Two cards from a full deck. What is the chance of an ace and ${name}, in either order?`, answer: 2 * one,
            hints: [`Work out one order first: an ace, then ${name}.`, `That is 4/52 × ${n}/51. The other order is just as likely. Can both orders happen in the same deal?`],
            why: `Ace first: 4/52 × ${n}/51. Ace second: ${n}/52 × 4/51, the same number. They can’t both happen, so add them: ${8 * n}/2652.${g === 'ten' ? ' That is a blackjack: about one hand in 21.' : ''}`,
            traps: [{ value: one, says: 'That is one order. The ace can also come second.' }],
          }
        },
      },
    ],
  },
  {
    id: 'value', title: 'What a bet is worth', table: 'bets',
    question: 'A bet wins only one time in six, but pays 4 to 1. Is it good or bad?',
    play: 'Bet $1 on “Seven pays 4 to 1” ten times, then 1,000 times. Look at the average for each bet: where does it settle?',
    know: [
      'Imagine making the bet many times. The **expected value** is what you gain or lose per bet, on average.',
      'Multiply each result by its chance and add them up: `chance of winning × what you win − chance of losing × what you lose`.',
      '“Pays 4 to 1” means a $1 bet wins $4, and you keep your dollar. When you lose, you lose the dollar.',
      'A **fair** bet has an expected value of 0. The casino’s share is called the house edge.',
    ],
    example: 'You bet $1 on a sum of 4, with chance 1/12, and it pays 10 to 1. `1/12 × 10 − 11/12 × 1 = −1/12`. You lose about 8 cents per bet.',
    problems: [
      {
        id: 'ev', variants: [{ pays: 4 }, { pays: 6 }, { pays: 3 }],
        make: ({ pays }) => ({
          ask: `You bet $1 that two dice add up to 7. It pays ${pays} to 1. What is the bet worth to you, in dollars per bet? Use a minus sign for a loss.`, answer: (pays - 5) / 6,
          hints: ['The chance of 7 is 6/36 = 1/6. What is the chance of losing?', `Winning adds 1/6 × ${pays}. Losing takes away 5/6 × 1.`],
          why: `1/6 × ${pays} − 5/6 × 1 = ${pays - 5}/6, about ${dollars((pays - 5) / 6)} per bet.${pays < 5 ? ' It pays less than the 5 to 1 that would be fair.' : ' It pays more than the 5 to 1 that would be fair, so no casino offers it.'}`,
          traps: [{ value: pays / 6, says: 'That is only the winning half. Five times in six you lose your dollar.' }, { value: (5 - pays) / 6, says: 'Right size, wrong sign. Is this money coming to you or leaving?' }],
        }),
      },
      {
        id: 'fair', variants: [{ s: 12 }, { s: 10 }, { s: 3 }, { s: 5 }],
        make: ({ s }) => {
          const ways = count(ROLLS, ([a, b]) => a + b === s)
          return {
            ask: `You bet $1 that two dice add up to ${s}. How many dollars should a win pay for the bet to be fair?`, answer: (36 - ways) / ways,
            hints: [`Of the 36 squares, ${ways} ${ways === 1 ? 'wins' : 'win'}. How many lose?`, `In 36 average rolls you lose ${36 - ways} dollars. The ${ways === 1 ? 'one win has' : `${ways} wins together have`} to pay that back.`],
            why: `In 36 average rolls you lose $1 in ${36 - ways} of them, and win in ${ways}. To end level, each win must pay ${36 - ways} ÷ ${ways} = ${(36 - ways) / ways}.`,
            traps: [{ value: 36 / ways, says: 'That counts all 36 rolls as losses. The winning rolls don’t cost you your dollar.' }],
          }
        },
      },
      {
        id: 'edge', variants: [{ pockets: 38, win: 1, pays: 35, bet: 'one number' }, { pockets: 37, win: 18, pays: 1, bet: 'red (18 pockets)' }, { pockets: 38, win: 18, pays: 1, bet: 'red (18 pockets)' }],
        make: ({ pockets, win, pays, bet }) => ({
          ask: `A roulette wheel has ${pockets} pockets. You bet $1 on ${bet}, which pays ${pays} to 1. What is the bet worth, in dollars per spin?`, answer: (win * pays - (pockets - win)) / pockets,
          hints: [`${win} of the ${pockets} pockets ${win === 1 ? 'wins' : 'win'}, so ${pockets - win} lose.`, `(${win} × ${pays} − ${pockets - win} × 1) ÷ ${pockets}.`],
          why: `${win}/${pockets} × ${pays} − ${pockets - win}/${pockets} × 1 = ${win * pays - (pockets - win)}/${pockets}, about ${(100 * (pockets - win - win * pays) / pockets).toFixed(1)} cents lost per dollar. Every ordinary bet on this wheel gives nearly the same: the green ${pockets === 38 ? 'pockets are' : 'pocket is'} the casino’s income.`,
          traps: [{ value: 0, says: `It would be fair with 36 pockets. Count the green ${pockets === 38 ? 'ones' : 'one'} as losses too.` }, { value: (pockets - win - win * pays) / pockets, says: 'Right size, wrong sign. The money is leaving you.' }],
        }),
      },
    ],
  },
  {
    id: 'long-run', title: 'Luck and the long run', table: 'bets',
    question: 'If red loses only 5 cents per dollar, why do some people leave the casino ahead, and why does the casino never lose?',
    play: 'Bet on red 100 times, start again, and do it a few more times. Then do the same with 10,000. How often do you end ahead?',
    know: [
      'The average result grows with the number of bets: `bets × value of one bet`.',
      'Luck grows too, but more slowly. When you win or lose $1 each time, your result usually lands within about `√bets` dollars of the average. That distance is called the **standard deviation**. (It is slightly less than √bets for red, too little to matter here.)',
      'Why the square root? Lucky and unlucky bets mostly cancel each other. Four times the bets gives only twice the spread.',
      'About 2 results in 3 land within one standard deviation of the average, and about 95 in 100 within two.',
    ],
    example: '900 bets of $1 on red, on a wheel with 38 pockets. The average is `900 × 2/38`, about $47 lost. The spread is `√900 = 30` dollars. So a loss of 17 to 77 dollars is ordinary, and ending ahead takes more than one standard deviation of luck.',
    problems: [
      {
        id: 'average', variants: [{ n: 190, bet: 10 }, { n: 380, bet: 5 }, { n: 95, bet: 20 }],
        make: ({ n, bet }) => ({
          ask: `You make ${n} bets of $${bet} on red. Each dollar bet loses 2/38 of a dollar on average. How many dollars do you lose on average in total?`, answer: (n * bet * 2) / 38,
          hints: ['How many dollars do you bet in total?', `${n} × ${bet} = ${n * bet} dollars bet. Each one costs you 2/38.`],
          why: `${n} × $${bet} = $${n * bet} bet in all, and ${n * bet} × 2/38 = ${n * bet / 19}. It depends on the total you bet, not on how much money you brought.`,
          traps: [{ value: (n * 2) / 38, says: `That is for $1 bets. Yours are $${bet} each.` }, { value: -(n * bet * 2) / 38, says: 'Right size. The question asks how much you lose, so give it without the minus sign.' }],
        }),
      },
      {
        id: 'spread', variants: [{ n: 400 }, { n: 2500 }, { n: 1600 }],
        make: ({ n }) => ({
          ask: `You make ${n} bets of $1 at even money. About how many dollars is one standard deviation of your result?`, answer: Math.sqrt(n),
          hints: ['Which grows with the square root of the number of bets: the average or the spread?', `What number times itself is ${n}?`],
          why: `√${n} = ${Math.sqrt(n)}. You put $${n} on the table, but wins and losses mostly cancel, so luck moves you only about $${Math.sqrt(n)}.`,
          traps: [{ value: n / 19, says: 'That is the average loss. The spread is how far luck moves you away from it.' }, { value: n / 2, says: 'The spread is the square root, not half.' }],
        }),
      },
      {
        id: 'luck', variants: [{ n: 1444 }, { n: 361 }, { n: 3249 }],
        make: ({ n }) => ({
          ask: `You make ${n} bets of $1 on red. The average loss is ${n}/19 = $${n / 19}, and the spread is √${n} = $${Math.sqrt(n)}. How many standard deviations of good luck do you need just to break even?`, answer: Math.sqrt(n) / 19,
          hints: ['To break even, luck has to make up the whole average loss.', `How many times does ${Math.sqrt(n)} go into ${n / 19}?`],
          why: `${n / 19} ÷ ${Math.sqrt(n)} = ${Math.sqrt(n) / 19}. With 361 bets you need 1, with 1,444 you need 2, with 3,249 you need 3. The loss grows faster than luck does. A visitor makes a few hundred bets and may go home ahead; the casino takes millions.`,
          traps: [{ value: 19 / Math.sqrt(n), says: 'Upside down: divide the loss by the spread.' }],
        }),
      },
    ],
  },
  {
    id: 'sixteen', title: 'The worst hand in blackjack', table: 'blackjack',
    question: 'You have 16 and the dealer shows a 10. Every choice loses money. How do you choose?',
    play: 'Closest to 21 wins, and going over loses at once. “Stand” stops where you are, “hit” takes more cards. Play 10,000 hands standing, then 10,000 hitting, and compare what each costs per hand. Try the other hands too.',
    know: [
      'In blackjack you want to be closer to 21 than the dealer without going over. Going over is **bust**, and you lose at once. J, Q and K count 10. An ace counts 11, or 1 when 11 would bust you.',
      '**Hit** takes a card. **Stand** stops. The dealer must keep drawing until 17 or more. **Double** doubles your bet, and you get exactly one more card.',
      'You compare choices by expected value, as with any bet. Per $1: `chance of winning − chance of losing`. A tie is worth 0.',
      'The best choice may still lose money. It only has to lose less than the others.',
    ],
    example: 'You have hard 13 (9 and 4) and have seen the dealer’s 2. The cards that bust you are 9, 10, J, Q and K: 20 in a deck, minus the 9 you hold, so 19. There are 49 unseen cards: `19/49`, about 39%.',
    problems: [
      {
        id: 'bust', variants: [{ hand: ['10S', '6D'], up: '10H' }, { hand: ['8C', '4H'], up: '6S' }, { hand: ['9C', '5H'], up: '7S' }],
        make: ({ hand, up }) => {
          const seen = [...hand, up], left = deckWithout(seen), { total } = handValue(hand.map(card))
          const busts = c => handValue([...hand.map(card), c]).total > 21
          const bad = count(left, busts), full = count(DECK, busts)
          return {
            ask: `You hold ${show(hand)}, which is ${total}. The dealer shows ${show([up])}. One deck. What is the chance that one more card busts you?`, answer: bad / left.length,
            hints: [`Which cards take ${total} past 21? Any card worth ${22 - total} or more. An ace counts 1 here.`, `A full deck has ${full} of those. How many of them can you already see? And how many cards are unseen?`],
            why: `A full deck has ${full} cards worth ${22 - total} or more. You can see ${full - bad} of them, so ${bad} are left among ${left.length} unseen cards.`,
            traps: [{ value: full / 52, says: 'That is for a full deck. You can see three cards, and they can’t come again.' }, { value: full / left.length, says: `The bottom is right. Some of those ${full} cards are already on the table.` }],
          }
        },
      },
      {
        id: 'stand', variants: [{ up: '10', total: 16 }, { up: '7', total: 15 }, { up: '6', total: 13 }],
        make: ({ up, total }) => {
          const bust = Math.round(dealerOutcomes(up).bust * 100) / 100
          return {
            ask: `You stand on ${total}. The dealer never stops below 17, so you win only if they bust. With a ${up} showing they bust ${pct(bust, 0)} of the time. What is standing worth per $1?`, answer: 2 * bust - 1,
            hints: ['If you win only when they bust, how often do you lose? There can be no tie.', `${bust.toFixed(2)} − ${(1 - bust).toFixed(2)}.`],
            why: `You win ${bust.toFixed(2)} and lose ${(1 - bust).toFixed(2)} of the time, so standing is worth ${(2 * bust - 1).toFixed(2)} per $1.${up === '10' ? ' For 16 against a 10, hitting is worth almost exactly the same, a hair better. Your 10,000 hands can come out either way: that is how close it is.' : up === '6' ? ' Hitting 13 here is worth less, so you let the dealer take the risk.' : ' Hitting is clearly better here: a 7 busts too rarely to wait for.'}`,
            traps: [{ value: bust, says: 'That is how often you win. Subtract how often you lose.' }, { value: 1 - 2 * bust, says: 'Right size, wrong sign: you lose more often than you win.' }],
          }
        },
      },
      {
        id: 'double', variants: [{ total: 11, up: '6' }, { total: 10, up: '5' }, { total: 11, up: '10' }],
        make: ({ total, up }) => {
          const odds = oneCardOdds(total, up), win = Math.round(odds.win * 100) / 100, lose = Math.round(odds.lose * 100) / 100
          return {
            ask: `You have ${total} and the dealer shows ${up}. If you take exactly one card you win ${pct(win, 0)} of the time and lose ${pct(lose, 0)}; the rest are ties. You double, so $2 is at stake for every $1 you first bet. What is doubling worth, per $1 first bet?`, answer: 2 * (win - lose),
            hints: ['First work out one card at the normal stake: win − lose.', `${win.toFixed(2)} − ${lose.toFixed(2)} = ${(win - lose).toFixed(2)}. Now the stake is twice as big.`],
            why: `(${win.toFixed(2)} − ${lose.toFixed(2)}) × 2 = ${(2 * (win - lose)).toFixed(2)}. Doubling helps only when the hand is already in your favour: it would double a loss just the same.`,
            traps: [{ value: win - lose, says: 'That is at the normal stake. Doubling puts twice as much at risk, both ways.' }, { value: 2 * win, says: 'You left out the hands you lose.' }],
          }
        },
      },
    ],
  },
  {
    id: 'counting', title: 'Counting cards', table: 'counting',
    question: 'How can adding +1 and −1 in your head tell you when to bet more?',
    play: 'Start at 0. Add 1 for every 2, 3, 4, 5 or 6. Take away 1 for every 10, J, Q, K or A. Ignore 7, 8 and 9. Flip the cards, keep the count in your head, and type it when the last card is out.',
    know: [
      'High cards help the player: more blackjacks, which pay extra, and better doubles. Low cards help the dealer, who has to draw. So you want to know what is left.',
      'Hi-Lo keeps track with one number, the **running count**. A 2, 3, 4, 5 or 6 that leaves is `+1`. A 10, J, Q, K or A is `−1`. A 7, 8 or 9 is 0.',
      'A count above 0 means more low cards than high ones have gone, so the cards that are left are rich in high ones.',
      'Six extra high cards matter less in five decks than in one. So divide by the decks still to come: `true count = running count ÷ decks left`.',
    ],
    example: '3, K, 5, 8, 2 leave the deck: `+1 −1 +1 +0 +1 = +2`. With 4 decks left the true count is `2 ÷ 4 = 0.5`: hardly worth noticing.',
    problems: [
      {
        id: 'running', variants: [{ seen: ['2C', '5H', 'KS', '6S', '9D', '4C', 'AH', '3D'] }, { seen: ['QH', '10C', '7S', '2D', 'AS', 'JD', '5C'] }, { seen: ['6H', '6C', '8D', '3S', '10H', '4D', '2S', 'KC', '5D'] }],
        make: ({ seen }) => {
          const total = seen.reduce((sum, id) => sum + hiLo(card(id)), 0)
          return {
            ask: `These cards come out: ${show(seen)}. The count started at 0. What is the running count?`, answer: total,
            hints: ['Pair them up: a low card and a high card cancel to 0.', `${count(seen, id => hiLo(card(id)) === 1)} are low (+1), ${count(seen, id => hiLo(card(id)) === -1)} are high (−1). The rest count 0.`],
            why: `${count(seen, id => hiLo(card(id)) === 1)} low cards and ${count(seen, id => hiLo(card(id)) === -1)} high ones: ${total > 0 ? '+' : ''}${total}. ${total > 0 ? 'More low cards have gone, so high ones are more likely now.' : 'More high cards have gone, so what is left is worse for you.'}`,
            traps: total ? [{ value: -total, says: 'You have the signs the wrong way round. A low card leaving is good for you, so it counts +1.' }] : [],
          }
        },
      },
      {
        id: 'true', variants: [{ r: 9, d: 4.5 }, { r: 7, d: 2 }, { r: -6, d: 4 }],
        make: ({ r, d }) => ({
          ask: `The running count is ${r > 0 ? '+' : ''}${r} and ${d} decks are left. What is the true count?`, answer: r / d,
          hints: ['Is the same running count worth more or less when many cards are left?', `Share ${r} out over ${d} decks.`],
          why: `${r} ÷ ${d} = ${r / d}. It says how many extra ${r > 0 ? 'high' : 'low'} cards there are per deck. ${r / d >= 2 ? 'At about +2, blackjack usually turns slightly in the player’s favour, and a counter bets more.' : 'Below about +1 the house is still ahead, so a counter bets the least allowed.'}`,
          traps: [{ value: r * d, says: 'Divide, don’t multiply: the more decks are left, the less each card matters.' }],
        }),
      },
      {
        id: 'rich', variants: [{ k: 6 }, { k: 10 }, { k: 12 }],
        make: ({ k }) => ({
          ask: `${k} low cards have left a single deck, and nothing else. What is the chance now that the next card is worth ten (10, J, Q or K)?`, answer: 16 / (52 - k),
          hints: ['How many ten-value cards does a full deck have? How many have gone?', `All 16 are still there, among ${52 - k} cards.`],
          why: `16/${52 - k} is ${pct(16 / (52 - k))}, up from 16/52, ${pct(16 / 52)}. Nothing about the tens changed: the deck around them shrank. That is all counting measures.`,
          traps: [{ value: 16 / 52, says: `That is a full deck. ${k} cards have gone.` }, { value: (16 - k) / (52 - k), says: 'The cards that left were low ones. All the tens are still in the deck.' }],
        }),
      },
    ],
  },
  {
    id: 'loaded', title: 'Is this die loaded?', table: 'loaded',
    question: 'You roll a six with a die picked from a box where one is loaded. How sure are you that you picked the loaded one?',
    play: 'Imagine 36 rolls of every die in the box. Look only at the sixes: how many of them come from the loaded die? Change the size of the box.',
    know: [
      'A clue can fit more than one story. A six may come from the loaded die, or from a fair one that got lucky.',
      'Count how often each story produces the clue. Then ask what share of the clues comes from the story you suspect: `sixes from the loaded die ÷ all sixes`.',
      'Two things matter: how well the story explains the clue, and how common the story was to begin with. Working backwards like this is **Bayes’ rule**.',
    ],
    example: 'A box holds 4 dice. One is loaded and shows a six half the time. Imagine rolling each 36 times. The loaded one gives 18 sixes and each fair one 6, so the three fair ones give 18. After one six, the chance that you hold the loaded die is `18 ÷ (18 + 18) = 1/2`.',
    problems: [
      {
        id: 'one-six', variants: [{ n: 3 }, { n: 6 }, { n: 2 }],
        make: ({ n }) => ({
          ask: `A box holds ${n} dice. One is loaded and shows a six half the time. You pick one without looking, roll it once and get a six. What is the chance that you picked the loaded die?`, answer: 18 / (18 + 6 * (n - 1)),
          hints: ['Imagine rolling every die in the box 36 times. How many sixes does each one give?', `The loaded one gives 18. The ${n - 1} fair ${n === 2 ? 'one gives' : 'ones give'} ${6 * (n - 1)} in all. What share of the sixes is the loaded die’s?`],
          why: `18 sixes come from the loaded die and ${6 * (n - 1)} from the fair ${n === 2 ? 'one' : 'ones'}: 18 ÷ ${18 + 6 * (n - 1)}. Before the roll the chance was 1/${n}. The six raised it, because the loaded die makes sixes three times as often as a fair one.`,
          traps: [{ value: 1 / 2, says: 'That is how often the loaded die rolls a six. The question runs the other way: given a six, was it the loaded die?' }, { value: 1 / n, says: 'That was the chance before you rolled. The six is a clue, so it changes.' }],
        }),
      },
      {
        id: 'two-sixes', variants: [{ n: 6 }, { n: 3 }, { n: 11 }],
        make: ({ n }) => ({
          ask: `The box holds ${n} dice, one loaded as before. You pick one and roll two sixes in a row. What is the chance that it is the loaded one?`, answer: 9 / (9 + (n - 1)),
          hints: ['Now imagine 36 pairs of rolls with each die. How often does the loaded one give two sixes? 1/2 × 1/2.', `The loaded die gives 9 double sixes in 36 pairs. Each fair one gives 1. There are ${n - 1} fair.`],
          why: `In 36 pairs the loaded die gives 9 double sixes and the ${n - 1} fair ones 1 each: 9 ÷ ${9 + n - 1}. Each extra six makes the loaded die three times as likely again, compared with the fair ones.`,
          traps: [{ value: 18 / (18 + 6 * (n - 1)), says: 'That is after one six. The second one is another clue.' }, { value: 1 / 4, says: 'That is how often the loaded die rolls two sixes. You want the share of all double sixes that are its own.' }],
        }),
      },
      {
        id: 'no-six', variants: [{ n: 2 }, { n: 3 }, { n: 6 }],
        make: ({ n }) => ({
          ask: `A box of ${n} dice, one loaded as before. You pick one, roll it once, and it is not a six. What is the chance now that it is the loaded one?`, answer: 18 / (18 + 30 * (n - 1)),
          hints: ['Same method, different clue. In 36 rolls, how often does each die show something other than a six?', `The loaded die: 18. Each fair one: 30, and there ${n === 2 ? 'is 1' : `are ${n - 1}`}.`],
          why: `18 ÷ (18 + ${30 * (n - 1)}). It is lower than the 1/${n} you started with: a roll without a six is a clue too, and it points away from the loaded die.`,
          traps: [{ value: 18 / (18 + 6 * (n - 1)), says: 'That is after a six. This roll was not a six, so count the other rolls.' }, { value: 1 / n, says: 'That was the chance before you rolled. Not getting a six is a clue too.' }],
        }),
      },
    ],
  },
]

export const PROBLEM_COUNT = LESSONS.reduce((sum, l) => sum + l.problems.length, 0)
/** A problem with one set of its numbers. A mistake that happens to give the right answer with these numbers is left out. */
export function problemWith(problem, turn) {
  const made = problem.make(problem.variants[turn % problem.variants.length])
  return { ...made, traps: made.traps.filter(t => Math.abs(t.value - made.answer) > 1e-6) }
}
/** The key a solved problem is saved under. It must never change. */
export const problemKey = (lesson, problem) => `${lesson.id}/${problem.id}`
