// The Python behind each workbench window: pandas, SciPy and statsmodels code that computes the same
// figures on data.csv (the table as it stands, with excluded rows left out). Shown under each window
// so the learner can repeat the analysis outside the lab.
import { fitKind } from './analyze.js'
import { isNumeric } from '../statistics-lab/bench/table.js'

const q = s => JSON.stringify(s)
const HEAD = 'import pandas as pd\nfrom scipy import stats\n\ndf = pd.read_csv("data.csv")   # the rows in use: excluded rows are not in the file\n'

export function pythonFor(w, table) {
  if (w.type === 'distribution') {
    const c = w.opts.col
    if (!isNumeric(table, c)) {
      return `${HEAD}\n# counts and shares of each level, commonest first\ncounts = df[${q(c)}].value_counts()\nprint(pd.DataFrame({"count": counts, "share": counts / counts.sum()}))`
    }
    return `${HEAD}
x = df[${q(c)}].dropna()
print(x.describe())                       # n, mean, sd, quartiles
print("skewness", stats.skew(x, bias=False))

# 95% confidence interval for the mean (t distribution, n - 1 degrees of freedom)
print(stats.t.interval(0.95, len(x) - 1, loc=x.mean(), scale=stats.sem(x)))

# Anderson-Darling test for normality (statsmodels gives the p-value Minitab reports)
from statsmodels.stats.diagnostic import normal_ad
a2, p = normal_ad(x)
print("A-squared", a2, "p", p)

# outliers: beyond 1.5 IQR from the box
q1, q3 = x.quantile([0.25, 0.75])
print(x[(x < q1 - 1.5 * (q3 - q1)) | (x > q3 + 1.5 * (q3 - q1))])`
  }
  if (w.type === 'fit') {
    const { y, x, xAsNominal } = w.opts
    const kind = fitKind(table, y, x, xAsNominal)
    if (kind === 'bivariate') {
      return `${HEAD}import statsmodels.formula.api as smf

d = df[[${q(x)}, ${q(y)}]].dropna()
fit = smf.ols("Q(${q(y)}) ~ Q(${q(x)})", data=d).fit()
print(fit.summary())                      # intercept, slope, its p-value and interval, R-squared
print("r", d[${q(x)}].corr(d[${q(y)}]))

# the confidence band drawn around the line: the mean response's 95% interval
print(fit.get_prediction(d).summary_frame(alpha=0.05).head())`
    }
    if (kind === 'oneway') {
      return `${HEAD}from statsmodels.stats.multicomp import pairwise_tukeyhsd

d = df[[${q(x)}, ${q(y)}]].dropna()
d[${q(x)}] = d[${q(x)}].astype(str)
print(d.groupby(${q(x)})[${q(y)}].agg(["count", "mean", "std"]))
groups = [g[${q(y)}].values for _, g in d.groupby(${q(x)})]

if len(groups) == 2:
    print(stats.ttest_ind(*groups, equal_var=False))   # Welch's t test
else:
    print(stats.f_oneway(*groups))                       # one-way ANOVA
    print(pairwise_tukeyhsd(d[${q(y)}], d[${q(x)}]))     # which pairs differ`
    }
    if (kind === 'contingency') {
      return `${HEAD}
table = pd.crosstab(df[${q(x)}], df[${q(y)}])
print(table)
print(pd.crosstab(df[${q(x)}], df[${q(y)}], normalize="index"))   # the shares the mosaic draws

chi2, p, dof, expected = stats.chi2_contingency(table, correction=False)
print("chi-square", chi2, "df", dof, "p", p)`
    }
    return `${HEAD}import statsmodels.api as sm

# ${y} is a category and ${x} a number: logistic regression models the chance of one level
d = df[[${q(x)}, ${q(y)}]].dropna()
level = d[${q(y)}].unique()[0]
hit = (d[${q(y)}] == level).astype(int)
print(sm.Logit(hit, sm.add_constant(d[${q(x)}])).fit().summary())`
  }
  return ''
}
