---
series: go-fundamentals
level: 9
title: Capstone, a Concurrent Job Runner
lang: go
---

# Capstone, a Concurrent Job Runner

This level builds one small program in three parts, using everything so far. A **job file** lists jobs, one per line. The program parses it with precise errors (Level 2), keeps the jobs in a priority queue that is safe to share (Levels 5 and 8), and runs them on a pool of workers that obey a context and survive a panicking job (Levels 3 and 8). Each part is a challenge with its own tests. Together they make a tool you could actually use.

The input looks like this:

```text
# id   priority  payload
backup   9   copy /data to /mnt/backup
email    2   send digest
report   5
```

## Part 1: Types First

Start from the data, and from the errors a user will see.

```go
package main

import (
    "errors"
    "fmt"
    "strconv"
    "strings"
)

type Job struct {
    ID       string
    Priority int
    Payload  string
}

type ParseError struct {
    Line int
    Msg  string
}

func (e *ParseError) Error() string { return fmt.Sprintf("line %d: %s", e.Line, e.Msg) }

func parseLine(n int, line string) (Job, error) {
    f := strings.Fields(line)
    if len(f) < 2 {
        return Job{}, &ParseError{n, `expected "id priority [payload]"`}
    }
    p, err := strconv.Atoi(f[1])
    if err != nil {
        return Job{}, &ParseError{n, fmt.Sprintf("bad priority %q", f[1])}
    }
    return Job{ID: f[0], Priority: p, Payload: strings.Join(f[2:], " ")}, nil
}

func main() {
    j, err := parseLine(1, "backup   9   copy /data   now")
    fmt.Printf("%+v %v\n", j, err)

    _, err = parseLine(4, "email high")
    fmt.Println(err)

    var pe *ParseError
    if errors.As(err, &pe) {
        fmt.Println("fix line", pe.Line)
    }
}
```

```output
{ID:backup Priority:9 Payload:copy /data now} <nil>
line 4: bad priority "high"
fix line 4
```

**Walkthrough:**

- `strings.Fields` splits on any run of spaces or tabs, so a hand-aligned file parses. `strings.Join(f[2:], " ")` rebuilds the payload with single spaces. With only two fields, `f[2:]` is empty and the payload is `""`.
- `ParseError` keeps the line number as a **field**, not just inside the message. A caller can use `errors.As` to read it, for example to highlight the line in an editor.
- `Error` has a pointer receiver, and the functions return `&ParseError{...}`. The `%q` verb puts quotes around the bad value, so an empty or space-filled value is still visible in the message.
- `%+v` prints a struct with its field names: handy for debugging.

```check
`ParseJobs` declares `var perr *ParseError` at the top, sets it when a line is bad, and ends with `return jobs, perr`. A caller writes `if err != nil`. What happens on a valid file?
- [ ] It works: `perr` is nil, so `err` is nil :: This is Level 6's trap. A nil `*ParseError` stored in an `error` is a non-nil interface.
- [x] `err != nil` is true even though nothing went wrong :: Return the literal `nil` on success: `return jobs, nil`. Only return `perr` from the branch that set it.
- [ ] It doesn't compile, because `*ParseError` is not an `error` :: It is: the pointer has the `Error` method, so it fits `error`, which is exactly why the trap compiles.
```

## Part 2: Order Without Surprises

The queue gives out the highest priority first. Among equal priorities, the job that came first goes first. That is called a **stable** order, and the standard library has it ready-made:

```go
package main

import (
    "fmt"
    "sort"
)

type Job struct {
    ID       string
    Priority int
}

func main() {
    jobs := []Job{{"a", 1}, {"b", 5}, {"c", 1}, {"d", 5}, {"e", 3}}
    sort.SliceStable(jobs, func(i, j int) bool { return jobs[i].Priority > jobs[j].Priority })
    var ids []string
    for _, j := range jobs {
        ids = append(ids, j.ID)
    }
    fmt.Println(ids)
}
```

```output
[b d e a c]
```

**Walkthrough:**

- The `less` function says "i comes before j when its priority is higher", so the sort is from high to low.
- `SliceStable` keeps equal elements in their original order: `b` before `d`, `a` before `c`. Plain `sort.Slice` may swap them, and does so unpredictably. Users notice that as "my jobs run in a random order".
- A queue that keeps receiving jobs can't sort just once. Part 2's challenge gives each pushed job a **sequence number** and compares `(priority, sequence)` instead, which gives the same stable order however the jobs arrive.

## Part 3: Running, Cancelling, Surviving

The runner combines three things from earlier levels:

- **A worker pool** (Level 3): a channel of jobs and `workers` goroutines that take from it, so at most `workers` jobs run at once.
- **A context** (Level 8): each worker checks `ctx.Err()` before *starting* a job. A job that has already started gets the context too, and may stop early. A job that hasn't started is reported as skipped instead of being run.
- **recover** (Level 2): one panicking handler must not crash the whole runner. Each job runs inside a small function with `defer func() { if r := recover(); r != nil { ... } }()`, which turns the panic into a failure for that one job.

Results come back from many goroutines at once, so the report is protected by a mutex. It is sorted at the end, so the output is the same on every run, whichever worker happened to finish first.

```check
Why does the runner sort `Done` and `Skipped` before returning them?
- [ ] Sorting makes the jobs run faster :: The sort happens after everything has run; it only changes how the result is presented.
- [x] Completion order depends on scheduling, so sorting makes the report the same on every run, and therefore testable :: Anything gathered from concurrent goroutines arrives in a timing-dependent order. Sorting or keying the results is what makes them comparable.
- [ ] Go requires slices built by several goroutines to be sorted :: Go requires no such thing. What it requires is that the appends are protected, here by the mutex.
```

## Challenge: parse_jobs

Write `func ParseJobs(input string) ([]Job, error)`, plus the `Error` method of `*ParseError`, which gives `line N: message`.

- Split the input into lines. Skip lines that are blank after trimming, and lines whose trimmed text starts with `#`. Line numbers count every line, starting at 1.
- Each line is `id priority [payload...]`, split with `strings.Fields`. The payload is the remaining fields joined with single spaces, or `""`.
- Stop at the **first** problem and return `nil` jobs and a `*ParseError` with one of these messages:
  - fewer than two fields → `expected "id priority [payload]"`;
  - the priority isn't an integer → `bad priority "x"`;
  - the priority is outside 0–9 → `priority 12 out of range 0-9`;
  - the id was already used → `duplicate id "a"`.
- On success, return the jobs in file order and a true `nil` error. Input with no jobs gives an empty (or nil) slice and `nil`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`for i, line := range strings.Split(input, "\n") { n := i + 1; t := strings.TrimSpace(line); if t == "" || strings.HasPrefix(t, "#") { continue } ... }`.
---
Keep `seen := map[string]bool{}` for the duplicate check. Build the messages with `fmt.Sprintf("bad priority %q", f[1])`, `fmt.Sprintf("priority %d out of range 0-9", p)` and `fmt.Sprintf("duplicate id %q", f[0])`.
---
Return `nil, &ParseError{n, msg}` for a problem, and `jobs, nil` at the end. Never return a `*ParseError` variable that might be nil.
```

```challenge
type Job struct {
    ID       string
    Priority int
    Payload  string
}

type ParseError struct {
    Line int
    Msg  string
}

func (e *ParseError) Error() string {
    panic("TODO")
}

func ParseJobs(input string) ([]Job, error) {
    panic("TODO")
}
```

```test
assert func() bool { js, err := ParseJobs("# jobs\nbackup 9 copy  /data now\n\n  email\t2\nreport 5\n"); return err == nil && len(js) == 3 && fmt.Sprintf("%+v", js[0]) == "{ID:backup Priority:9 Payload:copy /data now}" && js[1].ID == "email" && js[1].Payload == "" && js[2].Priority == 5 }()
assert func() bool { js, err := ParseJobs("a 1\nb high\nc 2"); var pe *ParseError; return js == nil && errors.As(err, &pe) && pe.Line == 2 && err.Error() == `line 2: bad priority "high"` }()
assert func() bool { _, e1 := ParseJobs("\n\n   # x\nsolo"); _, e2 := ParseJobs("a 12"); _, e3 := ParseJobs("a -1 x"); return e1.Error() == `line 4: expected "id priority [payload]"` && e2.Error() == "line 1: priority 12 out of range 0-9" && e3.Error() == "line 1: priority -1 out of range 0-9" }()
assert func() bool { _, err := ParseJobs("a 1\nb 2\na 3\nzz"); return err != nil && err.Error() == `line 3: duplicate id "a"` }()
assert func() bool { js, err := ParseJobs(""); js2, err2 := ParseJobs("# only comments\n   \n"); return err == nil && len(js) == 0 && err2 == nil && len(js2) == 0 }()
assert (&ParseError{7, "oops"}).Error() == "line 7: oops"
```

```solution
import (
    "fmt"
    "strconv"
    "strings"
)

type Job struct {
    ID       string
    Priority int
    Payload  string
}

type ParseError struct {
    Line int
    Msg  string
}

func (e *ParseError) Error() string {
    return fmt.Sprintf("line %d: %s", e.Line, e.Msg)
}

func ParseJobs(input string) ([]Job, error) {
    var jobs []Job
    seen := map[string]bool{}
    for i, line := range strings.Split(input, "\n") {
        n := i + 1
        t := strings.TrimSpace(line)
        if t == "" || strings.HasPrefix(t, "#") {
            continue
        }
        f := strings.Fields(t)
        if len(f) < 2 {
            return nil, &ParseError{n, `expected "id priority [payload]"`}
        }
        p, err := strconv.Atoi(f[1])
        if err != nil {
            return nil, &ParseError{n, fmt.Sprintf("bad priority %q", f[1])}
        }
        if p < 0 || p > 9 {
            return nil, &ParseError{n, fmt.Sprintf("priority %d out of range 0-9", p)}
        }
        if seen[f[0]] {
            return nil, &ParseError{n, fmt.Sprintf("duplicate id %q", f[0])}
        }
        seen[f[0]] = true
        jobs = append(jobs, Job{ID: f[0], Priority: p, Payload: strings.Join(f[2:], " ")})
    }
    return jobs, nil
}
```

## Challenge: job_queue

Write a priority queue that many goroutines can share:

- `NewQueue() *Queue`; `Push(j Job)`; `Len() int`;
- `Pop() (Job, bool)` removes and returns the job with the **highest** priority. Among equal priorities it returns the one pushed **first**. An empty queue returns `Job{}, false`;
- `Drain() []Job` pops everything, in that order, and leaves the queue empty.

Every method must be safe to call from several goroutines at once.

```hint
Store entries with a sequence number: `type entry struct { job Job; seq int }`, plus `items []entry`, `next int` and `mu sync.Mutex` in `Queue`. `Push` takes the lock, appends `entry{j, q.next}` and increments `next`.
---
`Pop` (under the lock) scans for the best index: entry `a` beats `b` when `a.job.Priority > b.job.Priority`, or the priorities are equal and `a.seq < b.seq`. Remove it with `append(q.items[:i], q.items[i+1:]...)`.
---
`Drain` must not call `Pop` while holding the lock: `sync.Mutex` is not re-entrant, so locking twice from the same goroutine deadlocks. Either loop on `Pop` without locking in `Drain`, or write a `popLocked` helper that both call.
```

```challenge
type Job struct {
    ID       string
    Priority int
    Payload  string
}

type Queue struct {
    // your fields
}

func NewQueue() *Queue {
    panic("TODO")
}

func (q *Queue) Push(j Job) {
    panic("TODO")
}

func (q *Queue) Pop() (Job, bool) {
    panic("TODO")
}

func (q *Queue) Len() int {
    panic("TODO")
}

func (q *Queue) Drain() []Job {
    panic("TODO")
}
```

```test
ids := func(js []Job) string { s := ""; for _, j := range js { s += j.ID }; return s }
assert func() bool { q := NewQueue(); for _, j := range []Job{{"a", 1, ""}, {"b", 5, ""}, {"c", 1, ""}, {"d", 5, ""}, {"e", 3, ""}} { q.Push(j) }; return q.Len() == 5 && ids(q.Drain()) == "bdeac" && q.Len() == 0 }()
assert func() bool { q := NewQueue(); _, ok := q.Pop(); q.Push(Job{"x", 0, "p"}); j, ok2 := q.Pop(); _, ok3 := q.Pop(); return !ok && ok2 && j.Payload == "p" && !ok3 }()
assert func() bool { q := NewQueue(); q.Push(Job{"a", 2, ""}); q.Push(Job{"b", 2, ""}); j1, _ := q.Pop(); q.Push(Job{"c", 2, ""}); q.Push(Job{"d", 9, ""}); return j1.ID == "a" && ids(q.Drain()) == "dbc" }()
assert func() bool { q := NewQueue(); var wg sync.WaitGroup; for i := 0; i < 40; i++ { wg.Add(1); go func(i int) { defer wg.Done(); q.Push(Job{fmt.Sprint(i), i % 10, ""}) }(i) }; wg.Wait(); js := q.Drain(); for k := 1; k < len(js); k++ { if js[k].Priority > js[k-1].Priority { return false } }; return len(js) == 40 && js[0].Priority == 9 }()
assert func() bool { q := NewQueue(); for i := 0; i < 100; i++ { q.Push(Job{fmt.Sprint(i), 1, ""}) }; var wg sync.WaitGroup; var mu sync.Mutex; got := map[string]bool{}; for w := 0; w < 8; w++ { wg.Add(1); go func() { defer wg.Done(); for { j, ok := q.Pop(); if !ok { return }; mu.Lock(); got[j.ID] = true; mu.Unlock() } }() }; wg.Wait(); return len(got) == 100 && q.Len() == 0 }()
```

```solution
import "sync"

type Job struct {
    ID       string
    Priority int
    Payload  string
}

type entry struct {
    job Job
    seq int
}

type Queue struct {
    mu    sync.Mutex
    items []entry
    next  int
}

func NewQueue() *Queue {
    return &Queue{}
}

func (q *Queue) Push(j Job) {
    q.mu.Lock()
    defer q.mu.Unlock()
    q.items = append(q.items, entry{j, q.next})
    q.next++
}

func (q *Queue) popLocked() (Job, bool) {
    if len(q.items) == 0 {
        return Job{}, false
    }
    best := 0
    for i, e := range q.items {
        b := q.items[best]
        if e.job.Priority > b.job.Priority || (e.job.Priority == b.job.Priority && e.seq < b.seq) {
            best = i
        }
    }
    j := q.items[best].job
    q.items = append(q.items[:best], q.items[best+1:]...)
    return j, true
}

func (q *Queue) Pop() (Job, bool) {
    q.mu.Lock()
    defer q.mu.Unlock()
    return q.popLocked()
}

func (q *Queue) Len() int {
    q.mu.Lock()
    defer q.mu.Unlock()
    return len(q.items)
}

func (q *Queue) Drain() []Job {
    q.mu.Lock()
    defer q.mu.Unlock()
    var out []Job
    for {
        j, ok := q.popLocked()
        if !ok {
            return out
        }
        out = append(out, j)
    }
}
```

## Challenge: run_jobs

Write `func RunJobs(ctx context.Context, jobs []Job, workers int, handle func(context.Context, Job) error) Report`:

- start jobs in priority order: highest first, and equal priorities in input order;
- run them on `workers` goroutines (a value below 1 counts as 1), so at most that many handlers run at once;
- just before starting a job, a worker checks `ctx`. If it has ended, the job is **skipped**: its handler is not called;
- a handler that returns an error puts `Failed[id] = err.Error()`. A handler that **panics** puts `Failed[id] = fmt.Sprint("panic: ", value)`, and the runner carries on. Otherwise the job is **done**;
- return once every job is done, failed or skipped. `Done` and `Skipped` are sorted alphabetically, and `Failed` is never nil.

```hint
Copy and order the jobs: `order := append([]Job(nil), jobs...)` then `sort.SliceStable(order, func(i, j int) bool { return order[i].Priority > order[j].Priority })`. Send them all into a channel buffered to `len(order)`, then close it.
---
Each worker: `for j := range ch { if ctx.Err() != nil { record skipped; continue }; err := safeRun(j); record done or failed }`. Guard the report with a `sync.Mutex`, and wait for the workers with a `sync.WaitGroup`.
---
`safeRun := func(j Job) (err error) { defer func() { if r := recover(); r != nil { err = fmt.Errorf("panic: %v", r) } }(); return handle(ctx, j) }`. Make `Failed: map[string]string{}` up front, and `sort.Strings` both lists at the end.
```

```challenge
type Job struct {
    ID       string
    Priority int
    Payload  string
}

type Report struct {
    Done    []string
    Failed  map[string]string
    Skipped []string
}

func RunJobs(ctx context.Context, jobs []Job, workers int, handle func(context.Context, Job) error) Report {
    panic("TODO")
}
```

```test
mk := func(spec string) []Job { var js []Job; for _, f := range strings.Fields(spec) { js = append(js, Job{ID: f[:1], Priority: int(f[1] - '0')}) }; return js }
assert func() bool { var order []string; r := RunJobs(context.Background(), mk("a1 b5 c1 d5 e3"), 1, func(ctx context.Context, j Job) error { order = append(order, j.ID); return nil }); return strings.Join(order, "") == "bdeac" && fmt.Sprint(r.Done) == "[a b c d e]" && r.Failed != nil && len(r.Failed) == 0 && len(r.Skipped) == 0 }()
assert func() bool { start := time.Now(); r := RunJobs(context.Background(), mk("a1 b1 c1 d1"), 4, func(ctx context.Context, j Job) error { time.Sleep(100 * time.Millisecond); return nil }); return len(r.Done) == 4 && time.Since(start) < 250*time.Millisecond }()
assert func() bool { var running, peak int32; RunJobs(context.Background(), mk("a1 b1 c1 d1 e1 f1"), 2, func(ctx context.Context, j Job) error { n := atomic.AddInt32(&running, 1); for { p := atomic.LoadInt32(&peak); if n <= p || atomic.CompareAndSwapInt32(&peak, p, n) { break } }; time.Sleep(20 * time.Millisecond); atomic.AddInt32(&running, -1); return nil }); return atomic.LoadInt32(&peak) == 2 }()
assert func() bool { r := RunJobs(context.Background(), mk("a1 b2 c3"), 0, func(ctx context.Context, j Job) error { if j.ID == "b" { return errors.New("disk full") }; if j.ID == "c" { panic("bad payload") }; return nil }); return fmt.Sprint(r.Done) == "[a]" && r.Failed["b"] == "disk full" && r.Failed["c"] == "panic: bad payload" }()
assert func() bool { ctx, cancel := context.WithCancel(context.Background()); defer cancel(); r := RunJobs(ctx, mk("a9 b8 c7 d6"), 1, func(ctx context.Context, j Job) error { if j.ID == "b" { cancel() }; return nil }); return fmt.Sprint(r.Done) == "[a b]" && fmt.Sprint(r.Skipped) == "[c d]" }()
assert func() bool { ctx, cancel := context.WithCancel(context.Background()); cancel(); calls := 0; r := RunJobs(ctx, mk("z1 y2"), 3, func(ctx context.Context, j Job) error { calls++; return nil }); r2 := RunJobs(context.Background(), nil, 2, nil); return calls == 0 && fmt.Sprint(r.Skipped) == "[y z]" && len(r2.Done) == 0 && r2.Failed != nil }()
```

```solution
import (
    "context"
    "fmt"
    "sort"
    "sync"
)

type Job struct {
    ID       string
    Priority int
    Payload  string
}

type Report struct {
    Done    []string
    Failed  map[string]string
    Skipped []string
}

func RunJobs(ctx context.Context, jobs []Job, workers int, handle func(context.Context, Job) error) Report {
    if workers < 1 {
        workers = 1
    }
    order := append([]Job(nil), jobs...)
    sort.SliceStable(order, func(i, j int) bool { return order[i].Priority > order[j].Priority })

    ch := make(chan Job, len(order))
    for _, j := range order {
        ch <- j
    }
    close(ch)

    rep := Report{Failed: map[string]string{}}
    var mu sync.Mutex
    safeRun := func(j Job) (err error) {
        defer func() {
            if r := recover(); r != nil {
                err = fmt.Errorf("panic: %v", r)
            }
        }()
        return handle(ctx, j)
    }

    var wg sync.WaitGroup
    for w := 0; w < workers; w++ {
        wg.Add(1)
        go func() {
            defer wg.Done()
            for j := range ch {
                if ctx.Err() != nil {
                    mu.Lock()
                    rep.Skipped = append(rep.Skipped, j.ID)
                    mu.Unlock()
                    continue
                }
                err := safeRun(j)
                mu.Lock()
                if err != nil {
                    rep.Failed[j.ID] = err.Error()
                } else {
                    rep.Done = append(rep.Done, j.ID)
                }
                mu.Unlock()
            }
        }()
    }
    wg.Wait()
    sort.Strings(rep.Done)
    sort.Strings(rep.Skipped)
    return rep
}
```
