/** Engineering units a board designer reads: A/mm^2 and W/mm^3 rather than SI per metre. */
export function displayUnit(units?: string): { scale: number; unit: string } {
    if (units === "A/m^2") return { scale: 1e-6, unit: "A/mm²" };
    if (units === "W/m^3") return { scale: 1e-9, unit: "W/mm³" };
    return { scale: 1, unit: units ?? "" };
}

export function formatValue(value: number, units?: string, withUnit = true): string {
    if (units === "V") return withUnit ? `${value.toFixed(5)} V` : value.toFixed(4);
    const { scale, unit } = displayUnit(units);
    const shown = value * scale;
    const magnitude = Math.abs(shown);
    const text = magnitude === 0 ? "0" : (magnitude < 1e-2 || magnitude >= 1e4) ? shown.toExponential(3) : shown.toPrecision(4);
    return withUnit && unit ? `${text} ${unit}` : text;
}

/** A signed difference in the field: voltages in mV, which is what a drop is read in. */
export function formatChange(value: number, units?: string): string {
    const sign = value >= 0 ? "+" : "−";
    if (Math.abs(value) < 1e-12) return "0";
    if (units === "V") return `${sign}${+(Math.abs(value) * 1e3).toPrecision(3)} mV`;
    return `${sign}${formatValue(Math.abs(value), units)}`;
}

export function volts(v?: number): string {
    if (v === undefined || !Number.isFinite(v)) return "–";
    const a = Math.abs(v);
    // under a nanovolt is only rounding
    if (a < 1e-9) return "0 V";
    if (a < 1e-3) return `${+(v * 1e6).toPrecision(3)} µV`;
    if (a < 1) return `${+(v * 1000).toPrecision(3)} mV`;
    return `${+v.toPrecision(4)} V`;
}

export function amps(a?: number): string {
    if (a === undefined || !Number.isFinite(a)) return "–";
    const m = Math.abs(a);
    if (m < 1e-9) return "0 A";
    if (m < 1e-3) return `${+(a * 1e6).toPrecision(3)} µA`;
    if (m < 1) return `${+(a * 1000).toPrecision(3)} mA`;
    return `${+a.toPrecision(3)} A`;
}

export function watts(w?: number): string {
    if (w === undefined || !Number.isFinite(w)) return "–";
    const m = Math.abs(w);
    if (m < 1e-9) return "0 W";
    if (m < 1e-3) return `${+(w * 1e6).toPrecision(3)} µW`;
    if (m < 1) return `${+(w * 1000).toPrecision(3)} mW`;
    return `${+w.toPrecision(4)} W`;
}

/** A/m² as A/mm². */
export function density(j?: number): string {
    if (j === undefined || !Number.isFinite(j)) return "–";
    return `${Math.abs(j) < 1 ? 0 : +(j * 1e-6).toPrecision(3)} A/mm²`;
}

export function percent(share?: number, digits = 1): string {
    if (share === undefined || !Number.isFinite(share)) return "–";
    const least = 10 ** -digits;
    return share > 0 && share * 100 < least / 2 ? `<${least} %` : `${(share * 100).toFixed(digits)} %`;
}
