//! `net_settings.netclass_assignments`: the classes KiCad saved for each
//! net, as a list (KiCad 9+) or a single string (KiCad 8 and older, which
//! KiCad migrates on load).

use super::*;

pub(super) fn net_assignments(
    settings: Option<&Map<String, Value>>,
    limits: ProjectLimits,
    budget: &mut StringBudget,
) -> Result<Vec<(String, Vec<String>)>, ProjectError> {
    let Some(values) = settings
        .and_then(|value| value.get("netclass_assignments"))
        .and_then(Value::as_object)
    else {
        return Ok(Vec::new());
    };
    check_count(
        values.len(),
        limits.max_netclass_assignments,
        "netclass assignments",
    )?;
    let mut reference_count = 0usize;
    let mut result = Vec::with_capacity(values.len());
    for (name, classes) in values {
        // KiCad 8 and older wrote one class per net as a string
        // (`NET_SETTINGS` migration); KiCad 9+ writes a list.
        let single = [classes.clone()];
        let classes = match classes {
            Value::String(_) => &single[..],
            other => other.as_array().map_or(&[][..], Vec::as_slice),
        };
        let mut typed = Vec::new();
        for class in classes {
            let class = project_string(class);
            if class.is_empty() {
                continue;
            }
            reference_count = reference_count
                .checked_add(1)
                .ok_or_else(|| limit_error("assignment reference count overflows"))?;
            check_count(
                reference_count,
                limits.max_netclass_assignment_references,
                "netclass assignment references",
            )?;
            budget.string(&class)?;
            typed.push(class);
        }
        budget.string(name)?;
        result.push((name.clone(), typed));
    }
    Ok(result)
}
