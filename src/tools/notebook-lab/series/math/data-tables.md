# Data tables with pandas

Probability models describe how data might arise; statistics starts from data that has actually arrived. Real data almost always comes as a **table**: one row per observation (an order, a patient, a measurement) and one column per variable (date, price, temperature). Before any statistical method can be applied, the table has to be loaded, inspected, cleaned, filtered, combined with other tables and summarised. In practice this takes more of an analyst's time than the statistics itself, and mistakes made here, a duplicated row, a misread missing value, a join that silently multiplies rows, pass straight through to the conclusions.

**pandas** is Python's standard library for data tables. Its `DataFrame` holds columns of possibly different types, with a label for each row, and supports the operations an analyst needs: selecting, filtering, computing new columns, grouping and aggregating, reshaping and joining. This lesson builds a realistic table of shop orders and works through each of these operations, with attention to the places where they quietly go wrong.

Prerequisites: [descriptive ideas from expectation and variance](#/notebook-lab?lesson=math-variance) and basic Python. Run the demos in order: the first one imports the libraries and builds the data the rest use.

## 1. Building and inspecting a table

A `DataFrame` can be built from a dictionary of columns. Each column is a pandas `Series`, a one-dimensional array with a type (`dtype`): integers, floats, strings (stored as `object` or `string`), dates (`datetime64`) or categories. The first thing to do with any table is to look at it: its shape (rows × columns), the column types, the first few rows, and a summary of each numeric column with `describe()`. Wrong types are a common early warning: a numeric column read as text usually means some entries are not numbers.

Our table records 2,000 orders from four shops over 2025, each with a product, a quantity and a unit price. It is generated with a fixed random seed so every run sees the same data; a few problems have been deliberately planted, as real data would contain them.

::: math
\[ \text{table} = \text{rows (observations)} \times \text{columns (variables)}, \qquad \text{mean of a column} = \frac1n \sum_i x_i \]
In code: build the orders table with numpy and pandas, then print its shape, column types, first five rows and `describe()` of the numeric columns.
:::

Predict before running: the planted problems include a few orders with a missing quantity. How will `describe()` report the count for that column?

```python type
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt

rng = np.random.default_rng(43)
n = 2000
products = ["kettle", "toaster", "blender", "mixer", "grinder", "scale"]
base_price = {"kettle": 35.0, "toaster": 28.0, "blender": 60.0, "mixer": 120.0, "grinder": 45.0, "scale": 18.0}
orders = pd.DataFrame({
    "order_id": np.arange(10_001, 10_001 + n, dtype=np.int64),
    "date": pd.to_datetime("2025-01-01") + pd.to_timedelta(rng.integers(0, 365, n), unit="D"),
    "store": rng.choice(["North", "South", "East", "West"], n, p=[0.35, 0.25, 0.25, 0.15]),
    "product": rng.choice(products, n),
    "quantity": rng.integers(1, 6, n).astype(float),
})
orders["unit_price"] = orders["product"].map(base_price) * rng.choice([1.0, 0.9, 0.8], n, p=[0.7, 0.2, 0.1])
orders.loc[rng.choice(n, 25, replace=False), "quantity"] = np.nan
orders = pd.concat([orders, orders.iloc[[5, 77, 400]]], ignore_index=True)
print("shape:", orders.shape)
print(orders.dtypes.to_string())
print(orders.head().to_string())
print(orders.describe().round(2).to_string())
```

```output
shape: (2003, 6)
order_id               int64
date          datetime64[ns]
store                 object
product               object
quantity             float64
unit_price           float64
   order_id       date  store  product  quantity  unit_price
0     10001 2025-07-04  North  toaster       2.0        28.0
1     10002 2025-08-27   East   kettle       2.0        31.5
2     10003 2025-05-27  South   kettle       2.0        31.5
3     10004 2025-01-16  North   kettle       5.0        35.0
4     10005 2025-07-30   West  blender       5.0        60.0
       order_id                           date  quantity  unit_price
count   2003.00                           2003   1978.00     2003.00
mean   10999.24  2025-07-03 21:27:35.317024512      3.04       49.08
min    10001.00            2025-01-01 00:00:00      1.00       14.40
25%    10498.50            2025-04-06 00:00:00      2.00       28.00
50%    10999.00            2025-07-03 00:00:00      3.00       36.00
75%    11499.50            2025-10-04 00:00:00      4.00       60.00
max    12000.00            2025-12-31 00:00:00      5.00      120.00
std      578.01                            NaN      1.44       32.71
```

The table has 2,003 rows and 6 columns. The order id is an integer, the date a `datetime64`, store and product are text (`object`), and quantity and unit price are floats. `describe()` reports a count of 1,978 for quantity against 2,003 for the other numeric columns: 25 quantities are missing, and pandas skips them when computing the mean and other summaries. The mean quantity is about 3, and unit prices run from £14.40 (a discounted scale) to £120. There are also 3 duplicated rows, which `describe()` does not reveal.

## 2. Selecting, filtering and new columns

Columns are selected by name, `orders["store"]`, or several at once with a list. Rows are filtered with a **boolean mask**: a comparison such as `orders["store"] == "North"` produces a True/False Series, and `orders[mask]` keeps the True rows. Conditions combine with `&` (and), `|` (or) and `~` (not), each wrapped in parentheses. `.loc[rows, columns]` selects by labels and masks together.

New columns are computed from existing ones, column by column, with no explicit loop: `orders["revenue"] = orders["quantity"] * orders["unit_price"]` multiplies all 2,003 pairs at once, a vectorised operation that is both clearer and much faster than a Python loop. Dates have their own accessor, `.dt`, giving the month, weekday and so on.

::: math
\[ \text{revenue}_i = \text{quantity}_i \times \text{unit price}_i, \qquad \text{mask}_i = [\text{condition holds for row } i] \]
In code: add revenue and month columns, filter the orders for mixers sold at a discount in the South shop, and count orders placed at weekends.
:::

Predict before running: about what fraction of orders fall on a Saturday or Sunday?

```python type
orders["revenue"] = orders["quantity"] * orders["unit_price"]
orders["month"] = orders["date"].dt.month
discounted_south_mixers = orders.loc[(orders["store"] == "South") & (orders["product"] == "mixer") & (orders["unit_price"] < 120), ["order_id", "date", "quantity", "unit_price", "revenue"]]
print(f"discounted mixers in South: {len(discounted_south_mixers)} orders")
print(discounted_south_mixers.head(4).to_string())
weekend = orders["date"].dt.dayofweek >= 5
print(f"weekend orders: {weekend.sum()} of {len(orders)} ({weekend.mean():.1%})")
print(f"total revenue (missing quantities skipped): £{orders['revenue'].sum():,.2f}; rows with missing revenue {orders['revenue'].isna().sum()}")
```

```output
discounted mixers in South: 26 orders
     order_id       date  quantity  unit_price  revenue
79      10080 2025-06-02       1.0       108.0    108.0
193     10194 2025-09-06       4.0       108.0    432.0
204     10205 2025-10-17       2.0       108.0    216.0
301     10302 2025-08-15       2.0       108.0    216.0
weekend orders: 599 of 2003 (29.9%)
total revenue (missing quantities skipped): £295,434.10; rows with missing revenue 25
```

The South shop sold 26 discounted mixers. About 30% of orders fall at weekends, close to the 2/7 ≈ 28.6% expected when order dates are spread evenly across the week. The total revenue, about £295,000, quietly skips the 25 rows whose quantity is missing, because multiplying by a missing value gives a missing value and `sum()` ignores it. Whether that is the right treatment is a decision, not a default, and the next sections return to it.

::: challenge Filtering with a mask [easy]
Write `big_orders(df, store, min_revenue)` returning the number of orders in the given store with revenue of at least `min_revenue`, ignoring rows whose revenue is missing.
```python starter
def big_orders(df, store, min_revenue):
    return int((df["revenue"] >= min_revenue).sum())
```
```python solution
def big_orders(df, store, min_revenue):
    return int(((df["store"] == store) & (df["revenue"] >= min_revenue)).sum())
```
```python test
assert big_orders(orders, "North", 300) == len(orders[(orders["store"] == "North") & (orders["revenue"] >= 300)]), "North orders of £300 or more."
assert big_orders(orders, "West", 0) == orders.loc[orders["store"] == "West", "revenue"].notna().sum(), "Missing revenue never passes a comparison."
assert big_orders(orders, "Nowhere", 0) == 0, "No such store."
"SUCCESS: You combined two conditions in a mask."
```
Hint: Combine `df["store"] == store` and `df["revenue"] >= min_revenue` with `&`; comparisons with a missing value are False.
:::

## 3. Group, aggregate, pivot

Most questions about a table are of the form "for each group, what is the total, average or count?". pandas answers them with **split–apply–combine**: `groupby` splits the rows by one or more key columns, an aggregation function is applied to each group, and the results are combined into a new table. `agg` computes several summaries at once, and `pivot_table` arranges a two-key summary as a grid, one key down the side and one across the top.

It matters which aggregation is used. The average order value per shop and the total revenue per shop answer different questions, and a shop can lead on one and trail on the other. Counting with `size()` counts rows, while `count()` counts non-missing values, which differ when data is missing.

::: math
\[ \text{for each group } g: \quad \text{total}_g = \sum_{i \in g} x_i, \qquad \text{mean}_g = \frac{1}{n_g}\sum_{i \in g} x_i \]
In code: summarise revenue by shop with the number of orders, total, mean and median; build a pivot table of total revenue by product and quarter; find each shop's best-selling product by quantity.
:::

Predict before running: the North shop has the most orders. Does it also have the highest average order value?

```python type
by_store = orders.groupby("store").agg(orders=("order_id", "size"), quantities=("quantity", "count"), total=("revenue", "sum"), mean=("revenue", "mean"), median=("revenue", "median")).round(2)
print(by_store.sort_values("total", ascending=False).to_string())
orders["quarter"] = "Q" + orders["date"].dt.quarter.astype(str)
pivot = orders.pivot_table(index="product", columns="quarter", values="revenue", aggfunc="sum").round(0)
print(pivot.to_string())
best = orders.groupby(["store", "product"])["quantity"].sum().reset_index().sort_values("quantity", ascending=False).drop_duplicates("store")
print(best.sort_values("store").to_string(index=False))
```

```output
       orders  quantities     total    mean  median
store
North     719         710  104911.0  147.76   112.0
East      492         486   74154.7  152.58   112.0
South     476         475   70683.4  148.81   112.0
West      316         307   45685.0  148.81   112.0
quarter       Q1       Q2       Q3       Q4
product
blender  15108.0  15156.0  15588.0  14556.0
grinder   8469.0  12852.0   9765.0  12164.0
kettle    6702.0   8354.0   9348.0   7326.0
mixer    28572.0  33528.0  27180.0  26424.0
scale     4799.0   3992.0   3980.0   4873.0
toaster   6278.0   7179.0   6810.0   6432.0
store product  quantity
 East   mixer     264.0
North blender     423.0
South  kettle     264.0
 West   scale     176.0
```

North has the most orders and the largest total revenue, about 35% of each, matching its share of orders. Its average order value is similar to the other shops', because every shop sells the same mix of products. The `size` and `count` columns differ for every shop: `size` counts all rows, `count` only the rows with a quantity. The pivot table shows mixers bringing in the most revenue in every quarter, since they are the most expensive product. The best-selling product by quantity differs from shop to shop, but by small margins that may well be due to chance, a question the hypothesis-testing lessons will answer.

## 4. Missing values and duplicates

Missing values (`NaN`) and duplicated rows are the two commonest problems in real tables. `isna()` finds missing entries and `duplicated()` finds rows identical to an earlier one. Each problem needs a decision. Duplicates from a double export should be dropped. A missing value can be dropped (losing the row), filled with a typical value (which shrinks the apparent variability), or filled from other information. The choice changes the results: dropping missing quantities understates total revenue, while filling them with the mean leaves the total about right but makes the data look less variable than it is.

The demo counts and removes the duplicates, then compares three treatments of the missing quantities: dropping, filling with the overall mean, and filling with the median for the same product.

::: math
\[ \text{total after dropping} = \sum_{\text{observed}} q_i p_i, \qquad \text{total after filling} = \sum_{\text{observed}} q_i p_i + \sum_{\text{missing}} \hat q\, p_i \]
In code: find and drop the duplicated rows; then compute total revenue and the standard deviation of quantity under the three treatments of missing quantities.
:::

Predict before running: which treatment of the missing quantities gives the largest total revenue?

```python type
dups = orders.duplicated()
print(f"duplicated rows: {dups.sum()}; their order ids: {orders.loc[dups, 'order_id'].tolist()}")
clean = orders.drop_duplicates().copy()
print(f"rows after dropping duplicates: {len(clean)}; order ids unique now: {clean['order_id'].is_unique}")
missing = clean["quantity"].isna()
treatments = {"drop missing": clean.loc[~missing, "quantity"],
              "fill with mean": clean["quantity"].fillna(clean["quantity"].mean()),
              "fill with product median": clean["quantity"].fillna(clean.groupby("product")["quantity"].transform("median"))}
for name, q in treatments.items():
    rev = (q * clean.loc[q.index, "unit_price"]).sum()
    print(f"{name:25s}: rows used {len(q)}, total revenue £{rev:,.2f}, sd of quantity {q.std():.4f}")
```

```output
duplicated rows: 3; their order ids: [10006, 10078, 10401]
rows after dropping duplicates: 2000; order ids unique now: True
drop missing             : rows used 1975, total revenue £294,753.10, sd of quantity 1.4365
fill with mean           : rows used 2000, total revenue £298,388.65, sd of quantity 1.4275
fill with product median : rows used 2000, total revenue £298,343.80, sd of quantity 1.4275
```

The three duplicated rows are copies of orders 10006, 10078 and 10401; after dropping them, every order id is unique, a quick check worth making on any table with an id column. Removing them also removes their revenue, which had been counted twice. Dropping the 25 missing quantities gives the smallest total revenue, because those orders are counted as zero. Filling with the mean or the product median adds about £3,600, and the two fills give similar totals. Both fills reduce the standard deviation of quantity slightly, because 25 identical filled values add no spread. With 1.25% of values missing the differences are small; with 30% missing they would decide the answer.

## 5. Joining tables and reshaping

Data is usually split across several tables: orders in one, product details in another, shop details in a third. A **join** (`merge`) matches rows by a key column. An inner join keeps only keys present in both tables; a left join keeps every row of the left table, filling missing matches with NaN. The danger is a key that is not unique in the right-hand table: each matching left row is then repeated once per match, silently multiplying the rows and every total computed from them. The `validate` argument of `merge` checks the expected relationship, such as "many-to-one", and raises an error if it fails.

Tables also come in two shapes. A **wide** table has one column per category (revenue_Q1, revenue_Q2, …); a **long**, or tidy, table has one row per observation with the category in its own column. `melt` turns wide into long and `pivot` turns long into wide. Most pandas and plotting operations prefer the long form.

::: math
\[ |\text{left join}| = \sum_{\text{left rows}} \max(1, \#\text{matches}) \ \ge\ |\text{left}| \quad \text{(equal only if keys are unique on the right)} \]
In code: join a product table (category, supplier cost) to the orders and compute profit by category; then join a faulty product table with one product listed twice and show how the row count and total revenue inflate, and how `validate` catches it; finally melt the quarterly pivot into long form.
:::

Predict before running: if "kettle" appears twice in the product table, how many extra rows does the join produce?

```python type
product_info = pd.DataFrame({"product": products, "category": ["kitchen", "kitchen", "kitchen", "baking", "kitchen", "baking"], "cost": [21.0, 15.0, 33.0, 70.0, 24.0, 8.0]})
joined = clean.merge(product_info, on="product", how="left", validate="many_to_one")
joined["profit"] = joined["revenue"] - joined["quantity"] * joined["cost"]
print(joined.groupby("category")[["revenue", "profit"]].sum().round(0).to_string())
faulty = pd.concat([product_info, product_info[product_info["product"] == "kettle"]], ignore_index=True)
bad = clean.merge(faulty, on="product", how="left")
print(f"rows: clean {len(clean)}, after faulty join {len(bad)} (+{len(bad) - len(clean)}); kettle orders {int((clean['product'] == 'kettle').sum())}")
print(f"total revenue: clean £{clean['revenue'].sum():,.0f}, after faulty join £{bad['revenue'].sum():,.0f}")
try:
    clean.merge(faulty, on="product", how="left", validate="many_to_one")
except pd.errors.MergeError as e:
    print("validate caught it:", str(e)[:60])
long = pivot.reset_index().melt(id_vars="product", var_name="quarter", value_name="revenue")
print(f"wide pivot {pivot.shape} -> long table {long.shape}; first rows:")
print(long.head(3).to_string(index=False))
```

```output
           revenue   profit
category
baking    133108.0  54872.0
kitchen   161646.0  68322.0
rows: clean 2000, after faulty join 2318 (+318); kettle orders 318
total revenue: clean £294,753, after faulty join £326,484
validate caught it: Merge keys are not unique in right dataset; not a many-to-on
wide pivot (6, 4) -> long table (24, 3); first rows:
product quarter  revenue
blender      Q1  15108.0
grinder      Q1   8469.0
 kettle      Q1   6702.0
```

The proper join adds category and cost to every order, giving revenue and profit by category; kitchen products bring in most of the profit. With "kettle" listed twice, the join adds one extra row per kettle order, 318 rows, and inflates total revenue by the whole of kettle revenue, with no error or warning. Passing `validate="many_to_one"` turns the silent mistake into an immediate error. Melting the 6 × 4 pivot gives a long table of 24 rows, one per product and quarter, ready for grouping or plotting.

::: challenge A safe join [medium]
Write `profit_by_store(orders_df, info_df)` that joins `info_df` (columns product and cost) onto `orders_df` with a left join validated as many-to-one, computes profit = revenue − quantity × cost, and returns a Series of total profit indexed by store. If the validation fails, let the error propagate.
```python starter
def profit_by_store(orders_df, info_df):
    j = orders_df.merge(info_df, on="product", how="left")
    return j.groupby("store")["revenue"].sum()
```
```python solution
def profit_by_store(orders_df, info_df):
    j = orders_df.merge(info_df[["product", "cost"]], on="product", how="left", validate="many_to_one")
    j["profit"] = j["revenue"] - j["quantity"] * j["cost"]
    return j.groupby("store")["profit"].sum()
```
```python test
_p = profit_by_store(clean, product_info)
assert abs(_p.sum() - joined["profit"].sum()) < 1e-6, "Total profit matches the join above."
assert set(_p.index) == {"North", "South", "East", "West"}, "One total per store."
try:
    profit_by_store(clean, faulty)
    raise AssertionError("A duplicated product key must raise an error.")
except pd.errors.MergeError:
    pass
"SUCCESS: You joined tables safely."
```
Hint: Use `merge(..., how="left", validate="many_to_one")`, then compute the profit column and group by store.
:::

## Reference: data tables with pandas

- Inspect first: `shape`, `dtypes`, `head()`, `describe()` (count reveals missing values), `duplicated()`, `is_unique` on ids.
- Select columns by name; filter rows with boolean masks combined by `&`, `|`, `~`; vectorised new columns; `.dt` for dates.
- `groupby(...).agg(...)` for split–apply–combine; `size` counts rows, `count` non-missing values; `pivot_table` for grids.
- Missing values: drop, fill with a summary or fill from related rows; each choice changes totals or spread.
- `merge` joins on keys; duplicated keys multiply rows silently; use `validate`. `melt` and `pivot` convert long ⇄ wide.

As a transfer task, add a table of daily temperatures for 2025 (generate it with a seasonal sine curve plus noise) and join it to the orders by date. Compute the average number of kettles and blenders sold per day in each of five temperature bands, and decide whether the data suggest that hot weather changes what people buy. Check your join row count before trusting any result. The next lesson summarises the columns of a table with numbers: descriptive statistics.
