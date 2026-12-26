---
series: go-fundamentals
level: 3
title: Concurrency Patterns
lang: go
---

# Concurrency Patterns

Goroutines and channels are small parts; this level shows the shapes experienced Go programmers build from them. A **pipeline** chains stages, each a goroutine that reads from one channel and writes to the next. **Fan-out** gives one channel to several workers; **fan-in** merges several channels into one. A **worker pool** bounds how many goroutines run at once. Every pattern answers the same two questions: who closes each channel, and how does every goroutine get to finish? A goroutine that can never finish is a **leak**: it holds memory forever, and the runtime can't detect it.

## Pipelines That Can Be Stopped

```go
package main

import (
    "fmt"
    "runtime"
    "time"
)

func gen(done <-chan struct{}, nums ...int) <-chan int {
    out := make(chan int)
    go func() {
        defer close(out)
        for _, n := range nums {
            select {
            case out <- n:
            case <-done: // the consumer gave up: stop instead of waiting forever
                return
            }
        }
    }()
    return out
}

func square(done <-chan struct{}, in <-chan int) <-chan int {
    out := make(chan int)
    go func() {
        defer close(out)
        for n := range in {
            select {
            case out <- n * n:
            case <-done:
                return
            }
        }
    }()
    return out
}

func main() {
    done := make(chan struct{})
    results := square(done, gen(done, 1, 2, 3, 4, 5))
    fmt.Println(<-results, <-results) // we only want two values
    close(done)                      // tell every stage to stop
    time.Sleep(50 * time.Millisecond)
    fmt.Println("goroutines left:", runtime.NumGoroutine())
}
```

```output
1 4
goroutines left: 1
```

**Walkthrough:**

- Each stage has the same shape: take an input channel, start a goroutine, return its output channel. `defer close(out)` guarantees the output is closed however the goroutine ends, so the next stage's `range` finishes.
- The consumer stops after two values. Without `done`, `square` would wait forever to send its third value and `gen` would wait forever to send its fourth: two leaked goroutines.
- `done` is a `chan struct{}` that is never sent on, only **closed**. A closed channel is ready to receive from immediately, forever, so closing it signals every goroutine watching it at once. `struct{}` is a type that holds nothing and takes no memory.
- `runtime.NumGoroutine()` counts running goroutines; only `main` is left. The standard library's `context` package (Level 8) wraps this same `done` idea with deadlines.

## Fan-Out and Fan-In

```go
package main

import (
    "fmt"
    "sort"
    "sync"
)

func gen(nums ...int) <-chan int {
    out := make(chan int)
    go func() {
        for _, n := range nums {
            out <- n
        }
        close(out)
    }()
    return out
}

func square(in <-chan int) <-chan int {
    out := make(chan int)
    go func() {
        for n := range in {
            out <- n * n
        }
        close(out)
    }()
    return out
}

func merge(chs ...<-chan int) <-chan int {
    out := make(chan int)
    var wg sync.WaitGroup
    wg.Add(len(chs))
    for _, c := range chs {
        go func(c <-chan int) {
            defer wg.Done()
            for v := range c {
                out <- v
            }
        }(c)
    }
    go func() {
        wg.Wait() // every input is drained...
        close(out) // ...so the merged channel can close
    }()
    return out
}

func main() {
    in := gen(1, 2, 3, 4, 5, 6)
    // fan-out: three workers read from the same channel
    merged := merge(square(in), square(in), square(in))
    var got []int
    for v := range merged {
        got = append(got, v)
    }
    sort.Ints(got)
    fmt.Println(got)
}
```

```output
[1 4 9 16 25 36]
```

**Walkthrough:**

- Three `square` stages read from the same `in` channel. Each value goes to exactly one of them, whichever is free: that's **fan-out**, spreading work over several goroutines.
- `merge` is **fan-in**: one goroutine per input copies values into `out`. Exactly one place may close `out`, and only after **all** inputs are drained, so a separate goroutine waits on a `WaitGroup` and then closes it.
- The results arrive in whatever order the workers finish, so the program sorts them before printing. When order matters, carry an index with each value, as the worker pool below does.

```check
In `merge`, why is `close(out)` in its own goroutine after `wg.Wait()`, instead of inside each copying goroutine when its input ends?
- [ ] Closing a channel is slow :: Closing is cheap. The problem is closing too early.
- [x] The first input to finish would close `out` while the others are still sending, and sending on a closed channel panics :: `out` may close only once, after every sender is done, which is exactly what `wg.Wait()` tells you.
- [ ] `merge` must return before anything is closed :: That is true of this design, but the real reason is the danger of an early close.
```

## Worker Pools: Bounded Concurrency in Order

```go
package main

import (
    "fmt"
    "sync"
)

type job struct{ index, n int }
type result struct{ index, value int }

func main() {
    inputs := []int{5, 3, 8, 1, 9, 2}
    jobs := make(chan job)
    results := make(chan result)

    var wg sync.WaitGroup
    for w := 0; w < 3; w++ { // three workers, however many jobs there are
        wg.Add(1)
        go func() {
            defer wg.Done()
            for j := range jobs {
                results <- result{j.index, j.n * 10}
            }
        }()
    }

    go func() {
        for i, n := range inputs {
            jobs <- job{i, n}
        }
        close(jobs) // workers' range loops end
    }()
    go func() {
        wg.Wait()
        close(results) // main's range loop ends
    }()

    out := make([]int, len(inputs))
    for r := range results {
        out[r.index] = r.value
    }
    fmt.Println(out)
}
```

```output
[50 30 80 10 90 20]
```

**Walkthrough:**

- A fixed number of workers share one `jobs` channel. However many inputs there are, at most three are processed at once, which protects a database, an API with rate limits, or the machine's memory.
- Each job carries its `index`, and each result carries it back, so `main` can put results in input order even though workers finish in any order.
- Three closings make it end cleanly: the feeder closes `jobs` when it's sent everything; each worker's `range` then ends and calls `Done`; the closer goroutine closes `results` after all workers finish; `main`'s `range` then ends.

## First Response Wins

```go
package main

import (
    "fmt"
    "time"
)

func query(name string, delay time.Duration) func() string {
    return func() string {
        time.Sleep(delay)
        return name
    }
}

func first(queries ...func() string) string {
    ch := make(chan string, len(queries)) // room for every answer: the losers never block
    for _, q := range queries {
        go func(q func() string) { ch <- q() }(q)
    }
    return <-ch
}

func main() {
    fmt.Println(first(query("mirror-a", 80*time.Millisecond), query("mirror-b", 10*time.Millisecond), query("mirror-c", 50*time.Millisecond)))
}
```

```output
mirror-b
```

**Walkthrough:** Sending the same request to several replicas and taking the fastest answer cuts the slowest-case wait. The buffer is the important detail: with an unbuffered channel, the two slower goroutines would wait forever to send answers nobody reads, leaking. With room for every answer, they send and exit.

## When Not to Use Goroutines

- **Work that is quick anyway.** Starting goroutines and passing values over channels costs a little each time; for summing a hundred numbers a plain loop is faster and clearer.
- **When order and simplicity matter more than speed.** A sequential loop has no closing rules to get wrong.
- **Unbounded fan-out.** `go handle(x)` for each of a million inputs can exhaust memory or a downstream service. Use a pool.

**SE lens:** Concurrency bugs (leaks, early closes, races) rarely show up in small tests and appear under load. Each pattern here comes with an ownership rule, "the sender closes", "one closer after all senders finish", "every goroutine can exit via `done`", and following the rule is what keeps the code correct at scale.

## Challenge: concurrency_simulator

Write a worker pool: `func ProcessAll(inputs []int, workers int, f func(int) int) []int` applies `f` to every input using at most `workers` goroutines at once (at least 1, even if `workers` is 0 or less), and returns the results **in input order**.

The tests also check that the work really runs in parallel: eight jobs that each take 60 ms must finish well under the 480 ms they'd take one after another when there are eight workers.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Structure it like the worker pool above: a `jobs` channel of indexes, a `results` slice the same length as `inputs`, and a `sync.WaitGroup`. Add `import "sync"`.
---
Each worker can write straight into `results[i]`: each index is handled by exactly one worker, so no two goroutines write the same element. `for i := range jobs { results[i] = f(inputs[i]) }`.
---
Feed the indexes, `close(jobs)`, then `wg.Wait()` before returning `results`.
```

```challenge
func ProcessAll(inputs []int, workers int, f func(int) int) []int {
    panic("TODO")
}
```

```test
double := func(x int) int { return x * 2 }
assert func() bool { r := ProcessAll([]int{1, 2, 3, 4, 5}, 2, double); return len(r) == 5 && r[0] == 2 && r[4] == 10 && r[2] == 6 }()
assert func() bool { r := ProcessAll([]int{3, 1, 2}, 0, double); return len(r) == 3 && r[0] == 6 && r[1] == 2 && r[2] == 4 }() && len(ProcessAll(nil, 4, double)) == 0
assert func() bool { r := ProcessAll([]int{9, 8, 7}, 10, func(x int) int { return -x }); return r[0] == -9 && r[1] == -8 && r[2] == -7 }()
assert func() bool { in := make([]int, 100); for i := range in { in[i] = i }; r := ProcessAll(in, 7, func(x int) int { return x * x }); for i, v := range r { if v != i*i { return false } }; return len(r) == 100 }()
assert func() bool { start := time.Now(); ProcessAll([]int{1, 2, 3, 4, 5, 6, 7, 8}, 8, func(x int) int { time.Sleep(60 * time.Millisecond); return x }); return time.Since(start) < 300*time.Millisecond }()
```

```solution
import "sync"

func ProcessAll(inputs []int, workers int, f func(int) int) []int {
    if workers < 1 {
        workers = 1
    }
    results := make([]int, len(inputs))
    jobs := make(chan int)
    var wg sync.WaitGroup
    for w := 0; w < workers; w++ {
        wg.Add(1)
        go func() {
            defer wg.Done()
            for i := range jobs {
                results[i] = f(inputs[i])
            }
        }()
    }
    for i := range inputs {
        jobs <- i
    }
    close(jobs)
    wg.Wait()
    return results
}
```

## Challenge: merge_channels

Write `func Merge(chs ...<-chan string) <-chan string` that returns one channel carrying every value from every input channel, and closes it once **all** inputs are closed. With no inputs, the returned channel is closed straight away.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
One goroutine per input copies its values to `out`; a `sync.WaitGroup` counts them. Add `import "sync"`.
---
Pass each channel as an argument: `go func(c <-chan string) { defer wg.Done(); for v := range c { out <- v } }(c)`.
---
A separate goroutine does `wg.Wait(); close(out)`. With zero inputs the count is already zero, so it closes at once.
```

```challenge
func Merge(chs ...<-chan string) <-chan string {
    panic("TODO")
}
```

```test
from := func(vals ...string) <-chan string { c := make(chan string); go func() { for _, v := range vals { c <- v }; close(c) }(); return c }
collect := func(c <-chan string) []string { var out []string; for v := range c { out = append(out, v) }; sort.Strings(out); return out }
assert strings.Join(collect(Merge(from("a", "b"), from("c"), from("d", "e", "f"))), ",") == "a,b,c,d,e,f"
assert len(collect(Merge())) == 0 && len(collect(Merge(from(), from()))) == 0
assert strings.Join(collect(Merge(from("solo"))), ",") == "solo" && strings.Join(collect(Merge(from("x", "x"), from("x"))), ",") == "x,x,x"
assert func() bool { slow := make(chan string); go func() { time.Sleep(30 * time.Millisecond); slow <- "late"; close(slow) }(); got := collect(Merge(from("early"), slow)); return len(got) == 2 && got[1] == "late" }()
assert func() bool { m := Merge(from("only")); <-m; select { case _, ok := <-m: return !ok; case <-time.After(time.Second): return false } }()
```

```solution
import "sync"

func Merge(chs ...<-chan string) <-chan string {
    out := make(chan string)
    var wg sync.WaitGroup
    wg.Add(len(chs))
    for _, c := range chs {
        go func(c <-chan string) {
            defer wg.Done()
            for v := range c {
                out <- v
            }
        }(c)
    }
    go func() {
        wg.Wait()
        close(out)
    }()
    return out
}
```

## Challenge: batcher

Write `func Batch(in <-chan int, size int) <-chan []int` that groups the values from `in` into slices of `size` values each, sends each full batch as soon as it's complete, sends any final partial batch when `in` closes, and then closes its output. A `size` below 1 counts as 1. No empty batch is ever sent.

Each batch must be its **own** slice: a consumer may keep a batch after receiving the next one, so reusing one slice's memory for the next batch would change batches already handed out.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Inside the goroutine: `batch := make([]int, 0, size)`, and for each value `batch = append(batch, v)`.
---
When `len(batch) == size`, send it and start a **new** slice: `out <- batch; batch = make([]int, 0, size)`. Resetting with `batch = batch[:0]` would reuse the same memory, which is exactly the bug the last test catches.
---
After the `range` loop: `if len(batch) > 0 { out <- batch }`, then `close(out)`.
```

```challenge
func Batch(in <-chan int, size int) <-chan []int {
    panic("TODO")
}
```

```test
nums := func(n int) <-chan int { c := make(chan int); go func() { for i := 1; i <= n; i++ { c <- i }; close(c) }(); return c }
show := func(c <-chan []int) string { var parts []string; for b := range c { parts = append(parts, fmt.Sprint(b)) }; return strings.Join(parts, " ") }
assert show(Batch(nums(7), 3)) == "[1 2 3] [4 5 6] [7]"
assert show(Batch(nums(4), 2)) == "[1 2] [3 4]" && show(Batch(nums(0), 3)) == ""
assert show(Batch(nums(3), 0)) == "[1] [2] [3]" && show(Batch(nums(2), 10)) == "[1 2]"
assert func() bool { var kept [][]int; for b := range Batch(nums(6), 2) { kept = append(kept, b) }; return fmt.Sprint(kept) == "[[1 2] [3 4] [5 6]]" }()
assert func() bool { var kept [][]int; for b := range Batch(nums(5), 2) { kept = append(kept, b) }; return len(kept) == 3 && kept[0][0] == 1 && kept[1][1] == 4 && kept[2][0] == 5 && len(kept[2]) == 1 }()
```

```solution
func Batch(in <-chan int, size int) <-chan []int {
    if size < 1 {
        size = 1
    }
    out := make(chan []int)
    go func() {
        batch := make([]int, 0, size)
        for v := range in {
            batch = append(batch, v)
            if len(batch) == size {
                out <- batch
                batch = make([]int, 0, size)
            }
        }
        if len(batch) > 0 {
            out <- batch
        }
        close(out)
    }()
    return out
}
```
