"""One definition per operation: validation, catalogue and implementation."""

from dataclasses import dataclass
import re
from typing import Callable, Optional, Tuple

from .validation import _integer, _matrix, _number, _vector, validate_model


@dataclass(frozen=True)
class Field:
    """A JSON parameter with validation and UI-rendering information."""

    name: str
    kind: str = "number"
    optional: bool = False
    nullable: bool = False
    bounds: Tuple[int, ...] = ()
    choices: Tuple[str, ...] = ()
    integer_items: bool = False

    def validate(self, value):
        if self.nullable and value is None:
            return
        if self.kind == "number":
            valid = _number(value)
        elif self.kind == "integer":
            valid = _integer(value, *(self.bounds or (1, 100_000)))
        elif self.kind == "boolean":
            valid = type(value) is bool
        elif self.kind == "string":
            valid = isinstance(value, str)
            if self.choices:
                valid = valid and value in self.choices
        elif self.kind == "model":
            validate_model(value)
            return
        elif self.kind == "array":
            _vector(value, self.name, *(self.bounds or (1, 10_000)), integer=self.integer_items)
            return
        elif self.kind == "matrix":
            _matrix(value, self.name, *(self.bounds or (1, 300, 1, 300)))
            if self.integer_items and any(type(item) is not int for row in value for item in row):
                raise ValueError(f"Invalid integer matrix: {self.name}")
            return
        else:
            raise RuntimeError(f"Unknown parameter kind: {self.kind}")
        if not valid:
            raise ValueError(f"Invalid {self.kind} field: {self.name}")

    def schema(self):
        names = {"model": "object", "matrix": "array"}
        data = {
            "name": self.name,
            "type": names.get(self.kind, self.kind),
            "required": not self.optional,
            "nullable": self.nullable,
        }
        if self.choices:
            data["enum"] = list(self.choices)
        if self.kind == "integer":
            data["minimum"], data["maximum"] = self.bounds or (1, 100_000)
        return data


@dataclass(frozen=True)
class Operation:
    """A deterministic engineering operation and its public contract."""

    name: str
    fields: Tuple[Field, ...]
    input_units: str
    result_scope: str
    handler: Callable
    category: str
    model_kinds: Optional[Tuple[str, ...]] = None
    legacy: bool = False

    def execute(self, payload):
        required = {field.name for field in self.fields if not field.optional}
        allowed = {field.name for field in self.fields}
        if not required <= payload.keys() or payload.keys() - allowed:
            raise ValueError(f"Missing or unknown fields for {self.name}.")
        for field in self.fields:
            if field.name in payload:
                field.validate(payload[field.name])
        if self.model_kinds and payload["model"]["kind"] not in self.model_kinds:
            raise ValueError(f"Unsupported model geometry for {self.name}.")
        return self.handler(payload)

    def schema(self):
        return {
            "required": [f.name for f in self.fields if not f.optional],
            "optional": [f.name for f in self.fields if f.optional],
            "inputUnits": self.input_units,
            "resultScope": self.result_scope,
            "category": self.category,
            "fields": [f.schema() for f in self.fields],
        }


_OPERATIONS = {}


def register(name, fields, input_units, result_scope, *, category, model_kinds=None, legacy=False):
    """Register a trusted built-in operation; no runtime plugin loading."""
    fields = tuple(fields)
    if not re.fullmatch(r"[a-z][a-z0-9_]*", name):
        raise ValueError("Invalid operation name.")
    if any(field.name in {"apiVersion", "action"} for field in fields):
        raise ValueError("Reserved parameter name.")
    if len({field.name for field in fields}) != len(fields):
        raise ValueError(f"Duplicate fields in {name}.")

    def decorate(handler):
        if name in _OPERATIONS:
            raise ValueError(f"Duplicate operation: {name}")
        _OPERATIONS[name] = Operation(
            name, fields, input_units, result_scope, handler, category, model_kinds, legacy
        )
        return handler

    return decorate


def operation(name):
    """Look up one approved operation, rejecting unknown names."""
    if not isinstance(name, str) or name not in _OPERATIONS:
        raise ValueError("Unsupported analysis action.")
    return _OPERATIONS[name]


def catalogue():
    """Return fresh, machine-readable metadata from the actual registry."""
    return {name: op.schema() for name, op in _OPERATIONS.items()}


def legacy_actions():
    """Existing specialized UI actions only; new operations use versioned envelopes."""
    return frozenset(name for name, spec in _OPERATIONS.items() if spec.legacy)
