"""Scalars and shared settings of the ``a0`` setup contracts (``contracts/contracts/setup.tsp``)."""

from __future__ import annotations

from typing import Annotated, Literal, Optional

from pydantic import BaseModel, ConfigDict, Field

Slug = Annotated[str, Field(pattern=r"^[a-z0-9][a-z0-9._-]{0,79}$")]
Sha256 = Annotated[str, Field(pattern=r"^[0-9a-f]{64}$")]
CommitSha = Annotated[str, Field(pattern=r"^[0-9a-f]{40}$")]
PinRef = Annotated[str, Field(pattern=r"^[a-z0-9][a-z0-9._-]{0,79}:[^:.\s]+\.[^:\s]+$")]
#: A net's name holds the names of its sheets, spaces and all.
NetRef = Annotated[str, Field(pattern=r"^[a-z0-9][a-z0-9._-]{0,79}:\S(.*\S)?$")]
ComponentRef = Annotated[str, Field(pattern=r"^[a-z0-9][a-z0-9._-]{0,79}:[^:.\s]+$")]
SliceRef = Annotated[str, Field(pattern=r"^[a-z0-9][a-z0-9._-]{0,79}:\S+$")]
PositiveFloat = Annotated[float, Field(gt=0)]
NonNegativeFloat = Annotated[float, Field(ge=0)]
#: A share above 0 % and up to 100 %.
Percent = Annotated[float, Field(gt=0, le=100)]
#: A share above 0 and up to 1.
Fraction = Annotated[float, Field(gt=0, le=1)]
#: The contract's integers are int32.
INT32_MAX = 2_147_483_647
PositiveInt = Annotated[int, Field(ge=1, le=INT32_MAX)]
NonNegativeInt = Annotated[int, Field(ge=0, le=INT32_MAX)]
#: A count that needs two ends: sweep points, stackup layers.
AtLeastTwo = Annotated[int, Field(ge=2, le=INT32_MAX)]


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid")


class LoweringSettings(Strict):
    chord_tolerance_um: Optional[PositiveFloat] = None
    min_feature_um: Optional[NonNegativeFloat] = None


class LinearSolverSettings(Strict):
    method: Optional[Literal["direct", "iterative"]] = None
    backend: Optional[Annotated[str, Field(min_length=1)]] = None
    ordering: Optional[Annotated[str, Field(min_length=1)]] = None
    preconditioner: Optional[Annotated[str, Field(min_length=1)]] = None
    tolerance: Optional[PositiveFloat] = None
    max_iterations: Optional[PositiveInt] = None
