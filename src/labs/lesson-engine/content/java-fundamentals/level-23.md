---
series: java-fundamentals
level: 23
title: Multithreading Basics
lang: java
---

# Multithreading Basics

Every program in this course has run one instruction at a time, in one single, continuous stream — a single **thread**. Java can run several threads at once, genuinely in parallel on a multi-core machine, or interleaved on a single core — real concurrency, with a real, new category of bug (two threads touching the same data at the same time) that this lesson also covers how to prevent.

## Starting a Thread

```java
public class Main {
    public static void main(String[] args) throws InterruptedException {
        Thread t = new Thread(() -> {
            System.out.println("Running in a new thread");
        });
        t.start();
        t.join();
        System.out.println("Main thread continues");
    }
}
```

```text
Running in a new thread
Main thread continues
```

`new Thread(() -> { ... })` — the lambda (Level 14) is the code the new thread will run; `Thread` itself accepts a `Runnable` (a functional interface with exactly one abstract method, `run()`, taking nothing and returning nothing — the lambda's shape matches it exactly).

`t.start();` — actually begins running the thread's code, genuinely concurrently with whatever `main`'s own thread does next. Note: calling `t.run()` directly, instead of `t.start()`, would just run the lambda's code synchronously on the *current* thread — `start()` is what actually creates and launches a new one.

`t.join();` — pauses `main`'s own thread until `t` finishes completely. Without it, `"Main thread continues"` could print *before* `"Running in a new thread"` does, or interleaved strangely with it — the two threads would have no guaranteed order relative to each other at all. `throws InterruptedException` — `join()` is a real, checked-exception-throwing call (Level 10): another thread could theoretically interrupt the waiting thread before `t` finishes.

## Runnable, and Naming a Thread

```java
public class Main {
    static class Counter implements Runnable {
        public void run() {
            System.out.println("Counter thread: " + Thread.currentThread().getName());
        }
    }

    public static void main(String[] args) throws InterruptedException {
        Thread t = new Thread(new Counter(), "worker-1");
        t.start();
        t.join();
        System.out.println("Done: " + Thread.currentThread().getName());
    }
}
```

```text
Counter thread: worker-1
Done: main
```

`class Counter implements Runnable` — the same shape as the previous example's lambda, written out as a full class instead (Level 12's `implements`, applied to `Runnable` specifically) — a real, common pattern for a task that needs its own fields or several methods, more than a single lambda expression can comfortably hold.

`new Thread(new Counter(), "worker-1")` — the second constructor argument names the thread. `Thread.currentThread().getName()` — asks whichever thread is currently executing this exact line for its own name; inside `Counter.run()`, that's `"worker-1"`; back in `main` after `t.join()`, it's `"main"` — the name Java gives the thread every program starts on automatically.

```check
What is the difference between `t.start()` and `t.run()` on a `Thread`?
- [x] `start()` runs the task on a new thread; `run()` just calls the method on the current thread, like any other method :: Calling `run()` by mistake gives correct results with no concurrency at all, which makes it a quiet bug.
- [ ] None: both start the thread :: `run()` is an ordinary method call; only `start()` creates the new thread.
- [ ] `run()` waits for the thread to finish :: That is `join()`.
```

```check
A thread writes its result into `results[0]`. Right after `t.start()`, `main` reads `results[0]`. What does it see?
- [ ] Always the result :: `start()` returns immediately; the thread may not even have begun.
- [x] Possibly still 0: `main` must call `t.join()` to wait for the thread to finish before reading :: `join()` also guarantees that `main` sees everything the thread wrote.
- [ ] It throws, because the thread is still running :: Nothing stops `main` from reading; it just may read too early.
```

```check
What is the difference between `t.start()` and `t.run()` on a `Thread`?
- [x] `start()` runs the task on a new thread; `run()` just calls the method on the current thread, like any other method :: Calling `run()` by mistake gives correct results with no concurrency at all, which makes it a quiet bug.
- [ ] None: both start the thread :: `run()` is an ordinary method call; only `start()` creates the new thread.
- [ ] `run()` waits for the thread to finish :: That is `join()`.
```

```check
A thread writes its result into `results[0]`. Right after `t.start()`, `main` reads `results[0]`. What does it see?
- [ ] Always the result :: `start()` returns immediately; the thread may not even have begun.
- [x] Possibly still 0: `main` must call `t.join()` to wait for the thread to finish before reading :: `join()` also guarantees that `main` sees everything the thread wrote.
- [ ] It throws, because the thread is still running :: Nothing stops `main` from reading; it just may read too early.
```

## A Real Race Condition, and synchronized

```java
public class Main {
    static int counter = 0;

    static synchronized void increment() {
        counter++;
    }

    public static void main(String[] args) throws InterruptedException {
        Thread[] threads = new Thread[10];
        for (int i = 0; i < 10; i++) {
            threads[i] = new Thread(() -> {
                for (int j = 0; j < 1000; j++) increment();
            });
        }
        for (Thread t : threads) t.start();
        for (Thread t : threads) t.join();
        System.out.println(counter);
    }
}
```

```text
10000
```

`counter++` — looks like one operation, but is really three: read `counter`'s current value, add `1`, write the new value back. With `10` threads each doing this `1000` times with no protection, two threads can genuinely read the *same* current value before either writes back — one increment gets silently lost. This is a **race condition**: the final result depends on unpredictable timing, and without `synchronized`, this exact program can (and, run enough times, eventually will) print something less than `10000`.

`static synchronized void increment()` — `synchronized` ensures only *one* thread can be running this method on `Main`'s class-level lock at any given moment; every other thread calling `increment()` at the same time genuinely waits its turn. This is what makes the read-add-write-back sequence effectively **atomic** — indivisible from every other thread's point of view — and guarantees exactly `10000` here, deterministically, every single run.

**CS lens:** `synchronized` works by acquiring a **lock** before running the protected code, and releasing it afterward — any other thread trying to acquire the same lock simply blocks until it's free. This is the fundamental mechanism behind nearly every concurrency-safety tool in nearly every language with real threads — Python's GIL sidesteps the exact problem `synchronized` solves in a different way; C#'s `lock` keyword (if this course's C# curriculum has been taken) is functionally the same idea, different syntax.

**SE lens:** `synchronized` isn't free — every thread waiting for a lock is a thread doing no useful work, and overusing it can turn supposedly-parallel code into something that runs barely faster than a single thread, defeating the entire purpose of threading in the first place. The real engineering judgment is identifying exactly which *shared, mutable* state genuinely needs protecting (`counter` here) and synchronizing only that — code that touches purely local, per-thread data (like each lambda's own `j` loop variable above) never needs it at all.

## Challenge: parallel_sum

Write `static long parallelSum(int[] nums, int threads) throws InterruptedException`. It splits `nums` into `threads` chunks as evenly as possible, sums each chunk on its own `Thread`, waits for them all with `join()`, and returns the total.

- Each thread writes its partial sum into its own slot of a shared `long[]` of size `threads`. A lambda can't reassign a local variable, but it can change an array element, and separate slots mean no two threads write to the same place.
- Use `long`: a million large `int`s can add up to more than an `int` holds.
- `threads` less than 1 throws `IllegalArgumentException`. More threads than numbers is fine; some chunks are simply empty.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Chunk size: `int chunk = (nums.length + threads - 1) / threads;` (division rounding up). Thread `t` covers `from = Math.min(nums.length, t * chunk)` up to `to = Math.min(nums.length, from + chunk)`.
---
Inside the loop, copy the loop counter to a new variable (`int slot = t;`) before the lambda uses it. The lambda can only use variables that never change, and `t` changes.
---
Start every thread first, then join every thread. If you join inside the same loop that starts them, each thread finishes before the next one starts, and the work runs one chunk at a time.
```

```challenge
static long parallelSum(int[] nums, int threads) throws InterruptedException {
    // TODO
    throw new UnsupportedOperationException("TODO");
}
```

```test
class Run { static boolean refused() { try { parallelSum(new int[]{1}, 0); return false; } catch (IllegalArgumentException e) { return true; } catch (Exception e) { return false; } } }
assert parallelSum(new int[]{1, 2, 3, 4}, 2) == 10 && parallelSum(new int[]{}, 3) == 0 && parallelSum(new int[]{5}, 1) == 5
assert parallelSum(new int[]{-1, -2, -3}, 2) == -6 && parallelSum(new int[]{1, 2, 3, 4, 5, 6, 7}, 3) == 28
assert parallelSum(new int[]{7, 8}, 5) == 15 && parallelSum(IntStream.rangeClosed(1, 1000).toArray(), 7) == 500500
assert parallelSum(IntStream.generate(() -> Integer.MAX_VALUE).limit(1000).toArray(), 4) == 1000L * Integer.MAX_VALUE
assert Run.refused()
```

```solution
static long parallelSum(int[] nums, int threads) throws InterruptedException {
    if (threads < 1) throw new IllegalArgumentException("need at least one thread");
    long[] partial = new long[threads];
    Thread[] workers = new Thread[threads];
    int chunk = (nums.length + threads - 1) / threads;
    for (int t = 0; t < threads; t++) {
        int from = Math.min(nums.length, t * chunk);
        int to = Math.min(nums.length, from + chunk);
        int slot = t;
        workers[t] = new Thread(() -> {
            long s = 0;
            for (int i = from; i < to; i++) s += nums[i];
            partial[slot] = s;
        });
        workers[t].start();
    }
    for (Thread w : workers) w.join();
    long total = 0;
    for (long p : partial) total += p;
    return total;
}
```

## Challenge: safe_counter

`count++` looks like one step but is three: read the value, add one, write it back. When two threads interleave those steps, increments are lost. Write a `class Counter` that is safe to share:

- `void increment()` and `int get()`, both `synchronized`, so only one thread at a time can be inside either method.
- `static int race(int threads, int perThread) throws InterruptedException`: creates one `Counter`, starts `threads` threads that each call `increment()` `perThread` times, joins them all, and returns `get()`.

The test runs 8 threads × 100,000 increments and expects exactly 800,000. Without `synchronized`, the result is almost always lower, and different on each run.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`synchronized void increment() { count++; }`. `get()` needs `synchronized` too: without it, a thread might read an old value.
---
In `race`: `Counter c = new Counter(); Thread[] ts = new Thread[threads];`. Each thread runs `() -> { for (int i = 0; i < perThread; i++) c.increment(); }`.
---
Start them all, then `for (Thread t : ts) t.join();`, then `return c.get();`.
```

```challenge
class Counter {
    // TODO
}
```

```test
Counter c = new Counter();
c.increment(); c.increment();
assert c.get() == 2 && new Counter().get() == 0
assert Counter.race(8, 100_000) == 800_000
assert Counter.race(1, 5) == 5 && Counter.race(4, 0) == 0
assert Counter.race(16, 50_000) == 800_000
assert Arrays.stream(Counter.class.getDeclaredMethods()).filter(m -> m.getName().equals("increment")).allMatch(m -> java.lang.reflect.Modifier.isSynchronized(m.getModifiers()))
```

```solution
class Counter {
    private int count;

    synchronized void increment() {
        count++;
    }

    synchronized int get() {
        return count;
    }

    static int race(int threads, int perThread) throws InterruptedException {
        Counter c = new Counter();
        Thread[] ts = new Thread[threads];
        for (int t = 0; t < threads; t++) {
            ts[t] = new Thread(() -> {
                for (int i = 0; i < perThread; i++) c.increment();
            });
            ts[t].start();
        }
        for (Thread t : ts) t.join();
        return c.get();
    }
}
```

## Challenge: run_each

Write `static int[] runEach(List<IntSupplier> jobs) throws InterruptedException`. It runs every job on its own thread **at the same time** and returns their results in the order of the list, not the order they finished.

`IntSupplier` is a functional interface whose one method, `getAsInt()`, returns an `int`. The test gives four jobs that each take 150 ms, and expects them all done in well under 600 ms. Running them one after another would take at least 600 ms.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Make an `int[] results = new int[jobs.size()];` and a `Thread[]` of the same size. Thread `i` runs `results[slot] = jobs.get(slot).getAsInt();`, where `slot` is a copy of `i`.
---
Start all the threads in one loop, and join them in a second loop. Joining inside the first loop runs the jobs one at a time.
---
Each thread writes only its own slot, so the threads don't share anything that needs `synchronized`. `join()` makes the results visible to the caller.
```

```challenge
static int[] runEach(List<IntSupplier> jobs) throws InterruptedException {
    // TODO
    throw new UnsupportedOperationException("TODO");
}
```

```test
class Slow { static IntSupplier job(int v, int ms) { return () -> { try { Thread.sleep(ms); } catch (InterruptedException e) { } return v; }; } }
class Run { static long timed() throws InterruptedException { long t0 = System.nanoTime(); int[] r = runEach(List.of(Slow.job(1, 150), Slow.job(2, 150), Slow.job(3, 150), Slow.job(4, 150))); long ms = (System.nanoTime() - t0) / 1_000_000; return Arrays.equals(r, new int[]{1, 2, 3, 4}) ? ms : -1; } }
assert Arrays.equals(runEach(List.of(() -> 7, () -> 8)), new int[]{7, 8}) && runEach(List.of()).length == 0
assert Arrays.equals(runEach(List.of(Slow.job(1, 200), Slow.job(2, 10), Slow.job(3, 100))), new int[]{1, 2, 3})
assert Run.timed() >= 140 && Run.timed() < 450
assert runEach(List.of(() -> Thread.currentThread().getName().equals("main") ? 0 : 1))[0] == 1
```

```solution
static int[] runEach(List<IntSupplier> jobs) throws InterruptedException {
    int[] results = new int[jobs.size()];
    Thread[] threads = new Thread[jobs.size()];
    for (int i = 0; i < threads.length; i++) {
        int slot = i;
        threads[i] = new Thread(() -> results[slot] = jobs.get(slot).getAsInt());
        threads[i].start();
    }
    for (Thread t : threads) t.join();
    return results;
}
```
