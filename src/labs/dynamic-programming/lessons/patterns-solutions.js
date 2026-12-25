// Test-only reference programs for the pattern challenges (patterns-challenges.js): the DP each lesson
// teaches, in Python and JavaScript. Never imported by the learner UI or worker.
const pair = (Python, JavaScript) => ({ Python, JavaScript })

export const PATTERN_SOLUTIONS = {
  "lis": pair(`def solve(a):
    best = [1] * len(a)
    for i in range(len(a)):
        for j in range(i):
            if a[j] < a[i]:
                best[i] = max(best[i], best[j] + 1)
    return max(best, default=0)
`, `function solve(a) { const best = a.map(() => 1); for (let i = 0; i < a.length; i++) for (let j = 0; j < i; j++) if (a[j] < a[i]) best[i] = Math.max(best[i], best[j] + 1); return Math.max(0, ...best) }`),
  "lis-fast": pair(`from bisect import bisect_left

def solve(a):
    tails = []
    for x in a:
        k = bisect_left(tails, x)
        if k == len(tails):
            tails.append(x)
        else:
            tails[k] = x
    return len(tails)
`, `function solve(a) { const tails = []; for (const x of a) { let lo = 0, hi = tails.length; while (lo < hi) { const mid = (lo + hi) >> 1; if (tails[mid] < x) lo = mid + 1; else hi = mid } tails[lo] = x } return tails.length }`),
  "lis-count": pair(`def solve(a):
    n = len(a)
    length, count = [1] * n, [1] * n
    for i in range(n):
        for j in range(i):
            if a[j] < a[i]:
                if length[j] + 1 > length[i]:
                    length[i], count[i] = length[j] + 1, count[j]
                elif length[j] + 1 == length[i]:
                    count[i] += count[j]
    best = max(length, default=0)
    return sum(c for l, c in zip(length, count) if l == best)
`, `function solve(a) { const len = a.map(() => 1), cnt = a.map(() => 1); for (let i = 0; i < a.length; i++) for (let j = 0; j < i; j++) if (a[j] < a[i]) { if (len[j] + 1 > len[i]) { len[i] = len[j] + 1; cnt[i] = cnt[j] } else if (len[j] + 1 === len[i]) cnt[i] += cnt[j] } const best = Math.max(0, ...len); return a.reduce((t, _, i) => t + (len[i] === best ? cnt[i] : 0), 0) }`),
  "weighted-lis": pair(`def solve(keys, weights):
    best = []
    for i in range(len(keys)):
        before = max([best[j] for j in range(i) if keys[j] < keys[i] and best[j] > 0], default=0)
        best.append(weights[i] + before)
    return max(best)
`, `function solve(keys, weights) { const best = []; for (let i = 0; i < keys.length; i++) { let before = 0; for (let j = 0; j < i; j++) if (keys[j] < keys[i]) before = Math.max(before, best[j]); best.push(weights[i] + before) } return Math.max(...best) }`),
  "bitonic": pair(`def solve(a):
    n = len(a)
    if n == 0:
        return 0
    inc, dec = [1] * n, [1] * n
    for i in range(n):
        for j in range(i):
            if a[j] < a[i]:
                inc[i] = max(inc[i], inc[j] + 1)
    for i in range(n - 1, -1, -1):
        for j in range(n - 1, i, -1):
            if a[j] < a[i]:
                dec[i] = max(dec[i], dec[j] + 1)
    return max(inc[i] + dec[i] - 1 for i in range(n))
`, `function solve(a) { const n = a.length; if (!n) return 0; const inc = Array(n).fill(1), dec = Array(n).fill(1); for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) if (a[j] < a[i]) inc[i] = Math.max(inc[i], inc[j] + 1); for (let i = n - 1; i >= 0; i--) for (let j = n - 1; j > i; j--) if (a[j] < a[i]) dec[i] = Math.max(dec[i], dec[j] + 1); return Math.max(...inc.map((v, i) => v + dec[i] - 1)) }`),
  "multidimensional-chains": pair(`def solve(envelopes):
    e = sorted(envelopes)
    best = [1] * len(e)
    for i in range(len(e)):
        for j in range(i):
            if e[j][0] < e[i][0] and e[j][1] < e[i][1]:
                best[i] = max(best[i], best[j] + 1)
    return max(best, default=0)
`, `function solve(envelopes) { const e = [...envelopes].sort((x, y) => x[0] - y[0] || x[1] - y[1]); const best = e.map(() => 1); for (let i = 0; i < e.length; i++) for (let j = 0; j < i; j++) if (e[j][0] < e[i][0] && e[j][1] < e[i][1]) best[i] = Math.max(best[i], best[j] + 1); return Math.max(0, ...best) }`),
  "arithmetic-subsequence": pair(`def solve(a):
    if len(a) < 2:
        return len(a)
    at = [dict() for _ in a]
    best = 2
    for i in range(len(a)):
        for j in range(i):
            d = a[i] - a[j]
            length = at[j].get(d, 1) + 1
            at[i][d] = max(at[i].get(d, 0), length)
            best = max(best, length)
    return best
`, `function solve(a) { if (a.length < 2) return a.length; let best = 2; const at = a.map(() => new Map()); for (let i = 0; i < a.length; i++) for (let j = 0; j < i; j++) { const d = a[i] - a[j], len = (at[j].get(d) ?? 1) + 1; if (len > (at[i].get(d) ?? 0)) at[i].set(d, len); best = Math.max(best, len) } return best }`),
  "alternating-subsequence": pair(`def solve(a):
    if not a:
        return 0
    up = down = 1
    for prev, x in zip(a, a[1:]):
        if x > prev:
            up = down + 1
        elif x < prev:
            down = up + 1
    return max(up, down)
`, `function solve(a) { if (!a.length) return 0; let up = 1, down = 1; for (let i = 1; i < a.length; i++) { if (a[i] > a[i - 1]) up = down + 1; else if (a[i] < a[i - 1]) down = up + 1 } return Math.max(up, down) }`),
  "divisible-subset": pair(`def solve(a):
    s = sorted(a)
    best = [1] * len(s)
    for i in range(len(s)):
        for j in range(i):
            if s[i] % s[j] == 0:
                best[i] = max(best[i], best[j] + 1)
    return max(best, default=0)
`, `function solve(a) { const s = [...a].sort((x, y) => x - y), best = s.map(() => 1); for (let i = 0; i < s.length; i++) for (let j = 0; j < i; j++) if (s[i] % s[j] === 0) best[i] = Math.max(best[i], best[j] + 1); return Math.max(0, ...best) }`),
  "lcs": pair(`def solve(a, b):
    prev = [0] * (len(b) + 1)
    for x in a:
        cur = [0]
        for j, y in enumerate(b, 1):
            cur.append(prev[j - 1] + 1 if x == y else max(prev[j], cur[j - 1]))
        prev = cur
    return prev[-1]
`, `function solve(a, b) { const m = b.length; let prev = Array(m + 1).fill(0); for (const x of a) { const cur = [0]; for (let j = 1; j <= m; j++) cur.push(x === b[j - 1] ? prev[j - 1] + 1 : Math.max(prev[j], cur[j - 1])); prev = cur } return prev[m] }`),
  "lcs-reconstruct": pair(`from functools import lru_cache

def solve(a, b):
    n, m = len(a), len(b)
    L = [[0] * (m + 1) for _ in range(n + 1)]
    for i in range(n - 1, -1, -1):
        for j in range(m - 1, -1, -1):
            L[i][j] = L[i + 1][j + 1] + 1 if a[i] == b[j] else max(L[i + 1][j], L[i][j + 1])

    @lru_cache(maxsize=None)
    def go(i, j):
        if i == n or j == m:
            return frozenset([''])
        if a[i] == b[j]:
            return frozenset(a[i] + s for s in go(i + 1, j + 1))
        out = set()
        if L[i + 1][j] == L[i][j]:
            out |= go(i + 1, j)
        if L[i][j + 1] == L[i][j]:
            out |= go(i, j + 1)
        return frozenset(out)

    return len(go(0, 0))
`, `function solve(a, b) { const n = a.length, m = b.length; const L = Array.from({ length: n + 1 }, () => Array(m + 1).fill(0)); for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]); const memo = new Map(); const go = (i, j) => { const k = i * (m + 1) + j; if (memo.has(k)) return memo.get(k); let r; if (i === n || j === m) r = new Set(['']); else if (a[i] === b[j]) r = new Set([...go(i + 1, j + 1)].map(s => a[i] + s)); else { r = new Set(); if (L[i + 1][j] === L[i][j]) for (const s of go(i + 1, j)) r.add(s); if (L[i][j + 1] === L[i][j]) for (const s of go(i, j + 1)) r.add(s) } memo.set(k, r); return r }; return go(0, 0).size }`),
  "common-substring": pair(`def solve(a, b):
    best = 0
    prev = [0] * (len(b) + 1)
    for x in a:
        cur = [0]
        for j, y in enumerate(b, 1):
            cur.append(prev[j - 1] + 1 if x == y else 0)
            best = max(best, cur[j])
        prev = cur
    return best
`, `function solve(a, b) { let best = 0, prev = Array(b.length + 1).fill(0); for (const x of a) { const cur = [0]; for (let j = 1; j <= b.length; j++) { cur.push(x === b[j - 1] ? prev[j - 1] + 1 : 0); best = Math.max(best, cur[j]) } prev = cur } return best }`),
  "edit-distance": pair(`def solve(a, b):
    prev = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        cur = [i]
        for j, y in enumerate(b, 1):
            cur.append(min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (0 if x == y else 1)))
        prev = cur
    return prev[-1]
`, `function solve(a, b) { let prev = Array.from({ length: b.length + 1 }, (_, j) => j); for (let i = 1; i <= a.length; i++) { const cur = [i]; for (let j = 1; j <= b.length; j++) cur.push(Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))); prev = cur } return prev[b.length] }`),
  "weighted-edit": pair(`def solve(a, b, ins, dele, sub):
    prev = [j * ins for j in range(len(b) + 1)]
    for i, x in enumerate(a, 1):
        cur = [i * dele]
        for j, y in enumerate(b, 1):
            cur.append(min(prev[j] + dele, cur[j - 1] + ins, prev[j - 1] + (0 if x == y else sub)))
        prev = cur
    return prev[-1]
`, `function solve(a, b, ins, dele, sub) { let prev = Array.from({ length: b.length + 1 }, (_, j) => j * ins); for (let i = 1; i <= a.length; i++) { const cur = [i * dele]; for (let j = 1; j <= b.length; j++) cur.push(Math.min(prev[j] + dele, cur[j - 1] + ins, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : sub))); prev = cur } return prev[b.length] }`),
  "damerau": pair(`def solve(a, b):
    n, m = len(a), len(b)
    INF = n + m
    last = {}
    d = [[0] * (m + 2) for _ in range(n + 2)]
    d[0][0] = INF
    for i in range(n + 1):
        d[i + 1][0], d[i + 1][1] = INF, i
    for j in range(m + 1):
        d[0][j + 1], d[1][j + 1] = INF, j
    for i in range(1, n + 1):
        db = 0
        for j in range(1, m + 1):
            i1, j1 = last.get(b[j - 1], 0), db
            cost = 1
            if a[i - 1] == b[j - 1]:
                cost, db = 0, j
            d[i + 1][j + 1] = min(d[i][j] + cost, d[i + 1][j] + 1, d[i][j + 1] + 1,
                                  d[i1][j1] + (i - i1 - 1) + 1 + (j - j1 - 1))
        last[a[i - 1]] = i
    return d[n + 1][m + 1]
`, `function solve(a, b) { const n = a.length, m = b.length, INF = n + m, last = new Map(); const d = Array.from({ length: n + 2 }, () => Array(m + 2).fill(0)); d[0][0] = INF; for (let i = 0; i <= n; i++) { d[i + 1][0] = INF; d[i + 1][1] = i } for (let j = 0; j <= m; j++) { d[0][j + 1] = INF; d[1][j + 1] = j } for (let i = 1; i <= n; i++) { let db = 0; for (let j = 1; j <= m; j++) { const i1 = last.get(b[j - 1]) ?? 0, j1 = db; let cost = 1; if (a[i - 1] === b[j - 1]) { cost = 0; db = j } d[i + 1][j + 1] = Math.min(d[i][j] + cost, d[i + 1][j] + 1, d[i][j + 1] + 1, d[i1][j1] + (i - i1 - 1) + 1 + (j - j1 - 1)) } last.set(a[i - 1], i) } return d[n + 1][m + 1] }`),
  "shortest-supersequence": pair(`def solve(a, b):
    prev = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        cur = [i]
        for j, y in enumerate(b, 1):
            cur.append(prev[j - 1] + 1 if x == y else min(prev[j], cur[j - 1]) + 1)
        prev = cur
    return prev[-1]
`, `function solve(a, b) { const m = b.length; let prev = Array.from({ length: m + 1 }, (_, j) => j); for (let i = 1; i <= a.length; i++) { const cur = [i]; for (let j = 1; j <= m; j++) cur.push(a[i - 1] === b[j - 1] ? prev[j - 1] + 1 : Math.min(prev[j], cur[j - 1]) + 1); prev = cur } return prev[m] }`),
  "distinct-subsequences": pair(`def solve(s, t):
    ways = [1] + [0] * len(t)
    for ch in s:
        for j in range(len(t), 0, -1):
            if t[j - 1] == ch:
                ways[j] += ways[j - 1]
    return ways[-1]
`, `function solve(s, t) { const w = [1, ...Array(t.length).fill(0)]; for (const ch of s) for (let j = t.length; j >= 1; j--) if (t[j - 1] === ch) w[j] += w[j - 1]; return w[t.length] }`),
  "unique-subsequences": pair(`def solve(s):
    count = [1]
    last = {}
    for i, ch in enumerate(s, 1):
        count.append(2 * count[i - 1] - (count[last[ch] - 1] if ch in last else 0))
        last[ch] = i
    return count[-1]
`, `function solve(s) { const count = [1], last = new Map(); for (let i = 1; i <= s.length; i++) { const ch = s[i - 1]; count.push(2 * count[i - 1] - (last.has(ch) ? count[last.get(ch) - 1] : 0)); last.set(ch, i) } return count[s.length] }`),
  "interleaving": pair(`def solve(a, b, c):
    if len(a) + len(b) != len(c):
        return False
    ok = [False] * (len(b) + 1)
    for i in range(len(a) + 1):
        for j in range(len(b) + 1):
            if i == 0 and j == 0:
                ok[0] = True
                continue
            ok[j] = (i > 0 and ok[j] and a[i - 1] == c[i + j - 1]) or (j > 0 and ok[j - 1] and b[j - 1] == c[i + j - 1])
    return ok[len(b)]
`, `function solve(a, b, c) { if (a.length + b.length !== c.length) return false; const ok = Array(b.length + 1).fill(false); for (let i = 0; i <= a.length; i++) for (let j = 0; j <= b.length; j++) { if (i === 0 && j === 0) { ok[0] = true; continue } ok[j] = (i > 0 && ok[j] && a[i - 1] === c[i + j - 1]) || (j > 0 && ok[j - 1] && b[j - 1] === c[i + j - 1]) } return ok[b.length] }`),
  "wildcard": pair(`def solve(s, p):
    prev = [True]
    for ch in p:
        prev.append(prev[-1] and ch == '*')
    for x in s:
        cur = [False]
        for j, ch in enumerate(p, 1):
            if ch == '*':
                cur.append(cur[j - 1] or prev[j])
            else:
                cur.append(prev[j - 1] and (ch == '?' or ch == x))
        prev = cur
    return prev[-1]
`, `function solve(s, p) { const m = p.length; let prev = [true]; for (let j = 1; j <= m; j++) prev.push(prev[j - 1] && p[j - 1] === '*'); for (let i = 1; i <= s.length; i++) { const cur = [false]; for (let j = 1; j <= m; j++) cur.push(p[j - 1] === '*' ? cur[j - 1] || prev[j] : prev[j - 1] && (p[j - 1] === '?' || p[j - 1] === s[i - 1])); prev = cur } return prev[m] }`),
  "regex": pair(`def solve(s, p):
    n, m = len(s), len(p)
    M = [[False] * (m + 1) for _ in range(n + 1)]
    M[0][0] = True
    for i in range(n + 1):
        for j in range(1, m + 1):
            if p[j - 1] == '*':
                M[i][j] = M[i][j - 2] or (i > 0 and p[j - 2] in ('.', s[i - 1]) and M[i - 1][j])
            else:
                M[i][j] = i > 0 and M[i - 1][j - 1] and p[j - 1] in ('.', s[i - 1])
    return M[n][m]
`, `function solve(s, p) { const n = s.length, m = p.length; const M = Array.from({ length: n + 1 }, () => Array(m + 1).fill(false)); M[0][0] = true; for (let i = 0; i <= n; i++) for (let j = 1; j <= m; j++) { if (p[j - 1] === '*') { M[i][j] = M[i][j - 2] || (i > 0 && (p[j - 2] === '.' || p[j - 2] === s[i - 1]) && M[i - 1][j]) } else M[i][j] = i > 0 && M[i - 1][j - 1] && (p[j - 1] === '.' || p[j - 1] === s[i - 1]) } return M[n][m] }`),
  "palindrome-subsequence": pair(`def solve(s):
    n = len(s)
    if n == 0:
        return 0
    d = [[0] * n for _ in range(n)]
    for i in range(n - 1, -1, -1):
        d[i][i] = 1
        for j in range(i + 1, n):
            d[i][j] = d[i + 1][j - 1] + 2 if s[i] == s[j] else max(d[i + 1][j], d[i][j - 1])
    return d[0][n - 1]
`, `function solve(s) { const n = s.length; if (!n) return 0; const d = Array.from({ length: n }, () => Array(n).fill(0)); for (let i = n - 1; i >= 0; i--) { d[i][i] = 1; for (let j = i + 1; j < n; j++) d[i][j] = s[i] === s[j] ? d[i + 1][j - 1] + 2 : Math.max(d[i + 1][j], d[i][j - 1]) } return d[0][n - 1] }`),
  "palindrome-substring": pair(`def solve(s):
    n = len(s)
    pal = [[False] * n for _ in range(n)]
    count = 0
    for i in range(n - 1, -1, -1):
        for j in range(i, n):
            if s[i] == s[j] and (j - i < 2 or pal[i + 1][j - 1]):
                pal[i][j] = True
                count += 1
    return count
`, `function solve(s) { let count = 0; for (let c = 0; c < 2 * s.length - 1; c++) { let l = Math.floor(c / 2), r = l + (c % 2); while (l >= 0 && r < s.length && s[l] === s[r]) { count++; l--; r++ } } return count }`),
  "palindrome-cuts": pair(`def solve(s):
    n = len(s)
    if n == 0:
        return 0
    pal = [[False] * n for _ in range(n)]
    for i in range(n - 1, -1, -1):
        for j in range(i, n):
            pal[i][j] = s[i] == s[j] and (j - i < 2 or pal[i + 1][j - 1])
    cuts = []
    for j in range(n):
        if pal[0][j]:
            cuts.append(0)
        else:
            cuts.append(min(cuts[i - 1] + 1 for i in range(1, j + 1) if pal[i][j]))
    return cuts[-1]
`, `function solve(s) { const n = s.length; if (n === 0) return 0; const pal = Array.from({ length: n }, () => Array(n).fill(false)); for (let i = n - 1; i >= 0; i--) for (let j = i; j < n; j++) pal[i][j] = s[i] === s[j] && (j - i < 2 || pal[i + 1][j - 1]); const cuts = []; for (let j = 0; j < n; j++) { if (pal[0][j]) { cuts.push(0); continue } let best = Infinity; for (let i = 1; i <= j; i++) if (pal[i][j]) best = Math.min(best, cuts[i - 1] + 1); cuts.push(best) } return cuts[n - 1] }`),
  "palindrome-count": pair(`def solve(s):
    n = len(s)
    if n == 0:
        return 0
    c = [[0] * (n + 1) for _ in range(n + 1)]
    for i in range(n - 1, -1, -1):
        c[i][i] = 1
        for j in range(i + 1, n):
            inner = c[i + 1][j - 1] if j - 1 >= i + 1 else 0
            c[i][j] = c[i + 1][j] + c[i][j - 1] - inner + (inner + 1 if s[i] == s[j] else 0)
    return c[0][n - 1]
`, `function solve(s) { const n = s.length; if (!n) return 0; const c = Array.from({ length: n + 1 }, () => Array(n + 1).fill(0)); for (let i = n - 1; i >= 0; i--) { c[i][i] = 1; for (let j = i + 1; j < n; j++) { const inner = j - 1 >= i + 1 ? c[i + 1][j - 1] : 0; c[i][j] = c[i + 1][j] + c[i][j - 1] - inner + (s[i] === s[j] ? inner + 1 : 0) } } return c[0][n - 1] }`),
  "affine-gap": pair(`def solve(a, b, mismatch, gap_open, gap_extend):
    n, m = len(a), len(b)
    INF = float('inf')
    M = [[INF] * (m + 1) for _ in range(n + 1)]
    X = [[INF] * (m + 1) for _ in range(n + 1)]   # ends with a letter of a against a gap
    Y = [[INF] * (m + 1) for _ in range(n + 1)]   # ends with a gap against a letter of b
    M[0][0] = 0
    for i in range(1, n + 1):
        X[i][0] = gap_open + gap_extend * (i - 1)
    for j in range(1, m + 1):
        Y[0][j] = gap_open + gap_extend * (j - 1)
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            M[i][j] = min(M[i - 1][j - 1], X[i - 1][j - 1], Y[i - 1][j - 1]) + (0 if a[i - 1] == b[j - 1] else mismatch)
            X[i][j] = min(M[i - 1][j] + gap_open, X[i - 1][j] + gap_extend, Y[i - 1][j] + gap_open)
            Y[i][j] = min(M[i][j - 1] + gap_open, Y[i][j - 1] + gap_extend, X[i][j - 1] + gap_open)
    return min(M[n][m], X[n][m], Y[n][m])
`, `function solve(a, b, mismatch, gapOpen, gapExtend) { const n = a.length, m = b.length, INF = 1e15; const t = () => Array.from({ length: n + 1 }, () => Array(m + 1).fill(INF)); const M = t(), X = t(), Y = t(); M[0][0] = 0; for (let i = 1; i <= n; i++) X[i][0] = gapOpen + gapExtend * (i - 1); for (let j = 1; j <= m; j++) Y[0][j] = gapOpen + gapExtend * (j - 1); for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) { M[i][j] = Math.min(M[i - 1][j - 1], X[i - 1][j - 1], Y[i - 1][j - 1]) + (a[i - 1] === b[j - 1] ? 0 : mismatch); X[i][j] = Math.min(M[i - 1][j] + gapOpen, X[i - 1][j] + gapExtend, Y[i - 1][j] + gapOpen); Y[i][j] = Math.min(M[i][j - 1] + gapOpen, Y[i][j - 1] + gapExtend, X[i][j - 1] + gapOpen) } return Math.min(M[n][m], X[n][m], Y[n][m]) }`),
  "local-alignment": pair(`def solve(a, b, match, mismatch, gap):
    best = 0
    prev = [0] * (len(b) + 1)
    for x in a:
        cur = [0]
        for j, y in enumerate(b, 1):
            v = max(0, prev[j - 1] + (match if x == y else -mismatch), prev[j] - gap, cur[j - 1] - gap)
            cur.append(v)
            best = max(best, v)
        prev = cur
    return best
`, `function solve(a, b, match, mismatch, gap) { let best = 0, prev = Array(b.length + 1).fill(0); for (let i = 1; i <= a.length; i++) { const cur = [0]; for (let j = 1; j <= b.length; j++) { const v = Math.max(0, prev[j - 1] + (a[i - 1] === b[j - 1] ? match : -mismatch), prev[j] - gap, cur[j - 1] - gap); cur.push(v); best = Math.max(best, v) } prev = cur } return best }`),
}
