// Changes to a list, as new lists.

export const replaceAt = (items, index, item) => items.map((each, i) => (i === index ? item : each))

export const removeAt = (items, index) => items.filter((_, i) => i !== index)

export function moveBy(items, index, by) {
  const target = index + by
  if (target < 0 || target >= items.length) return items
  const result = [...items]
  ;[result[index], result[target]] = [result[target], result[index]]
  return result
}
