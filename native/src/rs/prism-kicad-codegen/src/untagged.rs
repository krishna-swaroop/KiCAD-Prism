//! Untagged unions: a hand-written `Deserialize` that keeps numbers intact.

use anyhow::{Context, Result, bail};
use std::collections::BTreeMap;

/// serde_json's `arbitrary_precision` feature, which the workspace enables,
/// breaks numbers inside a derived `#[serde(untagged)]` enum: serde buffers the
/// input and a decimal comes back as serde_json's private number map. For
/// Prism modules, an untagged enum therefore derives only `Serialize`, and
/// its `Deserialize` reads a `serde_json::Value`, which keeps numbers intact,
/// then tries the variants in declared order, as `untagged` does.
pub fn buffer_untagged_through_value(
    schema_name: &str,
    source: &str,
    kind_constants: &BTreeMap<String, String>,
) -> Result<String> {
    let mut file = syn::parse_file(source)
        .with_context(|| format!("parse generated Rust for {schema_name}"))?;
    let mut impls = Vec::new();
    for item in &mut file.items {
        let syn::Item::Enum(item_enum) = item else {
            continue;
        };
        let untagged = item_enum.attrs.iter().any(|attribute| {
            attribute.path().is_ident("serde")
                && attribute
                    .parse_args::<syn::Ident>()
                    .is_ok_and(|ident| ident == "untagged")
        });
        if !untagged {
            continue;
        }
        let name = item_enum.ident.to_string();
        let mut attempts = String::new();
        for variant in &item_enum.variants {
            let syn::Fields::Unnamed(fields) = &variant.fields else {
                bail!(
                    "{schema_name}: untagged {name}::{} is not a one-field tuple variant",
                    variant.ident
                );
            };
            if fields.unnamed.len() != 1 {
                bail!(
                    "{schema_name}: untagged {name}::{} has {} fields",
                    variant.ident,
                    fields.unnamed.len()
                );
            }
            let field = &fields.unnamed[0].ty;
            let ty = prettyplease::unparse(&syn::parse_quote!(type T = #field;))
                .trim()
                .trim_start_matches("type T = ")
                .trim_end_matches(';')
                .to_owned();
            // A @oneOf union of models: each variant's first property is a
            // `kind` constant (conventions.md §12). typify types `kind` as a
            // plain string, so dispatch on it exactly instead of trying.
            if let Some(kind) = kind_constants.get(&ty) {
                attempts.push_str(&format!(
                    "if value.get(\"kind\").and_then(::serde_json::Value::as_str) == Some({kind:?}) {{ return ::serde_json::from_value::<{ty}>(value).map(Self::{}).map_err(<D::Error as ::serde::de::Error>::custom); }}\n",
                    variant.ident
                ));
            } else {
                attempts.push_str(&format!(
                    "if let Ok(inner) = ::serde_json::from_value::<{ty}>(value.clone()) {{ return Ok(Self::{}(inner)); }}\n",
                    variant.ident
                ));
            }
        }
        derive_serialize_only(item_enum)?;
        impls.push(format!(
            "impl<'de> ::serde::Deserialize<'de> for {name} {{\n\
             #[allow(clippy::too_many_lines, reason = \"generated: one dispatch arm per union variant\")]\n\
             fn deserialize<D: ::serde::Deserializer<'de>>(deserializer: D) -> ::std::result::Result<Self, D::Error> {{\n\
             let value = <::serde_json::Value as ::serde::Deserialize>::deserialize(deserializer)?;\n\
             {attempts}\
             Err(<D::Error as ::serde::de::Error>::custom(\"data did not match any variant of untagged enum {name}\"))\n\
             }}\n}}\n"
        ));
    }
    for source in impls {
        file.items
            .push(syn::parse_str(&source).context("parse generated Deserialize impl")?);
    }
    Ok(prettyplease::unparse(&file))
}

/// Keep an untagged union's derives except `Deserialize` (implemented by
/// hand), and let it hold its variants inline as the contract does.
fn derive_serialize_only(item_enum: &mut syn::ItemEnum) -> Result<()> {
    for attribute in &mut item_enum.attrs {
        if attribute.path().is_ident("derive") {
            let paths: syn::punctuated::Punctuated<syn::Path, syn::Token![,]> =
                attribute.parse_args_with(syn::punctuated::Punctuated::parse_terminated)?;
            let kept: Vec<String> = paths
                .iter()
                .filter(|path| {
                    path.segments
                        .last()
                        .is_none_or(|last| last.ident != "Deserialize")
                })
                .map(|path| {
                    prettyplease::unparse(&syn::parse_quote!(type T = #path;))
                        .trim()
                        .trim_start_matches("type T = ")
                        .trim_end_matches(';')
                        .to_owned()
                })
                .collect();
            *attribute = syn::parse_str::<syn::DeriveInput>(&format!(
                "#[derive({})] struct S;",
                kept.join(", ")
            ))?
            .attrs
            .remove(0);
        }
    }
    item_enum.attrs.push(syn::parse_quote!(
        #[allow(clippy::large_enum_variant, reason = "generated: a union holds its variants inline, as the contract does")]
    ));
    Ok(())
}
