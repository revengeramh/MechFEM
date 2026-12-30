"""Checked numerical factorization with an independent Cholesky fallback.

An Android x86 NumPy backend returned a wrong factor for the identity matrix
and rejected a demonstrably SPD mass matrix. Validate every computed factor.
"""

import numpy as np


def checked_cholesky(matrix):
    """Compute L with A = L L.T, or raise LinAlgError for non-SPD input.

    Use LAPACK first. If it raises or produces a malformed/inaccurate factor,
    use an independent scaled column algorithm. No shift, absolute value or
    regularization is applied to pivots. Follow the lower-triangle convention.
    """
    a = np.asarray(matrix, dtype=float)
    if a.ndim != 2 or a.shape[0] != a.shape[1] or not np.isfinite(a).all():
        raise np.linalg.LinAlgError("Cholesky requires a finite square matrix.")
    n = len(a)
    if not n:
        return np.empty((0, 0), dtype=float)
    d = np.diag(a)
    if np.any(d <= 0):
        raise np.linalg.LinAlgError("Matrix is not positive definite.")
    scale = np.sqrt(d)
    symmetric = np.tril(a) + np.tril(a, -1).T
    with np.errstate(over="ignore", invalid="ignore", divide="ignore"):
        normalized = symmetric / scale[:, None] / scale[None, :]
    if not np.isfinite(normalized).all():
        raise np.linalg.LinAlgError("Non-finite scaled matrix.")
    tol = 64 * np.finfo(float).eps * n * max(1.0, float(np.max(np.abs(normalized))))

    def valid(factor):
        if (
            factor.shape != a.shape
            or not np.isfinite(factor).all()
            or np.any(np.diag(factor) <= 0)
            or np.any(np.triu(factor, 1))
        ):
            return False
        scaled = factor / scale[:, None]
        residual = scaled @ scaled.T - normalized
        return np.isfinite(residual).all() and np.max(np.abs(residual)) <= tol

    try:
        factor = np.linalg.cholesky(a)
        if valid(factor):
            return factor
    except np.linalg.LinAlgError:
        pass

    l = np.zeros_like(normalized)
    for j in range(n):
        row = l[j, :j]
        pivot = normalized[j, j] - np.sum(row * row)
        if not np.isfinite(pivot) or pivot <= 0:
            raise np.linalg.LinAlgError("Matrix is not positive definite.")
        l[j, j] = np.sqrt(pivot)
        l[j + 1 :, j] = (normalized[j + 1 :, j] - np.sum(l[j + 1 :, :j] * row, axis=1)) / l[j, j]
    factor = l * scale[:, None]
    if not valid(factor):
        raise np.linalg.LinAlgError("Cholesky factor failed reconstruction.")
    return factor
