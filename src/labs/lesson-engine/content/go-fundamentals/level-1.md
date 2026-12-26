---
series: go-fundamentals
level: 1
title: Goroutines and Channels
lang: go
---

# Goroutines and Channels

Concurrency is the reason many teams pick Go. A **goroutine** is a function running concurrently with the rest of the program, started with the keyword `go`. Goroutines are cheap: each starts with a few kilobytes of stack, and a program can run hundreds of thousands of them. **Channels** are typed pipes that goroutines use to pass values to each other, and passing a value also synchronizes the two sides. Go's motto for this is "don't communicate by sharing memory; share memory by communicating". This level covers starting goroutines and waiting for them, unbuffered and buffered channels, closing and ranging, `select`, and the deadlock the runtime catches for you.

## Starting Goroutines and Waiting for Them

```go
package main

import (
    "fmt"
    "sync"
    "time"
)

func worker(id int, results []string, wg *sync.WaitGroup) {
    defer wg.Done() // runs when worker returns, however it returns
    time.Sleep(time.Duration(3-id) * 10 * time.Millisecond)
    results[id] = fmt.Sprintf("worker %d done", id)
}

func main() {
    results := make([]string, 3)
    var wg sync.WaitGroup
    for i := 0; i < 3; i++ {
        wg.Add(1)
        go worker(i, results, &wg)
    }
    wg.Wait() // block until every Done has been called
    for _, r := range results {
        fmt.Println(r)
    }
}
```

```output
worker 0 done
worker 1 done
worker 2 done
```

**Walkthrough:**

- `go worker(i, results, &wg)` starts `worker` in a new goroutine and carries on immediately, without waiting for it.
- When `main` returns, the program ends, even if goroutines are still running. A `sync.WaitGroup` is a counter: `Add(1)` before starting each goroutine, `Done()` when each finishes, and `Wait()` blocks until the count is back to zero.
- `defer wg.Done()` schedules the call for when `worker` returns, so it happens even if the function returns early. Level 2 covers `defer` in full.
- The workers finish in reverse order (worker 2 sleeps least), but each writes only its own slot of `results`, so the output is in position order and no two goroutines touch the same memory.
- `make([]string, 3)` creates a slice of three empty strings. `&wg` passes a pointer: a `WaitGroup` must not be copied.

```check
In `main`, you start three goroutines with `go worker(...)` but forget `wg.Wait()`. What does the program most likely print?
- [ ] All three lines, a little later :: Nothing waits for the workers. When `main` returns, the whole program ends.
- [x] Probably empty lines: `main` reaches the printing loop, and then exits, before the workers have filled in their slots :: Goroutines don't keep a program alive. Something must wait for them: a `WaitGroup`, or receiving from a channel.
- [ ] A compile error: an unused WaitGroup :: `wg` is still used by `Add` and the workers, so it compiles. The bug only shows when it runs.
```

## Channels: Passing Values Between Goroutines

```go
package main

import "fmt"

func main() {
    ch := make(chan string)
    go func() {
        ch <- "ping" // send: waits until someone receives
    }()
    msg := <-ch // receive: waits until someone sends
    fmt.Println(msg)

    squares := make(chan int)
    go func() {
        for i := 1; i <= 3; i++ {
            squares <- i * i
        }
        close(squares) // no more values will come
    }()
    for n := range squares { // receives until the channel is closed
        fmt.Println(n)
    }
    v, ok := <-squares
    fmt.Println(v, ok)
}
```

```output
ping
1
4
9
0 false
```

**Walkthrough:**

- `make(chan string)` creates an **unbuffered** channel of strings. `ch <- "ping"` sends, `<-ch` receives. On an unbuffered channel the sender waits until a receiver takes the value, so a send is also a meeting point: when `main` has `msg`, it knows the goroutine got that far.
- `go func() { ... }()` starts an anonymous function as a goroutine. It can use `ch`, a variable from the surrounding function: it's a **closure**.
- `close(squares)` says no more values will be sent. `for n := range squares` receives values until the channel is closed and empty. Only the sender closes a channel; sending on a closed channel panics.
- Receiving from a closed channel returns the zero value immediately. The two-result form `v, ok := <-ch` sets `ok` to `false` when that happened.

## Deadlock

If every goroutine is waiting and none can continue, Go's runtime stops the program:

```text
func main() {
    ch := make(chan int)
    ch <- 1          // waits for a receiver that will never come
    fmt.Println(<-ch)
}

fatal error: all goroutines are asleep - deadlock!

goroutine 1 [chan send]:
main.main()
```

The send waits for a receiver, but the only goroutine that could receive is the one waiting. The runtime notices that nothing can ever move and stops with a message naming what each goroutine was blocked on (`chan send`). It can only detect a **total** deadlock; if some other goroutine is still running, a stuck one just waits forever. That's called a goroutine leak, and it is why the patterns in Level 3 always give goroutines a way to finish.

## Buffered Channels and Channel Directions

```go
package main

import "fmt"

func produce(out chan<- int, n int) { // chan<- : this function may only send
    for i := 1; i <= n; i++ {
        out <- i
    }
    close(out)
}

func total(in <-chan int) int { // <-chan : this function may only receive
    sum := 0
    for v := range in {
        sum += v
    }
    return sum
}

func main() {
    buf := make(chan int, 2) // room for two values
    buf <- 10
    buf <- 20 // neither send waits: the buffer has room
    fmt.Println(len(buf), cap(buf))
    fmt.Println(<-buf, <-buf)

    ch := make(chan int, 4)
    go produce(ch, 4)
    fmt.Println(total(ch))
}
```

```output
2 2
10 20
10
```

**Walkthrough:**

- `make(chan int, 2)` creates a **buffered** channel. A send waits only when the buffer is full, and a receive only when it's empty. Buffers smooth out bursts between a fast producer and a slower consumer; they don't change what the program computes.
- `chan<- int` is a send-only channel and `<-chan int` a receive-only one. A bidirectional `chan int` converts to either when passed. Writing the direction in a signature documents each function's role, and the compiler rejects a receive in `produce` or a `close` in `total`.

```check
`ch := make(chan int, 1)`. `ch <- 1` then `ch <- 2`, in `main`, with no other goroutines. What happens?
- [ ] Both sends succeed :: The buffer holds one value. The second send waits for room.
- [x] The second send waits forever, and the runtime reports a deadlock :: The buffer is full after the first send, and no goroutine will ever receive.
- [ ] The second value replaces the first :: Channels never drop or overwrite values.
```

## select: Waiting on Several Channels

```go
package main

import (
    "fmt"
    "time"
)

func main() {
    fast := make(chan string)
    go func() {
        time.Sleep(10 * time.Millisecond)
        fast <- "fast reply"
    }()
    select {
    case m := <-fast:
        fmt.Println(m)
    case <-time.After(time.Second):
        fmt.Println("timed out")
    }

    silent := make(chan string) // nothing ever sends on this
    select {
    case m := <-silent:
        fmt.Println(m)
    case <-time.After(20 * time.Millisecond):
        fmt.Println("timed out")
    }

    idle := make(chan int)
    select {
    case v := <-idle:
        fmt.Println(v)
    default:
        fmt.Println("nothing ready")
    }
}
```

```output
fast reply
timed out
nothing ready
```

**Walkthrough:**

- `select` waits until one of its cases can proceed, then runs that one. If several are ready at once, it picks one at random.
- `time.After(d)` returns a channel that receives a value after `d`. Putting it in a `select` gives any operation a time limit, the most common use of `select`.
- A `default` case runs immediately if no other case is ready, so the `select` never waits. That's how to try a send or receive without blocking.

## Loop Variables and Goroutines

Pass loop values to a goroutine as arguments, as `go worker(i, ...)` did above. Before Go 1.22, a loop variable was a single variable shared by every pass of the loop, so `for i := 0; i < 3; i++ { go func() { fmt.Println(i) }() }` often printed `3 3 3`: every goroutine read the same `i` after the loop had finished. Since Go 1.22 each pass has its own `i`. Passing the value explicitly is correct in every version and states the intent.

**SE lens:** Channels make the flow of data visible in function signatures: `func stage(in <-chan Order) <-chan Invoice` says what goes in, what comes out, and that it runs alongside other stages. Prefer that to several goroutines sharing a variable behind a lock, which Level 8 covers for the cases where sharing really is simpler.

## Challenge: channel_pipeline

Build a three-stage pipeline:

- `Generate(nums ...int) <-chan int` starts a goroutine that sends each number, then closes the channel. `...int` means any number of `int` arguments; inside the function `nums` is a `[]int`.
- `Map(in <-chan int, f func(int) int) <-chan int` starts a goroutine that receives each value from `in`, sends `f(value)`, and closes its output when `in` is closed.
- `Sum(in <-chan int) int` receives every value and returns their total.

`Sum(Map(Generate(1, 2, 3), square))` is 14. The stages run at the same time, passing values along as they're ready.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`Generate`: `out := make(chan int); go func() { for _, n := range nums { out <- n }; close(out) }(); return out`. Return the channel straight away; the goroutine fills it.
---
`Map` has the same shape: `for v := range in { out <- f(v) }` inside the goroutine, then `close(out)`.
---
`Sum`: `total := 0; for v := range in { total += v }; return total`.
```

```challenge
func Generate(nums ...int) <-chan int {
    panic("TODO")
}

func Map(in <-chan int, f func(int) int) <-chan int {
    panic("TODO")
}

func Sum(in <-chan int) int {
    panic("TODO")
}
```

```test
square := func(x int) int { return x * x }
assert Sum(Map(Generate(1, 2, 3), square)) == 14
assert Sum(Generate()) == 0 && Sum(Generate(5)) == 5
assert Sum(Map(Map(Generate(1, 2, 3, 4), square), func(x int) int { return x + 1 })) == 34
assert func() bool { var got []int; for v := range Map(Generate(3, 1, 2), square) { got = append(got, v) }; return len(got) == 3 && got[0] == 9 && got[1] == 1 && got[2] == 4 }()
assert func() bool { ch := Generate(7); <-ch; _, ok := <-ch; return !ok }() && func() bool { ch := Map(Generate(), square); _, ok := <-ch; return !ok }()
```

```solution
func Generate(nums ...int) <-chan int {
    out := make(chan int)
    go func() {
        for _, n := range nums {
            out <- n
        }
        close(out)
    }()
    return out
}

func Map(in <-chan int, f func(int) int) <-chan int {
    out := make(chan int)
    go func() {
        for v := range in {
            out <- f(v)
        }
        close(out)
    }()
    return out
}

func Sum(in <-chan int) int {
    total := 0
    for v := range in {
        total += v
    }
    return total
}
```

## Challenge: parallel_sum

Write `func ParallelSum(nums []int, parts int) int` that splits `nums` into `parts` chunks, sums each chunk in its own goroutine, and adds up the partial sums it receives over a channel.

- If `parts` is less than 1, use 1. If `parts` is more than `len(nums)`, use `len(nums)` (an empty slice sums to 0 without starting any goroutine).
- Chunks should cover every element exactly once. One way: chunk `i` runs from `i*len(nums)/parts` up to `(i+1)*len(nums)/parts`.

The answer is the same as a plain loop; the point is to split the work and collect the results correctly.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Adjust `parts` first, and `if len(nums) == 0 { return 0 }`. Then `results := make(chan int, parts)`: a buffer with room for every result, so no goroutine waits to send.
---
`for i := 0; i < parts; i++ { lo, hi := i*len(nums)/parts, (i+1)*len(nums)/parts; go func(chunk []int) { s := 0; for _, v := range chunk { s += v }; results <- s }(nums[lo:hi]) }`. The chunk is passed as an argument.
---
Receive exactly `parts` values: `total := 0; for i := 0; i < parts; i++ { total += <-results }`.
```

```challenge
func ParallelSum(nums []int, parts int) int {
    panic("TODO")
}
```

```test
nums := []int{1, 2, 3, 4, 5, 6, 7, 8, 9, 10}
assert ParallelSum(nums, 3) == 55 && ParallelSum(nums, 1) == 55
assert ParallelSum(nums, 10) == 55 && ParallelSum(nums, 50) == 55
assert ParallelSum(nil, 4) == 0 && ParallelSum([]int{}, 0) == 0
assert ParallelSum([]int{5, -5, 7}, 0) == 7 && ParallelSum([]int{5, -5, 7}, -2) == 7 && ParallelSum([]int{42}, 3) == 42
assert func() bool { big := make([]int, 1001); for i := range big { big[i] = i }; return ParallelSum(big, 7) == 500500 && ParallelSum(big, 1001) == 500500 }()
```

```solution
func ParallelSum(nums []int, parts int) int {
    if len(nums) == 0 {
        return 0
    }
    if parts < 1 {
        parts = 1
    }
    if parts > len(nums) {
        parts = len(nums)
    }
    results := make(chan int, parts)
    for i := 0; i < parts; i++ {
        lo, hi := i*len(nums)/parts, (i+1)*len(nums)/parts
        go func(chunk []int) {
            s := 0
            for _, v := range chunk {
                s += v
            }
            results <- s
        }(nums[lo:hi])
    }
    total := 0
    for i := 0; i < parts; i++ {
        total += <-results
    }
    return total
}
```

## Challenge: receive_within

Write `func ReceiveWithin(ch <-chan int, d time.Duration) (int, bool)` that waits at most `d` for a value on `ch`:

- a value arrives in time: return it and `true`;
- `d` passes first: return `0, false`;
- the channel is closed: return `0, false` straight away, without waiting out `d`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
A `select` with two cases: one receiving from `ch`, one receiving from `time.After(d)`. Add `import "time"`.
---
Use the two-result receive in the first case: `case v, ok := <-ch:`. A closed channel is ready immediately with `ok == false`.
---
`case v, ok := <-ch: if !ok { return 0, false }; return v, true` and `case <-time.After(d): return 0, false`.
```

```challenge
import "time"

func ReceiveWithin(ch <-chan int, d time.Duration) (int, bool) {
    panic("TODO")
}
```

```test
assert func() bool { ch := make(chan int); go func() { time.Sleep(10 * time.Millisecond); ch <- 7 }(); v, ok := ReceiveWithin(ch, time.Second); return v == 7 && ok }()
assert func() bool { ch := make(chan int); v, ok := ReceiveWithin(ch, 20*time.Millisecond); return v == 0 && !ok }()
assert func() bool { ch := make(chan int, 1); ch <- -3; v, ok := ReceiveWithin(ch, time.Millisecond); return v == -3 && ok }()
assert func() bool { ch := make(chan int); close(ch); start := time.Now(); v, ok := ReceiveWithin(ch, 2*time.Second); return v == 0 && !ok && time.Since(start) < time.Second }()
assert func() bool { ch := make(chan int, 1); ch <- 0; v, ok := ReceiveWithin(ch, time.Millisecond); return v == 0 && ok }()
```

```solution
import "time"

func ReceiveWithin(ch <-chan int, d time.Duration) (int, bool) {
    select {
    case v, ok := <-ch:
        if !ok {
            return 0, false
        }
        return v, true
    case <-time.After(d):
        return 0, false
    }
}
```
