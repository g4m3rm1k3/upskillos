const lesson = {
  id: "cpp-4-007",
  slug: "profiling",
  chapter: "cpp-4",
  order: 7,
  title: "Performance and Profiling",
  subtitle: "chrono benchmarking, gprof, perf, cache effects, AoS vs SoA, compiler hints",
  tags: ["c++", "cpp", "profiling", "performance", "gprof", "perf", "cache", "AoS", "SoA", "optimization"],
  aliases: [
    "c++ profiling",
    "c++ performance",
    "c++ gprof",
    "c++ perf",
    "c++ cache optimization",
    "c++ optimization",
  ],

  hook: `Premature optimization is the root of all evil — but so is ignoring performance until it's a crisis. Professional C++ developers measure first, optimize second. A profiler tells you exactly which 10% of code uses 90% of the time. Understanding cache behavior, data layout (AoS vs SoA), and compiler optimizations turns a slow program into a fast one without guessing.`,

  mentalModel: [
    "**Profile before optimizing.** Measure with `std::chrono::steady_clock` for micro-benchmarks, `gprof` for function-level profiles, `perf` for CPU hardware counters. Optimization without measurement is guessing. The hot path is almost never where you think it is.",
    "**Cache is king.** Modern CPUs execute faster than memory. A cache miss (accessing memory not in L1/L2) costs ~100ns — hundreds of operations. Dense, sequential data structures (arrays, not linked lists) are cache-friendly. Struct of Arrays (SoA) beats Array of Structs (AoS) for data-parallel loops.",
    "**Compilers optimize aggressively at `-O2`/`-O3`.** Inlining, loop unrolling, SIMD vectorization, dead code elimination. Help the compiler: use `const`, avoid aliasing (use `__restrict__`), use `[[likely]]`/`[[unlikely]]` for branches, and avoid virtual dispatch in hot loops.",
  ],

  intuition: {
    prose: [
      "**The memory hierarchy is the performance story.** L1 cache: ~1ns, 64KB. L2: ~4ns, 256KB. L3: ~10ns, 8MB. RAM: ~100ns, GB. A tight loop over a `vector<int>` is L1-resident — very fast. The same loop over a `list<int>` follows pointers — each node potentially a cache miss. This is why `std::vector` beats `std::list` for almost everything despite worse asymptotic 'theory'.",
    ],
    visualizations: [
      {
        id: "CppLab",
        mathBridge: "**Benchmarking with chrono — run it then explore:**\n\n- Run 5 times: are the timings stable? (cache warming effects on first run)\n- Make the vector small (10,000) and repeat the sums a thousand times. Jumping now costs little: everything fits in the cache.\n- `accumulate` vs manual loop: does the compiler generate the same code at -O2? (probably yes)\n- Compare `vector<int>` sequential vs `list<int>` sequential — measure the cache miss penalty.",
        props: {
          program: "profiling/bench-chrono",
        },
      },
      {
        id: "CppLab",
        mathBridge: "**Cache and data layout — run it then explore:**\n\n- AoS: struct has 6 floats, loop only uses 3 — 50% of each cache line is wasted.\n- SoA: position arrays are contiguous — full cache lines used for positions.\n- Benchmark AoS vs SoA position-sum loop with 1M particles — measure the speedup.\n- `reserve(n)` before push_back loop: count the reallocations without it (log2(n) reallocations).",
        props: {
          program: "profiling/perf-patterns",
        },
      },
    ],
  },

  rigor: {
    prose: [
      "**gprof gives function-level timing. perf gives hardware counter data.** `gprof` instruments function calls — good for finding hot functions. `perf stat` gives cache misses, branch mispredictions, IPC (instructions per cycle). `perf record` + `perf report` gives a call graph with hardware event sampling. For branch-heavy code, `perf stat -e branch-misses` is more informative than raw time.",
      "**Compiler optimizations change what you measure.** At `-O0`, loops aren't vectorized, functions aren't inlined, dead code isn't eliminated. At `-O2`, the compiler may transform your loop into SIMD instructions that process 8 floats at once. Always benchmark at the optimization level you ship. Use `__attribute__((noinline))` or `volatile` sinks to prevent the compiler from optimizing away your benchmark.",
    ],
    visualizations: [
      {
        id: "CppLab",
        mathBridge: "**Profiling workflow — read then explore:**\n\n- Compile with `-pg -O2` and run — generates `gmon.out`.\n- `gprof myapp gmon.out`: flat profile shows `% time` per function.\n- Call graph: which callers call the hot function, and how often?\n- `perf stat ./myapp`: look at IPC (higher is better) and cache-miss rate.\n- `perf record -g ./myapp && perf report` — annotated call graph.",
        props: {
          program: "profiling/gprof",
        },
      },
      {
        id: "CppLab",
        mathBridge: "**Compiler optimization hints — run it then explore:**\n\n- Compile with `-O0` vs `-O2`: does `compute(x)` get inlined? (check with `nm` or `-S` assembly)\n- `-march=native -O2`: enables AVX2/SSE4 — `vectorizable()` uses SIMD sqrt.\n- `[[nodiscard]]` on `compute` — warning if return value is discarded.\n- `__builtin_expect` vs `[[likely]]` (C++20): modern code uses the attribute form.\n- Add `volatile` to prevent optimizer from eliminating a benchmark loop.",
        props: {
          program: "profiling/compiler-opt",
        },
      },
      { id: 'CppPractice', props: { practice: 'profiling' } },
    ],
    callouts: [
      {
        type: "warning",
        title: "Micro-benchmarks lie without warm-up and repetition",
        body: "First run: cold cache, JIT effects, OS scheduling. Results vary 2-10x. Always: (1) warm up — run the function once before timing, (2) repeat 100+ times and take the median or minimum, (3) use `DoNotOptimize` sinks (Google Benchmark) to prevent the compiler from optimizing the benchmark away. Consider Google Benchmark library for serious micro-benchmarking.",
      },
      {
        type: "tip",
        title: "Use perf stat first — it tells you what KIND of problem you have",
        body: "`perf stat ./myapp` reports: instructions, cycles, IPC, cache-misses, branch-misses. IPC < 1 → memory bound (cache misses). IPC close to 4+ → compute bound. High branch-miss rate → branch prediction problem. This tells you which optimization direction to pursue before spending time on code changes.",
      },
    ],
  },

  examples: [
    {
      title: "Google Benchmark micro-benchmark",
      language: 'cpp',
      code: `#include <benchmark/benchmark.h>
#include <vector>
#include <numeric>

static void BM_VectorSum(benchmark::State& state) {
    std::vector<int> v(state.range(0));
    std::iota(v.begin(), v.end(), 0);

    for (auto _ : state) {
        long long sum = 0;
        for (int x : v) sum += x;
        benchmark::DoNotOptimize(sum);  // prevent optimizer from removing
    }

    state.SetBytesProcessed(state.iterations() * state.range(0) * sizeof(int));
}

BENCHMARK(BM_VectorSum)->Range(1<<10, 1<<20);  // from 1K to 1M elements
BENCHMARK_MAIN();

// Output:
// BM_VectorSum/1024     208 ns     0.5 GB/s
// BM_VectorSum/1048576  214398 ns  4.7 GB/s  (L3 bandwidth bound)`,
    },
  ],

  challenges: [
    {
      difficulty: "easy",
      problem:
        "Write a `Benchmark` class with `start()` and `stop()` methods that measures elapsed microseconds using `steady_clock`. Add a `report(name)` method that prints the timing. Use it to compare: summing 1M ints with a range-for loop vs with `std::accumulate`. Report both timings.",
      hint: "`chrono::duration_cast<chrono::microseconds>(t1 - t0).count()`",
      walkthrough: [
        "struct Benchmark { steady_clock::time_point t0; long long elapsed=0;",
        "  void start() { t0 = steady_clock::now(); }",
        "  void stop() { elapsed = duration_cast<microseconds>(steady_clock::now()-t0).count(); }",
        "  void report(string name) { cout << name << ': ' << elapsed << 'us\\n'; }",
        "};",
      ],
    },
    {
      difficulty: "medium",
      problem:
        "Implement both AoS and SoA layouts for a 2D physics simulation with position (x,y) and velocity (vx,vy). Write an `update_positions(float dt)` function for each. Benchmark both with 100K particles over 1000 steps. Measure and explain the difference.",
      hint: "AoS: `struct Particle { float x,y,vx,vy; }; vector<Particle>`. SoA: `struct Particles { vector<float> x,y,vx,vy; }`. SoA loop: `for i: x[i] += vx[i]*dt` — 2 float arrays accessed, not 4.",
      walkthrough: [
        "AoS loop: for(auto& p: particles) { p.x += p.vx*dt; p.y += p.vy*dt; } — loads all 4 floats per particle",
        "SoA loop: for i: x[i]+=vx[i]*dt; for i: y[i]+=vy[i]*dt; — only 2 arrays accessed per loop",
        "SoA is ~2x faster: each cache line contains 16 floats of x or vx — fully utilized",
        "AoS: cache line has x,y,vx,vy interleaved — 50% wasted loading unused vy for x-update",
      ],
    },
  ],

  quiz: [
    {
      id: 'cpp-4-007-quiz-1',
      type: 'choice',
      text: 'Why is `std::list` often slower than `std::vector` for iteration despite O(n) for both?',
      options: [
        'list has more function call overhead',
        'list nodes are scattered in heap memory',
        'list uses more memory',
        'vector is hardware-accelerated',
      ],
      answer: 'list nodes are scattered in heap memory',
      hints: ['Think about where the next element is in memory.'],
      explanation: 'Modern CPUs prefetch sequential memory automatically — iterating a contiguous array is nearly as fast as registers. `std::list` nodes are individually heap-allocated and scattered in memory. Each `->next` dereference is a pointer chase that likely misses the L1 and L2 cache, costing ~100ns. This is why `vector` is the default container even for frequent insertions.',
      reviewSection: 'intuition',
    },
    {
      id: 'cpp-4-007-quiz-2',
      type: 'choice',
      text: 'What does \'Array of Structs vs Struct of Arrays\' mean for cache performance?',
      options: [
        'SoA uses less memory than AoS',
        'AoS keeps the fields of one struct together; SoA keeps all values of one field together',
        'AoS is for small structs, SoA for large ones',
        'They have identical cache behavior',
      ],
      answer: 'AoS keeps the fields of one struct together; SoA keeps all values of one field together',
      hints: ['One keeps each particle together, the other keeps each field together.'],
      explanation: 'SoA: all values of each field are contiguous. If a loop only uses some fields, SoA is more cache-efficient (no wasted loads of unused fields). If a Particle has 6 floats (x,y,z,vx,vy,vz) and a loop only updates positions (x,y,z += vx,vy,vz * dt), then each AoS cache line also loads the unused velocity data. SoA has x,y,z in separate arrays — a loop over x only loads x values. This doubles the useful data per cache line for position-only operations.',
      reviewSection: 'intuition',
    },
    {
      id: 'cpp-4-007-quiz-3',
      type: 'choice',
      text: 'Why should you always benchmark at the target optimization level (-O2 or -O3)?',
      options: [
        'The program doesn\'t run at -O0',
        'At -O0, loops aren\'t vectorized and functions aren\'t inlined',
        '-O2 runs faster so benchmarks complete sooner',
        'Sanitizers only work at -O2',
      ],
      answer: 'At -O0, loops aren\'t vectorized and functions aren\'t inlined',
      hints: ['Which version do your users run?'],
      explanation: 'The relative performance of different approaches may completely change under optimization. At -O0, `accumulate` may be many times slower than a manual loop (not inlined). At -O2, both may generate identical assembly. You\'re shipping -O2 code — benchmark what you ship. Also: the compiler may eliminate benchmark code entirely at -O2 if results aren\'t used. Use `benchmark::DoNotOptimize` or `volatile` sinks.',
      reviewSection: 'rigor',
    },
    {
      id: 'cpp-4-007-quiz-4',
      type: 'choice',
      text: 'What does `__builtin_expect(condition, 1)` tell the compiler?',
      options: [
        'The condition is always true',
        'The condition is likely true',
        'The condition should be evaluated at compile time',
        'The branch should be eliminated',
      ],
      answer: 'The condition is likely true',
      hints: ['It is a hint about which way the branch usually goes.'],
      explanation: 'Processors predict branches and prefetch along the predicted path. A misprediction costs 15-20 cycles. `__builtin_expect(x, 1)` tells the compiler the branch is usually taken — it lays out code so the taken path is sequential (no jump instruction), improving the pipeline. C++20\'s `[[likely]]` and `[[unlikely]]` attributes are the standard way to express this.',
      reviewSection: 'rigor',
    },
  ],
};

export default lesson;
