// Module 1, "Describing data". Every lesson: why it matters, a reading, history where it helps, the
// symbols, a worked Python example (explained line by line), a playground with "predict, then break it"
// tasks, a Python challenge checked in Pyodide (challenges.test.js), and a quick check.
// A check is { name, expr, message }: expr is Python, evaluated after the learner's code, where `_df`
// is a fresh read of ebikes.csv and `_os`, `_np`, `_pd` are os, NumPy and pandas.
// Lesson ids are progress keys: never change one.
const M = 'Describing data'
const plt = "__import__('matplotlib.pyplot', fromlist=['gca'])"

export const describeLessons = [
  {
    id: 'stat-data-tables', module: M, title: 'Data is a table', minutes: 15, playground: 'table',
    why: { title: 'Every analysis starts by reading the table right', story: 'A spreadsheet of bikes, a survey export, sensor logs: almost all data arrives as a table. Before any average or chart, you need to know what one row is, what each column measures, and which columns are numbers you can do arithmetic with. Most wrong answers in statistics start with a column read the wrong way.' },
    objective: 'Load a CSV file into a pandas data frame and say what its rows, columns and types are.',
    prose: [
      'A **data set** is a table. Each **row** is one case (here, one bike), and each **column** is one **variable**: one thing measured about every case.',
      'Variables come in two kinds. **Numeric** (quantitative) variables are amounts you can add and average, like `range_km`. **Categorical** (qualitative) variables put cases in groups, like `type`: city, folding, mountain or cargo. A number can be categorical too: `gears` is stored as a whole number, but nobody needs the "average number of gears" of a city bike and a cargo bike.',
      'In Python, **pandas** reads a CSV file into a **DataFrame** with `pd.read_csv`. `df.shape` gives (rows, columns), `df.head()` the first rows, and `df.dtypes` the type pandas chose for each column: `int64` and `float64` for numbers, `object` for text.',
      'One column of a data frame is a **Series**: `df[\'range_km\']`. Most statistics are methods on a Series: `.mean()`, `.median()`, `.describe()`.',
    ],
    history: 'In 1662 a London shopkeeper, John Graunt, copied the city\'s weekly lists of deaths into tables and noticed patterns no one had seen in the lists: more boys born than girls, plague years standing out. Turning records into a table of cases and variables is where statistics began. pandas itself was written in 2008 by Wes McKinney, who wanted that same table, with labelled columns, in Python.',
    notation: [
      { tex: 'n', say: 'The number of cases (rows). Here, $n = 32$ bikes.' },
      { tex: 'x_1, x_2, \\dots, x_n', say: 'The values of one variable, one per case: for example the 32 ranges.' },
    ],
    procedure: ['Read the file, then look at `df.shape` and `df.head()` before anything else.', 'For each column ask: numeric or categorical? Does averaging it mean something?', 'Check `df.dtypes`: a column of numbers read as `object` means some cell is not a number.'],
    prediction: { question: 'The `model` column holds names like "Metro". What dtype will pandas give it, and what will `.mean()` do on it?', answer: '`object` (text). The mean of text has no meaning: pandas raises a TypeError, because it cannot add the names up.' },
    demo: {
      code: `import pandas as pd

df = pd.read_csv('ebikes.csv')
print(df.shape)
print(df.head())
print(df.dtypes)`,
      explain: [
        { code: 'import pandas as pd', meaning: 'Load pandas under its usual short name, pd.' },
        { code: "df = pd.read_csv('ebikes.csv')", meaning: 'Read the CSV file into a data frame. The first line of the file becomes the column names.' },
        { code: 'print(df.shape)', meaning: '(32, 8): 32 rows, one per bike, and 8 columns.' },
        { code: 'print(df.head())', meaning: 'The first five rows, so you can see what one row looks like.' },
        { code: 'print(df.dtypes)', meaning: 'The type of each column. model and type are object (text); the rest are numbers.' },
      ],
    },
    tasks: [
      { id: 'tables-text', title: 'Find the text columns', predict: { q: 'Will pandas read **every** column of ebikes.csv as numbers?', options: ['No: some columns hold words', 'Yes: CSV files hold only numbers', 'Yes, but it turns words into 0'], answer: 0, why: 'A CSV file is plain text. pandas reads a column as numbers only when every cell is a number; otherwise it keeps text, with dtype object.' },
        task: 'Click column headings until you find one that pandas stores as **object** (text).', goal: s => s.dtype === 'object',
        done: 'Text columns are **categorical**: you can count them (`value_counts()`), but not average them.' },
      { id: 'tables-sort', title: 'Which bike goes furthest?', predict: { q: 'To find the bike with the longest range, what do you do to the table?', options: ['Sort the rows by range_km, largest first', 'Take the mean of range_km', 'Look at the first row'], answer: 0, why: 'Sorting by a column puts its largest value on top: `df.sort_values(\'range_km\', ascending=False)`.' },
        task: 'Choose `range_km`, then click its heading again to sort it, largest first. Which type of bike is on top?', goal: s => s.column === 'range_km' && s.sorted,
        done: 'A cargo bike, Hauler, with the biggest battery (1000 Wh). Keep that in mind for the lesson on correlation.' },
    ],
    challenge: {
      prompt: 'Read `ebikes.csv` into a data frame called `bikes`. Store the number of rows in `n_rows`, the number of columns in `n_cols`, and the number of cargo bikes in `n_cargo`.',
      starter: `import pandas as pd

bikes = pd.read_csv('ebikes.csv')
n_rows = None
n_cols = None
n_cargo = None   # rows where the type column is 'cargo'`,
      solution: `import pandas as pd

bikes = pd.read_csv('ebikes.csv')
n_rows, n_cols = bikes.shape
n_cargo = (bikes['type'] == 'cargo').sum()`,
      checks: [
        { name: 'n_rows', expr: 'n_rows == len(_df)', message: 'bikes.shape is (rows, columns); take the first number.' },
        { name: 'n_cols', expr: 'n_cols == _df.shape[1]', message: 'The second number of bikes.shape.' },
        { name: 'n_cargo', expr: "n_cargo == (_df['type'] == 'cargo').sum()", message: "bikes['type'] == 'cargo' is True for each cargo bike; .sum() counts the Trues." },
      ],
      hints: ['`bikes.shape` is a pair: `n_rows, n_cols = bikes.shape` unpacks it.', "`bikes['type'] == 'cargo'` gives True or False for every row.", 'True counts as 1, so `.sum()` of that column of Trues and Falses counts the cargo bikes.'],
      transfer: 'Count the bikes of every type at once with `bikes[\'type\'].value_counts()`. Then try `bikes.describe()`: which columns does it leave out, and why?',
    },
    quiz: [
      { q: 'In a data frame, what is one row?', options: ['One case: here, one bike', 'One variable', 'One summary statistic', 'The column names'], answer: 0, why: 'Rows are cases; columns are variables.' },
      { q: '`gears` is stored as int64. Is it numeric or categorical?', options: ['Better treated as categorical: its numbers label groups', 'Numeric: it is stored as a number', 'Neither', 'Both, always'], answer: 0, why: 'How a column is stored is not the same as what it means. Ask whether arithmetic on it makes sense.' },
    ],
  },
  {
    id: 'stat-center', module: M, title: 'The middle: mean and median', minutes: 20, playground: 'center',
    why: { title: 'One number for "typical"', story: 'Buyers ask how far a bike goes on a charge, not for a list of 32 ranges. A single "typical" value is the most used number in statistics, and there are two good ones. They agree on tidy data and disagree, sometimes wildly, on messy data. Knowing which one to report is half of honest reporting.' },
    objective: 'Compute the mean and the median, and predict how each reacts to an extreme value.',
    prose: [
      'The **mean** adds every value and divides by how many there are. Picture the values as weights on a ruler: the mean is the **balance point**. That is why one far-away value moves it a lot: it has a long lever.',
      'The **median** is the middle value once the values are sorted. With an even count it is the average of the two middle values. It only cares about order, not distance, so an extreme value barely moves it. Statisticians call it **robust** (resistant).',
      'The **mode** is the most common value. It is most useful for categories ("the most common bike type is city"); for measurements like 46.4 km, values rarely repeat exactly.',
      'In pandas: `s.mean()`, `s.median()`, `s.mode()`. When the mean and the median disagree, the data has a long tail or an outlier on the side the mean moved toward.',
    ],
    history: 'Astronomers were the first to average: by the 1700s they combined several measurements of a star\'s position into one, trusting the errors to cancel. Thomas Simpson argued for it in print in 1755. The median came later, from people who distrusted averages pulled by a few wild readings; Francis Galton named it in the 1880s.',
    notation: [
      { tex: '\\bar x = \\frac{1}{n}\\sum_{i=1}^{n} x_i', say: 'The sample mean, "x-bar": add up all $n$ values, divide by $n$.' },
      { tex: '\\tilde x', say: 'The median: the middle of the sorted values.' },
    ],
    procedure: ['Compute both the mean and the median.', 'If they differ a lot, look for an outlier or a long tail on the side the mean moved toward.', 'Report the median for skewed data such as prices or incomes; the mean when the data is roughly symmetric.'],
    prediction: { question: 'Ten bikes have ranges around 47 km. One is re-measured: 150 km, not 48.9. Which moves more, the mean or the median?', answer: 'The mean: it rises by (150 − 48.9) / 10 ≈ 10 km. The median stays put, because the two middle values are unchanged.' },
    demo: {
      code: `import pandas as pd

df = pd.read_csv('ebikes.csv')
r = df['range_km']
print('mean  ', round(r.mean(), 2))
print('median', r.median())
print(df.groupby('type')['range_km'].median())`,
      explain: [
        { code: "r = df['range_km']", meaning: 'One column, a pandas Series, under a short name.' },
        { code: "print('mean  ', round(r.mean(), 2))", meaning: 'The balance point of all 32 ranges, rounded to 2 decimals.' },
        { code: "print('median', r.median())", meaning: 'The middle of the sorted ranges. Close to the mean here: the ranges are roughly symmetric.' },
        { code: "print(df.groupby('type')['range_km'].median())", meaning: 'The median range of each type of bike: split the rows by type, then take each group\'s median.' },
      ],
    },
    tasks: [
      { id: 'center-pull', title: 'Pull the mean', predict: { q: 'Drag one city bike from 49 km to 150 km. What happens?', options: ['The mean jumps about 10 km; the median hardly moves', 'Both move about 10 km', 'The median jumps; the mean hardly moves', 'Neither moves'], answer: 0, why: 'The mean uses every distance: +101 km shared over 10 bikes is +10.1. The median uses only order, and the middle two values are unchanged.' },
        task: 'Drag one dot to the right until the **mean is at least 8 km above the median**.', goal: s => s.mean - s.median >= 8,
        done: 'One value dragged the balance point; the middle did not care. That gap, mean above median, is the signature of a long right tail.' },
      { id: 'center-zeros', title: 'Three broken bikes', predict: { q: 'Three bikes with a dead battery are logged with range 0. Which drops more?', options: ['The mean', 'The median', 'They drop by the same amount'], answer: 0, why: 'Each 0 drags the balance point far left. The median just shifts one or two places down the sorted list.' },
        task: 'Click near 0 on the axis to add bikes with a tiny range until the **median drops below 42 km**.', goal: s => s.n > 10 && s.median < 42,
        done: 'It took several extreme values to move the median a few km. That is what "robust" means.' },
    ],
    challenge: {
      prompt: 'From `ebikes.csv`, store the mean range in `mean_range`, the median range in `median_range`, and the median **price** of the cargo bikes in `cargo_price`.',
      starter: `import pandas as pd

bikes = pd.read_csv('ebikes.csv')
mean_range = None
median_range = None
cargo_price = None`,
      solution: `import pandas as pd

bikes = pd.read_csv('ebikes.csv')
mean_range = bikes['range_km'].mean()
median_range = bikes['range_km'].median()
cargo_price = bikes[bikes['type'] == 'cargo']['price_usd'].median()`,
      checks: [
        { name: 'mean_range', expr: "abs(mean_range - _df['range_km'].mean()) < 1e-9", message: "Take .mean() of the range_km column." },
        { name: 'median_range', expr: "abs(median_range - _df['range_km'].median()) < 1e-9", message: 'Take .median() of the range_km column.' },
        { name: 'cargo_price', expr: "abs(cargo_price - _df[_df['type'] == 'cargo']['price_usd'].median()) < 1e-9", message: "Keep only the cargo rows (bikes[bikes['type'] == 'cargo']), then take the median of price_usd." },
      ],
      hints: ["`bikes['range_km']` is the column; `.mean()` and `.median()` are its methods.", "`bikes[bikes['type'] == 'cargo']` keeps only the cargo rows.", "Then pick the price column of that smaller table and take its median."],
      transfer: 'Compare the mean and median **price** of all bikes. Which is larger, and what does that say about the prices? Then try `bikes.groupby(\'type\')[\'price_usd\'].agg([\'mean\', \'median\'])`.',
    },
    quiz: [
      { q: 'Which is more resistant to one extreme value?', options: ['The median', 'The mean', 'They are equally resistant'], answer: 0, why: 'The median depends on order only; the mean on every value\'s distance.' },
      { q: 'House prices in a town: mean 520,000, median 380,000. What does that suggest?', options: ['A long right tail: a few very expensive houses', 'A long left tail', 'Symmetric prices', 'A data entry error'], answer: 0, why: 'The mean is pulled toward the tail; above the median means a right tail.' },
    ],
  },
  {
    id: 'stat-spread', module: M, title: 'Spread: range, IQR, variance and standard deviation', minutes: 25, playground: 'spread',
    why: { title: 'Two bikes can have the same average and very different promises', story: 'Two models both average 50 km. One always does 48 to 52; the other anywhere from 25 to 75. The average hides the difference that matters to a commuter who must get home. Spread measures how far values typically are from the middle, and it is the base of every confidence interval and test later in the course.' },
    objective: 'Compute the range, IQR, variance and standard deviation, and explain why pandas divides by n − 1.',
    prose: [
      'The **range** is max − min: simple, but it depends on the two most extreme values only. The **interquartile range**, IQR = Q3 − Q1, is the width of the middle half of the data, so it is robust like the median.',
      'The **variance** uses every value. Take each value\'s **deviation** from the mean, square it (so negatives don\'t cancel positives, and big misses count more), add them up and divide. In the playground every square is a deviation squared; the variance is their average area.',
      'The **standard deviation** is the square root of the variance. It is back in the data\'s units (km, not km²), and it reads as "a typical distance from the mean".',
      '**Sample or population?** If the values are the whole population, divide by n. If they are a sample used to estimate the population, divide by **n − 1**. The sample mean sits in the middle of its own sample, so deviations from it come out a little too small; dividing by n − 1 makes up for it. This is **ddof** in Python, "delta degrees of freedom": pandas\' `.var()` and `.std()` use ddof = 1 (sample); NumPy\'s `np.var` and `np.std` use ddof = 0. Same data, different answers: always check which one you have.',
    ],
    history: 'The astronomer Friedrich Bessel used the n − 1 divisor in the 1830s while working out how precise his star measurements were, which is why it is called **Bessel\'s correction**. Karl Pearson coined the name "standard deviation" in 1894; before that, people described spread with the "probable error".',
    notation: [
      { tex: 's^2 = \\frac{1}{n-1}\\sum_{i=1}^{n}(x_i-\\bar x)^2', say: 'The sample variance (pandas\' default, ddof = 1).' },
      { tex: '\\sigma^2 = \\frac{1}{N}\\sum_{i=1}^{N}(x_i-\\mu)^2', say: 'The population variance (ddof = 0): every member of the population, around the true mean $\\mu$.' },
      { tex: 's = \\sqrt{s^2}', say: 'The standard deviation, in the data\'s own units.' },
    ],
    procedure: ['Decide: is this the whole population, or a sample? That sets ddof.', 'Report the standard deviation (same units as the data), not the variance.', 'With outliers, also report the IQR: it is not pulled by them.'],
    prediction: { question: 'With only 2 values, how much bigger is the sample variance (ddof = 1) than the population variance (ddof = 0)?', answer: 'Twice as big: it divides by n − 1 = 1 instead of n = 2. With 100 values the difference is only 1%.' },
    demo: {
      code: `import numpy as np
import pandas as pd

df = pd.read_csv('ebikes.csv')
r = df['range_km']
print('range ', r.max() - r.min())
print('IQR   ', r.quantile(0.75) - r.quantile(0.25))
print('var, sample    ', round(r.var(), 2))
print('var, population', round(np.var(r), 2))
print('std  ', round(r.std(), 2))`,
      explain: [
        { code: "print('range ', r.max() - r.min())", meaning: 'Largest minus smallest range.' },
        { code: "print('IQR   ', r.quantile(0.75) - r.quantile(0.25))", meaning: 'The width of the middle half: the 75th percentile minus the 25th.' },
        { code: "print('var, sample    ', round(r.var(), 2))", meaning: "pandas' variance: divides by n − 1 (ddof = 1)." },
        { code: "print('var, population', round(np.var(r), 2))", meaning: "NumPy's variance: divides by n (ddof = 0). A little smaller, on the same data." },
        { code: "print('std  ', round(r.std(), 2))", meaning: 'The square root of the sample variance: a typical distance from the mean, in km.' },
      ],
    },
    tasks: [
      { id: 'spread-robust', title: 'Stretch the range, not the IQR', predict: { q: 'Drag the largest value from 54 to 90. Which changes?', options: ['The range and the std; the IQR stays the same', 'Only the IQR', 'Everything doubles', 'Nothing: only the mean changes'], answer: 0, why: 'The range and the std use the extreme value; the IQR uses only the quartiles, which did not move.' },
        task: 'Make the **range at least 40** while the **IQR stays at 10 or less**.', goal: s => s.range >= 40 && s.iqr <= 10,
        done: 'One extreme value can blow up the range while the middle half is unchanged: the IQR\'s strength.' },
      { id: 'spread-ddof', title: 'Where ddof matters', predict: { q: 'Remove values until only 2 are left. The sample variance is then how many times the population variance?', options: ['2 times', 'The same', '1.5 times', 'Half'], answer: 0, why: 'It divides by n − 1 = 1 instead of n = 2.' },
        task: 'Remove values (focus a dot, press Delete) until **only 2 remain**, and compare the two variances.', goal: s => s.n === 2 && s.var1 > 0,
        done: 'With tiny samples the choice of n or n − 1 matters a lot; with big ones it hardly does.' },
      { id: 'spread-zero', title: 'No spread at all', predict: { q: 'When is the standard deviation exactly 0?', options: ['When every value is the same', 'When the mean is 0', 'When there is one outlier', 'Never'], answer: 0, why: 'Every deviation from the mean is 0, so every square has no area.' },
        task: 'Drag the values until the **standard deviation is 0**, with at least 3 values.', goal: s => s.n >= 3 && s.var0 === 0,
        done: 'Zero spread: every square vanished. The std is never negative.' },
    ],
    challenge: {
      prompt: 'For `range_km`, store the sample variance in `var_sample`, the population variance in `var_pop`, the sample standard deviation in `std_range`, and the IQR in `iqr_range`.',
      starter: `import numpy as np
import pandas as pd

bikes = pd.read_csv('ebikes.csv')
r = bikes['range_km']
var_sample = None
var_pop = None
std_range = None
iqr_range = None`,
      solution: `import numpy as np
import pandas as pd

bikes = pd.read_csv('ebikes.csv')
r = bikes['range_km']
var_sample = r.var()
var_pop = r.var(ddof=0)
std_range = r.std()
iqr_range = r.quantile(0.75) - r.quantile(0.25)`,
      checks: [
        { name: 'var_sample', expr: "abs(var_sample - _df['range_km'].var()) < 1e-9", message: "pandas' .var() is the sample variance (ddof=1)." },
        { name: 'var_pop', expr: "abs(var_pop - _df['range_km'].var(ddof=0)) < 1e-9", message: 'The population variance divides by n: .var(ddof=0), or np.var(r).' },
        { name: 'std_range', expr: "abs(std_range - _df['range_km'].std()) < 1e-9", message: 'The sample standard deviation: .std().' },
        { name: 'iqr_range', expr: "abs(iqr_range - (_df['range_km'].quantile(0.75) - _df['range_km'].quantile(0.25))) < 1e-9", message: 'Q3 − Q1: .quantile(0.75) minus .quantile(0.25).' },
      ],
      hints: ['`r.var()` and `r.std()` use ddof=1.', '`r.var(ddof=0)` divides by n.', '`r.quantile(0.75) - r.quantile(0.25)`.'],
      transfer: 'Compute `r.std()` and `np.std(r)`. Which is larger, and by what factor? Check that the factor is √(n / (n − 1)).',
    },
    quiz: [
      { q: 'pandas `.std()` and NumPy `np.std()` on the same data give different answers. Why?', options: ['pandas divides by n − 1, NumPy by n', 'NumPy rounds', 'pandas drops the largest value', 'They use different means'], answer: 0, why: 'Different default ddof: pandas 1, NumPy 0.' },
      { q: 'Why square the deviations before averaging them?', options: ['Without squaring, positive and negative deviations cancel to 0', 'To make the numbers bigger', 'Because the median does', 'To remove outliers'], answer: 0, why: 'Deviations from the mean always sum to exactly 0.' },
    ],
  },
  {
    id: 'stat-boxplot', module: M, title: 'Five numbers and a box', minutes: 20, playground: 'box',
    why: { title: 'A whole distribution in one small picture', story: 'A box plot shows the middle, the spread, the skew and the unusual values of a column in a single strip, so you can line up a dozen groups side by side and compare them at a glance. It also gives a rule for calling a value an outlier, instead of guessing.' },
    objective: 'Find the five-number summary and Tukey\'s fences, and draw a box plot with matplotlib.',
    prose: [
      'The **five-number summary** is min, Q1, median, Q3, max. The **quartiles** cut the sorted data into quarters: a quarter of the values lie below Q1, half below the median, three quarters below Q3.',
      'There are several ways to compute a quartile when it falls between two values. pandas and NumPy use **linear interpolation**: Q1 sits at position (n − 1) × 0.25 in the sorted list, counting from 0, and a fractional position is that fraction of the way between its neighbours. A calculator or textbook may use another method and get a slightly different answer; neither is wrong.',
      'The **box** spans Q1 to Q3, so its width is the IQR, and a line marks the median. Tukey\'s **fences** sit 1.5 IQR beyond each end of the box. A point beyond a fence is a suspected **outlier** and is drawn on its own; each **whisker** reaches the furthest point still inside its fence.',
      'An outlier is a flag, not a verdict. A 44 kg cargo bike among city bikes is unusual but real; a range of 950 km is a typo. Look before you delete.',
    ],
    history: 'John Tukey drew the first "box-and-whisker plot" around 1970 and published it in Exploratory Data Analysis (1977). He picked 1.5 IQR because it flags very few points in bell-shaped data (about 0.7%), but catches the strays that deserve a second look. He also coined the word "bit".',
    notation: [
      { tex: '\\text{IQR} = Q_3 - Q_1', say: 'The width of the box: the middle half of the data.' },
      { tex: 'Q_1 - 1.5\\,\\text{IQR}, \\quad Q_3 + 1.5\\,\\text{IQR}', say: 'Tukey\'s fences. Points outside them are drawn as outliers.' },
    ],
    procedure: ['Sort, then find Q1, the median and Q3.', 'IQR = Q3 − Q1; fences at 1.5 IQR beyond the box.', 'Investigate each outlier: real, or an error?'],
    prediction: { question: 'Can a value become an outlier without changing, just because the other values moved?', answer: 'Yes. The fences depend on the quartiles of all the data. If the others crowd together, the IQR shrinks, the fences close in, and a value that did not move can end up outside.' },
    demo: {
      code: `import pandas as pd
import matplotlib.pyplot as plt

df = pd.read_csv('ebikes.csv')
w = df['weight_kg']
print(w.describe())

df.boxplot(column='weight_kg', by='type')
plt.suptitle('')
plt.show()`,
      explain: [
        { code: "print(w.describe())", meaning: 'count, mean, std, and the five-number summary (min, 25%, 50%, 75%, max) in one call.' },
        { code: "df.boxplot(column='weight_kg', by='type')", meaning: 'One box per bike type, side by side. Cargo bikes stand far above the rest.' },
        { code: "plt.suptitle('')", meaning: 'pandas adds a heading of its own above grouped box plots; this removes it.' },
      ],
    },
    tasks: [
      { id: 'box-outlier', title: 'Make an outlier', predict: { q: 'The high fence is about 69 km. Where must a bike be to be drawn as an outlier?', options: ['Above the high fence', 'Anywhere above Q3', 'Above the mean plus 1 std', 'Above 100 km'], answer: 0, why: 'Tukey\'s rule: beyond Q3 + 1.5 IQR.' },
        task: 'Drag one bike far enough right to be **flagged as an outlier**.', goal: s => s.outliers.length >= 1,
        done: 'It turned red and the whisker stopped at the last point inside the fence.' },
      { id: 'box-skew', title: 'A lopsided box', predict: { q: 'In a right-skewed column, where is the median inside the box?', options: ['Nearer Q1: the upper half of the box is longer', 'Exactly in the middle', 'Nearer Q3', 'Outside the box'], answer: 0, why: 'The values above the median are more spread out, so Q3 is further from the median than Q1 is.' },
        task: 'Move points until **Q3 − median is at least 3 times median − Q1**.', goal: s => s.median - s.q1 > 0 && s.q3 - s.median >= 3 * (s.median - s.q1),
        done: 'A box with a long upper half: the shape of a right-skewed distribution, read off the box alone.' },
    ],
    challenge: {
      prompt: 'For `weight_kg`, store Q1 in `q1`, Q3 in `q3`, the IQR in `iqr`, and a sorted list of the weights beyond Tukey\'s fences in `outliers`.',
      starter: `import pandas as pd

bikes = pd.read_csv('ebikes.csv')
w = bikes['weight_kg']
q1 = None
q3 = None
iqr = None
outliers = []`,
      solution: `import pandas as pd

bikes = pd.read_csv('ebikes.csv')
w = bikes['weight_kg']
q1 = w.quantile(0.25)
q3 = w.quantile(0.75)
iqr = q3 - q1
outliers = sorted(w[(w < q1 - 1.5 * iqr) | (w > q3 + 1.5 * iqr)])`,
      checks: [
        { name: 'q1 and q3', expr: "abs(q1 - _df['weight_kg'].quantile(.25)) < 1e-9 and abs(q3 - _df['weight_kg'].quantile(.75)) < 1e-9", message: 'Use .quantile(0.25) and .quantile(0.75).' },
        { name: 'iqr', expr: 'abs(iqr - (q3 - q1)) < 1e-9', message: 'The IQR is Q3 − Q1.' },
        { name: 'outliers', expr: "(lambda w, a, b: list(outliers) == sorted(w[(w < a - 1.5 * (b - a)) | (w > b + 1.5 * (b - a))]))(_df['weight_kg'], _df['weight_kg'].quantile(.25), _df['weight_kg'].quantile(.75))", message: 'Keep the weights below q1 − 1.5·iqr or above q3 + 1.5·iqr, then sort them.' },
      ],
      hints: ['`w.quantile(0.25)` is Q1.', 'A filter with two conditions: `w[(w < low) | (w > high)]`, with `|` meaning "or".', 'Wrap it in `sorted(...)` to get a sorted list.'],
      transfer: 'Which bikes are the outliers? Print `bikes[bikes[\'weight_kg\'] > q3 + 1.5 * iqr]`. Are they errors, or a different kind of bike? What would a box plot of each type separately show?',
    },
    quiz: [
      { q: 'What does the width of the box show?', options: ['The IQR: the spread of the middle half', 'The range', 'The standard deviation', 'The number of values'], answer: 0, why: 'The box runs from Q1 to Q3.' },
      { q: 'A point lies beyond the upper fence. What should you do first?', options: ['Check whether it is an error or a real but unusual case', 'Delete it', 'Replace it with the mean', 'Nothing'], answer: 0, why: 'An outlier is a flag for a look, not a rule to delete.' },
    ],
  },
  {
    id: 'stat-histograms', module: M, title: 'Histograms and the bin-width trap', minutes: 20, playground: 'hist',
    why: { title: 'The shape of the data, and how easily it lies', story: 'A histogram shows where values pile up: one hump or two, a long tail, a gap. It is the first plot to make of any numeric column. But the same data with different bins can look like a smooth hill, a jagged comb or two separate groups. You need to know when the shape is the data and when it is the bins.' },
    objective: 'Draw a histogram with matplotlib, and show how the bin count and the bins\' starting point change what it seems to say.',
    prose: [
      'A **histogram** splits the number line into **bins** of equal width and draws a bar for each, as tall as the number of values that fall in it. Unlike a bar chart, the bars touch: the axis is a continuous number line.',
      '`plt.hist(x, bins=10)` (and `np.histogram`) split min to max into 10 equal bins. A value exactly on an edge goes into the bin on its right, except the maximum, which goes into the last bin.',
      'Too **few** bins hide the shape: everything lands in one or two bars. Too **many** bins show noise: with 32 values and 30 bins, most bars hold 0, 1 or 2 values, and the humps are accidents. Even the **starting point** of the bins can move values between neighbouring bars and change the story.',
      'A common starting rule is **Sturges\'**: about 1 + log₂(n) bins, so 6 for 32 values. Then try a few more and fewer: a feature that survives several bin choices is real.',
    ],
    history: 'Karl Pearson coined the word "histogram" in a lecture in 1891, for a "time diagram", or perhaps from the Greek histos, the upright mast of a loom. Herbert Sturges proposed his bin rule in 1926, for tables drawn by hand.',
    notation: [
      { tex: 'h = \\frac{\\max - \\min}{k}', say: 'The bin width for $k$ equal bins.' },
      { tex: 'k \\approx 1 + \\log_2 n', say: 'Sturges\' rule: about 6 bins for $n = 32$.' },
    ],
    procedure: ['Start near Sturges\' number of bins.', 'Try several bin counts; trust only features that survive.', 'Say how many bins you used when you show a histogram.'],
    prediction: { question: 'You draw range_km with 2 bins, then 30 bins. Which one can show two humps?', answer: 'Only the 30-bin one can show any humps at all: two bars can only say "more on the left" or "more on the right". But with 30 bins and 32 values, some humps will be pure chance.' },
    demo: {
      code: `import pandas as pd
import matplotlib.pyplot as plt

df = pd.read_csv('ebikes.csv')
fig, axes = plt.subplots(1, 3, figsize=(10, 3))
for ax, k in zip(axes, [3, 6, 20]):
    ax.hist(df['range_km'], bins=k, edgecolor='white')
    ax.set_title(f'{k} bins')
plt.show()`,
      explain: [
        { code: 'fig, axes = plt.subplots(1, 3, figsize=(10, 3))', meaning: 'One figure with three plots side by side.' },
        { code: 'for ax, k in zip(axes, [3, 6, 20]):', meaning: 'Pair each plot with a bin count.' },
        { code: "ax.hist(df['range_km'], bins=k, edgecolor='white')", meaning: 'The same 32 ranges each time; only the bins differ. White edges separate the bars.' },
        { code: "ax.set_title(f'{k} bins')", meaning: 'Label each plot with its bin count.' },
      ],
    },
    tasks: [
      { id: 'hist-humps', title: 'Invent some humps', predict: { q: 'With 32 values, more bins than values...', options: ['Shows noise: most bars are 0, 1 or 2', 'Shows the true shape best', 'Is impossible'], answer: 0, why: 'Each bar holds a handful of values or none, so random gaps look like valleys.' },
        task: 'With **range_km**, find a bin count that shows **3 or more separate humps**.', goal: s => s.column === 'range_km' && s.peaks >= 3,
        done: 'Same data, a different story. Would you bet that range_km really has three groups? Check with fewer bins.' },
      { id: 'hist-edge', title: 'Move the edges', predict: { q: 'Keep the bin count and only move where the first bin starts. Can the picture change?', options: ['Yes: values cross into neighbouring bins', 'No: same data, same bins', 'Only the axis labels change'], answer: 0, why: 'Values near an edge switch bars, so heights and humps can change.' },
        task: 'Keep the bin count, slide the **first edge** until the **number of humps changes**.', goal: s => s.shift > 0 && s.peaks !== s.peaksUnshifted,
        done: 'Nothing about the bikes changed, only where the bins start. This is why one histogram is not proof of a shape.' },
      { id: 'hist-sturges', title: 'Sturges\' rule', predict: { q: 'About how many bins does Sturges\' rule give for 32 values?', options: ['6', '32', '2', '16'], answer: 0, why: '1 + log₂ 32 = 1 + 5 = 6.' },
        task: 'Set the bins to **Sturges\' number for 32 bikes**.', goal: s => s.bins === 6,
        done: 'A sensible start, not the last word. Compare it with 5 and 8 bins.' },
    ],
    challenge: {
      prompt: 'Draw a histogram of `range_km` with **8 bins** and save it as `range_hist.png`. Store the 8 bin counts, as a list, in `counts` (use `np.histogram`).',
      starter: `import numpy as np
import pandas as pd
import matplotlib.pyplot as plt

bikes = pd.read_csv('ebikes.csv')
counts = []
# draw the histogram, then save it with plt.savefig('range_hist.png')`,
      solution: `import numpy as np
import pandas as pd
import matplotlib.pyplot as plt

bikes = pd.read_csv('ebikes.csv')
counts = list(np.histogram(bikes['range_km'], bins=8)[0])
plt.hist(bikes['range_km'], bins=8, edgecolor='white')
plt.xlabel('range_km'); plt.ylabel('count')
plt.savefig('range_hist.png')`,
      checks: [
        { name: 'counts', expr: "list(counts) == list(_np.histogram(_df['range_km'], bins=8)[0])", message: 'np.histogram(column, bins=8) returns (counts, edges); take the counts.' },
        { name: 'the figure has 8 bars', expr: `len(${plt}.gca().patches) == 8`, message: 'Draw it with plt.hist(..., bins=8).' },
        { name: 'saved as range_hist.png', expr: "_os.path.exists('range_hist.png')", message: "Save it with plt.savefig('range_hist.png')." },
      ],
      hints: ['`np.histogram(x, bins=8)` returns two arrays: counts and edges.', '`plt.hist(x, bins=8)` draws it.', "`plt.savefig('range_hist.png')` writes the picture to a file."],
      transfer: 'Draw the same histogram with 4 and with 16 bins. Which features of range_km appear in all three? Write one sentence about the shape you trust.',
    },
    quiz: [
      { q: 'Why do histogram bars touch, when bar chart bars do not?', options: ['The x axis is a continuous number line', 'To save space', 'Because there are more bars', 'They do not need to touch'], answer: 0, why: 'Each bin covers an interval of numbers right next to the next one.' },
      { q: 'Two histograms of the same data, 5 and 25 bins, look very different. What do you trust?', options: ['Features that appear with several bin choices', 'The 25-bin one: more detail', 'The 5-bin one: simpler', 'Neither: histograms are useless'], answer: 0, why: 'A real feature survives changes of bins; an artefact does not.' },
    ],
  },
  {
    id: 'stat-shape', module: M, title: 'Shape and skew', minutes: 15, playground: 'shape',
    why: { title: 'The shape tells you which summary to trust', story: 'Incomes, house prices, waiting times and file sizes all have a long right tail: most values are modest and a few are huge. For data like that the mean is misleading as "typical", and many later methods (t-tests, regression) assume a rough bell shape. Spotting skew decides what you report and which tools you can use.' },
    objective: 'Recognise symmetric, right-skewed, left-skewed and bimodal shapes, and relate each to the mean, the median and pandas\' skew.',
    prose: [
      'A **symmetric** distribution looks the same either side of its centre, and the mean and median agree. The bell-shaped **normal** distribution is the famous example (Module 2).',
      '**Right-skewed** (positively skewed) data has a long tail to the right. The tail pulls the mean above the median. **Left-skewed** data is the mirror image: exam scores out of 100, where most students do well and a few do badly, have the mean below the median.',
      '**Bimodal** data has two humps, often two groups mixed together, like the weights of folding bikes and cargo bikes in one column. Its mean can fall in the valley between the humps, where almost no value lies: a "typical" value that is not typical at all.',
      'pandas\' `.skew()` gives a number: about 0 for symmetric data, positive for a right tail, negative for a left tail. Beyond about ±1 the skew is strong.',
    ],
    history: 'Karl Pearson studied skewed distributions in the 1890s, when biologists measuring crabs and plants kept finding curves that were not the symmetric bell everyone expected. His first skewness measure was simply (mean − mode) / std.',
    notation: [
      { tex: 'g_1 = \\frac{1}{n}\\sum\\Big(\\frac{x_i - \\bar x}{s}\\Big)^3', say: 'Skewness: the average cubed z-score. Cubing keeps the sign, so a long right tail makes it positive. pandas adds a small-sample adjustment.' },
    ],
    procedure: ['Draw a histogram first.', 'Compare the mean and the median: the mean leans toward the tail.', 'For strongly skewed data, report the median and the IQR.'],
    prediction: { question: 'A country\'s incomes: is the mean income above or below the median?', answer: 'Above. Incomes have a long right tail; the few very high incomes pull the mean up, while the median stays with the middle earner.' },
    demo: {
      code: `import pandas as pd

df = pd.read_csv('ebikes.csv')
for col in ['range_km', 'weight_kg', 'price_usd']:
    s = df[col]
    print(f'{col:10} mean {s.mean():8.1f}  median {s.median():8.1f}  skew {s.skew():5.2f}')`,
      explain: [
        { code: "for col in ['range_km', 'weight_kg', 'price_usd']:", meaning: 'Three columns, one line each.' },
        { code: "print(f'{col:10} mean {s.mean():8.1f}  median {s.median():8.1f}  skew {s.skew():5.2f}')", meaning: 'An f-string lines the numbers up: :8.1f means 8 characters wide, 1 decimal.' },
      ],
    },
    tasks: [
      { id: 'shape-right', title: 'A long right tail', predict: { q: 'Stretch the right tail. Which moves right more?', options: ['The mean', 'The median', 'Both equally'], answer: 0, why: 'The tail\'s values are far out; the mean feels the distance, the median only the order.' },
        task: 'Stretch the right tail until the **mean is at least 4 above the median**.', goal: s => s.kind === 'one hump' && s.mean - s.median >= 4,
        done: 'Mean above median, skew positive: a right-skewed distribution.' },
      { id: 'shape-left', title: 'Now the other way', predict: { q: 'For a long left tail, what sign does pandas\' skew have?', options: ['Negative', 'Positive', 'Zero'], answer: 0, why: 'Cubed z-scores of values far below the mean are large and negative.' },
        task: 'Make the **skew below −0.5**.', goal: s => s.skew < -0.5,
        done: 'Left-skewed: the mean sits below the median.' },
      { id: 'shape-two', title: 'Two humps', predict: { q: 'With two separate groups, where does the mean land?', options: ['Between the humps, where few values are', 'On the taller hump', 'At the edge of the data'], answer: 0, why: 'The balance point of two groups is between them.' },
        task: 'Switch to **two humps** and look where the mean falls.', goal: s => s.kind === 'two humps',
        done: 'The mean is a value almost no case has. With two groups, summarise each group separately.' },
    ],
    challenge: {
      prompt: 'Store the skew of `price_usd` in `price_skew`, and in `tail` store the string `\'right\'` if the price mean is above its median, otherwise `\'left\'`.',
      starter: `import pandas as pd

bikes = pd.read_csv('ebikes.csv')
p = bikes['price_usd']
price_skew = None
tail = None`,
      solution: `import pandas as pd

bikes = pd.read_csv('ebikes.csv')
p = bikes['price_usd']
price_skew = p.skew()
tail = 'right' if p.mean() > p.median() else 'left'`,
      checks: [
        { name: 'price_skew', expr: "abs(price_skew - _df['price_usd'].skew()) < 1e-9", message: "Use the column's .skew() method." },
        { name: 'tail', expr: "tail == ('right' if _df['price_usd'].mean() > _df['price_usd'].median() else 'left')", message: 'Compare p.mean() with p.median().' },
      ],
      hints: ['`p.skew()`.', "A conditional expression: `'right' if condition else 'left'`."],
      transfer: 'Is the sign of the skew always the same as the sign of mean − median? Try `weight_kg` and `range_km`, and look at their histograms.',
    },
    quiz: [
      { q: 'Mean 30, median 45. The data is most likely...', options: ['Left-skewed', 'Right-skewed', 'Symmetric', 'Bimodal'], answer: 0, why: 'The mean is pulled toward the long tail, here the left.' },
      { q: 'Which summary suits strongly skewed data?', options: ['Median and IQR', 'Mean and standard deviation', 'The mode only', 'The range only'], answer: 0, why: 'Both are resistant to the long tail.' },
    ],
  },
  {
    id: 'stat-scatter', module: M, title: 'Scatter plots and correlation', minutes: 25, playground: 'scatter',
    why: { title: 'How two measurements move together, and why that is not cause', story: 'Do bikes with stronger motors go less far on a charge? A scatter plot shows two numeric columns at once, and the correlation r turns the pattern into one number. It is also the most misread number in the news, because two things moving together does not mean one causes the other.' },
    objective: 'Draw a scatter plot, compute and interpret Pearson\'s r, and find a lurking variable.',
    prose: [
      'A **scatter plot** puts one variable on each axis and one dot per case. Look for **direction** (up or down), **form** (a straight line or a curve), **strength** (tight or loose) and **outliers**.',
      '**Pearson\'s correlation r** measures the strength and direction of a **straight-line** relationship, from −1 (perfect downhill line) to +1 (perfect uphill line); 0 means no straight-line pattern. It is the average product of z-scores: a point above both means, or below both, adds to r; a point above one and below the other subtracts. r has no units, and swapping x and y does not change it.',
      'r is **not** robust: one point far from both means can drag it a long way. And r only sees straight lines: a perfect U shape can have r = 0.',
      '**Correlation is not causation.** In this data, motor power and range are only weakly related (r ≈ −0.27), because bikes with big motors also tend to have big batteries. Battery size is a **lurking** (confounding) variable: it is related to both, and it hides what the motor alone does. Only an experiment, changing one thing and holding the rest fixed, shows cause.',
    ],
    history: 'Francis Galton found correlation in 1888 while comparing the heights of parents and their grown children, and the lengths of people\'s forearms against their height. Karl Pearson turned it into the formula used today in 1896. Galton also named "regression", the subject of Module 5.',
    notation: [
      { tex: 'r = \\frac{1}{n-1}\\sum_{i=1}^n \\Big(\\frac{x_i-\\bar x}{s_x}\\Big)\\Big(\\frac{y_i-\\bar y}{s_y}\\Big)', say: 'Pearson\'s correlation: the average product of the z-scores.' },
      { tex: '-1 \\le r \\le 1', say: 'The sign gives the direction; the size, how close the points are to a straight line.' },
    ],
    procedure: ['Plot first: check the form is roughly a straight line.', 'Compute r and say direction and strength.', 'Before claiming a cause, name a variable that could drive both.'],
    prediction: { question: 'Motor power against range: will r be strongly negative (bigger motors go much less far)?', answer: 'Only weakly negative here (about −0.27). Big motors use more energy per km, but the same bikes carry bigger batteries, which hides much of the effect. Colour the dots by battery size to see it.' },
    demo: {
      code: `import pandas as pd
import matplotlib.pyplot as plt

df = pd.read_csv('ebikes.csv')
print(df[['motor_w', 'battery_wh', 'weight_kg', 'range_km']].corr().round(2))

plt.scatter(df['battery_wh'], df['range_km'])
plt.xlabel('battery_wh'); plt.ylabel('range_km')
plt.show()`,
      explain: [
        { code: "print(df[['motor_w', 'battery_wh', 'weight_kg', 'range_km']].corr().round(2))", meaning: 'Every pair\'s r at once, as a table (a correlation matrix). The diagonal is 1: each column with itself.' },
        { code: "plt.scatter(df['battery_wh'], df['range_km'])", meaning: 'One dot per bike: battery size across, range up.' },
      ],
    },
    tasks: [
      { id: 'scatter-lurk', title: 'The lurking variable', predict: { q: 'Bigger motors use more energy per km. Why is motor power only weakly related to range here?', options: ['Bigger motors come with bigger batteries', 'Motor power does not affect range', 'There are too few bikes', 'The correlation is wrong'], answer: 0, why: 'Battery size is linked to both. It hides the motor\'s own effect.' },
        task: 'With **motor_w** across and **range_km** up, turn on **colour by battery size**. Look at bikes with the same motor power.', goal: s => s.colour && s.x === 'motor_w' && s.y === 'range_km',
        done: 'At each motor power, the bigger-battery (warmer) dots sit higher. Battery size drives range, and it travels with motor size.' },
      { id: 'scatter-strong', title: 'A strong relationship', predict: { q: 'Which column will correlate most strongly with range?', options: ['battery_wh', 'motor_w', 'weight_kg', 'price_usd'], answer: 0, why: 'Range is roughly battery energy divided by energy used per km.' },
        task: 'Switch x to **battery_wh** (y range_km) and read r: find a pairing with **r above 0.6**.', goal: s => s.x === 'battery_wh' && s.y === 'range_km' && s.r > 0.6,
        done: 'A strong positive straight-line relationship. Strong, but still a correlation: the design of the bikes, not the data, says it is causal.' },
      { id: 'scatter-one', title: 'One point', predict: { q: 'Can one dragged point out of 32 change r a lot?', options: ['Yes, if it is far from both means', 'No, it is only 1 in 32', 'Only if it lands on the line'], answer: 0, why: 'Its z-scores are large, so its product dominates the sum.' },
        task: 'On battery_wh against range_km, drag **one** point to bring **r below 0.3**.', goal: s => s.x === 'battery_wh' && s.y === 'range_km' && s.moved === 1 && s.r < 0.3,
        done: 'One point undid a strong correlation. Always look at the scatter plot, not just r.' },
    ],
    challenge: {
      prompt: 'Store the correlation between `battery_wh` and `range_km` in `r_battery`, and between `motor_w` and `range_km` in `r_motor`. Then draw a scatter plot of range against battery and save it as `battery_range.png`.',
      starter: `import pandas as pd
import matplotlib.pyplot as plt

bikes = pd.read_csv('ebikes.csv')
r_battery = None
r_motor = None`,
      solution: `import pandas as pd
import matplotlib.pyplot as plt

bikes = pd.read_csv('ebikes.csv')
r_battery = bikes['battery_wh'].corr(bikes['range_km'])
r_motor = bikes['motor_w'].corr(bikes['range_km'])
plt.scatter(bikes['battery_wh'], bikes['range_km'])
plt.xlabel('battery_wh'); plt.ylabel('range_km')
plt.savefig('battery_range.png')`,
      checks: [
        { name: 'r_battery', expr: "abs(r_battery - _df['battery_wh'].corr(_df['range_km'])) < 1e-9", message: "a.corr(b) gives Pearson's r between two columns." },
        { name: 'r_motor', expr: "abs(r_motor - _df['motor_w'].corr(_df['range_km'])) < 1e-9", message: "The same, with motor_w." },
        { name: 'saved as battery_range.png', expr: "_os.path.exists('battery_range.png')", message: "plt.scatter(x, y), then plt.savefig('battery_range.png')." },
      ],
      hints: ["`bikes['battery_wh'].corr(bikes['range_km'])`.", '`plt.scatter(x, y)` takes the x column first.', "`plt.savefig('battery_range.png')`."],
      transfer: 'Compute energy use per km, `bikes[\'battery_wh\'] / bikes[\'range_km\']`, and correlate it with motor_w. What happens to the "weak" motor effect once battery size is taken out?',
    },
    quiz: [
      { q: 'r = −0.9 means...', options: ['A strong downhill straight-line pattern', 'No relationship', 'A weak relationship', 'x causes y to fall'], answer: 0, why: 'The sign is the direction; |r| near 1 means close to a straight line. Cause needs more than r.' },
      { q: 'Towns with more ice-cream sales have more drownings. The likely explanation?', options: ['Hot weather drives both', 'Ice cream causes drowning', 'Drowning causes ice-cream sales', 'Chance'], answer: 0, why: 'A lurking variable, the temperature, raises both.' },
    ],
  },
  {
    id: 'stat-charts', module: M, title: 'Bar, line and pie charts', minutes: 15, playground: 'charts',
    why: { title: 'The right chart, drawn honestly', story: 'A chart is an argument. The right kind of chart makes a comparison obvious; the wrong kind hides it. And a chart can mislead without a single wrong number, just by where its axis starts. Reading charts critically protects you in every report you will ever read.' },
    objective: 'Choose between bar, pie, line, histogram and scatter charts, and spot a truncated axis.',
    prose: [
      'A **bar chart** compares counts or amounts across **categories**: bikes per type. The bars are separate because the categories are. A **pie chart** shows parts of one whole; it works for a few slices, but people judge angles worse than lengths, so a bar chart is usually clearer.',
      'A **line chart** shows change along an ordered axis, usually **time**: bikes sold each month. The line joining the points says "these follow one another".',
      'For one **numeric** column use a histogram or a box plot; for **two** numeric columns, a scatter plot.',
      'A bar\'s **length** is what the eye compares, so a bar chart\'s axis must start at **0**. Start it at 5 and a bar of 6 looks a fifth of a bar of 10, not three fifths. Line charts may start above 0 when the change, not the size, is the point, but say so.',
    ],
    history: 'William Playfair, a Scottish engineer and economist, invented the line chart and the bar chart in 1786 and the pie chart in 1801, to show England\'s trade figures. Florence Nightingale\'s 1858 "rose" diagrams of soldiers\' deaths, most from disease rather than wounds, changed army hospital policy: an early proof that a good chart can change decisions.',
    notation: [],
    procedure: ['Name the data: categories, one numeric column, two numeric columns, or a time series.', 'Pick the chart that matches.', 'Bar charts start at 0; label both axes and give units.'],
    prediction: { question: 'Folding bikes: 6. City bikes: 10. If the bar chart\'s axis starts at 5, how big does the folding bar look next to the city bar?', answer: '(6 − 5) / (10 − 5) = 1/5 of it, instead of 6/10. The picture triples the real difference.' },
    demo: {
      code: `import pandas as pd
import matplotlib.pyplot as plt

df = pd.read_csv('ebikes.csv')
counts = df['type'].value_counts()
print(counts)

fig, (a, b) = plt.subplots(1, 2, figsize=(9, 3.5))
counts.plot.bar(ax=a, title='Bikes per type')
counts.plot.pie(ax=b, autopct='%1.0f%%', title='Share of bikes')
b.set_ylabel('')
plt.show()`,
      explain: [
        { code: "counts = df['type'].value_counts()", meaning: 'How many bikes of each type, largest first.' },
        { code: "counts.plot.bar(ax=a, title='Bikes per type')", meaning: 'pandas draws with matplotlib: one bar per category, on the left plot.' },
        { code: "counts.plot.pie(ax=b, autopct='%1.0f%%', title='Share of bikes')", meaning: 'The same counts as a pie, with each slice\'s percentage written on it.' },
      ],
    },
    tasks: [
      { id: 'charts-truncate', title: 'Lie with an axis', predict: { q: 'Starting a bar chart\'s axis above 0 makes differences look...', options: ['Bigger than they are', 'Smaller', 'The same'], answer: 0, why: 'The bars lose the same amount of length, which is a bigger share of the short bars.' },
        task: 'In the **bar** chart, start the axis high enough that folding looks **less than a third of city** (truly it is 0.6).', goal: s => s.kind === 'bar' && s.apparent < 1 / 3,
        done: 'No number changed, only the axis. Check where the axis starts before believing a bar chart.' },
      { id: 'charts-pie', title: 'Parts of a whole', predict: { q: 'Which chart is made for "what share of the fleet is each type"?', options: ['A pie chart (or a single stacked bar)', 'A line chart', 'A scatter plot', 'A histogram'], answer: 0, why: 'Shares of one whole that add to 100%.' },
        task: 'Switch to the **pie** chart.', goal: s => s.kind === 'pie',
        done: 'Can you tell from the pie alone whether mountain or cargo is bigger? The bar chart makes it easy: lengths beat angles.' },
      { id: 'charts-line', title: 'A dramatic summer', predict: { q: 'Starting a line chart\'s axis at 100 instead of 0 makes the summer peaks look...', options: ['Much steeper', 'Flatter', 'The same'], answer: 0, why: 'The same change fills more of the picture.' },
        task: 'Switch to the **line** chart and start the axis at **60 or more**.', goal: s => s.kind === 'line' && s.floor >= 60,
        done: 'For a line chart this can be fair, if the point is the change and the axis is clearly labelled. For bars it never is.' },
    ],
    challenge: {
      prompt: 'Store the number of bikes of each type in `counts` (a pandas Series from `value_counts()`), draw it as a bar chart whose vertical axis starts at 0, and save it as `types.png`.',
      starter: `import pandas as pd
import matplotlib.pyplot as plt

bikes = pd.read_csv('ebikes.csv')
counts = None`,
      solution: `import pandas as pd
import matplotlib.pyplot as plt

bikes = pd.read_csv('ebikes.csv')
counts = bikes['type'].value_counts()
counts.plot.bar()
plt.ylim(bottom=0)
plt.ylabel('bikes')
plt.savefig('types.png')`,
      checks: [
        { name: 'counts', expr: "counts.to_dict() == _df['type'].value_counts().to_dict()", message: "bikes['type'].value_counts()." },
        { name: 'four bars', expr: `len(${plt}.gca().patches) == 4`, message: 'Draw counts as a bar chart: counts.plot.bar().' },
        { name: 'the axis starts at 0', expr: `${plt}.gca().get_ylim()[0] == 0`, message: 'plt.ylim(bottom=0) makes sure the bars start at 0.' },
        { name: 'saved as types.png', expr: "_os.path.exists('types.png')", message: "plt.savefig('types.png')." },
      ],
      hints: ["`bikes['type'].value_counts()`.", '`counts.plot.bar()` draws it with matplotlib.', "`plt.ylim(bottom=0)`, then `plt.savefig('types.png')`."],
      transfer: 'Draw the median range of each type as a bar chart: `bikes.groupby(\'type\')[\'range_km\'].median().plot.bar()`. Would a box plot per type tell more? Why?',
    },
    quiz: [
      { q: 'Monthly sales over three years. Which chart?', options: ['Line chart', 'Pie chart', 'Histogram', 'Box plot'], answer: 0, why: 'Change over time, in order.' },
      { q: 'A bar chart\'s axis starts at 90. The bars read 95 and 100. The picture suggests...', options: ['The second is twice the first, though it is only about 5% more', 'The true ratio', 'They are equal'], answer: 0, why: 'Drawn lengths 5 and 10; true values 95 and 100.' },
    ],
  },
  {
    id: 'stat-sampling', module: M, title: 'Samples and bias', minutes: 20, playground: 'sampling',
    why: { title: 'A big sample can still be wrong', story: 'You almost never measure everyone: you survey some people, test some parts, time some trips. Whether those few speak for everyone depends on how they were chosen, not on how many there are. A famous poll with 2.4 million answers got a presidential election badly wrong; a far smaller, better-chosen one got it right.' },
    objective: 'Tell a population from a sample, and sampling error (wobble) from bias, and see why random selection matters.',
    prose: [
      'The **population** is everyone you want to know about: all riders. A **sample** is the part you actually measure. A number that describes the population, such as its mean μ, is a **parameter**; the same number computed from a sample, x̄, is a **statistic**, and it is used to estimate the parameter.',
      'In a **simple random sample** every member has the same chance of being chosen. Its mean misses the truth by a different amount each time, sometimes high and sometimes low: **sampling error**, the wobble. Bigger samples wobble less.',
      'A **convenience sample** (whoever is easy to reach) and a **voluntary response** sample (whoever chooses to answer) favour some members. Their error has a direction, **bias**, and it does **not** shrink as the sample grows: a bigger biased sample is just more confidently wrong.',
      'Other designs fix particular problems: a **stratified** sample takes a random sample within each group (each bike type, say); a **cluster** sample picks whole groups at random; a **systematic** sample takes every k-th member of a list. In pandas, `df.sample(n=10, random_state=1)` draws a simple random sample of rows, the same one every time for the same random_state.',
    ],
    history: 'In 1936 the Literary Digest mailed 10 million ballots, mostly to car owners and telephone subscribers taken from directories, and got 2.4 million back. It predicted Alf Landon would beat Franklin Roosevelt. Roosevelt won 46 of 48 states. George Gallup, with a far smaller sample chosen to represent the voters, called it right, and modern polling began.',
    notation: [
      { tex: '\\mu \\text{ (population)} \\quad \\text{vs} \\quad \\bar x \\text{ (sample)}', say: 'A parameter and the statistic that estimates it.' },
      { tex: '\\text{wobble} \\approx \\frac{\\sigma}{\\sqrt n}', say: 'Random samples\' means wobble about σ/√n around μ: four times the sample, half the wobble. Bias is extra, and n does not shrink it.' },
    ],
    procedure: ['Name the population you want to describe.', 'Ask how the sample was chosen: could some members be more likely to be in it?', 'A bigger sample reduces wobble, never bias.'],
    prediction: { question: 'An online poll gets 400 answers; a random sample gets 30. Which estimate of the typical rider\'s weekly distance is closer?', answer: 'Usually the random 30. The poll over-represents keen riders, who are more likely to answer, so it overestimates, and 400 answers make it consistently wrong, not right.' },
    demo: {
      code: `import pandas as pd

df = pd.read_csv('ebikes.csv')
print('all 32 bikes:', round(df['range_km'].mean(), 1))
for seed in range(3):
    s = df.sample(n=8, random_state=seed)
    print('random 8, seed', seed, ':', round(s['range_km'].mean(), 1))
print('first 8 rows:', round(df.head(8)['range_km'].mean(), 1))`,
      explain: [
        { code: "s = df.sample(n=8, random_state=seed)", meaning: 'A simple random sample of 8 rows; random_state makes it repeatable.' },
        { code: "print('random 8, seed', seed, ':', round(s['range_km'].mean(), 1))", meaning: 'Each random sample\'s mean lands somewhere near the full mean, a different miss each time: wobble.' },
        { code: "print('first 8 rows:', round(df.head(8)['range_km'].mean(), 1))", meaning: 'The first 8 rows are all city bikes: a convenience sample of one type, so it describes city bikes, not the fleet.' },
      ],
    },
    tasks: [
      { id: 'sampling-bias', title: 'Bigger is not better', predict: { q: 'The online poll with 400 answers, drawn 20 times. Will its average land on the true mean?', options: ['No: it misses on the same side every time', 'Yes: 400 is a big sample', 'It wobbles around the truth like random sampling'], answer: 0, why: 'Keen riders are likelier to answer; that bias does not shrink with n.' },
        task: 'Choose the **online poll**, set the sample size to **300 or more**, and **draw at least 20** samples.', goal: s => s.method === 'online' && s.n >= 300 && s.draws >= 20 && s.bias > 5,
        done: 'Every dot is on the same side of the truth, tightly packed: precise, and wrong. That is bias.' },
      { id: 'sampling-wobble', title: 'Wobble shrinks with n', predict: { q: 'Random samples of 10 and of 200 riders. How do the means\' wobbles compare?', options: ['n = 200 wobbles much less, about a quarter as much', 'The same', 'n = 200 wobbles more'], answer: 0, why: 'Wobble ≈ σ/√n: √(200/10) ≈ 4.5 times smaller.' },
        task: 'With **simple random** sampling, draw **20 samples at n = 10** and **20 at n = 200**, and compare the wobble.', goal: s => (s.history['random:10']?.length ?? 0) >= 20 && (s.history['random:200']?.length ?? 0) >= 20,
        done: 'Both centre on the truth; the bigger samples cluster much more tightly. Random sampling has wobble but no bias.' },
    ],
    challenge: {
      prompt: 'Draw a simple random sample of **8** bikes with `random_state=243` and store it in `sample`. Store its mean range in `sample_mean` and the mean range of all bikes in `fleet_mean`.',
      starter: `import pandas as pd

bikes = pd.read_csv('ebikes.csv')
sample = None
sample_mean = None
fleet_mean = None`,
      solution: `import pandas as pd

bikes = pd.read_csv('ebikes.csv')
sample = bikes.sample(n=8, random_state=243)
sample_mean = sample['range_km'].mean()
fleet_mean = bikes['range_km'].mean()`,
      checks: [
        { name: 'sample', expr: "len(sample) == 8 and list(sample.index) == list(_df.sample(n=8, random_state=243).index)", message: 'bikes.sample(n=8, random_state=243).' },
        { name: 'sample_mean', expr: "abs(sample_mean - _df.sample(n=8, random_state=243)['range_km'].mean()) < 1e-9", message: "The mean of the sample's range_km column." },
        { name: 'fleet_mean', expr: "abs(fleet_mean - _df['range_km'].mean()) < 1e-9", message: 'The mean range of all 32 bikes.' },
      ],
      hints: ['`bikes.sample(n=8, random_state=243)`.', "`sample['range_km'].mean()`.", "`bikes['range_km'].mean()`."],
      transfer: 'Draw 1,000 random samples of 8 in a loop (`random_state=i`), store their means, and compute the standard deviation of those means. Compare it with `bikes[\'range_km\'].std(ddof=0) / 8 ** 0.5`. Why are they close but not equal? (Hint: the samples are drawn without replacement from only 32 bikes.)',
    },
    quiz: [
      { q: 'A survey asks customers leaving a gym how often they exercise. The estimate is likely...', options: ['Too high: a convenience sample of people who exercise', 'Accurate', 'Too low', 'Unbiased but noisy'], answer: 0, why: 'Who is easy to reach is related to the answer.' },
      { q: 'Doubling the size of a biased sample...', options: ['Reduces wobble but not bias', 'Removes the bias', 'Doubles the bias', 'Has no effect at all'], answer: 0, why: 'Bias comes from how members are chosen, not how many.' },
    ],
  },
]
