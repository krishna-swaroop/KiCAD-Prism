//! Spec 04 (fusing) and spec 05 (vias) test vectors.

use crate::common::cases;
use prism_calc::fusing::{adiabatic_copper, onderdonk_copper};
use prism_calc::via::*;

#[test]
fn fusing_vectors() {
    for c in cases("spec04", "onderdonk_copper") {
        c.expect(
            "current",
            onderdonk_copper(c.input("area"), c.input("time"), c.input("ambient_c"))
                .expect("valid"),
        );
    }
    for c in cases("spec04", "adiabatic_copper") {
        c.expect(
            "current",
            adiabatic_copper(c.input("area"), c.input("time"), c.input("ambient_c"))
                .expect("valid"),
        );
    }
}

#[test]
fn via_vectors() {
    for c in cases("spec05", "via_properties") {
        let v = Via {
            hole_diameter: c.input("hole_diameter"),
            plating: c.input("plating"),
            pad_diameter: c.input("pad_diameter"),
            antipad_diameter: c.input("antipad_diameter"),
            length: c.input("length"),
            eps_r: c.input("eps_r"),
        };
        let p = via_properties(&v).expect("valid");
        c.expect("barrel_area", p.barrel_area);
        c.expect("capacitance", p.capacitance);
        c.expect("inductance", p.inductance);
        c.expect("impedance", p.impedance);
        c.expect("resonant_frequency", p.resonant_frequency);
        c.expect(
            "rise_time_degradation",
            p.rise_time_degradation(c.input("line_z0")),
        );
        c.expect(
            "thermal_resistance",
            barrel_thermal_resistance(v.length, p.barrel_area).expect("valid"),
        );
        c.expect(
            "resistance_20c",
            barrel_resistance(v.length, p.barrel_area, 20.0).expect("valid"),
        );
    }
}

#[test]
fn diff_via_vectors() {
    for c in cases("spec05", "diff_via_pair") {
        let p = DiffViaPair {
            drill_diameter: c.input("drill_diameter"),
            spacing: c.input("spacing"),
            antipad_height: c.input("antipad_height"),
            antipad_width: c.input("antipad_width"),
            eps_r: c.input("eps_r"),
            anisotropy_pct: c.input("anisotropy_pct"),
        };
        let r = diff_via_pair(&p).expect("valid");
        c.expect("eps_avg", r.eps_avg);
        c.expect("z_single", r.z_single);
        c.expect("z_diff", r.z_diff);
        c.expect("eps_eff", r.eps_eff);
        c.expect("max_stub_length", r.max_stub_length(c.input("baud_rate")));
    }
}

#[test]
fn diff_via_eps_eff_stays_within_the_dielectric() {
    for spacing_mm in [0.5, 0.8, 1.2, 2.0, 4.0] {
        let p = DiffViaPair {
            drill_diameter: 0.3e-3,
            spacing: spacing_mm * 1e-3,
            antipad_height: 1.0e-3,
            antipad_width: 2.5e-3,
            eps_r: 4.0,
            anisotropy_pct: 0.0,
        };
        let r = diff_via_pair(&p).expect("valid");
        assert!(
            (1.0..=4.0).contains(&r.eps_eff),
            "s={spacing_mm} mm: eps_eff {}",
            r.eps_eff
        );
    }
    let negative = DiffViaPair {
        drill_diameter: 0.3e-3,
        spacing: 1.0e-3,
        antipad_height: 1.0e-3,
        antipad_width: 2.5e-3,
        eps_r: 1.0,
        anisotropy_pct: -150.0,
    };
    assert!(diff_via_pair(&negative).is_err());
}

#[test]
fn temperatures_below_the_copper_model_are_rejected() {
    use prism_calc::current::copper_dc_resistance;
    assert!(adiabatic_copper(1e-8, 1.0, -300.0).is_err());
    assert!(onderdonk_copper(1e-8, 1.0, -300.0).is_err());
    assert!(copper_dc_resistance(1.0, 1e-8, -300.0).is_err());
}

#[test]
fn via_rejects_antipad_smaller_than_pad() {
    let v = Via {
        hole_diameter: 2.5e-4,
        plating: 2.5e-5,
        pad_diameter: 5e-4,
        antipad_diameter: 4e-4,
        length: 1.6e-3,
        eps_r: 4.3,
    };
    assert!(via_properties(&v).is_err());
}
