# Writes reference.json: every figure spc.test.js checks, computed independently with NumPy,
# SciPy and statsmodels. Run with a Python that has them:
#   python src/labs/quality-lab/engine/reference.py
# The data sets are generated here from a fixed seed and stored in the JSON with the answers.
import json, math, pathlib
import numpy as np
from scipy import integrate, stats
from statsmodels.stats.diagnostic import normal_ad

rng = np.random.default_rng(20261222)

def d2(n):
    return integrate.quad(lambda x: 1 - (1 - stats.norm.cdf(x)) ** n - stats.norm.cdf(x) ** n, -12, 12, limit=400)[0]

def c4(n):
    return math.sqrt(2 / (n - 1)) * math.exp(math.lgamma(n / 2) - math.lgamma((n - 1) / 2))

def capability(sgs, lsl, usl):
    allx = np.concatenate([np.asarray(s, float) for s in sgs])
    n = len(allx)
    mu = allx.mean()
    s = allx.std(ddof=1)
    overall = s / c4(n)
    if all(len(g) == 1 for g in sgs):
        xs = allx
        within = np.abs(np.diff(xs)).mean() / d2(2)
        df = n - 1
    else:
        use = [np.asarray(g, float) for g in sgs if len(g) >= 2]
        df = sum(len(g) - 1 for g in use)
        sp = math.sqrt(sum((len(g) - 1) * g.var(ddof=1) for g in use) / df)
        within = sp / c4(df + 1)
    def idx(sig, dof):
        up = (usl - mu) / (3 * sig) if usl is not None else None
        lo = (mu - lsl) / (3 * sig) if lsl is not None else None
        k = min(v for v in (up, lo) if v is not None)
        z = stats.norm.ppf(0.975)
        h = z * math.sqrt(1 / (9 * n) + k * k / (2 * dof))
        ppm = ((stats.norm.cdf((lsl - mu) / sig) if lsl is not None else 0) + (stats.norm.sf((usl - mu) / sig) if usl is not None else 0)) * 1e6
        return {
            'p': (usl - lsl) / (6 * sig) if lsl is not None and usl is not None else None,
            'upper': up, 'lower': lo, 'k': k, 'interval': [k - h, k + h], 'ppm': ppm,
        }
    w, o = idx(within, df), idx(overall, n - 1)
    ad2, p = normal_ad(allx)
    return {'mean': mu, 'sigmaWithin': within, 'sigmaOverall': overall, 'within': w, 'overall': o, 'ad2': float(ad2), 'adp': float(p)}

def limits(kind, sgs):
    if kind == 'imr':
        xs = np.array([g[0] for g in sgs], float)
        mr = np.abs(np.diff(xs)).mean()
        return {'centre': xs.mean(), 'sigma': mr / d2(2), 'spreadBar': mr}
    use = [np.asarray(g, float) for g in sgs if len(g) >= 2]
    centre = np.concatenate(use).mean()
    if kind == 'xbars':
        sigma = np.mean([g.std(ddof=1) / c4(len(g)) for g in use])
    else:
        sigma = np.mean([(g.max() - g.min()) / d2(len(g)) for g in use])
    return {'centre': centre, 'sigma': sigma}

# Nelson tests, written out separately from the JavaScript.
def nelson(z, rules):
    out = []
    sgn = lambda v: (v > 0) - (v < 0)
    for i in range(len(z)):
        def last(k): return z[i + 1 - k:i + 1] if i + 1 >= k else None
        if 1 in rules and abs(z[i]) > 3: out.append([i, 1])
        w = last(9)
        if 2 in rules and w is not None and (all(v > 0 for v in w) or all(v < 0 for v in w)): out.append([i, 2])
        w = last(6)
        if 3 in rules and w is not None and (all(w[j + 1] > w[j] for j in range(5)) or all(w[j + 1] < w[j] for j in range(5))): out.append([i, 3])
        w = last(14)
        if 4 in rules and w is not None:
            d = [sgn(w[j + 1] - w[j]) for j in range(13)]
            if all(x != 0 for x in d) and all(d[j] == -d[j - 1] for j in range(1, 13)): out.append([i, 4])
        for rule, k, of, lim in ((5, 2, 3, 2), (6, 4, 5, 1)):
            w = last(of)
            if rule in rules and w is not None and abs(z[i]) > lim:
                s = sgn(z[i])
                if sum(1 for v in w if sgn(v) == s and abs(v) > lim) >= k: out.append([i, rule])
        w = last(15)
        if 7 in rules and w is not None and all(abs(v) < 1 for v in w): out.append([i, 7])
        w = last(8)
        if 8 in rules and w is not None and all(abs(v) > 1 for v in w): out.append([i, 8])
    return out

cases = []
# 1. Single readings of a turned diameter, slowly drifting up.
x = 10.0 + rng.normal(0, 0.003, 80) + np.linspace(0, 0.006, 80)
sg1 = [[round(float(v), 4)] for v in x]
cases.append({'name': 'individuals with drift', 'kind': 'imr', 'subgroups': sg1, 'lsl': 9.99, 'usl': 10.01})
# 2. Subgroups of 5, stable.
sg2 = [[round(float(v), 4) for v in 25.4 + rng.normal(0, 0.002, 5)] for _ in range(30)]
cases.append({'name': 'subgroups of 5', 'kind': 'xbarr', 'subgroups': sg2, 'lsl': 25.39, 'usl': 25.41})
# 3. Subgroups of unequal size, one-sided upper limit (surface finish, skewed).
sg3 = [[round(float(v), 3) for v in rng.lognormal(math.log(0.8), 0.25, int(rng.integers(3, 6)))] for _ in range(25)]
cases.append({'name': 'unequal subgroups, upper limit only, skewed', 'kind': 'xbarr', 'subgroups': sg3, 'lsl': None, 'usl': 1.6})
# 4. Subgroups of 12 (X-bar and S), lower limit only.
sg4 = [[round(float(v), 2) for v in 50 + rng.normal(0, 1.5, 12)] for _ in range(20)]
cases.append({'name': 'subgroups of 12, lower limit only', 'kind': 'xbars', 'subgroups': sg4, 'lsl': 45.0, 'usl': None})

for c in cases:
    c['limits'] = limits(c['kind'], c['subgroups'])
    c['capability'] = capability(c['subgroups'], c['lsl'], c['usl'])

# Nelson: a z-score series with every pattern in it, and the flags each rule gives.
z = [0.2, -0.4, 3.4, 0.1, 0.3, 0.5, 0.2, 0.9, 0.4, 0.6, 0.1, 0.7,     # rule 1 at 2; rule 2 by the run of positives
     -0.5, -0.2, 0.1, 0.4, 0.8, 1.1, 1.5,                              # 6 rising
     2.3, 0.2, 2.5,                                                     # 2 of 3 beyond 2
     -1.2, -1.4, 0.3, -1.1, -1.6,                                       # 4 of 5 beyond 1 below
     0.5, -0.5, 0.6, -0.6, 0.4, -0.4, 0.7, -0.7, 0.3, -0.3, 0.5, -0.5, 0.6, -0.6,  # alternating
     0.1, -0.2, 0.3, -0.1, 0.2, 0.0, -0.3, 0.2, 0.1, -0.2, 0.3, -0.1, 0.2, 0.1, -0.2,  # hugging
     1.5, -1.3, 1.2, -1.8, 1.4, -1.1, 1.9, -1.2]                       # 8 beyond 1 either side
ref = {'cases': cases, 'nelson': {'z': z, 'flags': nelson(z, {1, 2, 3, 4, 5, 6, 7, 8})}}
out = pathlib.Path(__file__).with_name('reference.json')
out.write_text(json.dumps(ref, indent=1, default=float))
print('wrote', out)
