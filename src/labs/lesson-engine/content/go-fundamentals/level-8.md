---
series: go-fundamentals
level: 8
title: Shared State and Cancellation with sync and context
lang: go
---

# Shared State and Cancellation with sync and context

"Share memory by communicating" is Go's motto, and Levels 1 and 3 used channels for that. But some state really is shared: a cache, a counter, a set of open connections. For those, the `sync` package gives you locks. The other half of this level is **`context`**, the standard way to tell a tree of goroutines "stop now": because the user gave up, because a deadline passed, or because one part already failed.

## Mutexes: One Goroutine at a Time

```go
package main

import (
    "fmt"
    "sync"
    "sync/atomic"
)

type Counter struct {
    mu sync.Mutex
    n  map[string]int
}

func (c *Counter) Inc(key string) {
    c.mu.Lock()
    defer c.mu.Unlock()
    c.n[key]++
}

func (c *Counter) Get(key string) int {
    c.mu.Lock()
    defer c.mu.Unlock()
    return c.n[key]
}

func main() {
    c := &Counter{n: map[string]int{}}
    var total int64
    var wg sync.WaitGroup
    for i := 0; i < 100; i++ {
        wg.Add(1)
        go func() {
            defer wg.Done()
            for j := 0; j < 10; j++ {
                c.Inc("hits")
                atomic.AddInt64(&total, 1)
            }
        }()
    }
    wg.Wait()
    fmt.Println(c.Get("hits"), atomic.LoadInt64(&total))
}
```

```output
1000 1000
```

**Walkthrough:**

- `c.n[key]++` is really three steps: read, add one, write back. If two goroutines run them at the same time, both can read 41 and both write 42, and one increment is lost. That is a **data race**. With a map, Go may even stop the program with `fatal error: concurrent map writes`.
- `mu.Lock()` lets one goroutine in and makes the others wait at `Lock` until it calls `Unlock`. `defer c.mu.Unlock()` releases the lock even if the code in between returns early or panics.
- The mutex lives **next to the data it protects**, and the methods are the only way in. Callers can't forget to lock, because they never touch `n` directly.
- **Reads need the lock too.** A read while another goroutine writes is still a race. `go run -race` and `go test -race` detect races while the program runs. Use them on all concurrent code.
- For a single number, `sync/atomic` does the read-add-write as one indivisible step, without a lock.

```check
A `Counter` struct holding a `sync.Mutex` is passed **by value**: `func report(c Counter)`. What goes wrong?
- [ ] Nothing: the copy shares the same lock :: Copying a struct copies the mutex inside it, so the copy has its own separate lock and protects nothing in common with the original.
- [x] The mutex is copied, so the copy's locking no longer excludes the original. Pass `*Counter` instead :: `go vet` warns about this ("passes lock by value"). Types that contain a mutex should be used through pointers.
- [ ] It doesn't compile :: It compiles; that's why `go vet` exists to catch it.
```

## RWMutex and Once

```go
package main

import (
    "fmt"
    "sync"
)

type Config struct {
    mu   sync.RWMutex
    vals map[string]string
}

func (c *Config) Get(k string) string {
    c.mu.RLock() // many readers may hold this at once
    defer c.mu.RUnlock()
    return c.vals[k]
}

func (c *Config) Set(k, v string) {
    c.mu.Lock() // a writer waits for all readers and blocks new ones
    defer c.mu.Unlock()
    c.vals[k] = v
}

func main() {
    var once sync.Once
    var cfg *Config
    load := func() {
        fmt.Println("loading config")
        cfg = &Config{vals: map[string]string{"mode": "dev"}}
    }

    var wg sync.WaitGroup
    for i := 0; i < 5; i++ {
        wg.Add(1)
        go func() {
            defer wg.Done()
            once.Do(load)
        }()
    }
    wg.Wait()
    cfg.Set("mode", "prod")
    fmt.Println(cfg.Get("mode"))
}
```

```output
loading config
prod
```

**Walkthrough:**

- `sync.RWMutex` has two kinds of lock. `RLock` is shared: any number of readers can hold it together. `Lock` is exclusive. It suits data that is read far more often than it is written.
- `once.Do(load)` runs `load` exactly once, however many goroutines call it and however close together. Every caller waits until that first run has finished, so all of them see `cfg` set. This is the standard way to initialise something lazily from several goroutines.
- Five goroutines called `once.Do`, and "loading config" printed once.

## context: Deadlines and Cancellation

```go
package main

import (
    "context"
    "errors"
    "fmt"
    "time"
)

func slowSquare(ctx context.Context, n int, d time.Duration) (int, error) {
    select {
    case <-time.After(d): // the "work"
        return n * n, nil
    case <-ctx.Done():
        return 0, ctx.Err()
    }
}

func main() {
    ctx, cancel := context.WithTimeout(context.Background(), 50*time.Millisecond)
    defer cancel()
    fmt.Println(slowSquare(ctx, 3, 5*time.Millisecond))
    fmt.Println(slowSquare(ctx, 4, 2*time.Second))

    ctx2, cancel2 := context.WithCancel(context.Background())
    cancel2()
    _, err := slowSquare(ctx2, 5, time.Second)
    fmt.Println(err, errors.Is(err, context.Canceled))
}
```

```output
9 <nil>
0 context deadline exceeded
context canceled true
```

**Walkthrough:**

- A `context.Context` carries a "stop" signal. `ctx.Done()` is a channel that is closed when the context ends, and `ctx.Err()` then says why: `context.DeadlineExceeded` or `context.Canceled`.
- `context.Background()` is the empty root. `WithTimeout` and `WithCancel` derive a child from it. Cancelling a parent cancels all of its children, so one cancel stops a whole tree of work.
- Each `With...` function also returns a `cancel` function. Always call it, usually with `defer`. Doing so releases the context's timer even when the work finishes early.
- The second call would take 2 seconds, but the 50 ms deadline closes `ctx.Done()` first, so it returns at once with the context's error. A function can only be cancelled if it **checks** its context: a `select` on `ctx.Done()`, or a call to something that does.
- Conventions: the context is the **first** parameter and is named `ctx`; don't store it in a struct; pass `context.Background()` at the top of `main` or a test.

```check
A goroutine runs `for { work() }` and never looks at `ctx`. The caller cancels the context. What happens to the goroutine?
- [ ] Go stops it, because its context was cancelled :: Go never stops a goroutine from outside. Cancelling only closes a channel; the goroutine has to notice.
- [x] It keeps running, and the goroutine leaks :: The loop has to check, for example `select { case <-ctx.Done(): return; default: }` at the top of each pass, or pass `ctx` on to calls that check it.
- [ ] It panics with "context canceled" :: Nothing is raised; `ctx.Err()` only returns a value when someone asks.
```

## One Failure Stops the Rest

Running several tasks and stopping all of them as soon as one fails is so common that the `golang.org/x/sync/errgroup` package exists for it. Underneath, it is a derived context, a `WaitGroup` and the first error:

```go
package main

import (
    "context"
    "errors"
    "fmt"
    "sync"
    "time"
)

func main() {
    ctx, cancel := context.WithCancel(context.Background())
    defer cancel()

    var wg sync.WaitGroup
    var once sync.Once
    var firstErr error
    fail := func(err error) { once.Do(func() { firstErr = err; cancel() }) }

    start := time.Now()
    wg.Add(2)
    go func() { // fails quickly
        defer wg.Done()
        time.Sleep(10 * time.Millisecond)
        fail(errors.New("disk full"))
    }()
    go func() { // slow, but listens
        defer wg.Done()
        select {
        case <-time.After(2 * time.Second):
        case <-ctx.Done():
            fail(ctx.Err())
        }
    }()
    wg.Wait()
    fmt.Println(firstErr, time.Since(start) < time.Second)
}
```

```output
disk full true
```

**Walkthrough:**

- `fail` records only the **first** error, using `sync.Once`, and cancels the shared context.
- The slow task sees `ctx.Done()` close and returns long before its 2 seconds. It reports `context canceled` too, but `once` has already recorded "disk full", so that is the error the caller sees.
- `wg.Wait()` makes sure no task is still running when the function returns. Returning early and leaving goroutines behind is the leak this pattern prevents.

## Challenge: safe_store

Write a key/value store that many goroutines can use at once. Protect it with a `sync.RWMutex`:

- `NewStore() *Store`;
- `Set(key string, value int)`; `Get(key string) (int, bool)`;
- `Incr(key string, by int) int` adds `by` (a missing key counts as 0) and returns the new value, as one step;
- `Snapshot() map[string]int` returns a **copy** that later changes don't affect, and that the caller may change freely;
- `Len() int`.

```hint
`type Store struct { mu sync.RWMutex; m map[string]int }`, and `NewStore` makes the map. Without the `make` (or `map[string]int{}`), the first `Set` panics writing to a nil map.
---
Reading methods (`Get`, `Snapshot`, `Len`) use `s.mu.RLock()` / `defer s.mu.RUnlock()`. Writing methods (`Set`, `Incr`) use `Lock` / `Unlock`.
---
`Incr` must hold the lock for both the read and the write: `s.mu.Lock(); defer s.mu.Unlock(); s.m[key] += by; return s.m[key]`. Calling `Get` and then `Set` lets another goroutine slip in between.
```

```challenge
type Store struct {
    // your fields
}

func NewStore() *Store {
    panic("TODO")
}

func (s *Store) Set(key string, value int) {
    panic("TODO")
}

func (s *Store) Get(key string) (int, bool) {
    panic("TODO")
}

func (s *Store) Incr(key string, by int) int {
    panic("TODO")
}

func (s *Store) Snapshot() map[string]int {
    panic("TODO")
}

func (s *Store) Len() int {
    panic("TODO")
}
```

```test
assert func() bool { s := NewStore(); s.Set("a", 5); v, ok := s.Get("a"); _, ok2 := s.Get("zz"); return v == 5 && ok && !ok2 && s.Len() == 1 }()
assert func() bool { s := NewStore(); return s.Incr("n", 3) == 3 && s.Incr("n", -1) == 2 && s.Len() == 1 }()
assert func() bool { s := NewStore(); var wg sync.WaitGroup; for i := 0; i < 50; i++ { wg.Add(1); go func() { defer wg.Done(); for j := 0; j < 200; j++ { s.Incr("hits", 1); s.Get("hits"); s.Len() } }() }; wg.Wait(); v, _ := s.Get("hits"); return v == 10000 }()
assert func() bool { s := NewStore(); s.Set("a", 1); snap := s.Snapshot(); snap["a"] = 99; snap["b"] = 2; s.Set("c", 3); v, _ := s.Get("a"); return v == 1 && s.Len() == 2 && len(snap) == 2 }()
assert func() bool { s := NewStore(); var wg sync.WaitGroup; for i := 0; i < 20; i++ { wg.Add(1); go func(i int) { defer wg.Done(); s.Set(fmt.Sprint("k", i), i); _ = s.Snapshot() }(i) }; wg.Wait(); return s.Len() == 20 && s.Snapshot()["k7"] == 7 }()
```

```solution
import "sync"

type Store struct {
    mu sync.RWMutex
    m  map[string]int
}

func NewStore() *Store {
    return &Store{m: map[string]int{}}
}

func (s *Store) Set(key string, value int) {
    s.mu.Lock()
    defer s.mu.Unlock()
    s.m[key] = value
}

func (s *Store) Get(key string) (int, bool) {
    s.mu.RLock()
    defer s.mu.RUnlock()
    v, ok := s.m[key]
    return v, ok
}

func (s *Store) Incr(key string, by int) int {
    s.mu.Lock()
    defer s.mu.Unlock()
    s.m[key] += by
    return s.m[key]
}

func (s *Store) Snapshot() map[string]int {
    s.mu.RLock()
    defer s.mu.RUnlock()
    out := make(map[string]int, len(s.m))
    for k, v := range s.m {
        out[k] = v
    }
    return out
}

func (s *Store) Len() int {
    s.mu.RLock()
    defer s.mu.RUnlock()
    return len(s.m)
}
```

## Challenge: run_group

Write `func RunGroup(ctx context.Context, tasks ...func(context.Context) error) error`:

- run every task at the same time, each in its own goroutine, passing a context **derived from `ctx`**;
- as soon as any task returns an error, cancel that derived context so the other tasks can stop;
- wait for **all** tasks to return before `RunGroup` returns;
- return the first error that happened (in time), or `nil` if every task succeeded. With no tasks, return `nil`.

```hint
`ctx, cancel := context.WithCancel(ctx)` and `defer cancel()`. Then a `sync.WaitGroup` for the goroutines.
---
Record the first error with a `sync.Once`: `fail := func(err error) { once.Do(func() { first = err; cancel() }) }`, called by each goroutine when its task returns a non-nil error.
---
Pass the loop variable into the goroutine, `go func(t func(context.Context) error) { ... }(t)`, so each goroutine gets its own task. Return `first` after `wg.Wait()`.
```

```challenge
func RunGroup(ctx context.Context, tasks ...func(context.Context) error) error {
    panic("TODO")
}
```

```test
sleepOrStop := func(d time.Duration) func(context.Context) error { return func(ctx context.Context) error { select { case <-time.After(d): return nil; case <-ctx.Done(): return ctx.Err() } } }
failAfter := func(d time.Duration, msg string) func(context.Context) error { return func(ctx context.Context) error { time.Sleep(d); return errors.New(msg) } }
assert RunGroup(context.Background()) == nil && RunGroup(context.Background(), sleepOrStop(time.Millisecond), sleepOrStop(2*time.Millisecond)) == nil
assert func() bool { start := time.Now(); err := RunGroup(context.Background(), sleepOrStop(3*time.Second), failAfter(20*time.Millisecond, "boom"), sleepOrStop(3*time.Second)); return err != nil && err.Error() == "boom" && time.Since(start) < time.Second }()
assert func() bool { err := RunGroup(context.Background(), failAfter(150*time.Millisecond, "late"), failAfter(10*time.Millisecond, "early")); return err != nil && err.Error() == "early" }()
assert func() bool { var done int32; slow := func(ctx context.Context) error { time.Sleep(80 * time.Millisecond); atomic.AddInt32(&done, 1); return nil }; err := RunGroup(context.Background(), slow, failAfter(5*time.Millisecond, "x"), slow); return err != nil && atomic.LoadInt32(&done) == 2 }()
assert func() bool { start := time.Now(); RunGroup(context.Background(), sleepOrStop(100*time.Millisecond), sleepOrStop(100*time.Millisecond), sleepOrStop(100*time.Millisecond)); return time.Since(start) < 250*time.Millisecond }()
assert func() bool { parent, cancel := context.WithTimeout(context.Background(), 30*time.Millisecond); defer cancel(); err := RunGroup(parent, sleepOrStop(3*time.Second)); return errors.Is(err, context.DeadlineExceeded) }()
```

```solution
import (
    "context"
    "sync"
)

func RunGroup(ctx context.Context, tasks ...func(context.Context) error) error {
    ctx, cancel := context.WithCancel(ctx)
    defer cancel()

    var wg sync.WaitGroup
    var once sync.Once
    var first error
    fail := func(err error) {
        once.Do(func() {
            first = err
            cancel()
        })
    }

    for _, t := range tasks {
        wg.Add(1)
        go func(t func(context.Context) error) {
            defer wg.Done()
            if err := t(ctx); err != nil {
                fail(err)
            }
        }(t)
    }
    wg.Wait()
    return first
}
```

## Challenge: retry

Write `func Retry(ctx context.Context, attempts int, delay time.Duration, f func() error) error`:

- call `f` up to `attempts` times (at least once, even if `attempts` is below 1), and return `nil` as soon as it succeeds;
- wait `delay` between attempts, but not after the last one;
- if the context ends while waiting, stop at once and return `ctx.Err()`; also check the context **before** each attempt, so a cancelled context means `f` is never called;
- if every attempt fails, return `fmt.Errorf("after %d attempts: %w", n, lastErr)`, where `n` is how many times `f` ran, so `errors.Is` still finds the last error.

```hint
Loop `for i := 1; i <= attempts; i++`, after `if attempts < 1 { attempts = 1 }`. At the top of each pass, `if err := ctx.Err(); err != nil { return err }`.
---
Wait with `select { case <-time.After(delay): case <-ctx.Done(): return ctx.Err() }`, and only `if i < attempts`.
---
`%w` (not `%v`) in `fmt.Errorf` wraps the error, so `errors.Is(err, theOriginal)` is true for the caller.
```

```challenge
func Retry(ctx context.Context, attempts int, delay time.Duration, f func() error) error {
    panic("TODO")
}
```

```test
errFlaky := errors.New("flaky")
assert func() bool { calls := 0; err := Retry(context.Background(), 5, time.Millisecond, func() error { calls++; if calls < 3 { return errFlaky }; return nil }); return err == nil && calls == 3 }()
assert func() bool { calls := 0; err := Retry(context.Background(), 3, time.Millisecond, func() error { calls++; return errFlaky }); return calls == 3 && err != nil && err.Error() == "after 3 attempts: flaky" && errors.Is(err, errFlaky) }()
assert func() bool { calls := 0; err := Retry(context.Background(), 0, time.Millisecond, func() error { calls++; return errFlaky }); return calls == 1 && err.Error() == "after 1 attempts: flaky" }()
assert func() bool { ctx, cancel := context.WithCancel(context.Background()); cancel(); calls := 0; err := Retry(ctx, 3, time.Millisecond, func() error { calls++; return nil }); return calls == 0 && errors.Is(err, context.Canceled) }()
assert func() bool { ctx, cancel := context.WithTimeout(context.Background(), 40*time.Millisecond); defer cancel(); calls := 0; start := time.Now(); err := Retry(ctx, 5, time.Second, func() error { calls++; return errFlaky }); return calls == 1 && errors.Is(err, context.DeadlineExceeded) && time.Since(start) < 500*time.Millisecond }()
assert func() bool { start := time.Now(); Retry(context.Background(), 3, 100*time.Millisecond, func() error { return errFlaky }); el := time.Since(start); return el >= 190*time.Millisecond && el < 280*time.Millisecond }()
```

```solution
import (
    "context"
    "fmt"
    "time"
)

func Retry(ctx context.Context, attempts int, delay time.Duration, f func() error) error {
    if attempts < 1 {
        attempts = 1
    }
    var lastErr error
    for i := 1; i <= attempts; i++ {
        if err := ctx.Err(); err != nil {
            return err
        }
        if lastErr = f(); lastErr == nil {
            return nil
        }
        if i < attempts {
            select {
            case <-time.After(delay):
            case <-ctx.Done():
                return ctx.Err()
            }
        }
    }
    return fmt.Errorf("after %d attempts: %w", attempts, lastErr)
}
```
