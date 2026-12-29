// What each piece of Python in the lab does, in plain words. The X-ray looks a step up here by name:
//   FUNCTIONS: a function by its full name ('numpy.sqrt'), or a method by its own ('mean').
//   OPTIONS:   an option by 'function.option', or by the option alone when it means the same everywhere.
//   PIECES:    brackets, comparisons and arithmetic.
// { say: what it does, note: what to watch for }. pyguide.test.js checks that every function and option
// used in any lesson has an entry, so a new lesson cannot use one without explaining it.
const f = (say, note) => ({ say, note })

export const FUNCTIONS = {
  // Plain Python
  print: f('Shows its values on one line, with a space between them.'),
  round: f('Rounds to the number of decimal places you give it.', 'Round only what you show. Rounding halfway through a calculation makes the final answer wrong.'),
  len: f('Counts how many items there are. For a table, it counts the rows.'),
  sum: f('Adds everything up. True counts as 1 and False as 0, so summing a list of True and False counts the Trues.'),
  abs: f('Drops the minus sign: how big a number is, whichever side of zero it is on.'),
  range: f('Counts for a loop: range(5) is 0, 1, 2, 3, 4. It starts at 0 and stops before the end number.'),
  list: f('Collects everything into a list you can see and count.'),
  tuple: f('Collects everything into a fixed list that cannot be changed.'),
  sorted: f('Gives a new list in order, smallest first. The original stays as it was.'),
  int: f('Turns a value into a whole number. It cuts the decimals off; it does not round.', 'int(3.9) is 3.'),
  float: f('Turns a value into a number that can have decimals.'),
  max: f('The largest item.'), min: f('The smallest item.'),
  zip: f('Walks along two lists at once, pairing the first with the first, the second with the second, and so on.'),
  enumerate: f('Walks along a list and hands you each item together with its position.'),
  'math.ceil': f('Rounds up to the next whole number, always.', 'Used for sample sizes: 38.2 people means 39, because 38 is not quite enough.'),
  'math.comb': f('Counts the ways to choose some items when order does not matter: n choose k.'),
  'math.perm': f('Counts the ways to arrange some items when order does matter.'),
  'math.factorial': f('n × (n − 1) × … × 1: the number of ways to put n things in order.'),
  'math.sqrt': f('The square root of one number.'),
  'itertools.product': f('Every possible combination, taking one item from each list. For two dice it makes all 36 pairs.'),
  'itertools.combinations': f('Every way to pick that many items, ignoring order, so AB and BA count once.'),
  'itertools.permutations': f('Every way to arrange that many items, so AB and BA are different.'),
  'io.StringIO': f('Makes text behave like a file, so a tool that reads files can read it.'),
  items: f('Goes through a dictionary and hands you each name with its value.'),

  // Making and reading tables
  'pandas.read_csv': f('Reads a CSV file into a table (a DataFrame). The first line of the file becomes the column names.', 'If one cell in a column is not a number, the whole column is read as text.'),
  'pandas.DataFrame': f('Builds a table. The names in the braces become the columns, and each list becomes the values in that column.'),
  'pandas.Series': f('Makes one column on its own. It gets the same tools as a column of a table, such as .mean().'),
  'pandas.to_numeric': f('Tries to turn a column of text into numbers.'),
  'pandas.crosstab': f('Counts pairs of categories: one becomes the rows, the other the columns, and each cell says how many cases had both.'),
  head: f('The first rows, five unless you say otherwise. A quick look at what the table holds.'),
  count: f('How many values are there, leaving out the missing ones.'),
  isna: f('Asks of every value, "is it missing?" and gives True or False for each.'),
  unique: f('Each different value, once.'),
  value_counts: f('Counts how often each value appears, the most common first.'),
  sort_values: f('Puts the rows in order by the column you name.'),
  rank: f('Gives each value its place in line: 1 for the smallest. Ties share the average place.'),
  sample: f('Picks rows at random.'),
  tolist: f('Turns a column or array into an ordinary Python list.'),
  to_numpy: f('Takes the values out of a table as a plain grid of numbers, without column names.'),
  values: f('The values on their own. On a dictionary it needs brackets; on a column it does not.'),

  // Splitting into groups
  groupby: f('Sorts the rows into piles, one pile for each value of the column you name. Nothing is worked out yet.', 'What comes next, such as .mean(), is done to each pile separately.'),
  agg: f('Works out several summaries at once, one column for each name in the list.'),
  unstack: f('Turns the second set of row labels into columns, which makes a long list into a grid.'),

  // Summaries
  mean: f('The average: add the values and divide by how many there are.'),
  median: f('The middle value once they are in order. With an even count, halfway between the two in the middle.'),
  std: f('The standard deviation: a typical distance from the mean, in the same units as the data.', 'pandas divides by n − 1 and NumPy by n, so the two give slightly different answers.'),
  var: f('The variance: the average squared distance from the mean. Its square root is the standard deviation.', 'pandas divides by n − 1 and NumPy by n.'),
  quantile: f('The value with this share of the data below it. quantile(0.25) has a quarter of the values below it: that is Q1.'),
  skew: f('Measures lopsidedness. About 0 is even, positive means a long tail of large values, negative a long tail of small ones.'),
  describe: f('Eight summaries at once: count, mean, standard deviation, smallest, the three quartiles and largest.'),
  corr: f('The correlation r between columns, from −1 to 1: how closely the points follow a straight line.'),
  cumsum: f('A running total: each value is the sum of everything so far.'),
  argmax: f('The position of the largest value, not the value itself.'),

  // NumPy
  'numpy.array': f('Makes a list into an array. Arithmetic on an array happens to every value at once, so no loop is needed.'),
  'numpy.sqrt': f('The square root, of one number or of every number in an array.'),
  'numpy.exp': f('e to this power, where e is about 2.718. It undoes a natural logarithm.'),
  'numpy.linspace': f('Evenly spaced numbers from the first to the second. The third says how many.'),
  'numpy.log': f('The natural logarithm of every value. It pulls in very large values, which evens out a long right tail.'),
  'numpy.mean': f('The average of all the values.'),
  'numpy.median': f('The middle value once they are in order.'),
  'numpy.std': f('The standard deviation.', 'NumPy divides by n unless you write ddof=1. pandas already divides by n − 1.'),
  'numpy.var': f('The variance.', 'NumPy divides by n unless you write ddof=1.'),
  'numpy.where': f('Looks at each True or False: writes the first thing where it is True, and the second where it is False.'),
  'numpy.sort': f('The same values, smallest first.'),
  'numpy.round': f('Rounds every value in an array.'),
  'numpy.arange': f('Evenly spaced numbers. It starts at the first, steps by the third, and stops before the second.', 'It leaves out the end number, so bin edges need one step more.'),
  'numpy.ones': f('An array filled with 1s.'),
  'numpy.concatenate': f('Joins arrays end to end into one long array.'),
  'numpy.column_stack': f('Stands lists next to each other as the columns of one grid.'),
  'numpy.histogram': f('Counts how many values land in each bin. Gives two things: the counts, and the edges of the bins.'),
  'numpy.corrcoef': f('A grid of correlations, each input against each. The number you want is off the diagonal, at [0, 1].', 'The diagonal is always 1: anything matches itself perfectly.'),
  'numpy.polyfit': f('Fits a curve by least squares. With 1 as the last input it fits a straight line and gives the slope, then the intercept.'),
  'numpy.polyval': f('Puts x values into a fitted line or curve and gives the predictions.'),
  'numpy.linalg.lstsq': f('Finds the coefficients that make the squared misses as small as possible, for any number of predictors.'),
  'numpy.unravel_index': f('Turns a position counted along the whole grid into a row and a column.'),
  'numpy.random.default_rng': f('Makes a random number generator. The number in the brackets is the seed: the same seed gives the same "random" numbers every time.', 'A seed lets someone else check your result. Change it to see how much luck is involved.'),
  normal: f('Random numbers from a bell curve. You give the mean, the standard deviation and how many.'),
  integers: f('Random whole numbers. The top number is left out, so integers(1, 7) rolls a die.'),
  exponential: f('Random numbers that are mostly small, with a few large ones: a strongly lopsided shape.'),
  choice: f('Picks items at random from a list.'),

  // Distributions and tests (scipy)
  'scipy.stats.norm': f('A bell curve you can ask questions of. loc is its mean and scale its standard deviation.'),
  'scipy.stats.t': f('Student\'s t curve: a bell curve with fatter tails, for when the spread is only estimated. df sets how fat.'),
  'scipy.stats.chi2': f('The chi-square curve. It starts at 0 and has a long right tail.'),
  'scipy.stats.f': f('The F curve, for a ratio of two variances. It needs two degrees of freedom: top, then bottom.'),
  'scipy.stats.binom': f('Counts successes in a fixed number of tries, each with the same chance.'),
  'scipy.stats.poisson': f('Counts events that happen at a steady average rate, such as calls in an hour.'),
  pmf: f('The chance of exactly this count.', 'Only for counts. A measurement has no chance of being exactly one value.'),
  cdf: f('The area to the left: the chance of this value or less.'),
  sf: f('The area to the right: the chance of more than this value. It is 1 − cdf.', 'For counts, "at least 3" is sf(2), because sf leaves out the number itself.'),
  ppf: f('cdf backwards: you give the area to the left and it gives the value. ppf(0.975) on a normal curve is 1.96.'),
  append: f('Puts one more item at the end of the list. It changes the list itself.'),
  idxmax: f('The name (label) of the largest value, not the value itself.', '.max() gives the value.'),
  drop: f('A copy without the row or column that you name. The original stays as it was.'),
  'numpy.abs': f('Drops the minus sign from every value.'),
  'numpy.diff': f('The step from each value to the next: second minus first, third minus second, and so on.', 'There is one step fewer than there are values.'),
  'numpy.percentile': f('The values that sit a given percentage of the way through the sorted data. 25 and 75 give the quartiles, 50 the median.'),
  'scipy.stats.skew': f('How lopsided the data is: positive for a long right tail, negative for a long left tail, near 0 when it is even.'),
  'scipy.stats.t.sf': f('The share of the t curve above this value. The second number is the degrees of freedom.', 'Double it for a two-sided p-value.'),
  'scipy.stats.t.ppf': f('Goes from an area to a cutoff on the t curve. 0.975 leaves 2.5% above. The second number is the degrees of freedom.'),
  'scipy.stats.chi2.sf': f('The share of the chi-square curve above this value: the p-value of a chi-square test. The second number is the degrees of freedom.'),
  'scipy.stats.binom.cdf': f('The chance of this many successes or fewer. After the count come the number of tries and the chance of each.', 'To get "k or more", take the chance of k − 1 or fewer away from 1.'),
  'scipy.stats.binom.sf': f('The chance of more than this many successes. After the count come the number of tries and the chance of each.', 'It leaves out the count itself, so for "k or more" give it k − 1.'),
  'scipy.stats.poisson.pmf': f('The chance of exactly this many events. The second number is the average rate.'),
  'scipy.stats.norm.ppf': f('Goes from an area to a z-score. 0.975 of the curve is below 1.96, so ppf(0.975) is 1.96.'),
  'scipy.stats.norm.cdf': f('The share of the bell curve below this z-score.'),
  'scipy.stats.norm.sf': f('The share of the bell curve above this z-score.', 'Double it for a two-sided p-value.'),
  'scipy.stats.t.interval': f('The low and high ends that hold the middle share of a t curve. With loc and scale it is a confidence interval.'),
  'scipy.stats.studentized_range.ppf': f('The cutoff q for Tukey\'s method: how large the biggest gap between several groups gets by luck alone.'),
  'scipy.stats.sem': f('The standard error of the mean: s ÷ √n.'),
  'scipy.stats.ttest_1samp': f('Tests one mean against a claimed value. Gives the t statistic and the p-value.'),
  'scipy.stats.ttest_ind': f('Compares the means of two separate groups. Gives the t statistic and the p-value.'),
  'scipy.stats.ttest_ind_from_stats': f('The same two-group test when you only have each group\'s mean, standard deviation and size.'),
  'scipy.stats.ttest_rel': f('Compares two measurements on the same items, such as before and after. It works on the differences.'),
  'scipy.stats.binomtest': f('Tests a proportion using exact binomial chances: you give the successes, the tries and the claimed proportion.'),
  'scipy.stats.linregress': f('Fits a straight line. Gives the slope, intercept, r, p-value of the slope and its standard error.'),
  'scipy.stats.shapiro': f('Shapiro–Wilk: could these values have come from a bell curve? Gives W and the p-value.', 'A small p means "not normal". A large p only means that no bend was found.'),
  'scipy.stats.probplot': f('Draws a normal Q–Q plot: the sorted values against the places a bell curve would give them, with a line.'),
  'scipy.stats.rankdata': f('Gives each value its place in line: 1 for the smallest. The values stay where they are; ties share the average place.'),
  'scipy.stats.wilcoxon': f('Wilcoxon signed-rank test: are these differences centred on 0? It uses the order of their sizes, so one wild value cannot take over.', 'Two-sided, the statistic is the smaller of the two rank sums.'),
  'scipy.stats.mannwhitneyu': f('Mann–Whitney: does one group tend to have larger values? The statistic counts the pairs that the first group wins.'),
  'scipy.stats.kruskal': f('Kruskal–Wallis: ANOVA done on ranks, for two or more groups. Gives H and the p-value.'),
  'scipy.stats.f.sf': f('The share of an F curve above this value: the p-value of an F test. The two numbers after it are the degrees of freedom.'),
  'scipy.stats.f_oneway': f('One-way ANOVA: do these groups all have the same mean? Gives F and the p-value.'),
  'scipy.stats.tukey_hsd': f('Compares every pair of groups while keeping the overall false-alarm rate where you set it.'),
  'scipy.stats.chi2_contingency': f('Tests whether two categories are linked, from a table of counts. It works out the expected counts for you.'),
  'scipy.stats.chisquare': f('Compares observed counts with the counts you expected.'),
  'scipy.stats.fisher_exact': f('An exact test for a 2 × 2 table, for when the counts are too small for chi-square.'),
  confidence_interval: f('The range of values the test result is consistent with, 95% unless you ask for another level.'),

  // Models (statsmodels)
  'statsmodels.formula.api.ols': f('Describes a regression in words. "y ~ x1 + x2" means: predict y from x1 and x2. It adds the intercept for you.', 'Nothing is calculated until .fit().'),
  'statsmodels.api.Logit': f('Describes a logistic regression: the yes/no outcomes as 1 and 0 first, then the predictors.', 'Like OLS, it does not add an intercept. Use add_constant for that.'),
  predict: f('Uses the fitted model on these x values. With nothing in the brackets, it uses the data the model was fitted on.', 'For a logistic regression you get chances between 0 and 1.'),
  conf_int: f('The 95% interval for each coefficient, one row each.'),
  'statsmodels.api.OLS': f('Describes a regression from the numbers themselves: y first, then the predictors.', 'This one does not add an intercept. Use add_constant.'),
  'statsmodels.api.add_constant': f('Adds a column of 1s, which lets the line have an intercept instead of being forced through zero.'),
  'statsmodels.api.stats.anova_lm': f('Prints the ANOVA table of a fitted model: sums of squares, degrees of freedom, F and p.'),
  'statsmodels.stats.multicomp.pairwise_tukeyhsd': f('Tukey\'s comparison of every pair, from one column of values and one of group names.'),
  fit: f('Does the calculation: the model learns from these rows.', 'For a regression: it finds the coefficients that make the squared misses as small as possible.'),
  summary: f('The full report of a fitted model.'),
  get_prediction: f('Predictions for new x values, together with how uncertain they are.'),
  summary_frame: f('The predictions as a table, with the confidence interval and the wider prediction interval.'),

  // Machine learning (scikit-learn)
  'sklearn.model_selection.train_test_split': f('Shuffles the rows and deals them into two piles, one to learn from and one to test on. Gives the predictors of both, then the answers of both.', 'Mind the order: X_train, X_test, y_train, y_test.'),
  'sklearn.model_selection.KFold': f('Describes how to deal the rows into folds. Each fold is kept back once.', 'Nothing is dealt until you give it to cross_val_score.'),
  'sklearn.model_selection.cross_val_score': f('Goes through all the rounds: fits on the other folds, judges on the one kept back. Gives one score for each round.', 'More is always better here, so errors come with a minus sign.'),
  'sklearn.pipeline.make_pipeline': f('Ties several steps into one model. Fitting it does every step from the start, so nothing from the test rows gets in.'),
  'sklearn.preprocessing.StandardScaler': f('Turns each column into z-scores: subtract its mean, divide by its standard deviation. It learns both from the rows it is fitted on.'),
  'sklearn.feature_selection.SelectKBest': f('Keeps only the columns that go best with the answer.', 'It learns from the answers, so it belongs inside a pipeline.'),
  'sklearn.feature_selection.f_regression': f('Tests each column on its own: is its slope different from 0? Gives the F values and the p-values.'),
  'sklearn.linear_model.LinearRegression': f('A least-squares regression, as in module 5. It adds the intercept by itself.', 'Nothing is calculated until .fit().'),
  'sklearn.linear_model.LogisticRegression': f('A logistic regression for yes/no answers. It also shrinks the coefficients a little.', 'Its coefficients differ a little from those of statsmodels for that reason.'),
  'sklearn.tree.DecisionTreeRegressor': f('A tree of cuts. Each cut is the one that leaves the smallest squares inside its two groups.'),
  'sklearn.tree.export_text': f('Writes a fitted tree as text, one line for each cut.'),
  'sklearn.ensemble.RandomForestRegressor': f('Many trees, each grown on its own resample of the rows. The prediction is their average.'),
  'sklearn.cluster.KMeans': f('Looks for k groups: each row belongs to the nearest centre, and each centre is the average of its group.'),
  'sklearn.metrics.root_mean_squared_error': f('The typical miss: square the misses, average, take the root. The real answers go first.'),
  'sklearn.metrics.mean_absolute_error': f('The average size of a miss, without its sign. The real answers go first.'),
  'sklearn.metrics.confusion_matrix': f('Counts the four outcomes. The rows are the truth (0, then 1), and the columns are what was said.'),
  'sklearn.metrics.recall_score': f('Of the real yeses, the share that was caught.'),
  'sklearn.metrics.precision_score': f('Of everything that was flagged, the share that was a real yes.'),
  'sklearn.metrics.roc_auc_score': f('The chance that a random yes got a higher score than a random no. 0.5 is guessing, 1 is perfect.', 'Give it the chances, not the yes/no decisions.'),
  uniform: f('Random numbers spread evenly between the first number and the second.'),
  random: f('Random numbers between 0 and 1, all equally likely.', 'random(n) < p is True with a chance of p. That is how to toss a loaded coin.'),
  astype: f('Turns the values into another type.', 'astype(int) turns True into 1 and False into 0.'),
  reshape: f('The same numbers in another shape of table.', 'reshape(-1, 1) makes one column. The -1 means: as many rows as it takes.'),
  index: f('The place of this item in the list, counted from 0.'),
  'numpy.tanh': f('A smooth step from -1 to 1. Here it makes data that rises and then levels off.'),
  'matplotlib.pyplot.legend': f('Shows a small box with the name (label) of each line or colour.'),
  predict_proba: f('The chance of each answer for each row, one column for no and one for yes.', '[:, 1] takes the column for yes.'),
  fit_transform: f('Learns from these rows and changes them, in one go.'),
  'numpy.full': f('A list with the same number again and again.'),
  'numpy.delete': f('A copy without the items at these places. The original stays as it was.'),
  'numpy.bincount': f('Counts how often 0 comes, how often 1, how often 2, and so on.'),

  // Charts (matplotlib)
  'matplotlib.pyplot.show': f('Finishes the picture and shows it.'),
  'matplotlib.pyplot.subplots': f('Makes a blank figure. It gives two things: the whole figure, and the axes you draw on.'),
  'matplotlib.pyplot.hist': f('Draws a histogram: sorts the values into bins and draws a bar for each count.'),
  'matplotlib.pyplot.scatter': f('One dot for each pair of x and y values.'),
  'matplotlib.pyplot.plot': f('Joins points with a line, in the order given.'),
  'matplotlib.pyplot.bar': f('One bar for each category, as tall as its value.'),
  'matplotlib.pyplot.xlabel': f('Writes the name of the x axis. Include the unit.'),
  'matplotlib.pyplot.ylabel': f('Writes the name of the y axis. Include the unit.'),
  'matplotlib.pyplot.title': f('Writes the title above the chart.'),
  'matplotlib.pyplot.suptitle': f('Writes the title above the whole figure.', 'suptitle(\'\') removes the automatic title pandas adds to a grouped box plot.'),
  'matplotlib.pyplot.ylim': f('Sets where the y axis starts and ends.', 'Bars must start at 0, or small differences look huge.'),
  'matplotlib.pyplot.axvline': f('A vertical line across the chart, for example at the mean.'),
  'matplotlib.pyplot.axhline': f('A horizontal line across the chart, for example at zero.'),
  'matplotlib.pyplot.savefig': f('Saves the picture as a file.'),
  'matplotlib.pyplot.gca': f('The axes you are drawing on now.'),
  hist: f('Draws a histogram of the values.'), boxplot: f('Draws a box plot of a column, one box for each group if you ask.'),
  plot: f('Draws a line through the values, in order.'), bar: f('Draws bars, one for each value.'),
  scatter: f('Draws one dot for each row.'), pie: f('Draws each value as a slice of the whole.'),
  twinx: f('A second y axis on the right that shares the same x axis.', 'Two scales can make unrelated lines look linked.'),
  set_title: f('Writes the title of this chart.'), set_ylabel: f('Names the y axis of this chart.'), set_xlabel: f('Names the x axis of this chart.'),
  set_ylim: f('Sets where this chart\'s y axis starts and ends.'),
}

export const OPTIONS = {
  'numpy.histogram.range': 'The lowest and highest edge. The bins divide this stretch equally.',
  ddof: 'What to subtract from n before dividing. 1 divides by n − 1 (a sample), 0 divides by n (a whole population).',
  axis: 'Which way to work along a grid. 0 goes down each column, 1 goes across each row.',
  keepdims: 'Keep the result as a grid with one row or column, so it lines up with the original when you divide.',
  ascending: 'False puts the largest first.',
  n: 'How many rows to pick, or how many tries there are.',
  random_state: 'The seed: the same number picks the same rows each time.',
  size: 'How many random numbers to make. A pair such as (1000, 25) makes a grid with that many rows and columns.',
  replace: 'True puts each item back before the next pick, so it can be picked again.',
  errors: '\'coerce\' turns anything that is not a number into a missing value instead of stopping with an error.',
  margins: 'Adds a row and a column of totals.',
  normalize: 'Shares instead of counts. \'index\' makes each row add up to 1.',
  repeat: 'How many times to use the same list: repeat=2 is two dice.',
  bins: 'How many bins, or the exact edges between them.',
  by: 'Draw one for each value of this column.', column: 'The column to draw.',
  ax: 'Which set of axes to draw on.', x: 'The column for the x axis.', y: 'The column for the y axis.',
  title: 'The title above the chart.', figsize: 'Width and height of the picture, in inches.',
  color: 'The colour.', edgecolor: 'The colour of the outlines, which keeps neighbouring bars apart.',
  marker: 'The shape drawn at each point: \'o\' is a dot.', autopct: 'How to write each slice\'s percentage.',
  bottom: 'Where the axis starts.', linestyle: 'Solid, dashed or dotted.', label: 'The name shown in the legend.', alpha: 'How see-through it is, from 0 to 1.',
  loc: 'The centre of the curve: its mean.', scale: 'The spread of the curve. For the mean of a sample, use the standard error.',
  df: 'Degrees of freedom, often n − 1.', dfn: 'Degrees of freedom of the top variance.', dfd: 'Degrees of freedom of the bottom variance.',
  mu: 'The average number of events.', p: 'The chance of success on each try, or the claimed proportion.',
  popmean: 'The mean claimed by the null hypothesis.',
  alternative: 'Which way counts as evidence: \'two-sided\', \'greater\' or \'less\'. Choose it before you look at the data.',
  'scipy.stats.probplot.plot': 'Which chart to draw on.',
  disp: 'Whether to print a report of the search. 0 keeps it quiet.',
  equal_var: 'False is Welch\'s test, which lets the two groups have different spreads. True pools them.',
  correction: 'False switches off Yates\' correction, so the answer matches the formula worked by hand.',
  f_exp: 'The counts you expected.', data: 'The table that holds the columns named in the formula.',
  typ: 'Which kind of sums of squares. For one factor every kind gives the same answer.',
  test_size: 'How much to keep back: a share such as 0.25, or a number of rows.', stratify: 'Keeps the share of yeses the same in both piles.',
  shuffle: 'Mix the rows before dealing them.', cv: 'The folds to use.', scoring: 'How to judge. The neg_ in front means: with a minus sign, so that more is better.',
  k: 'How many columns to keep.', zero_division: 'What to say if nothing was flagged, so that there is nothing to divide by.',
  min_samples_leaf: 'The smallest group a tree may make.', c: 'The number that decides each dot\'s colour.',
  max_depth: 'How many cuts one after the other, at most.', n_estimators: 'How many trees.', feature_names: 'The names of the columns.', decimals: 'How many decimals to write.',
  n_clusters: 'How many groups to look for.', n_init: 'How many starts to try. The best result is kept.',
  rcond: 'Which tiny numbers to treat as zero. None uses the sensible default.',
  'summary_frame.alpha': 'The share left outside the intervals. 0.05 gives 95% intervals.',
  'statsmodels.stats.multicomp.pairwise_tukeyhsd.alpha': 'The overall false-alarm rate for all the pairs together.',
}

export const ATTRIBUTES = {
  shape: 'How big the table is: (rows, columns).', dtypes: 'The kind of values in each column.', dtype: 'The kind of values it holds.',
  size: 'How many values there are in all.', index: 'The row labels.', columns: 'The column names.', values: 'The values on their own, without labels.',
  iloc: 'Picks by position, counting from 0.', loc: 'Picks by label: the row name, then the column name.',
  plot: 'The drawing tools of a table or column.', T: 'The table turned on its side.',
  statistic: 'The test statistic: how far the data is from what H₀ says, in standard errors (or as F or chi-square).',
  pvalue: 'The p-value: how often luck alone would give a result at least this extreme if H₀ were true.',
  slope: 'The change in y for one more unit of x.', intercept: 'The line\'s height where x is 0.', rvalue: 'The correlation r. Square it for R².',
  stderr: 'The standard error of the slope.', params: 'The fitted coefficients.', pvalues: 'One p-value for each coefficient.',
  rsquared: 'The share of the variation in y that the model explains.', rsquared_adj: 'R² with a charge for each predictor.',
  fvalue: 'The F statistic of the whole model.', f_pvalue: 'The p-value of the whole model.', resid: 'The residuals: actual minus predicted.', tables: 'The separate tables of the report.',
  coef_: 'The fitted slopes, one for each column.', intercept_: 'The fitted intercept.', feature_importances_: 'How much each column helped the trees to make good cuts. They add up to 1.',
  labels_: 'The group of each row.', cluster_centers_: 'The centre of each group.', inertia_: 'The squares left inside the groups, added up (SSW).',
  low: 'The low end of the interval.', high: 'The high end of the interval.', reject: 'True for each pair that differs.',
  dof: 'Degrees of freedom.', df: 'Degrees of freedom.', expected_freq: 'The counts you would expect if there were no link.',
}

export const PIECES = {
  'index.name': f('Square brackets with a name take out one column.'),
  'index.names': f('A list of names inside the brackets keeps several columns, so the result is still a table.'),
  'index.filter': f('A list of True and False inside the brackets keeps only the rows marked True.'),
  'index.slice': f('Takes a run of items, from the first number up to but not including the second.'),
  'index.place': f('Picks by position or label. Python counts positions from 0, so [0] is the first.'),
  'compare.Eq': f('Asks "are they equal?" Two equals signs ask; one equals sign stores.'), 'compare.NotEq': f('Asks "are they different?"'),
  'compare.Lt': f('Asks "is it less?"'), 'compare.LtE': f('Asks "is it less or equal?"'), 'compare.Gt': f('Asks "is it greater?"'), 'compare.GtE': f('Asks "is it greater or equal?"'),
  'compare.In': f('Asks "is it in there?"'), 'compare.NotIn': f('Asks "is it missing from there?"'), 'compare.Is': f('Asks "is it this exact thing?"'), 'compare.IsNot': f('Asks "is it something else?"'),
  'maths.Add': f('Adds.'), 'maths.Sub': f('Subtracts.'), 'maths.Mult': f('Multiplies.'), 'maths.Div': f('Divides.'),
  'maths.FloorDiv': f('Divides and drops the remainder.'), 'maths.Mod': f('The remainder after dividing.'),
  'maths.Pow': f('Raises to a power: ** 2 squares.'), 'maths.USub': f('Flips the sign.'), 'maths.Not': f('Turns True into False and False into True.'), 'maths.Invert': f('Turns every True into False and every False into True.'),
  'maths.BitAnd': f('True only where both sides are True. Each side needs its own brackets.'), 'maths.BitOr': f('True where either side is True. Each side needs its own brackets.'),
  'maths.And': f('True only if both sides are True.'), 'maths.Or': f('True if either side is True.'), 'maths.MatMult': f('Matrix multiplication: each row times the coefficients, added up. It works out every prediction at once.'),
  'text.f-string': f('Text with values put in. Each part in braces is replaced by its value, and :.2f means two decimal places.'),
  'loop.comprehension': f('A loop written on one line: do this for each item, and collect the answers.'),
  'choose.if-else': f('Picks the first value if the test is True, otherwise the last.'),
}

const LOCAL = f('A function defined in this code. It runs with these values and gives back its answer.')

/** The entry for one X-ray step: { say, note, options: [[name, meaning]] }. */
export function explain(step) {
  const full = step.name
  if (step.op === 'name') return { say: `The value stored in ${step.name}.`, options: [] }
  if (step.op === 'attribute') return { say: ATTRIBUTES[step.name] ?? null, options: [] }
  if (step.op === 'call' || step.op === 'method') {
    const entry = FUNCTIONS[full] ?? (step.op === 'call' && !full.includes('.') ? LOCAL : null)
    return { say: entry?.say ?? null, note: entry?.note, options: (step.kw ?? []).map(k => [k, entry === LOCAL ? '' : OPTIONS[`${full}.${k}`] ?? OPTIONS[k] ?? null]) }
  }
  if (step.op === 'maths' && step.name === 'Add' && ['list', 'tuple', 'text'].includes(step.value?.type)) return { say: 'Joins the two, end to end.', options: [] }
  const entry = PIECES[`${step.op}.${step.name}`]
  return { say: entry?.say ?? null, note: entry?.note, options: [] }
}

/** Arithmetic and comparisons on a whole column happen to every value; say so. */
export const everyValue = step => (step.op === 'maths' || step.op === 'compare') && ['Series', 'array', 'DataFrame'].includes(step.value?.type)

// What each import brings in, for lines that only load something.
const MODULES = [
  [/pandas/, 'pandas: tables of data, with named columns.'],
  [/numpy/, 'NumPy: fast arithmetic on whole lists of numbers at once.'],
  [/matplotlib/, 'matplotlib: draws charts.'],
  [/scipy/, 'SciPy’s statistics tools: bell curves, t curves and ready-made tests.'],
  [/statsmodels/, 'statsmodels: regression and ANOVA, with full reports.'],
  [/\bmath\b/, 'math: square roots, factorials and counting formulas, for one number at a time.'],
  [/sklearn/, 'scikit-learn: machine-learning models, and the tools to judge them.'],
  [/itertools/, 'itertools: lists every combination or arrangement for you.'],
  [/\bio\b/, 'io: lets text act like a file.'],
]
/** What a line does that has no pieces to open: an import, or storing a plain value. */
export function explainLine(line, text) {
  if (line.kind.startsWith('Import')) {
    const found = MODULES.find(([re]) => re.test(text))
    const short = text.match(/ as (\w+)/)?.[1]
    return `Loads ${found ? found[1] : 'a set of tools that is not built into Python.'}${short ? ` From here on it is called ${short}.` : ''}`
  }
  if (line.kind === 'FunctionDef') return 'Defines a function: the lines inside run each time it is called, not now.'
  if (line.kind === 'For') return 'A loop: the indented lines run once for each item.'
  if (line.kind === 'While') return 'A loop: the indented lines run again and again, for as long as the test is True.'
  if (line.kind === 'If') return 'The indented lines run only if the test is True.'
  if (line.stores?.length) return `Stores a value under the name ${line.stores.join(', ')}.`
  return 'There is nothing to open in this line.'
}
