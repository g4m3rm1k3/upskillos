// What the Workspace tab says about a selected matrix: rank, determinant, condition number, bases, RREF.
import { all, create } from "mathjs";
import { inferSize, normalizeVector, realValue, toPlain } from "./values.js";

const math = create(all);
math.config({ matrix: "Array", number: "number" });

function makeDiagonal(values) {
  const vector = normalizeVector(values);
  return vector.map((value, index) =>
    vector.map((_, column) => (column === index ? value : 0)),
  );
}

function computeSvdFallback(A) {
  const matrix = toNumericMatrix(A);
  if (!matrix?.length) {
    return { U: [], S: [], V: [] };
  }
  const m = matrix.length;
  const n = Math.max(...matrix.map((row) => row.length), 0);
  const padded = matrix.map((row) => [...row, ...Array(Math.max(0, n - row.length)).fill(0)]);
  const AT = toPlain(math.transpose(padded));
  const ATA = toPlain(math.multiply(AT, padded));
  const eig = math.eigs(ATA);
  const eigenPairs = (eig.eigenvectors || [])
    .map((entry, index) => {
      const value = Math.max(0, realValue(eig.values?.[index] ?? entry.value ?? 0));
      const vector = normalizeVector(entry.vector ?? []);
      return {
        value,
        sigma: Math.sqrt(value),
        vector,
      };
    })
    .sort((a, b) => b.sigma - a.sigma);

  const Vcols = eigenPairs.map((pair) => {
    const norm = Math.hypot(...pair.vector) || 1;
    return pair.vector.map((entry) => entry / norm);
  });
  const singular = eigenPairs.map((pair) => pair.sigma);
  const Ucols = Vcols.map((vCol, index) => {
    const sigma = singular[index];
    const Av = normalizeVector(toPlain(math.multiply(padded, vCol)));
    if (sigma <= 1e-12) {
      return Array.from({ length: m }, (_, row) => (row === index ? 1 : 0));
    }
    return Av.map((entry) => entry / sigma);
  });

  const U = Ucols.length ? toPlain(math.transpose(Ucols)) : Array.from({ length: m }, () => []);
  const V = Vcols.length ? toPlain(math.transpose(Vcols)) : Array.from({ length: n }, () => []);
  return {
    U,
    S: makeDiagonal(singular),
    V,
  };
}

function computeSvd(A) {
  if (typeof math.svd === "function") {
    const result = math.svd(A);
    return {
      U: toPlain(result.U),
      S: Array.isArray(result.S?.[0]) ? toPlain(result.S) : makeDiagonal(toPlain(result.S)),
      V: toPlain(result.V),
    };
  }
  return computeSvdFallback(A);
}

function singularValues(A) {
  const result = computeSvd(A);
  return normalizeVector(math.diag(result.S)).map((entry) => Math.abs(Number(entry)));
}

function matrixRank(A, tolerance = null) {
  const s = singularValues(A);
  const max = Math.max(...s, 0);
  const tol = tolerance == null ? max * Math.max(inferSize(A)[0], inferSize(A)[1]) * 1e-10 : Number(tolerance);
  return s.filter((entry) => entry > tol).length;
}

function conditionNumber(A) {
  const s = singularValues(A).filter((entry) => entry > 1e-12);
  if (!s.length) return Infinity;
  return Math.max(...s) / Math.min(...s);
}

function toNumericMatrix(value) {
  const plain = toPlain(value);
  if (!Array.isArray(plain) || !plain.length) return null;
  if (!Array.isArray(plain[0])) {
    return plain.map((entry) => [realValue(entry)]);
  }
  return plain.map((row) => row.map((entry) => realValue(entry)));
}

function isSymmetricMatrixValue(value, tolerance = 1e-9) {
  const matrix = toNumericMatrix(value);
  if (!matrix?.length || !matrix.every((row) => row.length === matrix.length)) return false;
  for (let row = 0; row < matrix.length; row += 1) {
    for (let col = row + 1; col < matrix.length; col += 1) {
      if (Math.abs(matrix[row][col] - matrix[col][row]) > tolerance) return false;
    }
  }
  return true;
}

function isOrthogonalMatrixValue(value, tolerance = 1e-8) {
  const matrix = toNumericMatrix(value);
  if (!matrix?.length || !matrix.every((row) => row.length === matrix.length)) return false;
  const product = toPlain(math.multiply(math.transpose(matrix), matrix));
  for (let row = 0; row < product.length; row += 1) {
    for (let col = 0; col < product[row].length; col += 1) {
      const expected = row === col ? 1 : 0;
      if (Math.abs(realValue(product[row][col]) - expected) > tolerance) return false;
    }
  }
  return true;
}

function determinantValue(value) {
  const matrix = toNumericMatrix(value);
  if (!matrix?.length || !matrix.every((row) => row.length === matrix.length)) return null;
  try {
    return realValue(toPlain(math.det(matrix)));
  } catch {
    return null;
  }
}

function rrefMatrix(value, tolerance = 1e-10) {
  const matrix = toNumericMatrix(value);
  if (!matrix?.length) return { matrix: [], pivots: [], steps: [] };
  const out = matrix.map((row) => [...row]);
  const rowCount = out.length;
  const colCount = Math.max(...out.map((row) => row.length), 0);
  out.forEach((row) => {
    while (row.length < colCount) row.push(0);
  });
  const steps = [];
  const pivots = [];
  let lead = 0;

  for (let row = 0; row < rowCount && lead < colCount; row += 1) {
    let pivotRow = row;
    while (pivotRow < rowCount && Math.abs(out[pivotRow][lead]) <= tolerance) {
      pivotRow += 1;
    }
    while (pivotRow === rowCount) {
      lead += 1;
      if (lead >= colCount) {
        return { matrix: out, pivots, steps };
      }
      pivotRow = row;
      while (pivotRow < rowCount && Math.abs(out[pivotRow][lead]) <= tolerance) {
        pivotRow += 1;
      }
    }
    if (pivotRow !== row) {
      [out[row], out[pivotRow]] = [out[pivotRow], out[row]];
      steps.push({
        type: "swap",
        label: `Swap R${row + 1} and R${pivotRow + 1}`,
        matrix: out.map((entry) => [...entry]),
      });
    }
    const pivot = out[row][lead];
    if (Math.abs(pivot - 1) > tolerance) {
      for (let col = 0; col < colCount; col += 1) {
        out[row][col] /= pivot;
      }
      steps.push({
        type: "scale",
        label: `Scale R${row + 1} by 1/${Number(pivot.toFixed(6))}`,
        matrix: out.map((entry) => [...entry]),
      });
    }
    for (let other = 0; other < rowCount; other += 1) {
      if (other === row) continue;
      const factor = out[other][lead];
      if (Math.abs(factor) <= tolerance) continue;
      for (let col = 0; col < colCount; col += 1) {
        out[other][col] -= factor * out[row][col];
        if (Math.abs(out[other][col]) <= tolerance) out[other][col] = 0;
      }
      steps.push({
        type: "eliminate",
        label: `R${other + 1} = R${other + 1} - (${Number(factor.toFixed(6))}) R${row + 1}`,
        matrix: out.map((entry) => [...entry]),
      });
    }
    pivots.push({ row, col: lead });
    lead += 1;
  }

  return { matrix: out, pivots, steps };
}

export function summarizeMatrix(value) {
  const matrix = toNumericMatrix(value);
  if (!matrix?.length) return null;
  const rows = matrix.length;
  const cols = Math.max(...matrix.map((row) => row.length), 0);
  const square = rows === cols;
  const determinant = square ? determinantValue(matrix) : null;
  const rank = matrixRank(matrix);
  const condition = square ? conditionNumber(matrix) : null;
  const rref = rrefMatrix(matrix);
  const nullBasis = (() => {
    try {
      return orthonormalBasis(matrix, "null");
    } catch {
      return [];
    }
  })();
  const orthBasis = (() => {
    try {
      return orthonormalBasis(matrix, "orth");
    } catch {
      return [];
    }
  })();
  return {
    rows,
    cols,
    square,
    rank,
    determinant,
    condition,
    symmetric: square ? isSymmetricMatrixValue(matrix) : false,
    orthogonal: square ? isOrthogonalMatrixValue(matrix) : false,
    invertible: square ? determinant != null && Math.abs(determinant) > 1e-9 : false,
    pivots: rref.pivots,
    rrefMatrix: rref.matrix,
    rrefSteps: rref.steps,
    nullity: Math.max(0, cols - rank),
    nullBasisColumns: Array.isArray(nullBasis?.[0]) ? Math.max(...nullBasis.map((row) => row.length), 0) : 0,
    orthBasisColumns: Array.isArray(orthBasis?.[0]) ? Math.max(...orthBasis.map((row) => row.length), 0) : 0,
  };
}

function orthonormalBasis(A, mode = "orth") {
  const { U, V, S } = computeSvd(A);
  const singular = normalizeVector(math.diag(S)).map((entry) => Math.abs(Number(entry)));
  const tol = Math.max(...singular, 0) * Math.max(inferSize(A)[0], inferSize(A)[1]) * 1e-10;
  const source = mode === "null" ? toPlain(V) : toPlain(U);
  const columns = math.transpose(source);
  const keep = columns.filter((_, index) =>
    mode === "null" ? singular[index] <= tol : singular[index] > tol,
  );
  return keep.length ? math.transpose(keep) : [];
}
