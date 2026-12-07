/// Error types.
pub mod error {
    /// Error from a `TryFrom` or `FromStr` implementation.
    pub struct ConversionError(::std::borrow::Cow<'static, str>);
    impl ::std::error::Error for ConversionError {}
    impl ::std::fmt::Display for ConversionError {
        fn fmt(&self, f: &mut ::std::fmt::Formatter<'_>) -> Result<(), ::std::fmt::Error> {
            ::std::fmt::Display::fmt(&self.0, f)
        }
    }
    impl ::std::fmt::Debug for ConversionError {
        fn fmt(&self, f: &mut ::std::fmt::Formatter<'_>) -> Result<(), ::std::fmt::Error> {
            ::std::fmt::Debug::fmt(&self.0, f)
        }
    }
    impl From<&'static str> for ConversionError {
        fn from(value: &'static str) -> Self {
            Self(value.into())
        }
    }
    impl From<String> for ConversionError {
        fn from(value: String) -> Self {
            Self(value.into())
        }
    }
}
/**Angle in degrees. In new documents it is as written in the KiCad file:
not normalized, not rounded. A parity document may round it as today's
output does, and its field says so. A positive angle is a counter-clockwise rotation as KiCad shows
it on the front side. Each field states the frame its angle is in.*/
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Angle in degrees. In new documents it is as written in the KiCad file:\nnot normalized, not rounded. A parity document may round it as today's\noutput does, and its field says so. A positive angle is a counter-clockwise rotation as KiCad shows\nit on the front side. Each field states the frame its angle is in.",
///  "type": "number"
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(transparent)]
pub struct Degrees(pub f64);
impl ::std::ops::Deref for Degrees {
    type Target = f64;
    fn deref(&self) -> &f64 {
        &self.0
    }
}
impl ::std::convert::From<Degrees> for f64 {
    fn from(value: Degrees) -> Self {
        value.0
    }
}
impl ::std::convert::From<f64> for Degrees {
    fn from(value: f64) -> Self {
        Self(value)
    }
}
impl ::std::str::FromStr for Degrees {
    type Err = <f64 as ::std::str::FromStr>::Err;
    fn from_str(value: &str) -> ::std::result::Result<Self, Self::Err> {
        Ok(Self(value.parse()?))
    }
}
impl ::std::convert::TryFrom<&str> for Degrees {
    type Error = <f64 as ::std::str::FromStr>::Err;
    fn try_from(value: &str) -> ::std::result::Result<Self, Self::Error> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<String> for Degrees {
    type Error = <f64 as ::std::str::FromStr>::Err;
    fn try_from(value: String) -> ::std::result::Result<Self, Self::Error> {
        value.parse()
    }
}
impl ::std::fmt::Display for Degrees {
    fn fmt(&self, f: &mut ::std::fmt::Formatter<'_>) -> ::std::fmt::Result {
        self.0.fmt(f)
    }
}
/**Git object id in lowercase hexadecimal: 40 characters in a SHA-1
repository, 64 in a SHA-256 repository. Used for commit ids and blob ids.*/
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Git object id in lowercase hexadecimal: 40 characters in a SHA-1\nrepository, 64 in a SHA-256 repository. Used for commit ids and blob ids.",
///  "type": "string"
///}
/// ```
/// </details>
#[derive(
    ::serde::Deserialize, ::serde::Serialize, Clone, Debug, Eq, Hash, Ord, PartialEq, PartialOrd,
)]
#[serde(transparent)]
pub struct GitObjectId(pub ::std::string::String);
impl ::std::ops::Deref for GitObjectId {
    type Target = ::std::string::String;
    fn deref(&self) -> &::std::string::String {
        &self.0
    }
}
impl ::std::convert::From<GitObjectId> for ::std::string::String {
    fn from(value: GitObjectId) -> Self {
        value.0
    }
}
impl ::std::convert::From<::std::string::String> for GitObjectId {
    fn from(value: ::std::string::String) -> Self {
        Self(value)
    }
}
impl ::std::str::FromStr for GitObjectId {
    type Err = ::std::convert::Infallible;
    fn from_str(value: &str) -> ::std::result::Result<Self, Self::Err> {
        Ok(Self(value.to_string()))
    }
}
impl ::std::fmt::Display for GitObjectId {
    fn fmt(&self, f: &mut ::std::fmt::Formatter<'_>) -> ::std::fmt::Result {
        self.0.fmt(f)
    }
}
/**KiCad object UUID in the canonical form KiCad writes (`KIID::AsString`):
lowercase hexadecimal, 8-4-4-4-12. Copied from the file, never generated
or re-cased.*/
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "KiCad object UUID in the canonical form KiCad writes (`KIID::AsString`):\nlowercase hexadecimal, 8-4-4-4-12. Copied from the file, never generated\nor re-cased.",
///  "type": "string"
///}
/// ```
/// </details>
#[derive(
    ::serde::Deserialize, ::serde::Serialize, Clone, Debug, Eq, Hash, Ord, PartialEq, PartialOrd,
)]
#[serde(transparent)]
pub struct KiCadUuid(pub ::std::string::String);
impl ::std::ops::Deref for KiCadUuid {
    type Target = ::std::string::String;
    fn deref(&self) -> &::std::string::String {
        &self.0
    }
}
impl ::std::convert::From<KiCadUuid> for ::std::string::String {
    fn from(value: KiCadUuid) -> Self {
        value.0
    }
}
impl ::std::convert::From<::std::string::String> for KiCadUuid {
    fn from(value: ::std::string::String) -> Self {
        Self(value)
    }
}
impl ::std::str::FromStr for KiCadUuid {
    type Err = ::std::convert::Infallible;
    fn from_str(value: &str) -> ::std::result::Result<Self, Self::Err> {
        Ok(Self(value.to_string()))
    }
}
impl ::std::fmt::Display for KiCadUuid {
    fn fmt(&self, f: &mut ::std::fmt::Formatter<'_>) -> ::std::fmt::Result {
        self.0.fmt(f)
    }
}
/**KiCad KIID path: one or more `/<uuid>` steps, no trailing `/`. Two forms
exist and every field of this type states which one it holds: the
schematic form, which starts at the root sheet's UUID (a symbol's
`(instances (project … (path …)))` entry, plus the symbol UUID for an
occurrence); and the board form, which omits the root sheet (a footprint's
`(path …)`).*/
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "KiCad KIID path: one or more `/<uuid>` steps, no trailing `/`. Two forms\nexist and every field of this type states which one it holds: the\nschematic form, which starts at the root sheet's UUID (a symbol's\n`(instances (project … (path …)))` entry, plus the symbol UUID for an\noccurrence); and the board form, which omits the root sheet (a footprint's\n`(path …)`).",
///  "type": "string"
///}
/// ```
/// </details>
#[derive(
    ::serde::Deserialize, ::serde::Serialize, Clone, Debug, Eq, Hash, Ord, PartialEq, PartialOrd,
)]
#[serde(transparent)]
pub struct KiidPath(pub ::std::string::String);
impl ::std::ops::Deref for KiidPath {
    type Target = ::std::string::String;
    fn deref(&self) -> &::std::string::String {
        &self.0
    }
}
impl ::std::convert::From<KiidPath> for ::std::string::String {
    fn from(value: KiidPath) -> Self {
        value.0
    }
}
impl ::std::convert::From<::std::string::String> for KiidPath {
    fn from(value: ::std::string::String) -> Self {
        Self(value)
    }
}
impl ::std::str::FromStr for KiidPath {
    type Err = ::std::convert::Infallible;
    fn from_str(value: &str) -> ::std::result::Result<Self, Self::Err> {
        Ok(Self(value.to_string()))
    }
}
impl ::std::fmt::Display for KiidPath {
    fn fmt(&self, f: &mut ::std::fmt::Formatter<'_>) -> ::std::fmt::Result {
        self.0.fmt(f)
    }
}
/**KiCad library identifier as written in the file: `<nickname>:<name>` for a
symbol (`Device:R`) or a footprint (`Resistor_SMD:R_0603_1608Metric`). The
nickname may be absent when the file has none.*/
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "KiCad library identifier as written in the file: `<nickname>:<name>` for a\nsymbol (`Device:R`) or a footprint (`Resistor_SMD:R_0603_1608Metric`). The\nnickname may be absent when the file has none.",
///  "type": "string",
///  "minLength": 1
///}
/// ```
/// </details>
#[derive(::serde::Serialize, Clone, Debug, Eq, Hash, Ord, PartialEq, PartialOrd)]
#[serde(transparent)]
pub struct LibId(::std::string::String);
impl ::std::ops::Deref for LibId {
    type Target = ::std::string::String;
    fn deref(&self) -> &::std::string::String {
        &self.0
    }
}
impl ::std::convert::From<LibId> for ::std::string::String {
    fn from(value: LibId) -> Self {
        value.0
    }
}
impl ::std::str::FromStr for LibId {
    type Err = self::error::ConversionError;
    fn from_str(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        if value.chars().count() < 1usize {
            return Err("shorter than 1 characters".into());
        }
        Ok(Self(value.to_string()))
    }
}
impl ::std::convert::TryFrom<&str> for LibId {
    type Error = self::error::ConversionError;
    fn try_from(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<&::std::string::String> for LibId {
    type Error = self::error::ConversionError;
    fn try_from(
        value: &::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<::std::string::String> for LibId {
    type Error = self::error::ConversionError;
    fn try_from(
        value: ::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl<'de> ::serde::Deserialize<'de> for LibId {
    fn deserialize<D>(deserializer: D) -> ::std::result::Result<Self, D::Error>
    where
        D: ::serde::Deserializer<'de>,
    {
        ::std::string::String::deserialize(deserializer)?
            .parse()
            .map_err(|e: self::error::ConversionError| {
                <D::Error as ::serde::de::Error>::custom(e.to_string())
            })
    }
}
/**KiCad full net name as KiCad resolves it, including the sheet path prefix
of a local net (`/Power/VBUS`), a global name (`GND`) or a generated name
(`Net-(R1-Pad2)`, `unconnected-(U1-PA0-Pad3)`). "No net" is expressed by
omitting the field, never by an empty name.*/
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "KiCad full net name as KiCad resolves it, including the sheet path prefix\nof a local net (`/Power/VBUS`), a global name (`GND`) or a generated name\n(`Net-(R1-Pad2)`, `unconnected-(U1-PA0-Pad3)`). \"No net\" is expressed by\nomitting the field, never by an empty name.",
///  "type": "string",
///  "minLength": 1
///}
/// ```
/// </details>
#[derive(::serde::Serialize, Clone, Debug, Eq, Hash, Ord, PartialEq, PartialOrd)]
#[serde(transparent)]
pub struct NetName(::std::string::String);
impl ::std::ops::Deref for NetName {
    type Target = ::std::string::String;
    fn deref(&self) -> &::std::string::String {
        &self.0
    }
}
impl ::std::convert::From<NetName> for ::std::string::String {
    fn from(value: NetName) -> Self {
        value.0
    }
}
impl ::std::str::FromStr for NetName {
    type Err = self::error::ConversionError;
    fn from_str(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        if value.chars().count() < 1usize {
            return Err("shorter than 1 characters".into());
        }
        Ok(Self(value.to_string()))
    }
}
impl ::std::convert::TryFrom<&str> for NetName {
    type Error = self::error::ConversionError;
    fn try_from(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<&::std::string::String> for NetName {
    type Error = self::error::ConversionError;
    fn try_from(
        value: &::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<::std::string::String> for NetName {
    type Error = self::error::ConversionError;
    fn try_from(
        value: ::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl<'de> ::serde::Deserialize<'de> for NetName {
    fn deserialize<D>(deserializer: D) -> ::std::result::Result<Self, D::Error>
    where
        D: ::serde::Deserializer<'de>,
    {
        ::std::string::String::deserialize(deserializer)?
            .parse()
            .map_err(|e: self::error::ConversionError| {
                <D::Error as ::serde::de::Error>::custom(e.to_string())
            })
    }
}
/**Occurrences of one design revision. Written once per bundle by stage
`parse`; carries no provenance (bundle.json records it).*/
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "title": "Occurrences a0",
///  "description": "Occurrences of one design revision. Written once per bundle by stage\n`parse`; carries no provenance (bundle.json records it).",
///  "type": "object",
///  "required": [
///    "footprints",
///    "references",
///    "schema",
///    "sheets",
///    "symbols",
///    "variantDeclarations"
///  ],
///  "properties": {
///    "footprints": {
///      "description": "Every footprint of the project's board, in file order (the order of the\n`(footprint …)` forms in the `.kicad_pcb`). Empty when the project has no\nboard.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/OccurrencesFootprint"
///      }
///    },
///    "references": {
///      "description": "The join between symbol occurrences and footprints by reference\ndesignator: one entry per distinct reference that a symbol occurrence\nor a footprint carries. Sorted by `reference`, code point order.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/OccurrencesReference"
///      }
///    },
///    "schema": {
///      "description": "Schema id of this document.",
///      "type": "string",
///      "const": "prism.occurrences.a0"
///    },
///    "sheets": {
///      "description": "Every sheet instance of the schematic hierarchy, the root sheet first,\nin hierarchy order: depth-first pre-order from the root sheet, the child\nsheets of one sheet visited in the order their `(sheet …)` forms appear\nin that sheet's file. Empty when the project has no schematic.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/OccurrencesSheet"
///      }
///    },
///    "symbols": {
///      "description": "Every placed symbol (a `(symbol …)` form with a `lib_id`, outside\n`lib_symbols`) at every sheet instance it occurs at: one entry per\noccurrence, so a symbol in a sheet used twice appears twice. Only sheet\ninstances reached from the root count: a file no sheet reaches, or an\ninstance record whose path no sheet instance has, adds nothing. Power\nsymbols, virtual (`#`) and unannotated (`?`) references included;\nreaders filter. In hierarchy order: grouped by sheet instance in the\norder of `sheets`, then the `(symbol …)` forms of that sheet's file in\nfile order.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/OccurrencesSymbol"
///      }
///    },
///    "variantDeclarations": {
///      "description": "Variant names declared by the project's registries, unresolved: first\nthe `.kicad_pro` registry (`$.schematic.variants`) in file order, then\nthe board header `(variants …)` block in file order. Names that appear\nonly in variant records are not repeated here; they are the `name`s of\nthe `variants` arrays of `sheets`, `symbols` and `footprints`.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/OccurrencesVariantDeclaration"
///      }
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct OccurrencesA0 {
    ///Schema id of this document.
    pub schema: ::std::string::String,
    /**Every sheet instance of the schematic hierarchy, the root sheet first,
    in hierarchy order: depth-first pre-order from the root sheet, the child
    sheets of one sheet visited in the order their `(sheet …)` forms appear
    in that sheet's file. Empty when the project has no schematic.*/
    pub sheets: ::std::vec::Vec<OccurrencesSheet>,
    /**Every placed symbol (a `(symbol …)` form with a `lib_id`, outside
    `lib_symbols`) at every sheet instance it occurs at: one entry per
    occurrence, so a symbol in a sheet used twice appears twice. Only sheet
    instances reached from the root count: a file no sheet reaches, or an
    instance record whose path no sheet instance has, adds nothing. Power
    symbols, virtual (`#`) and unannotated (`?`) references included;
    readers filter. In hierarchy order: grouped by sheet instance in the
    order of `sheets`, then the `(symbol …)` forms of that sheet's file in
    file order.*/
    pub symbols: ::std::vec::Vec<OccurrencesSymbol>,
    /**Every footprint of the project's board, in file order (the order of the
    `(footprint …)` forms in the `.kicad_pcb`). Empty when the project has no
    board.*/
    pub footprints: ::std::vec::Vec<OccurrencesFootprint>,
    /**The join between symbol occurrences and footprints by reference
    designator: one entry per distinct reference that a symbol occurrence
    or a footprint carries. Sorted by `reference`, code point order.*/
    pub references: ::std::vec::Vec<OccurrencesReference>,
    /**Variant names declared by the project's registries, unresolved: first
    the `.kicad_pro` registry (`$.schematic.variants`) in file order, then
    the board header `(variants …)` block in file order. Names that appear
    only in variant records are not repeated here; they are the `name`s of
    the `variants` arrays of `sheets`, `symbols` and `footprints`.*/
    #[serde(rename = "variantDeclarations")]
    pub variant_declarations: ::std::vec::Vec<OccurrencesVariantDeclaration>,
}
/**The canonical BOM fields of one symbol occurrence: Prism's fixed BOM
column set, each resolved from the occurrence's `properties` by name and
aliases. Matching normalizes a property name with Unicode full case
folding (Python `str.casefold`) and then deletes every character outside
`a-z0-9`; when two properties normalize alike, the later in file order is
used. A field is the first non-empty value among its name and aliases, in
the listed order; it is absent when none has a non-empty value. The `DNP`
and `In BOM` columns are not fields here: they are the occurrence's `dnp`
and `excludeFromBom` (`Yes` / `No`).*/
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "The canonical BOM fields of one symbol occurrence: Prism's fixed BOM\ncolumn set, each resolved from the occurrence's `properties` by name and\naliases. Matching normalizes a property name with Unicode full case\nfolding (Python `str.casefold`) and then deletes every character outside\n`a-z0-9`; when two properties normalize alike, the later in file order is\nused. A field is the first non-empty value among its name and aliases, in\nthe listed order; it is absent when none has a non-empty value. The `DNP`\nand `In BOM` columns are not fields here: they are the occurrence's `dnp`\nand `excludeFromBom` (`Yes` / `No`).",
///  "type": "object",
///  "properties": {
///    "datasheet": {
///      "description": "Column `Datasheet`: names `Datasheet`, `Data Sheet`, `Datasheet URL`, `Datasheet Link`.",
///      "type": "string"
///    },
///    "description": {
///      "description": "Column `Description`: name `Description`. Never the library symbol's description.",
///      "type": "string"
///    },
///    "footprint": {
///      "description": "Column `Footprint`: the property named exactly `Footprint` if non-empty, else name `Footprint`.",
///      "type": "string"
///    },
///    "manufacturer": {
///      "description": "Column `Manufacturer`: names `Manufacturer`, `MFR`, `Mfr`.",
///      "type": "string"
///    },
///    "manufacturerPartNumber": {
///      "description": "Column `Manufacturer Part Number`: names `Manufacturer Part Number`, `MPN`, `Mfr Part`, `Mfr Part Number`.",
///      "type": "string"
///    },
///    "mass": {
///      "description": "Column `Mass (g)`: names `Mass (g)`, `Mass`, `Weight (g)`. Text as written; no unit conversion.",
///      "type": "string"
///    },
///    "powerDissipation": {
///      "description": "Column `Power Dissipation (W)`: names `Power Dissipation (W)`, `Power Dissipation`, `Pd (W)`. Text as written.",
///      "type": "string"
///    },
///    "rate": {
///      "description": "Column `Rate`: names `Rate`, `Rating`.",
///      "type": "string"
///    },
///    "rqjc": {
///      "description": "Column `RQjC (C/W)`: names `RQjC (C/W)`, `RθJC (C/W)`, `RthJC`. Text as written.",
///      "type": "string"
///    },
///    "rqjcTop": {
///      "description": "Column `RQjC_top (C/W)`: names `RQjC_top (C/W)`, `RθJC_top (C/W)`, `RthJC Top`. Text as written.",
///      "type": "string"
///    },
///    "tempMax": {
///      "description": "Column `Temp_max (C)`: names `Temp_max (C)`, `Max Temperature`, `Tj Max`. Text as written.",
///      "type": "string"
///    },
///    "tempMin": {
///      "description": "Column `Temp_min (C)`: names `Temp_min (C)`, `Min Temperature`, `Tj Min`. Text as written.",
///      "type": "string"
///    },
///    "value": {
///      "description": "Column `Value`: the property named exactly `Value` if non-empty, else name `Value`.",
///      "type": "string"
///    },
///    "vendor": {
///      "description": "Column `Vendor`: names `Vendor`, `Supplier`.",
///      "type": "string"
///    },
///    "vendorPartNumber": {
///      "description": "Column `Vendor Part Number`: names `Vendor Part Number`, `VPN`, `Supplier Part Number`, `Supplier PN`.",
///      "type": "string"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct OccurrencesBomFields {
    ///Column `Value`: the property named exactly `Value` if non-empty, else name `Value`.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub value: ::std::option::Option<::std::string::String>,
    ///Column `Description`: name `Description`. Never the library symbol's description.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub description: ::std::option::Option<::std::string::String>,
    ///Column `Datasheet`: names `Datasheet`, `Data Sheet`, `Datasheet URL`, `Datasheet Link`.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub datasheet: ::std::option::Option<::std::string::String>,
    ///Column `Manufacturer`: names `Manufacturer`, `MFR`, `Mfr`.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub manufacturer: ::std::option::Option<::std::string::String>,
    ///Column `Manufacturer Part Number`: names `Manufacturer Part Number`, `MPN`, `Mfr Part`, `Mfr Part Number`.
    #[serde(
        rename = "manufacturerPartNumber",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub manufacturer_part_number: ::std::option::Option<::std::string::String>,
    ///Column `Vendor`: names `Vendor`, `Supplier`.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub vendor: ::std::option::Option<::std::string::String>,
    ///Column `Vendor Part Number`: names `Vendor Part Number`, `VPN`, `Supplier Part Number`, `Supplier PN`.
    #[serde(
        rename = "vendorPartNumber",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub vendor_part_number: ::std::option::Option<::std::string::String>,
    ///Column `Footprint`: the property named exactly `Footprint` if non-empty, else name `Footprint`.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub footprint: ::std::option::Option<::std::string::String>,
    ///Column `Mass (g)`: names `Mass (g)`, `Mass`, `Weight (g)`. Text as written; no unit conversion.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub mass: ::std::option::Option<::std::string::String>,
    ///Column `RQjC (C/W)`: names `RQjC (C/W)`, `RθJC (C/W)`, `RthJC`. Text as written.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub rqjc: ::std::option::Option<::std::string::String>,
    ///Column `RQjC_top (C/W)`: names `RQjC_top (C/W)`, `RθJC_top (C/W)`, `RthJC Top`. Text as written.
    #[serde(
        rename = "rqjcTop",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub rqjc_top: ::std::option::Option<::std::string::String>,
    ///Column `Temp_max (C)`: names `Temp_max (C)`, `Max Temperature`, `Tj Max`. Text as written.
    #[serde(
        rename = "tempMax",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub temp_max: ::std::option::Option<::std::string::String>,
    ///Column `Temp_min (C)`: names `Temp_min (C)`, `Min Temperature`, `Tj Min`. Text as written.
    #[serde(
        rename = "tempMin",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub temp_min: ::std::option::Option<::std::string::String>,
    ///Column `Power Dissipation (W)`: names `Power Dissipation (W)`, `Power Dissipation`, `Pd (W)`. Text as written.
    #[serde(
        rename = "powerDissipation",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub power_dissipation: ::std::option::Option<::std::string::String>,
    ///Column `Rate`: names `Rate`, `Rating`.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub rate: ::std::option::Option<::std::string::String>,
}
impl ::std::default::Default for OccurrencesBomFields {
    fn default() -> Self {
        Self {
            datasheet: Default::default(),
            description: Default::default(),
            footprint: Default::default(),
            manufacturer: Default::default(),
            manufacturer_part_number: Default::default(),
            mass: Default::default(),
            power_dissipation: Default::default(),
            rate: Default::default(),
            rqjc: Default::default(),
            rqjc_top: Default::default(),
            temp_max: Default::default(),
            temp_min: Default::default(),
            value: Default::default(),
            vendor: Default::default(),
            vendor_part_number: Default::default(),
        }
    }
}
/**One footprint of the board: its identity, designator and assembly
attributes as written. Placement, geometry and library link are in
`prism.placements.a1` and `prism.board_objects.a0`.*/
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "One footprint of the board: its identity, designator and assembly\nattributes as written. Placement, geometry and library link are in\n`prism.placements.a1` and `prism.board_objects.a0`.",
///  "type": "object",
///  "required": [
///    "dnp",
///    "documentPath",
///    "excludeFromBom",
///    "excludeFromPosFiles",
///    "uuid",
///    "variants"
///  ],
///  "properties": {
///    "dnp": {
///      "description": "True when the footprint's `(attr …)` holds `dnp`.",
///      "type": "boolean"
///    },
///    "documentPath": {
///      "description": "The repository-relative path of the `.kicad_pcb` file the footprint is\nwritten in; `<documentPath>#<uuid>` is the footprint's ObjectRef in\n`prism.board_objects.a0`.",
///      "$ref": "#/$defs/RepoPath"
///    },
///    "excludeFromBom": {
///      "description": "True when the footprint's `(attr …)` holds `exclude_from_bom`.",
///      "type": "boolean"
///    },
///    "excludeFromPosFiles": {
///      "description": "True when the footprint's `(attr …)` holds `exclude_from_pos_files`.",
///      "type": "boolean"
///    },
///    "reference": {
///      "description": "Reference designator: the footprint's `Reference` property. Absent when\nempty.",
///      "$ref": "#/$defs/Refdes"
///    },
///    "uuid": {
///      "description": "UUID of the `(footprint …)` form, as written: its `(uuid …)`. Unique\nwithin the document.",
///      "$ref": "#/$defs/KiCadUuid"
///    },
///    "variants": {
///      "description": "The footprint's `(variant …)` records, unresolved, in file order. Empty when it has none.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/OccurrencesVariantRecord"
///      }
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct OccurrencesFootprint {
    /**UUID of the `(footprint …)` form, as written: its `(uuid …)`. Unique
    within the document.*/
    pub uuid: KiCadUuid,
    /**The repository-relative path of the `.kicad_pcb` file the footprint is
    written in; `<documentPath>#<uuid>` is the footprint's ObjectRef in
    `prism.board_objects.a0`.*/
    #[serde(rename = "documentPath")]
    pub document_path: RepoPath,
    /**Reference designator: the footprint's `Reference` property. Absent when
    empty.*/
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub reference: ::std::option::Option<Refdes>,
    ///True when the footprint's `(attr …)` holds `dnp`.
    pub dnp: bool,
    ///True when the footprint's `(attr …)` holds `exclude_from_bom`.
    #[serde(rename = "excludeFromBom")]
    pub exclude_from_bom: bool,
    ///True when the footprint's `(attr …)` holds `exclude_from_pos_files`.
    #[serde(rename = "excludeFromPosFiles")]
    pub exclude_from_pos_files: bool,
    ///The footprint's `(variant …)` records, unresolved, in file order. Empty when it has none.
    pub variants: ::std::vec::Vec<OccurrencesVariantRecord>,
}
///The symbol occurrences and footprints that share one reference designator.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "The symbol occurrences and footprints that share one reference designator.",
///  "type": "object",
///  "required": [
///    "footprints",
///    "reference",
///    "symbols"
///  ],
///  "properties": {
///    "footprints": {
///      "description": "`uuid` of every footprint whose `reference` this is, in the order of\n`footprints` (board file order). Several for alternate footprints that\nshare a designator; empty for a schematic-only reference.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/KiCadUuid"
///      }
///    },
///    "reference": {
///      "description": "The reference designator, exactly as on the symbol occurrences and footprints.",
///      "$ref": "#/$defs/Refdes"
///    },
///    "symbols": {
///      "description": "`kiidPath` of every symbol occurrence whose `reference` this is, in the\norder of `symbols` (hierarchy order). Several for a multi-unit part, a\nreference collision or an unannotated reference; empty for a board-only\nreference.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/KiidPath"
///      }
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct OccurrencesReference {
    ///The reference designator, exactly as on the symbol occurrences and footprints.
    pub reference: Refdes,
    /**`kiidPath` of every symbol occurrence whose `reference` this is, in the
    order of `symbols` (hierarchy order). Several for a multi-unit part, a
    reference collision or an unannotated reference; empty for a board-only
    reference.*/
    pub symbols: ::std::vec::Vec<KiidPath>,
    /**`uuid` of every footprint whose `reference` this is, in the order of
    `footprints` (board file order). Several for alternate footprints that
    share a designator; empty for a schematic-only reference.*/
    pub footprints: ::std::vec::Vec<KiCadUuid>,
}
/**One sheet instance and the DNP / BOM / board / sim state it passes on to
everything placed in it.*/
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "One sheet instance and the DNP / BOM / board / sim state it passes on to\neverything placed in it.",
///  "type": "object",
///  "required": [
///    "dnp",
///    "excludeFromBoard",
///    "excludeFromBom",
///    "excludeFromSim",
///    "sheetPath",
///    "variants"
///  ],
///  "properties": {
///    "dnp": {
///      "description": "True when this sheet or any sheet above it on its path is marked do not\npopulate (`(dnp yes)` on the sheet symbol). False for the root sheet.",
///      "type": "boolean"
///    },
///    "excludeFromBoard": {
///      "description": "True when this sheet or any sheet above it on its path is excluded from\nthe board (`(on_board no)` on the sheet symbol). False for the root sheet.",
///      "type": "boolean"
///    },
///    "excludeFromBom": {
///      "description": "True when this sheet or any sheet above it on its path is excluded from\nthe BOM (`(in_bom no)` on the sheet symbol). False for the root sheet.",
///      "type": "boolean"
///    },
///    "excludeFromSim": {
///      "description": "True when this sheet or any sheet above it on its path is excluded from\nsimulation (`(exclude_from_sim yes)` on the sheet symbol). False for the\nroot sheet.",
///      "type": "boolean"
///    },
///    "sheetPath": {
///      "description": "KIID path of this sheet instance, schematic form: the root sheet's UUID\nfollowed by the UUID of every sheet symbol down to this one. The root\nsheet's own entry is `/<root uuid>`. Unique within the document; the join\nkey to `prism.semantic_index.a1` `sheetInstances[].sheetInstancePath`.",
///      "$ref": "#/$defs/KiidPath"
///    },
///    "variants": {
///      "description": "The variant records of this sheet instance, unresolved: the `(variant …)`\nforms of the sheet symbol's `(instances (project … (path …)))` record\nwhose path is the parent sheet instance's `sheetPath`. In file order.\nEmpty for the root sheet and for a sheet with no records. The resolved\nper-variant state is `prism.semantic_index.a1` `assembly.variants`.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/OccurrencesVariantRecord"
///      }
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct OccurrencesSheet {
    /**KIID path of this sheet instance, schematic form: the root sheet's UUID
    followed by the UUID of every sheet symbol down to this one. The root
    sheet's own entry is `/<root uuid>`. Unique within the document; the join
    key to `prism.semantic_index.a1` `sheetInstances[].sheetInstancePath`.*/
    #[serde(rename = "sheetPath")]
    pub sheet_path: KiidPath,
    /**True when this sheet or any sheet above it on its path is marked do not
    populate (`(dnp yes)` on the sheet symbol). False for the root sheet.*/
    pub dnp: bool,
    /**True when this sheet or any sheet above it on its path is excluded from
    the BOM (`(in_bom no)` on the sheet symbol). False for the root sheet.*/
    #[serde(rename = "excludeFromBom")]
    pub exclude_from_bom: bool,
    /**True when this sheet or any sheet above it on its path is excluded from
    the board (`(on_board no)` on the sheet symbol). False for the root sheet.*/
    #[serde(rename = "excludeFromBoard")]
    pub exclude_from_board: bool,
    /**True when this sheet or any sheet above it on its path is excluded from
    simulation (`(exclude_from_sim yes)` on the sheet symbol). False for the
    root sheet.*/
    #[serde(rename = "excludeFromSim")]
    pub exclude_from_sim: bool,
    /**The variant records of this sheet instance, unresolved: the `(variant …)`
    forms of the sheet symbol's `(instances (project … (path …)))` record
    whose path is the parent sheet instance's `sheetPath`. In file order.
    Empty for the root sheet and for a sheet with no records. The resolved
    per-variant state is `prism.semantic_index.a1` `assembly.variants`.*/
    pub variants: ::std::vec::Vec<OccurrencesVariantRecord>,
}
/**One placed symbol at one sheet instance: what KiCad's BOM, netlist and
annotation see as one symbol occurrence.*/
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "One placed symbol at one sheet instance: what KiCad's BOM, netlist and\nannotation see as one symbol occurrence.",
///  "type": "object",
///  "required": [
///    "bomFields",
///    "dnp",
///    "documentPath",
///    "excludeFromBoard",
///    "excludeFromBom",
///    "excludeFromPosFiles",
///    "excludeFromSim",
///    "instanceMatched",
///    "kiidPath",
///    "libId",
///    "properties",
///    "sheetPath",
///    "symbolUuid",
///    "unit",
///    "variants"
///  ],
///  "properties": {
///    "bomFields": {
///      "description": "The canonical BOM fields of this occurrence, resolved from `properties`.",
///      "$ref": "#/$defs/OccurrencesBomFields"
///    },
///    "dnp": {
///      "description": "Effective do-not-populate state in the default design: the symbol's own\n`(dnp yes)`, or `dnp` of its sheet (`sheets[]` where `sheetPath`\nmatches), which already folds every sheet above it.",
///      "type": "boolean"
///    },
///    "documentPath": {
///      "description": "The repository-relative path of the `.kicad_sch` file the `(symbol …)`\nform is written in. A reused sheet file holds one form for all its\noccurrences, so several occurrences share a `documentPath` and\n`symbolUuid`; `<documentPath>#<symbolUuid>` is the symbol's ObjectRef in\n`prism.board_objects.a0`.",
///      "$ref": "#/$defs/RepoPath"
///    },
///    "excludeFromBoard": {
///      "description": "Effective exclude-from-board state in the default design: the symbol's\nown `(on_board no)`, or `excludeFromBoard` of its sheet.",
///      "type": "boolean"
///    },
///    "excludeFromBom": {
///      "description": "Effective exclude-from-BOM state in the default design: the symbol's own\n`(in_bom no)`, or `excludeFromBom` of its sheet.",
///      "type": "boolean"
///    },
///    "excludeFromPosFiles": {
///      "description": "Effective exclude-from-position-files state in the default design: the\nsymbol's own `(in_pos_files no)`. Sheets never contribute to it.",
///      "type": "boolean"
///    },
///    "excludeFromSim": {
///      "description": "Effective exclude-from-simulation state in the default design: the\nsymbol's own `(exclude_from_sim yes)`, or `excludeFromSim` of its sheet.",
///      "type": "boolean"
///    },
///    "instanceMatched": {
///      "description": "True when the symbol's `(instances …)` block holds a `(path …)` record\nequal to `sheetPath`; `reference`, `unit` and `variants` then come from\nit. When several match, the record under the `(project …)` named after\nthe `.kicad_pro` stem wins, else the first in file order. False when\nnone matches: `reference` falls back to the `Reference` property, `unit`\nto the form's own `(unit …)`, and `variants` is empty.",
///      "type": "boolean"
///    },
///    "kiidPath": {
///      "description": "KIID path of this occurrence, schematic form: `sheetPath` followed by\n`/<symbolUuid>`. Unique within the document. Today's occurrence id\n(semantic index `assembly` keys) and System Builder `portKey`.",
///      "$ref": "#/$defs/KiidPath"
///    },
///    "libId": {
///      "description": "Library identifier of the symbol, the form's `lib_id` as written.",
///      "$ref": "#/$defs/LibId"
///    },
///    "properties": {
///      "description": "Every `(property \"<name>\" \"<value>\")` written on the placed symbol, as\nwritten and unescaped, before any variant: keys are the property names\n(`Reference`, `Value`, `Footprint`, `Datasheet`, `Description`, custom\nfields), values their text, possibly empty. When a name repeats, the\nlast in file order wins. The `Reference` property is the form's text and\nmay differ from `reference` in a reused sheet. Keys in code point order.",
///      "$ref": "#/$defs/RecordString"
///    },
///    "reference": {
///      "description": "Reference designator of this occurrence: the `reference` of the matched\ninstance record when `instanceMatched` is true, otherwise the symbol's\n`Reference` property. Absent when neither supplies a non-empty value.\nNot annotation-checked: may start with `#` or end with `?`.",
///      "$ref": "#/$defs/Refdes"
///    },
///    "sheetPath": {
///      "description": "KIID path, schematic form, of the sheet instance this occurrence is\nplaced in: equal to one `sheets[].sheetPath`.",
///      "$ref": "#/$defs/KiidPath"
///    },
///    "symbolUuid": {
///      "description": "UUID of the `(symbol …)` form, as written.",
///      "$ref": "#/$defs/KiCadUuid"
///    },
///    "unit": {
///      "description": "Unit number of this occurrence (1 = unit A), from the matched instance record or the form's `(unit …)`.",
///      "type": "integer",
///      "maximum": 2147483647.0,
///      "minimum": 1.0
///    },
///    "variants": {
///      "description": "The variant records of the matched instance record, unresolved, in file\norder. Empty when `instanceMatched` is false or the record has none. The\nresolved per-variant state is `prism.semantic_index.a1`\n`assembly.variants`.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/OccurrencesVariantRecord"
///      }
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct OccurrencesSymbol {
    /**KIID path of this occurrence, schematic form: `sheetPath` followed by
    `/<symbolUuid>`. Unique within the document. Today's occurrence id
    (semantic index `assembly` keys) and System Builder `portKey`.*/
    #[serde(rename = "kiidPath")]
    pub kiid_path: KiidPath,
    /**KIID path, schematic form, of the sheet instance this occurrence is
    placed in: equal to one `sheets[].sheetPath`.*/
    #[serde(rename = "sheetPath")]
    pub sheet_path: KiidPath,
    ///UUID of the `(symbol …)` form, as written.
    #[serde(rename = "symbolUuid")]
    pub symbol_uuid: KiCadUuid,
    /**The repository-relative path of the `.kicad_sch` file the `(symbol …)`
    form is written in. A reused sheet file holds one form for all its
    occurrences, so several occurrences share a `documentPath` and
    `symbolUuid`; `<documentPath>#<symbolUuid>` is the symbol's ObjectRef in
    `prism.board_objects.a0`.*/
    #[serde(rename = "documentPath")]
    pub document_path: RepoPath,
    ///Library identifier of the symbol, the form's `lib_id` as written.
    #[serde(rename = "libId")]
    pub lib_id: LibId,
    /**Reference designator of this occurrence: the `reference` of the matched
    instance record when `instanceMatched` is true, otherwise the symbol's
    `Reference` property. Absent when neither supplies a non-empty value.
    Not annotation-checked: may start with `#` or end with `?`.*/
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub reference: ::std::option::Option<Refdes>,
    /**True when the symbol's `(instances …)` block holds a `(path …)` record
    equal to `sheetPath`; `reference`, `unit` and `variants` then come from
    it. When several match, the record under the `(project …)` named after
    the `.kicad_pro` stem wins, else the first in file order. False when
    none matches: `reference` falls back to the `Reference` property, `unit`
    to the form's own `(unit …)`, and `variants` is empty.*/
    #[serde(rename = "instanceMatched")]
    pub instance_matched: bool,
    ///Unit number of this occurrence (1 = unit A), from the matched instance record or the form's `(unit …)`.
    pub unit: ::std::num::NonZeroU64,
    /**Effective do-not-populate state in the default design: the symbol's own
    `(dnp yes)`, or `dnp` of its sheet (`sheets[]` where `sheetPath`
    matches), which already folds every sheet above it.*/
    pub dnp: bool,
    /**Effective exclude-from-BOM state in the default design: the symbol's own
    `(in_bom no)`, or `excludeFromBom` of its sheet.*/
    #[serde(rename = "excludeFromBom")]
    pub exclude_from_bom: bool,
    /**Effective exclude-from-board state in the default design: the symbol's
    own `(on_board no)`, or `excludeFromBoard` of its sheet.*/
    #[serde(rename = "excludeFromBoard")]
    pub exclude_from_board: bool,
    /**Effective exclude-from-simulation state in the default design: the
    symbol's own `(exclude_from_sim yes)`, or `excludeFromSim` of its sheet.*/
    #[serde(rename = "excludeFromSim")]
    pub exclude_from_sim: bool,
    /**Effective exclude-from-position-files state in the default design: the
    symbol's own `(in_pos_files no)`. Sheets never contribute to it.*/
    #[serde(rename = "excludeFromPosFiles")]
    pub exclude_from_pos_files: bool,
    /**Every `(property "<name>" "<value>")` written on the placed symbol, as
    written and unescaped, before any variant: keys are the property names
    (`Reference`, `Value`, `Footprint`, `Datasheet`, `Description`, custom
    fields), values their text, possibly empty. When a name repeats, the
    last in file order wins. The `Reference` property is the form's text and
    may differ from `reference` in a reused sheet. Keys in code point order.*/
    pub properties: RecordString,
    ///The canonical BOM fields of this occurrence, resolved from `properties`.
    #[serde(rename = "bomFields")]
    pub bom_fields: OccurrencesBomFields,
    /**The variant records of the matched instance record, unresolved, in file
    order. Empty when `instanceMatched` is false or the record has none. The
    resolved per-variant state is `prism.semantic_index.a1`
    `assembly.variants`.*/
    pub variants: ::std::vec::Vec<OccurrencesVariantRecord>,
}
///One variant name declared by a project registry.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "One variant name declared by a project registry.",
///  "type": "object",
///  "required": [
///    "name",
///    "source"
///  ],
///  "properties": {
///    "description": {
///      "description": "Description as written. Absent when the declaration has none or an empty\none: no `description` key, JSON null or `\"\"` in the project registry; no\n`(description …)` or `(description \"\")` in the board header.",
///      "type": "string"
///    },
///    "name": {
///      "description": "Variant name as written. The project registry contributes every entry\nthat is an object with a non-empty string `name`, KiCad's `< Default >`\nincluded.",
///      "type": "string",
///      "minLength": 1
///    },
///    "source": {
///      "description": "The registry that declares it.",
///      "$ref": "#/$defs/OccurrencesVariantSource"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct OccurrencesVariantDeclaration {
    ///The registry that declares it.
    pub source: OccurrencesVariantSource,
    /**Variant name as written. The project registry contributes every entry
    that is an object with a non-empty string `name`, KiCad's `< Default >`
    included.*/
    pub name: OccurrencesVariantDeclarationName,
    /**Description as written. Absent when the declaration has none or an empty
    one: no `description` key, JSON null or `""` in the project registry; no
    `(description …)` or `(description "")` in the board header.*/
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub description: ::std::option::Option<::std::string::String>,
}
/**Variant name as written. The project registry contributes every entry
that is an object with a non-empty string `name`, KiCad's `< Default >`
included.*/
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Variant name as written. The project registry contributes every entry\nthat is an object with a non-empty string `name`, KiCad's `< Default >`\nincluded.",
///  "type": "string",
///  "minLength": 1
///}
/// ```
/// </details>
#[derive(::serde::Serialize, Clone, Debug, Eq, Hash, Ord, PartialEq, PartialOrd)]
#[serde(transparent)]
pub struct OccurrencesVariantDeclarationName(::std::string::String);
impl ::std::ops::Deref for OccurrencesVariantDeclarationName {
    type Target = ::std::string::String;
    fn deref(&self) -> &::std::string::String {
        &self.0
    }
}
impl ::std::convert::From<OccurrencesVariantDeclarationName> for ::std::string::String {
    fn from(value: OccurrencesVariantDeclarationName) -> Self {
        value.0
    }
}
impl ::std::str::FromStr for OccurrencesVariantDeclarationName {
    type Err = self::error::ConversionError;
    fn from_str(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        if value.chars().count() < 1usize {
            return Err("shorter than 1 characters".into());
        }
        Ok(Self(value.to_string()))
    }
}
impl ::std::convert::TryFrom<&str> for OccurrencesVariantDeclarationName {
    type Error = self::error::ConversionError;
    fn try_from(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<&::std::string::String> for OccurrencesVariantDeclarationName {
    type Error = self::error::ConversionError;
    fn try_from(
        value: &::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<::std::string::String> for OccurrencesVariantDeclarationName {
    type Error = self::error::ConversionError;
    fn try_from(
        value: ::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl<'de> ::serde::Deserialize<'de> for OccurrencesVariantDeclarationName {
    fn deserialize<D>(deserializer: D) -> ::std::result::Result<Self, D::Error>
    where
        D: ::serde::Deserializer<'de>,
    {
        ::std::string::String::deserialize(deserializer)?
            .parse()
            .map_err(|e: self::error::ConversionError| {
                <D::Error as ::serde::de::Error>::custom(e.to_string())
            })
    }
}
/**One `(variant …)` record of a sheet instance, symbol instance or
footprint, unresolved: an override that applies only when that variant is
selected. Every flag is absent when the record does not set it (the base
value applies). A reader selecting a variant takes the first record whose
`name` matches: exactly for sheets and symbols, ignoring case for
footprints. Resolving needs the holder's own attributes, which this
document does not carry; the resolved state is `prism.semantic_index.a1`
`assembly`.*/
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "One `(variant …)` record of a sheet instance, symbol instance or\nfootprint, unresolved: an override that applies only when that variant is\nselected. Every flag is absent when the record does not set it (the base\nvalue applies). A reader selecting a variant takes the first record whose\n`name` matches: exactly for sheets and symbols, ignoring case for\nfootprints. Resolving needs the holder's own attributes, which this\ndocument does not carry; the resolved state is `prism.semantic_index.a1`\n`assembly`.",
///  "type": "object",
///  "required": [
///    "fields",
///    "name"
///  ],
///  "properties": {
///    "dnp": {
///      "description": "Do-not-populate override: `(dnp yes|no)`.",
///      "type": "boolean"
///    },
///    "excludeFromBoard": {
///      "description": "Exclude-from-board override, from `(on_board yes|no)` (`on_board no` is true here). Sheets and symbols only.",
///      "type": "boolean"
///    },
///    "excludeFromBom": {
///      "description": "Exclude-from-BOM override. Footprints: `(exclude_from_bom yes|no)`.\nSheets and symbols: from `(in_bom …)`, read by the version of the\n`.kicad_sch` the record is written in: from `20260306` the token is\npositive (`in_bom yes` is false here); before it the token holds the\nexcluded flag (`in_bom yes` is true here).",
///      "type": "boolean"
///    },
///    "excludeFromPosFiles": {
///      "description": "Exclude-from-position-files override. Symbols: from `(in_pos_files …)`\n(`in_pos_files no` is true here). Footprints: from\n`(exclude_from_pos_files yes|no)`. Never on sheets.",
///      "type": "boolean"
///    },
///    "excludeFromSim": {
///      "description": "Exclude-from-simulation override, from `(exclude_from_sim yes|no)`. Sheets and symbols only.",
///      "type": "boolean"
///    },
///    "fields": {
///      "description": "Field overrides, `(field (name \"<name>\") (value \"<value>\"))`: keys are\nthe field names as written, values the override text as written; an\nempty value is an override to empty. When a name repeats, the last in\nfile order wins. Keys in code point order.",
///      "$ref": "#/$defs/RecordString"
///    },
///    "name": {
///      "description": "Variant name as written.",
///      "type": "string",
///      "minLength": 1
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct OccurrencesVariantRecord {
    ///Variant name as written.
    pub name: OccurrencesVariantRecordName,
    ///Do-not-populate override: `(dnp yes|no)`.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub dnp: ::std::option::Option<bool>,
    /**Exclude-from-BOM override. Footprints: `(exclude_from_bom yes|no)`.
    Sheets and symbols: from `(in_bom …)`, read by the version of the
    `.kicad_sch` the record is written in: from `20260306` the token is
    positive (`in_bom yes` is false here); before it the token holds the
    excluded flag (`in_bom yes` is true here).*/
    #[serde(
        rename = "excludeFromBom",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub exclude_from_bom: ::std::option::Option<bool>,
    ///Exclude-from-board override, from `(on_board yes|no)` (`on_board no` is true here). Sheets and symbols only.
    #[serde(
        rename = "excludeFromBoard",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub exclude_from_board: ::std::option::Option<bool>,
    ///Exclude-from-simulation override, from `(exclude_from_sim yes|no)`. Sheets and symbols only.
    #[serde(
        rename = "excludeFromSim",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub exclude_from_sim: ::std::option::Option<bool>,
    /**Exclude-from-position-files override. Symbols: from `(in_pos_files …)`
    (`in_pos_files no` is true here). Footprints: from
    `(exclude_from_pos_files yes|no)`. Never on sheets.*/
    #[serde(
        rename = "excludeFromPosFiles",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub exclude_from_pos_files: ::std::option::Option<bool>,
    /**Field overrides, `(field (name "<name>") (value "<value>"))`: keys are
    the field names as written, values the override text as written; an
    empty value is an override to empty. When a name repeats, the last in
    file order wins. Keys in code point order.*/
    pub fields: RecordString,
}
///Variant name as written.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Variant name as written.",
///  "type": "string",
///  "minLength": 1
///}
/// ```
/// </details>
#[derive(::serde::Serialize, Clone, Debug, Eq, Hash, Ord, PartialEq, PartialOrd)]
#[serde(transparent)]
pub struct OccurrencesVariantRecordName(::std::string::String);
impl ::std::ops::Deref for OccurrencesVariantRecordName {
    type Target = ::std::string::String;
    fn deref(&self) -> &::std::string::String {
        &self.0
    }
}
impl ::std::convert::From<OccurrencesVariantRecordName> for ::std::string::String {
    fn from(value: OccurrencesVariantRecordName) -> Self {
        value.0
    }
}
impl ::std::str::FromStr for OccurrencesVariantRecordName {
    type Err = self::error::ConversionError;
    fn from_str(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        if value.chars().count() < 1usize {
            return Err("shorter than 1 characters".into());
        }
        Ok(Self(value.to_string()))
    }
}
impl ::std::convert::TryFrom<&str> for OccurrencesVariantRecordName {
    type Error = self::error::ConversionError;
    fn try_from(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<&::std::string::String> for OccurrencesVariantRecordName {
    type Error = self::error::ConversionError;
    fn try_from(
        value: &::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<::std::string::String> for OccurrencesVariantRecordName {
    type Error = self::error::ConversionError;
    fn try_from(
        value: ::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl<'de> ::serde::Deserialize<'de> for OccurrencesVariantRecordName {
    fn deserialize<D>(deserializer: D) -> ::std::result::Result<Self, D::Error>
    where
        D: ::serde::Deserializer<'de>,
    {
        ::std::string::String::deserialize(deserializer)?
            .parse()
            .map_err(|e: self::error::ConversionError| {
                <D::Error as ::serde::de::Error>::custom(e.to_string())
            })
    }
}
///Where a variant declaration is written.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Where a variant declaration is written.",
///  "type": "string",
///  "enum": [
///    "project",
///    "pcb"
///  ]
///}
/// ```
/// </details>
#[derive(
    ::serde::Deserialize,
    ::serde::Serialize,
    Clone,
    Copy,
    Debug,
    Eq,
    Hash,
    Ord,
    PartialEq,
    PartialOrd,
)]
pub enum OccurrencesVariantSource {
    #[serde(rename = "project")]
    Project,
    #[serde(rename = "pcb")]
    Pcb,
}
impl ::std::fmt::Display for OccurrencesVariantSource {
    fn fmt(&self, f: &mut ::std::fmt::Formatter<'_>) -> ::std::fmt::Result {
        match *self {
            Self::Project => f.write_str("project"),
            Self::Pcb => f.write_str("pcb"),
        }
    }
}
impl ::std::str::FromStr for OccurrencesVariantSource {
    type Err = self::error::ConversionError;
    fn from_str(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        match value {
            "project" => Ok(Self::Project),
            "pcb" => Ok(Self::Pcb),
            _ => Err("invalid value".into()),
        }
    }
}
impl ::std::convert::TryFrom<&str> for OccurrencesVariantSource {
    type Error = self::error::ConversionError;
    fn try_from(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<&::std::string::String> for OccurrencesVariantSource {
    type Error = self::error::ConversionError;
    fn try_from(
        value: &::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<::std::string::String> for OccurrencesVariantSource {
    type Error = self::error::ConversionError;
    fn try_from(
        value: ::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
/**Pad or pin number as written in the file, always a string (`1`, `A1`,
`EP`). Empty for a pad KiCad leaves unnumbered, such as a mechanical
non-plated hole.*/
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Pad or pin number as written in the file, always a string (`1`, `A1`,\n`EP`). Empty for a pad KiCad leaves unnumbered, such as a mechanical\nnon-plated hole.",
///  "type": "string"
///}
/// ```
/// </details>
#[derive(
    ::serde::Deserialize, ::serde::Serialize, Clone, Debug, Eq, Hash, Ord, PartialEq, PartialOrd,
)]
#[serde(transparent)]
pub struct PadNumber(pub ::std::string::String);
impl ::std::ops::Deref for PadNumber {
    type Target = ::std::string::String;
    fn deref(&self) -> &::std::string::String {
        &self.0
    }
}
impl ::std::convert::From<PadNumber> for ::std::string::String {
    fn from(value: PadNumber) -> Self {
        value.0
    }
}
impl ::std::convert::From<::std::string::String> for PadNumber {
    fn from(value: ::std::string::String) -> Self {
        Self(value)
    }
}
impl ::std::str::FromStr for PadNumber {
    type Err = ::std::convert::Infallible;
    fn from_str(value: &str) -> ::std::result::Result<Self, Self::Err> {
        Ok(Self(value.to_string()))
    }
}
impl ::std::fmt::Display for PadNumber {
    fn fmt(&self, f: &mut ::std::fmt::Formatter<'_>) -> ::std::fmt::Result {
        self.0.fmt(f)
    }
}
///`RecordArrayString`
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "type": "object",
///  "additionalProperties": {
///    "type": "array",
///    "items": {
///      "type": "string"
///    }
///  }
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(transparent)]
pub struct RecordArrayString(
    pub ::std::collections::BTreeMap<::std::string::String, ::std::vec::Vec<::std::string::String>>,
);
impl ::std::ops::Deref for RecordArrayString {
    type Target =
        ::std::collections::BTreeMap<::std::string::String, ::std::vec::Vec<::std::string::String>>;
    fn deref(
        &self,
    ) -> &::std::collections::BTreeMap<::std::string::String, ::std::vec::Vec<::std::string::String>>
    {
        &self.0
    }
}
impl ::std::convert::From<RecordArrayString>
    for ::std::collections::BTreeMap<::std::string::String, ::std::vec::Vec<::std::string::String>>
{
    fn from(value: RecordArrayString) -> Self {
        value.0
    }
}
impl
    ::std::convert::From<
        ::std::collections::BTreeMap<::std::string::String, ::std::vec::Vec<::std::string::String>>,
    > for RecordArrayString
{
    fn from(
        value: ::std::collections::BTreeMap<
            ::std::string::String,
            ::std::vec::Vec<::std::string::String>,
        >,
    ) -> Self {
        Self(value)
    }
}
///`RecordInt32`
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "type": "object",
///  "additionalProperties": {
///    "type": "integer",
///    "maximum": 2147483647.0,
///    "minimum": -2147483648.0
///  }
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(transparent)]
pub struct RecordInt32(pub ::std::collections::BTreeMap<::std::string::String, i32>);
impl ::std::ops::Deref for RecordInt32 {
    type Target = ::std::collections::BTreeMap<::std::string::String, i32>;
    fn deref(&self) -> &::std::collections::BTreeMap<::std::string::String, i32> {
        &self.0
    }
}
impl ::std::convert::From<RecordInt32>
    for ::std::collections::BTreeMap<::std::string::String, i32>
{
    fn from(value: RecordInt32) -> Self {
        value.0
    }
}
impl ::std::convert::From<::std::collections::BTreeMap<::std::string::String, i32>>
    for RecordInt32
{
    fn from(value: ::std::collections::BTreeMap<::std::string::String, i32>) -> Self {
        Self(value)
    }
}
///`RecordString`
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "type": "object",
///  "additionalProperties": {
///    "type": "string"
///  }
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(transparent)]
pub struct RecordString(
    pub ::std::collections::BTreeMap<::std::string::String, ::std::string::String>,
);
impl ::std::ops::Deref for RecordString {
    type Target = ::std::collections::BTreeMap<::std::string::String, ::std::string::String>;
    fn deref(&self) -> &::std::collections::BTreeMap<::std::string::String, ::std::string::String> {
        &self.0
    }
}
impl ::std::convert::From<RecordString>
    for ::std::collections::BTreeMap<::std::string::String, ::std::string::String>
{
    fn from(value: RecordString) -> Self {
        value.0
    }
}
impl
    ::std::convert::From<::std::collections::BTreeMap<::std::string::String, ::std::string::String>>
    for RecordString
{
    fn from(
        value: ::std::collections::BTreeMap<::std::string::String, ::std::string::String>,
    ) -> Self {
        Self(value)
    }
}
///`RecordSystemBoardSource`
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "type": "object",
///  "additionalProperties": {
///    "$ref": "#/$defs/SystemBoardSource"
///  }
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(transparent)]
pub struct RecordSystemBoardSource(
    pub ::std::collections::BTreeMap<::std::string::String, SystemBoardSource>,
);
impl ::std::ops::Deref for RecordSystemBoardSource {
    type Target = ::std::collections::BTreeMap<::std::string::String, SystemBoardSource>;
    fn deref(&self) -> &::std::collections::BTreeMap<::std::string::String, SystemBoardSource> {
        &self.0
    }
}
impl ::std::convert::From<RecordSystemBoardSource>
    for ::std::collections::BTreeMap<::std::string::String, SystemBoardSource>
{
    fn from(value: RecordSystemBoardSource) -> Self {
        value.0
    }
}
impl ::std::convert::From<::std::collections::BTreeMap<::std::string::String, SystemBoardSource>>
    for RecordSystemBoardSource
{
    fn from(value: ::std::collections::BTreeMap<::std::string::String, SystemBoardSource>) -> Self {
        Self(value)
    }
}
///`RecordSystemDevice`
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "type": "object",
///  "additionalProperties": {
///    "$ref": "#/$defs/SystemDevice"
///  }
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(transparent)]
pub struct RecordSystemDevice(
    pub ::std::collections::BTreeMap<::std::string::String, SystemDevice>,
);
impl ::std::ops::Deref for RecordSystemDevice {
    type Target = ::std::collections::BTreeMap<::std::string::String, SystemDevice>;
    fn deref(&self) -> &::std::collections::BTreeMap<::std::string::String, SystemDevice> {
        &self.0
    }
}
impl ::std::convert::From<RecordSystemDevice>
    for ::std::collections::BTreeMap<::std::string::String, SystemDevice>
{
    fn from(value: RecordSystemDevice) -> Self {
        value.0
    }
}
impl ::std::convert::From<::std::collections::BTreeMap<::std::string::String, SystemDevice>>
    for RecordSystemDevice
{
    fn from(value: ::std::collections::BTreeMap<::std::string::String, SystemDevice>) -> Self {
        Self(value)
    }
}
///`RecordSystemFootprintDatum`
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "type": "object",
///  "additionalProperties": {
///    "$ref": "#/$defs/SystemFootprintDatum"
///  }
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(transparent)]
pub struct RecordSystemFootprintDatum(
    pub ::std::collections::BTreeMap<::std::string::String, SystemFootprintDatum>,
);
impl ::std::ops::Deref for RecordSystemFootprintDatum {
    type Target = ::std::collections::BTreeMap<::std::string::String, SystemFootprintDatum>;
    fn deref(&self) -> &::std::collections::BTreeMap<::std::string::String, SystemFootprintDatum> {
        &self.0
    }
}
impl ::std::convert::From<RecordSystemFootprintDatum>
    for ::std::collections::BTreeMap<::std::string::String, SystemFootprintDatum>
{
    fn from(value: RecordSystemFootprintDatum) -> Self {
        value.0
    }
}
impl ::std::convert::From<::std::collections::BTreeMap<::std::string::String, SystemFootprintDatum>>
    for RecordSystemFootprintDatum
{
    fn from(
        value: ::std::collections::BTreeMap<::std::string::String, SystemFootprintDatum>,
    ) -> Self {
        Self(value)
    }
}
///`RecordSystemFrozenView`
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "type": "object",
///  "additionalProperties": {
///    "$ref": "#/$defs/SystemFrozenView"
///  }
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(transparent)]
pub struct RecordSystemFrozenView(
    pub ::std::collections::BTreeMap<::std::string::String, SystemFrozenView>,
);
impl ::std::ops::Deref for RecordSystemFrozenView {
    type Target = ::std::collections::BTreeMap<::std::string::String, SystemFrozenView>;
    fn deref(&self) -> &::std::collections::BTreeMap<::std::string::String, SystemFrozenView> {
        &self.0
    }
}
impl ::std::convert::From<RecordSystemFrozenView>
    for ::std::collections::BTreeMap<::std::string::String, SystemFrozenView>
{
    fn from(value: RecordSystemFrozenView) -> Self {
        value.0
    }
}
impl ::std::convert::From<::std::collections::BTreeMap<::std::string::String, SystemFrozenView>>
    for RecordSystemFrozenView
{
    fn from(value: ::std::collections::BTreeMap<::std::string::String, SystemFrozenView>) -> Self {
        Self(value)
    }
}
///`RecordSystemPair`
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "type": "object",
///  "additionalProperties": {
///    "$ref": "#/$defs/SystemPair"
///  }
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(transparent)]
pub struct RecordSystemPair(pub ::std::collections::BTreeMap<::std::string::String, SystemPair>);
impl ::std::ops::Deref for RecordSystemPair {
    type Target = ::std::collections::BTreeMap<::std::string::String, SystemPair>;
    fn deref(&self) -> &::std::collections::BTreeMap<::std::string::String, SystemPair> {
        &self.0
    }
}
impl ::std::convert::From<RecordSystemPair>
    for ::std::collections::BTreeMap<::std::string::String, SystemPair>
{
    fn from(value: RecordSystemPair) -> Self {
        value.0
    }
}
impl ::std::convert::From<::std::collections::BTreeMap<::std::string::String, SystemPair>>
    for RecordSystemPair
{
    fn from(value: ::std::collections::BTreeMap<::std::string::String, SystemPair>) -> Self {
        Self(value)
    }
}
///`RecordSystemPart`
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "type": "object",
///  "additionalProperties": {
///    "$ref": "#/$defs/SystemPart"
///  }
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(transparent)]
pub struct RecordSystemPart(pub ::std::collections::BTreeMap<::std::string::String, SystemPart>);
impl ::std::ops::Deref for RecordSystemPart {
    type Target = ::std::collections::BTreeMap<::std::string::String, SystemPart>;
    fn deref(&self) -> &::std::collections::BTreeMap<::std::string::String, SystemPart> {
        &self.0
    }
}
impl ::std::convert::From<RecordSystemPart>
    for ::std::collections::BTreeMap<::std::string::String, SystemPart>
{
    fn from(value: RecordSystemPart) -> Self {
        value.0
    }
}
impl ::std::convert::From<::std::collections::BTreeMap<::std::string::String, SystemPart>>
    for RecordSystemPart
{
    fn from(value: ::std::collections::BTreeMap<::std::string::String, SystemPart>) -> Self {
        Self(value)
    }
}
///`RecordSystemRelease`
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "type": "object",
///  "additionalProperties": {
///    "$ref": "#/$defs/SystemRelease"
///  }
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(transparent)]
pub struct RecordSystemRelease(
    pub ::std::collections::BTreeMap<::std::string::String, SystemRelease>,
);
impl ::std::ops::Deref for RecordSystemRelease {
    type Target = ::std::collections::BTreeMap<::std::string::String, SystemRelease>;
    fn deref(&self) -> &::std::collections::BTreeMap<::std::string::String, SystemRelease> {
        &self.0
    }
}
impl ::std::convert::From<RecordSystemRelease>
    for ::std::collections::BTreeMap<::std::string::String, SystemRelease>
{
    fn from(value: RecordSystemRelease) -> Self {
        value.0
    }
}
impl ::std::convert::From<::std::collections::BTreeMap<::std::string::String, SystemRelease>>
    for RecordSystemRelease
{
    fn from(value: ::std::collections::BTreeMap<::std::string::String, SystemRelease>) -> Self {
        Self(value)
    }
}
/**Reference designator as KiCad resolves it for one symbol instance or
footprint, for example `R1`, `U3`, `#PWR01` or `R?`. Always a string. A
contract states whether it includes virtual (`#`) and unannotated (`?`)
references.*/
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Reference designator as KiCad resolves it for one symbol instance or\nfootprint, for example `R1`, `U3`, `#PWR01` or `R?`. Always a string. A\ncontract states whether it includes virtual (`#`) and unannotated (`?`)\nreferences.",
///  "type": "string",
///  "minLength": 1
///}
/// ```
/// </details>
#[derive(::serde::Serialize, Clone, Debug, Eq, Hash, Ord, PartialEq, PartialOrd)]
#[serde(transparent)]
pub struct Refdes(::std::string::String);
impl ::std::ops::Deref for Refdes {
    type Target = ::std::string::String;
    fn deref(&self) -> &::std::string::String {
        &self.0
    }
}
impl ::std::convert::From<Refdes> for ::std::string::String {
    fn from(value: Refdes) -> Self {
        value.0
    }
}
impl ::std::str::FromStr for Refdes {
    type Err = self::error::ConversionError;
    fn from_str(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        if value.chars().count() < 1usize {
            return Err("shorter than 1 characters".into());
        }
        Ok(Self(value.to_string()))
    }
}
impl ::std::convert::TryFrom<&str> for Refdes {
    type Error = self::error::ConversionError;
    fn try_from(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<&::std::string::String> for Refdes {
    type Error = self::error::ConversionError;
    fn try_from(
        value: &::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<::std::string::String> for Refdes {
    type Error = self::error::ConversionError;
    fn try_from(
        value: ::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl<'de> ::serde::Deserialize<'de> for Refdes {
    fn deserialize<D>(deserializer: D) -> ::std::result::Result<Self, D::Error>
    where
        D: ::serde::Deserializer<'de>,
    {
        ::std::string::String::deserialize(deserializer)?
            .parse()
            .map_err(|e: self::error::ConversionError| {
                <D::Error as ::serde::de::Error>::custom(e.to_string())
            })
    }
}
/**Repository-relative POSIX path, exactly as `git ls-tree` names the entry:
`/`-separated, case preserved, no leading `/`, no empty, `.` or `..`
segment, no backslash and no `:`. The same character rule as ArchivePath.
It is the only path type in bundle documents: a file has one spelling
whichever project in the repository refers to it, and a file outside the
project directory needs no `..`.*/
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Repository-relative POSIX path, exactly as `git ls-tree` names the entry:\n`/`-separated, case preserved, no leading `/`, no empty, `.` or `..`\nsegment, no backslash and no `:`. The same character rule as ArchivePath.\nIt is the only path type in bundle documents: a file has one spelling\nwhichever project in the repository refers to it, and a file outside the\nproject directory needs no `..`.",
///  "type": "string"
///}
/// ```
/// </details>
#[derive(
    ::serde::Deserialize, ::serde::Serialize, Clone, Debug, Eq, Hash, Ord, PartialEq, PartialOrd,
)]
#[serde(transparent)]
pub struct RepoPath(pub ::std::string::String);
impl ::std::ops::Deref for RepoPath {
    type Target = ::std::string::String;
    fn deref(&self) -> &::std::string::String {
        &self.0
    }
}
impl ::std::convert::From<RepoPath> for ::std::string::String {
    fn from(value: RepoPath) -> Self {
        value.0
    }
}
impl ::std::convert::From<::std::string::String> for RepoPath {
    fn from(value: ::std::string::String) -> Self {
        Self(value)
    }
}
impl ::std::str::FromStr for RepoPath {
    type Err = ::std::convert::Infallible;
    fn from_str(value: &str) -> ::std::result::Result<Self, Self::Err> {
        Ok(Self(value.to_string()))
    }
}
impl ::std::fmt::Display for RepoPath {
    fn fmt(&self, f: &mut ::std::fmt::Formatter<'_>) -> ::std::fmt::Result {
        self.0.fmt(f)
    }
}
///Apply an op batch, all or nothing (PHASE1-DESIGN §4.3).
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Apply an op batch, all or nothing (PHASE1-DESIGN §4.3).",
///  "type": "object",
///  "required": [
///    "actor",
///    "document",
///    "kind",
///    "now",
///    "ops"
///  ],
///  "properties": {
///    "actor": {
///      "description": "Who applies it, recorded on accepted findings.",
///      "type": "string"
///    },
///    "document": {
///      "description": "The stored `prism.system.v4` document as JSON text.",
///      "type": "string"
///    },
///    "kind": {
///      "description": "The operation.",
///      "type": "string",
///      "const": "apply"
///    },
///    "nesting": {
///      "description": "Where the system sits among releases; present, a package that would contain the system itself is refused (`cycle`).",
///      "$ref": "#/$defs/SystemNesting"
///    },
///    "now": {
///      "description": "When, recorded on accepted findings.",
///      "type": "string"
///    },
///    "ops": {
///      "description": "The op batch as a JSON array text; the engine checks each op and refuses the first bad one by index.",
///      "type": "string"
///    },
///    "sources": {
///      "description": "The document's sources; present, a B2B connection to a connector whose mount is `cable` is refused (`cable-connector`, D32).",
///      "$ref": "#/$defs/SystemSources"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemApplyOperation {
    ///The operation.
    pub kind: ::std::string::String,
    ///The stored `prism.system.v4` document as JSON text.
    pub document: ::std::string::String,
    ///The op batch as a JSON array text; the engine checks each op and refuses the first bad one by index.
    pub ops: ::std::string::String,
    ///Who applies it, recorded on accepted findings.
    pub actor: ::std::string::String,
    ///When, recorded on accepted findings.
    pub now: ::std::string::String,
    ///Where the system sits among releases; present, a package that would contain the system itself is refused (`cycle`).
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub nesting: ::std::option::Option<SystemNesting>,
    ///The document's sources; present, a B2B connection to a connector whose mount is `cable` is refused (`cable-connector`, D32).
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub sources: ::std::option::Option<SystemSources>,
}
///A board at one commit.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A board at one commit.",
///  "type": "object",
///  "required": [
///    "status"
///  ],
///  "properties": {
///    "detail": {
///      "description": "Why it failed; absent otherwise.",
///      "type": "string"
///    },
///    "occurrences": {
///      "description": "Its occurrences projection; present when ready.",
///      "$ref": "#/$defs/OccurrencesA0"
///    },
///    "status": {
///      "description": "How far it could be read.",
///      "$ref": "#/$defs/SystemSourceStatus"
///    },
///    "systemInterface": {
///      "description": "Its system-interface projection; present when ready.",
///      "$ref": "#/$defs/SystemInterfaceV1"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemBoardSource {
    ///How far it could be read.
    pub status: SystemSourceStatus,
    ///Why it failed; absent otherwise.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub detail: ::std::option::Option<::std::string::String>,
    ///Its system-interface projection; present when ready.
    #[serde(
        rename = "systemInterface",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub system_interface: ::std::option::Option<SystemInterfaceV1>,
    ///Its occurrences projection; present when ready.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub occurrences: ::std::option::Option<OccurrencesA0>,
}
///The catalog facts a request needs.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "The catalog facts a request needs.",
///  "type": "object",
///  "required": [
///    "devices",
///    "pairs",
///    "parts"
///  ],
///  "properties": {
///    "contacts": {
///      "description": "Contact MPNs per contact family, sorted by MPN; the keys are lowercased families. Absent when no end needs contacts.",
///      "$ref": "#/$defs/RecordArrayString"
///    },
///    "devices": {
///      "description": "Device revisions; the keys are `componentId|revisionId`.",
///      "$ref": "#/$defs/RecordSystemDevice"
///    },
///    "pairs": {
///      "description": "Pair data seen from part `a`; the keys are `a|b` component ids.",
///      "$ref": "#/$defs/RecordSystemPair"
///    },
///    "parts": {
///      "description": "Parts; the keys are lowercased MPNs.",
///      "$ref": "#/$defs/RecordSystemPart"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemCatalog {
    ///Parts; the keys are lowercased MPNs.
    pub parts: RecordSystemPart,
    ///Device revisions; the keys are `componentId|revisionId`.
    pub devices: RecordSystemDevice,
    ///Pair data seen from part `a`; the keys are `a|b` component ids.
    pub pairs: RecordSystemPair,
    ///Contact MPNs per contact family, sorted by MPN; the keys are lowercased families. Absent when no end needs contacts.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub contacts: ::std::option::Option<RecordArrayString>,
}
///Review the available changes.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Review the available changes.",
///  "type": "object",
///  "required": [
///    "document",
///    "kind",
///    "sources"
///  ],
///  "properties": {
///    "document": {
///      "description": "The `prism.system.v4` document as JSON text.",
///      "type": "string"
///    },
///    "kind": {
///      "description": "The operation.",
///      "type": "string",
///      "const": "changes"
///    },
///    "occurrence": {
///      "description": "Only this occurrence's change; absent for all.",
///      "type": "string"
///    },
///    "sources": {
///      "description": "The pinned sources and the offered ones.",
///      "$ref": "#/$defs/SystemSources"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemChangesOperation {
    ///The operation.
    pub kind: ::std::string::String,
    ///The `prism.system.v4` document as JSON text.
    pub document: ::std::string::String,
    ///The pinned sources and the offered ones.
    pub sources: SystemSources,
    ///Only this occurrence's change; absent for all.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub occurrence: ::std::option::Option<::std::string::String>,
}
///A connector datum (D15): origin, mating normal and key direction, mm.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A connector datum (D15): origin, mating normal and key direction, mm.",
///  "type": "object",
///  "required": [
///    "key",
///    "normal",
///    "origin"
///  ],
///  "properties": {
///    "key": {
///      "description": "The unit key direction, ordered `[x, y, z]`.",
///      "type": "array",
///      "items": {
///        "type": "number"
///      },
///      "maxItems": 3,
///      "minItems": 3
///    },
///    "normal": {
///      "description": "The unit mating normal, ordered `[x, y, z]`.",
///      "type": "array",
///      "items": {
///        "type": "number"
///      },
///      "maxItems": 3,
///      "minItems": 3
///    },
///    "origin": {
///      "description": "The origin, ordered `[x, y, z]`.",
///      "type": "array",
///      "items": {
///        "type": "number"
///      },
///      "maxItems": 3,
///      "minItems": 3
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemDatum {
    ///The origin, ordered `[x, y, z]`.
    pub origin: [f64; 3usize],
    ///The unit mating normal, ordered `[x, y, z]`.
    pub normal: [f64; 3usize],
    ///The unit key direction, ordered `[x, y, z]`.
    pub key: [f64; 3usize],
}
///A device revision as the catalog holds it.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A device revision as the catalog holds it.",
///  "type": "object",
///  "required": [
///    "connectors",
///    "errors",
///    "found",
///    "isDevice"
///  ],
///  "properties": {
///    "connectors": {
///      "description": "Its connectors, in the interface's order; empty when it is not a device.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemDeviceConnector"
///      }
///    },
///    "errors": {
///      "description": "Its release-blocking errors, in the catalog's order.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemDeviceError"
///      }
///    },
///    "found": {
///      "description": "Whether the revision is on the component the system names.",
///      "type": "boolean"
///    },
///    "isDevice": {
///      "description": "Whether the part is a system device.",
///      "type": "boolean"
///    },
///    "latestReleased": {
///      "description": "The component's released revision; absent when none is released.",
///      "type": "string"
///    },
///    "modelBoxMm": {
///      "description": "Its first converted 3D model's box, placed by the footprint's model entry, in the footprint library frame (KiCad: Y down), mm; absent without a converted model. Suggested harness routes keep clear of it.",
///      "$ref": "#/$defs/SystemModelBox"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemDevice {
    ///Whether the revision is on the component the system names.
    pub found: bool,
    ///Whether the part is a system device.
    #[serde(rename = "isDevice")]
    pub is_device: bool,
    ///Its connectors, in the interface's order; empty when it is not a device.
    pub connectors: ::std::vec::Vec<SystemDeviceConnector>,
    ///Its release-blocking errors, in the catalog's order.
    pub errors: ::std::vec::Vec<SystemDeviceError>,
    ///The component's released revision; absent when none is released.
    #[serde(
        rename = "latestReleased",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub latest_released: ::std::option::Option<::std::string::String>,
    ///Its first converted 3D model's box, placed by the footprint's model entry, in the footprint library frame (KiCad: Y down), mm; absent without a converted model. Suggested harness routes keep clear of it.
    #[serde(
        rename = "modelBoxMm",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub model_box_mm: ::std::option::Option<SystemModelBox>,
}
///One device connector, from its stored interface (P1-03).
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "One device connector, from its stored interface (P1-03).",
///  "type": "object",
///  "required": [
///    "name",
///    "pads",
///    "pins"
///  ],
///  "properties": {
///    "datum": {
///      "description": "Its datum in the device frame; absent when it has none.",
///      "$ref": "#/$defs/SystemDatum"
///    },
///    "matingParts": {
///      "description": "MPNs of the parts it mates with (`Prism.<conn>.MatingPart`), in the field's order; absent when it names none.",
///      "type": "array",
///      "items": {
///        "type": "string"
///      }
///    },
///    "name": {
///      "description": "The connector name.",
///      "type": "string"
///    },
///    "pads": {
///      "description": "Its pads, in the interface's order.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemPad"
///      }
///    },
///    "part": {
///      "description": "The connector's catalog MPN; absent when it names none.",
///      "type": "string"
///    },
///    "pins": {
///      "description": "Its pins, in the interface's order.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemDevicePin"
///      }
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemDeviceConnector {
    ///The connector name.
    pub name: ::std::string::String,
    ///The connector's catalog MPN; absent when it names none.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub part: ::std::option::Option<::std::string::String>,
    ///MPNs of the parts it mates with (`Prism.<conn>.MatingPart`), in the field's order; absent when it names none.
    #[serde(
        rename = "matingParts",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub mating_parts: ::std::option::Option<::std::vec::Vec<::std::string::String>>,
    ///Its datum in the device frame; absent when it has none.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub datum: ::std::option::Option<SystemDatum>,
    ///Its pins, in the interface's order.
    pub pins: ::std::vec::Vec<SystemDevicePin>,
    ///Its pads, in the interface's order.
    pub pads: ::std::vec::Vec<SystemPad>,
}
///A release-blocking device error.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A release-blocking device error.",
///  "type": "object",
///  "required": [
///    "code",
///    "message"
///  ],
///  "properties": {
///    "code": {
///      "description": "The error code.",
///      "type": "string"
///    },
///    "message": {
///      "description": "What is wrong.",
///      "type": "string"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemDeviceError {
    ///The error code.
    pub code: ::std::string::String,
    ///What is wrong.
    pub message: ::std::string::String,
}
///One device connector pin.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "One device connector pin.",
///  "type": "object",
///  "required": [
///    "pin"
///  ],
///  "properties": {
///    "name": {
///      "description": "The pin name; absent when it has none.",
///      "type": "string"
///    },
///    "pin": {
///      "description": "The pin number.",
///      "type": "string"
///    },
///    "type": {
///      "description": "The electrical type; absent when it has none.",
///      "type": "string"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemDevicePin {
    ///The pin number.
    pub pin: ::std::string::String,
    ///The pin name; absent when it has none.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub name: ::std::option::Option<::std::string::String>,
    ///The electrical type; absent when it has none.
    #[serde(
        rename = "type",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub type_: ::std::option::Option<::std::string::String>,
}
///One end of a connection, sub-port or export.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "One end of a connection, sub-port or export.",
///  "type": "object",
///  "required": [
///    "conn",
///    "occ"
///  ],
///  "properties": {
///    "conn": {
///      "description": "The connector name: a board reference, a device connector or a package port.",
///      "type": "string"
///    },
///    "occ": {
///      "description": "The occurrence id.",
///      "type": "string"
///    },
///    "subport": {
///      "description": "One sub-port of the connector; absent for the whole connector.",
///      "type": "string"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemEnd {
    ///The occurrence id.
    pub occ: ::std::string::String,
    ///The connector name: a board reference, a device connector or a package port.
    pub conn: ::std::string::String,
    ///One sub-port of the connector; absent for the whole connector.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub subport: ::std::option::Option<::std::string::String>,
}
///The input of `prism-kicad system --request`.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "$id": "urn:prism:schema:prism.system_engine.request:a0",
///  "title": "SystemEngineRequestA0",
///  "description": "The input of `prism-kicad system --request`.",
///  "type": "object",
///  "required": [
///    "operation",
///    "schema"
///  ],
///  "properties": {
///    "operation": {
///      "description": "What to do.",
///      "$ref": "#/$defs/SystemOperation"
///    },
///    "schema": {
///      "description": "Schema id.",
///      "type": "string",
///      "const": "prism.system_engine.request.a0"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemEngineRequestA0 {
    ///Schema id.
    pub schema: ::std::string::String,
    ///What to do.
    pub operation: SystemOperation,
}
///An export with the pins it exposes.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "An export with the pins it exposes.",
///  "type": "object",
///  "required": [
///    "connector",
///    "end",
///    "id",
///    "name",
///    "path",
///    "pins"
///  ],
///  "properties": {
///    "connector": {
///      "description": "What a release freezes; null when the end is missing or not ready.",
///      "oneOf": [
///        {
///          "$ref": "#/$defs/SystemExported"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "end": {
///      "description": "What it exports.",
///      "$ref": "#/$defs/SystemEnd"
///    },
///    "id": {
///      "description": "Its id.",
///      "type": "string"
///    },
///    "name": {
///      "description": "Its name.",
///      "type": "string"
///    },
///    "path": {
///      "description": "The occurrence names it comes from, in nesting order, outermost first: its end's occurrence, then that connector's own path when the end is a nested package's port (F20).",
///      "type": "array",
///      "items": {
///        "type": "string"
///      }
///    },
///    "pins": {
///      "description": "The pins it exposes: the sub-port's in its order, else the connector's.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemPin"
///      }
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemExport {
    ///Its id.
    pub id: ::std::string::String,
    ///Its name.
    pub name: ::std::string::String,
    ///What it exports.
    pub end: SystemEnd,
    ///The pins it exposes: the sub-port's in its order, else the connector's.
    pub pins: ::std::vec::Vec<SystemPin>,
    ///What a release freezes; null when the end is missing or not ready.
    pub connector: ::std::option::Option<SystemExported>,
    ///The occurrence names it comes from, in nesting order, outermost first: its end's occurrence, then that connector's own path when the end is a nested package's port (F20).
    pub path: ::std::vec::Vec<::std::string::String>,
}
///What a release freezes for a package port.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "What a release freezes for a package port.",
///  "type": "object",
///  "required": [
///    "datum",
///    "mount",
///    "mpn",
///    "pads"
///  ],
///  "properties": {
///    "bodyDatum": {
///      "description": "The connector frame in this system's root body frame (P3-02b, D53): `origin`,\n`normal` (the frame's z) and `key` (its x), right-handed (Y up), so a nesting\nsystem places the package by it as it is, without the library mirror `datum`\nneeds. Absent when the connector has no datum, when nothing places its\noccurrence, and in releases made before P3-02b; a mate on such a port places\nnothing (`place.datum-missing`).",
///      "$ref": "#/$defs/SystemDatum"
///    },
///    "datum": {
///      "description": "Its datum in the inner connector's own library frame (KiCad's, Y down); null when none is known.",
///      "oneOf": [
///        {
///          "$ref": "#/$defs/SystemDatum"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "mount": {
///      "description": "Its mount; null when unknown.",
///      "oneOf": [
///        {
///          "type": "string"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "mpn": {
///      "description": "The connector's MPN; null when it has none.",
///      "oneOf": [
///        {
///          "type": "string"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "pads": {
///      "description": "The exported pins' pads, in the connector's order.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemPad"
///      }
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemExported {
    ///The connector's MPN; null when it has none.
    pub mpn: ::std::option::Option<::std::string::String>,
    ///Its mount; null when unknown.
    pub mount: ::std::option::Option<::std::string::String>,
    ///Its datum in the inner connector's own library frame (KiCad's, Y down); null when none is known.
    pub datum: ::std::option::Option<SystemDatum>,
    ///The exported pins' pads, in the connector's order.
    pub pads: ::std::vec::Vec<SystemPad>,
    /**The connector frame in this system's root body frame (P3-02b, D53): `origin`,
    `normal` (the frame's z) and `key` (its x), right-handed (Y up), so a nesting
    system places the package by it as it is, without the library mirror `datum`
    needs. Absent when the connector has no datum, when nothing places its
    occurrence, and in releases made before P3-02b; a mate on such a port places
    nothing (`place.datum-missing`).*/
    #[serde(
        rename = "bodyDatum",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub body_datum: ::std::option::Option<SystemDatum>,
}
///A part's datum for one footprint (D61).
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A part's datum for one footprint (D61).",
///  "type": "object",
///  "properties": {
///    "datum": {
///      "description": "The datum; absent when it cannot be read.",
///      "$ref": "#/$defs/SystemDatum"
///    },
///    "datumError": {
///      "description": "Why the datum cannot be read; absent when it can.",
///      "type": "string"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemFootprintDatum {
    ///The datum; absent when it cannot be read.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub datum: ::std::option::Option<SystemDatum>,
    ///Why the datum cannot be read; absent when it can.
    #[serde(
        rename = "datumError",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub datum_error: ::std::option::Option<::std::string::String>,
}
impl ::std::default::Default for SystemFootprintDatum {
    fn default() -> Self {
        Self {
            datum: Default::default(),
            datum_error: Default::default(),
        }
    }
}
///A connection of a stored view.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A connection of a stored view.",
///  "type": "object",
///  "required": [
///    "a",
///    "b",
///    "id",
///    "pins"
///  ],
///  "properties": {
///    "a": {
///      "description": "End A.",
///      "$ref": "#/$defs/SystemEnd"
///    },
///    "b": {
///      "description": "End B.",
///      "$ref": "#/$defs/SystemEnd"
///    },
///    "id": {
///      "description": "The connection id.",
///      "type": "string"
///    },
///    "pins": {
///      "description": "The mapped pin rows, in mapping order.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemFrozenPinRow"
///      }
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemFrozenConnection {
    ///The connection id.
    pub id: ::std::string::String,
    ///End A.
    pub a: SystemEnd,
    ///End B.
    pub b: SystemEnd,
    ///The mapped pin rows, in mapping order.
    pub pins: ::std::vec::Vec<SystemFrozenPinRow>,
}
///A connector of a stored view.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A connector of a stored view.",
///  "type": "object",
///  "required": [
///    "name",
///    "pins"
///  ],
///  "properties": {
///    "name": {
///      "description": "The connector name.",
///      "type": "string"
///    },
///    "pins": {
///      "description": "Its pins, in connector order.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemPin"
///      }
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemFrozenConnector {
    ///The connector name.
    pub name: ::std::string::String,
    ///Its pins, in connector order.
    pub pins: ::std::vec::Vec<SystemPin>,
}
///An export of a stored view.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "An export of a stored view.",
///  "type": "object",
///  "required": [
///    "end",
///    "name"
///  ],
///  "properties": {
///    "end": {
///      "description": "What it exports.",
///      "$ref": "#/$defs/SystemEnd"
///    },
///    "name": {
///      "description": "The port's name.",
///      "type": "string"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemFrozenExport {
    ///The port's name.
    pub name: ::std::string::String,
    ///What it exports.
    pub end: SystemEnd,
}
///A harness of a stored view.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A harness of a stored view.",
///  "type": "object",
///  "required": [
///    "designators",
///    "id",
///    "name",
///    "nodes",
///    "wires"
///  ],
///  "properties": {
///    "designators": {
///      "description": "Each item's designator; the keys are item ids.",
///      "$ref": "#/$defs/RecordString"
///    },
///    "id": {
///      "description": "The harness id.",
///      "type": "string"
///    },
///    "name": {
///      "description": "Its name.",
///      "type": "string"
///    },
///    "nodes": {
///      "description": "Its nodes, in harness order.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemFrozenNode"
///      }
///    },
///    "wires": {
///      "description": "Its wires, in harness order.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemFrozenWire"
///      }
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemFrozenHarness {
    ///The harness id.
    pub id: ::std::string::String,
    ///Its name.
    pub name: ::std::string::String,
    ///Each item's designator; the keys are item ids.
    pub designators: RecordString,
    ///Its nodes, in harness order.
    pub nodes: ::std::vec::Vec<SystemFrozenNode>,
    ///Its wires, in harness order.
    pub wires: ::std::vec::Vec<SystemFrozenWire>,
}
///A harness node of a stored view.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A harness node of a stored view.",
///  "type": "object",
///  "required": [
///    "id",
///    "kind"
///  ],
///  "properties": {
///    "id": {
///      "description": "The node id.",
///      "type": "string"
///    },
///    "kind": {
///      "description": "`breakout` or `splice`.",
///      "type": "string"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemFrozenNode {
    ///The node id.
    pub id: ::std::string::String,
    ///`breakout` or `splice`.
    pub kind: ::std::string::String,
}
///An occurrence of a stored view.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "An occurrence of a stored view.",
///  "type": "object",
///  "required": [
///    "connectors",
///    "id",
///    "kind",
///    "name",
///    "source"
///  ],
///  "properties": {
///    "connectors": {
///      "description": "Its connectors, in view order.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemFrozenConnector"
///      }
///    },
///    "id": {
///      "description": "The occurrence id.",
///      "type": "string"
///    },
///    "kind": {
///      "description": "What it is.",
///      "$ref": "#/$defs/SystemOccurrenceKind"
///    },
///    "name": {
///      "description": "Its name.",
///      "type": "string"
///    },
///    "source": {
///      "description": "Its pinned source.",
///      "$ref": "#/$defs/SystemSource"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemFrozenOccurrence {
    ///The occurrence id.
    pub id: ::std::string::String,
    ///Its name.
    pub name: ::std::string::String,
    ///What it is.
    pub kind: SystemOccurrenceKind,
    ///Its pinned source.
    pub source: SystemSource,
    ///Its connectors, in view order.
    pub connectors: ::std::vec::Vec<SystemFrozenConnector>,
}
///A mapped pin pair.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A mapped pin pair.",
///  "type": "object",
///  "required": [
///    "a",
///    "b"
///  ],
///  "properties": {
///    "a": {
///      "description": "A's pin.",
///      "$ref": "#/$defs/SystemPin"
///    },
///    "b": {
///      "description": "B's pin.",
///      "$ref": "#/$defs/SystemPin"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemFrozenPinRow {
    ///A's pin.
    pub a: SystemPin,
    ///B's pin.
    pub b: SystemPin,
}
///What a trace reads of a release's stored view.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "What a trace reads of a release's stored view.",
///  "type": "object",
///  "required": [
///    "connections",
///    "exports",
///    "harnesses",
///    "occurrences"
///  ],
///  "properties": {
///    "connections": {
///      "description": "Its connections, in view order.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemFrozenConnection"
///      }
///    },
///    "exports": {
///      "description": "Its exports, in view order.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemFrozenExport"
///      }
///    },
///    "harnesses": {
///      "description": "Its harnesses, in view order.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemFrozenHarness"
///      }
///    },
///    "occurrences": {
///      "description": "Its occurrences, in view order.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemFrozenOccurrence"
///      }
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemFrozenView {
    ///Its occurrences, in view order.
    pub occurrences: ::std::vec::Vec<SystemFrozenOccurrence>,
    ///Its connections, in view order.
    pub connections: ::std::vec::Vec<SystemFrozenConnection>,
    ///Its harnesses, in view order.
    pub harnesses: ::std::vec::Vec<SystemFrozenHarness>,
    ///Its exports, in view order.
    pub exports: ::std::vec::Vec<SystemFrozenExport>,
}
///A wire of a stored view.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A wire of a stored view.",
///  "type": "object",
///  "required": [
///    "a",
///    "b",
///    "id"
///  ],
///  "properties": {
///    "a": {
///      "description": "End A.",
///      "$ref": "#/$defs/SystemFrozenWireEnd"
///    },
///    "b": {
///      "description": "End B.",
///      "$ref": "#/$defs/SystemFrozenWireEnd"
///    },
///    "id": {
///      "description": "The wire id.",
///      "type": "string"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemFrozenWire {
    ///The wire id.
    pub id: ::std::string::String,
    ///End A.
    pub a: SystemFrozenWireEnd,
    ///End B.
    pub b: SystemFrozenWireEnd,
}
///A wire end of a stored view.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A wire end of a stored view.",
///  "type": "object",
///  "required": [
///    "conn",
///    "end",
///    "occ",
///    "pin",
///    "termination"
///  ],
///  "properties": {
///    "conn": {
///      "description": "The bound connector; empty when unbound or a node.",
///      "type": "string"
///    },
///    "end": {
///      "description": "The harness end or node id.",
///      "type": "string"
///    },
///    "occ": {
///      "description": "The bound occurrence; empty when unbound or a node.",
///      "type": "string"
///    },
///    "pin": {
///      "description": "The pin its cavity mates with; null when there is none.",
///      "oneOf": [
///        {
///          "$ref": "#/$defs/SystemPin"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "termination": {
///      "description": "Backshell or open; null when it takes a cavity.",
///      "oneOf": [
///        {
///          "$ref": "#/$defs/SystemHarnessTermination"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemFrozenWireEnd {
    ///The harness end or node id.
    pub end: ::std::string::String,
    ///The bound occurrence; empty when unbound or a node.
    pub occ: ::std::string::String,
    ///The bound connector; empty when unbound or a node.
    pub conn: ::std::string::String,
    ///Backshell or open; null when it takes a cavity.
    pub termination: ::std::option::Option<SystemHarnessTermination>,
    ///The pin its cavity mates with; null when there is none.
    pub pin: ::std::option::Option<SystemPin>,
}
///A wire end that takes no cavity.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A wire end that takes no cavity.",
///  "type": "string",
///  "enum": [
///    "backshell",
///    "open"
///  ]
///}
/// ```
/// </details>
#[derive(
    ::serde::Deserialize,
    ::serde::Serialize,
    Clone,
    Copy,
    Debug,
    Eq,
    Hash,
    Ord,
    PartialEq,
    PartialOrd,
)]
pub enum SystemHarnessTermination {
    #[serde(rename = "backshell")]
    Backshell,
    #[serde(rename = "open")]
    Open,
}
impl ::std::fmt::Display for SystemHarnessTermination {
    fn fmt(&self, f: &mut ::std::fmt::Formatter<'_>) -> ::std::fmt::Result {
        match *self {
            Self::Backshell => f.write_str("backshell"),
            Self::Open => f.write_str("open"),
        }
    }
}
impl ::std::str::FromStr for SystemHarnessTermination {
    type Err = self::error::ConversionError;
    fn from_str(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        match value {
            "backshell" => Ok(Self::Backshell),
            "open" => Ok(Self::Open),
            _ => Err("invalid value".into()),
        }
    }
}
impl ::std::convert::TryFrom<&str> for SystemHarnessTermination {
    type Error = self::error::ConversionError;
    fn try_from(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<&::std::string::String> for SystemHarnessTermination {
    type Error = self::error::ConversionError;
    fn try_from(
        value: &::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<::std::string::String> for SystemHarnessTermination {
    type Error = self::error::ConversionError;
    fn try_from(
        value: ::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
/**Bounds of the board outline (extractor v8, `interface_extractor.py:304-321`;
`CONTRACTS_P2.md` §14.6): line centres, not stroke edges; arcs by their
true extent (ends plus every axis extreme they sweep), circles by centre
plus or minus radius, polygons and Bézier curves by their points.*/
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Bounds of the board outline (extractor v8, `interface_extractor.py:304-321`;\n`CONTRACTS_P2.md` §14.6): line centres, not stroke edges; arcs by their\ntrue extent (ends plus every axis extreme they sweep), circles by centre\nplus or minus radius, polygons and Bézier curves by their points.",
///  "type": "object",
///  "required": [
///    "maxMm",
///    "minMm",
///    "source"
///  ],
///  "properties": {
///    "maxMm": {
///      "description": "Largest x and largest y, `[x, y]` in that order, in millimetres, board frame (+y up), rounded to 1e-4 mm.",
///      "$ref": "#/$defs/SystemInterfaceMmPair"
///    },
///    "minMm": {
///      "description": "Smallest x and smallest y, `[x, y]` in that order, in millimetres, board frame (+y up), rounded to 1e-4 mm.",
///      "$ref": "#/$defs/SystemInterfaceMmPair"
///    },
///    "source": {
///      "description": "What was bounded.",
///      "$ref": "#/$defs/SystemInterfaceOutlineSource"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemInterfaceBoardOutline {
    ///Smallest x and smallest y, `[x, y]` in that order, in millimetres, board frame (+y up), rounded to 1e-4 mm.
    #[serde(rename = "minMm")]
    pub min_mm: SystemInterfaceMmPair,
    ///Largest x and largest y, `[x, y]` in that order, in millimetres, board frame (+y up), rounded to 1e-4 mm.
    #[serde(rename = "maxMm")]
    pub max_mm: SystemInterfaceMmPair,
    ///What was bounded.
    pub source: SystemInterfaceOutlineSource,
}
/**Which connector-detection rule decided `candidate`
(`connector_detection.classify`,
`backend/app/services/systems/connector_detection.py:42-65`; rule order
frozen in `CONTRACTS.md` §4.1). Other System Builder code builds
interface-shaped documents with `module` or `export` here
(`systems/modules.py:67`, `systems/exports.py:41`); those are not this
artifact and never appear in it.*/
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Which connector-detection rule decided `candidate`\n(`connector_detection.classify`,\n`backend/app/services/systems/connector_detection.py:42-65`; rule order\nfrozen in `CONTRACTS.md` §4.1). Other System Builder code builds\ninterface-shaped documents with `module` or `export` here\n(`systems/modules.py:67`, `systems/exports.py:41`); those are not this\nartifact and never appear in it.",
///  "type": "string",
///  "enum": [
///    "field",
///    "refdes",
///    "library",
///    "none"
///  ]
///}
/// ```
/// </details>
#[derive(
    ::serde::Deserialize,
    ::serde::Serialize,
    Clone,
    Copy,
    Debug,
    Eq,
    Hash,
    Ord,
    PartialEq,
    PartialOrd,
)]
pub enum SystemInterfaceCandidateReason {
    #[serde(rename = "field")]
    Field,
    #[serde(rename = "refdes")]
    Refdes,
    #[serde(rename = "library")]
    Library,
    #[serde(rename = "none")]
    None,
}
impl ::std::fmt::Display for SystemInterfaceCandidateReason {
    fn fmt(&self, f: &mut ::std::fmt::Formatter<'_>) -> ::std::fmt::Result {
        match *self {
            Self::Field => f.write_str("field"),
            Self::Refdes => f.write_str("refdes"),
            Self::Library => f.write_str("library"),
            Self::None => f.write_str("none"),
        }
    }
}
impl ::std::str::FromStr for SystemInterfaceCandidateReason {
    type Err = self::error::ConversionError;
    fn from_str(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        match value {
            "field" => Ok(Self::Field),
            "refdes" => Ok(Self::Refdes),
            "library" => Ok(Self::Library),
            "none" => Ok(Self::None),
            _ => Err("invalid value".into()),
        }
    }
}
impl ::std::convert::TryFrom<&str> for SystemInterfaceCandidateReason {
    type Error = self::error::ConversionError;
    fn try_from(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<&::std::string::String> for SystemInterfaceCandidateReason {
    type Error = self::error::ConversionError;
    fn try_from(
        value: &::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<::std::string::String> for SystemInterfaceCandidateReason {
    type Error = self::error::ConversionError;
    fn try_from(
        value: ::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
/**One component: every unit occurrence of one reference designator
(`interface_extractor.py:95-124`, `:391-450`; `CONTRACTS.md` §2.2-§3).*/
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "One component: every unit occurrence of one reference designator\n(`interface_extractor.py:95-124`, `:391-450`; `CONTRACTS.md` §2.2-§3).",
///  "type": "object",
///  "required": [
///    "candidate",
///    "candidateReason",
///    "dnp",
///    "footprint",
///    "geometry",
///    "libId",
///    "memberKeys",
///    "mpn",
///    "pins",
///    "portKey",
///    "reference",
///    "value"
///  ],
///  "properties": {
///    "candidate": {
///      "description": "Whether connector detection makes this component a port candidate (`CONTRACTS.md` §4.1).",
///      "type": "boolean"
///    },
///    "candidateReason": {
///      "description": "The detection rule that decided `candidate`.",
///      "$ref": "#/$defs/SystemInterfaceCandidateReason"
///    },
///    "dnp": {
///      "description": "Do-not-populate in the design's default assembly, from the\ndesign-variant resolver with the sheet fold\n(`interface_extractor.py:386-387`, `:444`;\n`backend/app/services/semantic_index_variants.py:752-800`, the default\n`components` map keyed by reference). False when the resolver has no\nentry for the reference, which includes every reference ending in `?`\n(`_valid_reference`, `semantic_index_variants.py:115-122`), even with\n`(dnp yes)`.",
///      "type": "boolean"
///    },
///    "footprint": {
///      "description": "Footprint library link of the netlist component with this reference, as\nwritten (`interface_extractor.py:399`). Empty when the symbol has no\nfootprint or the netlist has no component with this reference.",
///      "type": "string"
///    },
///    "geometry": {
///      "description": "Footprint geometry, extractor v6 (`interface_extractor.py:213-262`,\n`:448`; `CONTRACTS_P2.md` §14.6), from the first board footprint (file\norder) whose `Reference` property equals `reference`. Null when there is\nno board or no footprint has that `Reference` property.",
///      "oneOf": [
///        {
///          "$ref": "#/$defs/SystemInterfaceGeometry"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "libId": {
///      "description": "The `lib_id` of the lowest unit's placed symbol, as written (`interface_extractor.py:398`).",
///      "$ref": "#/$defs/LibId"
///    },
///    "memberKeys": {
///      "description": "Occurrence keys (schematic-form KIID paths) of every unit of this\nreference, sorted in code point order (`interface_extractor.py:437`).\nRepeated sheets give distinct keys for one symbol UUID.",
///      "$ref": "#/$defs/SystemInterfaceMemberKeys"
///    },
///    "mpn": {
///      "description": "Manufacturer part number, extractor v7 (`interface_extractor.py:443`,\n`CONTRACTS_P2.md` §18.1). Null when no MPN-style field has a non-empty\nvalue.",
///      "oneOf": [
///        {
///          "$ref": "#/$defs/SystemInterfaceMpn"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "pins": {
///      "description": "One entry per distinct schematic pad number of this reference across\nall its units, sorted by `pad` in natural order (conventions.md §9,\n`interface_extractor.py:413`); `pad` is unique. Never empty: a reference\nwith no schematic pin is not a component.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemInterfacePin"
///      },
///      "minItems": 1
///    },
///    "portKey": {
///      "description": "Port key: the occurrence key of the lowest unit number present, ties\nbroken by occurrence key in code point order (`CONTRACTS.md` §2.3,\n`interface_extractor.py:392`, `:396`). An occurrence key is a KIID path\nin the schematic form: the containing sheet instance's path from the\nroot sheet's UUID, then `/<symbol uuid>` (`:122`). Always an element of\n`memberKeys`.",
///      "$ref": "#/$defs/KiidPath"
///    },
///    "reference": {
///      "description": "Reference designator as the symbol instance resolves it for its sheet\npath (`interface_extractor.py:118`). Never starts with `#`; may contain\n`?` when unannotated.",
///      "$ref": "#/$defs/Refdes"
///    },
///    "value": {
///      "description": "Value field of the netlist component with this reference\n(`interface_extractor.py:441`). Empty when it has none or the netlist has\nno such component.",
///      "type": "string"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemInterfaceComponent {
    /**Port key: the occurrence key of the lowest unit number present, ties
    broken by occurrence key in code point order (`CONTRACTS.md` §2.3,
    `interface_extractor.py:392`, `:396`). An occurrence key is a KIID path
    in the schematic form: the containing sheet instance's path from the
    root sheet's UUID, then `/<symbol uuid>` (`:122`). Always an element of
    `memberKeys`.*/
    #[serde(rename = "portKey")]
    pub port_key: KiidPath,
    /**Occurrence keys (schematic-form KIID paths) of every unit of this
    reference, sorted in code point order (`interface_extractor.py:437`).
    Repeated sheets give distinct keys for one symbol UUID.*/
    #[serde(rename = "memberKeys")]
    pub member_keys: SystemInterfaceMemberKeys,
    /**Reference designator as the symbol instance resolves it for its sheet
    path (`interface_extractor.py:118`). Never starts with `#`; may contain
    `?` when unannotated.*/
    pub reference: Refdes,
    ///The `lib_id` of the lowest unit's placed symbol, as written (`interface_extractor.py:398`).
    #[serde(rename = "libId")]
    pub lib_id: LibId,
    /**Footprint library link of the netlist component with this reference, as
    written (`interface_extractor.py:399`). Empty when the symbol has no
    footprint or the netlist has no component with this reference.*/
    pub footprint: ::std::string::String,
    /**Value field of the netlist component with this reference
    (`interface_extractor.py:441`). Empty when it has none or the netlist has
    no such component.*/
    pub value: ::std::string::String,
    /**Manufacturer part number, extractor v7 (`interface_extractor.py:443`,
    `CONTRACTS_P2.md` §18.1). Null when no MPN-style field has a non-empty
    value.*/
    pub mpn: ::std::option::Option<SystemInterfaceMpn>,
    /**Do-not-populate in the design's default assembly, from the
    design-variant resolver with the sheet fold
    (`interface_extractor.py:386-387`, `:444`;
    `backend/app/services/semantic_index_variants.py:752-800`, the default
    `components` map keyed by reference). False when the resolver has no
    entry for the reference, which includes every reference ending in `?`
    (`_valid_reference`, `semantic_index_variants.py:115-122`), even with
    `(dnp yes)`.*/
    pub dnp: bool,
    ///Whether connector detection makes this component a port candidate (`CONTRACTS.md` §4.1).
    pub candidate: bool,
    ///The detection rule that decided `candidate`.
    #[serde(rename = "candidateReason")]
    pub candidate_reason: SystemInterfaceCandidateReason,
    /**One entry per distinct schematic pad number of this reference across
    all its units, sorted by `pad` in natural order (conventions.md §9,
    `interface_extractor.py:413`); `pad` is unique. Never empty: a reference
    with no schematic pin is not a component.*/
    pub pins: ::std::vec::Vec<SystemInterfacePin>,
    /**Footprint geometry, extractor v6 (`interface_extractor.py:213-262`,
    `:448`; `CONTRACTS_P2.md` §14.6), from the first board footprint (file
    order) whose `Reference` property equals `reference`. Null when there is
    no board or no footprint has that `Reference` property.*/
    pub geometry: ::std::option::Option<SystemInterfaceGeometry>,
}
///Courtyard bounds in the footprint's own frame (`interface_extractor.py:237-242`).
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Courtyard bounds in the footprint's own frame (`interface_extractor.py:237-242`).",
///  "type": "object",
///  "required": [
///    "maxMm",
///    "minMm"
///  ],
///  "properties": {
///    "maxMm": {
///      "description": "Largest x and largest y, `[x, y]` in that order, in millimetres, footprint frame (+y up, before rotation and flip).",
///      "$ref": "#/$defs/SystemInterfaceMmPair"
///    },
///    "minMm": {
///      "description": "Smallest x and smallest y, `[x, y]` in that order, in millimetres, footprint frame (+y up, before\nrotation and flip), over line and rectangle ends, arc start, mid and end\npoints (not the arc's true extent), circle boxes and polygon points.",
///      "$ref": "#/$defs/SystemInterfaceMmPair"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemInterfaceCourtyard {
    /**Smallest x and smallest y, `[x, y]` in that order, in millimetres, footprint frame (+y up, before
    rotation and flip), over line and rectangle ends, arc start, mid and end
    points (not the arc's true extent), circle boxes and polygon points.*/
    #[serde(rename = "minMm")]
    pub min_mm: SystemInterfaceMmPair,
    ///Largest x and largest y, `[x, y]` in that order, in millimetres, footprint frame (+y up, before rotation and flip).
    #[serde(rename = "maxMm")]
    pub max_mm: SystemInterfaceMmPair,
}
/**Three angles in degrees `[x, y, z]`, each rounded to 1e-4 as `_round` does
(`interface_extractor.py:168-170`).*/
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Three angles in degrees `[x, y, z]`, each rounded to 1e-4 as `_round` does\n(`interface_extractor.py:168-170`).",
///  "type": "array",
///  "items": {
///    "$ref": "#/$defs/Degrees"
///  },
///  "maxItems": 3,
///  "minItems": 3
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(transparent)]
pub struct SystemInterfaceDegTriple(pub [Degrees; 3usize]);
impl ::std::ops::Deref for SystemInterfaceDegTriple {
    type Target = [Degrees; 3usize];
    fn deref(&self) -> &[Degrees; 3usize] {
        &self.0
    }
}
impl ::std::convert::From<SystemInterfaceDegTriple> for [Degrees; 3usize] {
    fn from(value: SystemInterfaceDegTriple) -> Self {
        value.0
    }
}
impl ::std::convert::From<[Degrees; 3usize]> for SystemInterfaceDegTriple {
    fn from(value: [Degrees; 3usize]) -> Self {
        Self(value)
    }
}
///One extraction diagnostic (`interface_extractor.py:402-420`).
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "One extraction diagnostic (`interface_extractor.py:402-420`).",
///  "type": "object",
///  "required": [
///    "code",
///    "detail",
///    "pad",
///    "portKey"
///  ],
///  "properties": {
///    "code": {
///      "description": "What was found.",
///      "$ref": "#/$defs/SystemInterfaceDiagnosticCode"
///    },
///    "detail": {
///      "description": "Fixed English text, part of the digest: `<reference> is not annotated`\nfor `unannotated_*`, `<reference>.<pad> carries <n> schematic nets` for\n`pin_net_ambiguous`, `<n>` in decimal.",
///      "type": "string",
///      "minLength": 1
///    },
///    "pad": {
///      "description": "The pad concerned for `pin_net_ambiguous`. Null for the two `unannotated_*` codes, which concern the whole component.",
///      "oneOf": [
///        {
///          "$ref": "#/$defs/SystemInterfacePinPad"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "portKey": {
///      "description": "`portKey` of the component concerned.",
///      "$ref": "#/$defs/KiidPath"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemInterfaceDiagnostic {
    ///What was found.
    pub code: SystemInterfaceDiagnosticCode,
    ///`portKey` of the component concerned.
    #[serde(rename = "portKey")]
    pub port_key: KiidPath,
    ///The pad concerned for `pin_net_ambiguous`. Null for the two `unannotated_*` codes, which concern the whole component.
    pub pad: ::std::option::Option<SystemInterfacePinPad>,
    /**Fixed English text, part of the digest: `<reference> is not annotated`
    for `unannotated_*`, `<reference>.<pad> carries <n> schematic nets` for
    `pin_net_ambiguous`, `<n>` in decimal.*/
    pub detail: SystemInterfaceDiagnosticDetail,
}
/**Code of an extraction diagnostic (`interface_extractor.py:402-420`). The
values are today's snake_case strings, not kebab-case DiagnosticCodes: a
parity document keeps today's values.*/
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Code of an extraction diagnostic (`interface_extractor.py:402-420`). The\nvalues are today's snake_case strings, not kebab-case DiagnosticCodes: a\nparity document keeps today's values.",
///  "type": "string",
///  "enum": [
///    "unannotated_connector",
///    "unannotated_component",
///    "pin_net_ambiguous"
///  ]
///}
/// ```
/// </details>
#[derive(
    ::serde::Deserialize,
    ::serde::Serialize,
    Clone,
    Copy,
    Debug,
    Eq,
    Hash,
    Ord,
    PartialEq,
    PartialOrd,
)]
pub enum SystemInterfaceDiagnosticCode {
    #[serde(rename = "unannotated_connector")]
    UnannotatedConnector,
    #[serde(rename = "unannotated_component")]
    UnannotatedComponent,
    #[serde(rename = "pin_net_ambiguous")]
    PinNetAmbiguous,
}
impl ::std::fmt::Display for SystemInterfaceDiagnosticCode {
    fn fmt(&self, f: &mut ::std::fmt::Formatter<'_>) -> ::std::fmt::Result {
        match *self {
            Self::UnannotatedConnector => f.write_str("unannotated_connector"),
            Self::UnannotatedComponent => f.write_str("unannotated_component"),
            Self::PinNetAmbiguous => f.write_str("pin_net_ambiguous"),
        }
    }
}
impl ::std::str::FromStr for SystemInterfaceDiagnosticCode {
    type Err = self::error::ConversionError;
    fn from_str(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        match value {
            "unannotated_connector" => Ok(Self::UnannotatedConnector),
            "unannotated_component" => Ok(Self::UnannotatedComponent),
            "pin_net_ambiguous" => Ok(Self::PinNetAmbiguous),
            _ => Err("invalid value".into()),
        }
    }
}
impl ::std::convert::TryFrom<&str> for SystemInterfaceDiagnosticCode {
    type Error = self::error::ConversionError;
    fn try_from(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<&::std::string::String> for SystemInterfaceDiagnosticCode {
    type Error = self::error::ConversionError;
    fn try_from(
        value: &::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<::std::string::String> for SystemInterfaceDiagnosticCode {
    type Error = self::error::ConversionError;
    fn try_from(
        value: ::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
/**Fixed English text, part of the digest: `<reference> is not annotated`
for `unannotated_*`, `<reference>.<pad> carries <n> schematic nets` for
`pin_net_ambiguous`, `<n>` in decimal.*/
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Fixed English text, part of the digest: `<reference> is not annotated`\nfor `unannotated_*`, `<reference>.<pad> carries <n> schematic nets` for\n`pin_net_ambiguous`, `<n>` in decimal.",
///  "type": "string",
///  "minLength": 1
///}
/// ```
/// </details>
#[derive(::serde::Serialize, Clone, Debug, Eq, Hash, Ord, PartialEq, PartialOrd)]
#[serde(transparent)]
pub struct SystemInterfaceDiagnosticDetail(::std::string::String);
impl ::std::ops::Deref for SystemInterfaceDiagnosticDetail {
    type Target = ::std::string::String;
    fn deref(&self) -> &::std::string::String {
        &self.0
    }
}
impl ::std::convert::From<SystemInterfaceDiagnosticDetail> for ::std::string::String {
    fn from(value: SystemInterfaceDiagnosticDetail) -> Self {
        value.0
    }
}
impl ::std::str::FromStr for SystemInterfaceDiagnosticDetail {
    type Err = self::error::ConversionError;
    fn from_str(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        if value.chars().count() < 1usize {
            return Err("shorter than 1 characters".into());
        }
        Ok(Self(value.to_string()))
    }
}
impl ::std::convert::TryFrom<&str> for SystemInterfaceDiagnosticDetail {
    type Error = self::error::ConversionError;
    fn try_from(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<&::std::string::String> for SystemInterfaceDiagnosticDetail {
    type Error = self::error::ConversionError;
    fn try_from(
        value: &::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<::std::string::String> for SystemInterfaceDiagnosticDetail {
    type Error = self::error::ConversionError;
    fn try_from(
        value: ::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl<'de> ::serde::Deserialize<'de> for SystemInterfaceDiagnosticDetail {
    fn deserialize<D>(deserializer: D) -> ::std::result::Result<Self, D::Error>
    where
        D: ::serde::Deserializer<'de>,
    {
        ::std::string::String::deserialize(deserializer)?
            .parse()
            .map_err(|e: self::error::ConversionError| {
                <D::Error as ::serde::de::Error>::custom(e.to_string())
            })
    }
}
/**Interface digest: `sha256:` followed by 64 lowercase hex digits. SHA-256
over the UTF-8 bytes of Python's
`json.dumps(body, sort_keys=True, separators=(",", ":"), ensure_ascii=False)`,
where `body` is the document without `digest`, `extractor`, `projectId` and
`commit` (`interface_extractor.py:42-62`). The exact byte rules are in
`field-maps/system-interface.md` ("Digest").*/
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Interface digest: `sha256:` followed by 64 lowercase hex digits. SHA-256\nover the UTF-8 bytes of Python's\n`json.dumps(body, sort_keys=True, separators=(\",\", \":\"), ensure_ascii=False)`,\nwhere `body` is the document without `digest`, `extractor`, `projectId` and\n`commit` (`interface_extractor.py:42-62`). The exact byte rules are in\n`field-maps/system-interface.md` (\"Digest\").",
///  "type": "string"
///}
/// ```
/// </details>
#[derive(
    ::serde::Deserialize, ::serde::Serialize, Clone, Debug, Eq, Hash, Ord, PartialEq, PartialOrd,
)]
#[serde(transparent)]
pub struct SystemInterfaceDigest(pub ::std::string::String);
impl ::std::ops::Deref for SystemInterfaceDigest {
    type Target = ::std::string::String;
    fn deref(&self) -> &::std::string::String {
        &self.0
    }
}
impl ::std::convert::From<SystemInterfaceDigest> for ::std::string::String {
    fn from(value: SystemInterfaceDigest) -> Self {
        value.0
    }
}
impl ::std::convert::From<::std::string::String> for SystemInterfaceDigest {
    fn from(value: ::std::string::String) -> Self {
        Self(value)
    }
}
impl ::std::str::FromStr for SystemInterfaceDigest {
    type Err = ::std::convert::Infallible;
    fn from_str(value: &str) -> ::std::result::Result<Self, Self::Err> {
        Ok(Self(value.to_string()))
    }
}
impl ::std::fmt::Display for SystemInterfaceDigest {
    fn fmt(&self, f: &mut ::std::fmt::Formatter<'_>) -> ::std::fmt::Result {
        self.0.fmt(f)
    }
}
///The extractor that produced an artifact (`interface_extractor.py:456`).
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "The extractor that produced an artifact (`interface_extractor.py:456`).",
///  "type": "object",
///  "required": [
///    "kicadMonkeyVersion",
///    "version"
///  ],
///  "properties": {
///    "kicadMonkeyVersion": {
///      "description": "Today: the version of the Python `kicad-monkey` distribution that parsed\nthe sources, or `workspace` when it is not installed as a distribution\n(`_kicad_monkey_version`, `interface_extractor.py:78-82`). An artifact\nthat C4 builds from a bundle member carries the bundle's generator id\nhere instead. Informational: nothing reads it.",
///      "type": "string",
///      "minLength": 1
///    },
///    "version": {
///      "description": "`EXTRACTOR_VERSION` (`interface_extractor.py:38`). This contract is the\npayload of version 8; an artifact of another version has a different\nshape and is a different contract.",
///      "type": "string",
///      "const": "8"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemInterfaceExtractor {
    /**`EXTRACTOR_VERSION` (`interface_extractor.py:38`). This contract is the
    payload of version 8; an artifact of another version has a different
    shape and is a different contract.*/
    pub version: ::std::string::String,
    /**Today: the version of the Python `kicad-monkey` distribution that parsed
    the sources, or `workspace` when it is not installed as a distribution
    (`_kicad_monkey_version`, `interface_extractor.py:78-82`). An artifact
    that C4 builds from a bundle member carries the bundle's generator id
    here instead. Informational: nothing reads it.*/
    #[serde(rename = "kicadMonkeyVersion")]
    pub kicad_monkey_version: SystemInterfaceExtractorKicadMonkeyVersion,
}
/**Today: the version of the Python `kicad-monkey` distribution that parsed
the sources, or `workspace` when it is not installed as a distribution
(`_kicad_monkey_version`, `interface_extractor.py:78-82`). An artifact
that C4 builds from a bundle member carries the bundle's generator id
here instead. Informational: nothing reads it.*/
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Today: the version of the Python `kicad-monkey` distribution that parsed\nthe sources, or `workspace` when it is not installed as a distribution\n(`_kicad_monkey_version`, `interface_extractor.py:78-82`). An artifact\nthat C4 builds from a bundle member carries the bundle's generator id\nhere instead. Informational: nothing reads it.",
///  "type": "string",
///  "minLength": 1
///}
/// ```
/// </details>
#[derive(::serde::Serialize, Clone, Debug, Eq, Hash, Ord, PartialEq, PartialOrd)]
#[serde(transparent)]
pub struct SystemInterfaceExtractorKicadMonkeyVersion(::std::string::String);
impl ::std::ops::Deref for SystemInterfaceExtractorKicadMonkeyVersion {
    type Target = ::std::string::String;
    fn deref(&self) -> &::std::string::String {
        &self.0
    }
}
impl ::std::convert::From<SystemInterfaceExtractorKicadMonkeyVersion> for ::std::string::String {
    fn from(value: SystemInterfaceExtractorKicadMonkeyVersion) -> Self {
        value.0
    }
}
impl ::std::str::FromStr for SystemInterfaceExtractorKicadMonkeyVersion {
    type Err = self::error::ConversionError;
    fn from_str(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        if value.chars().count() < 1usize {
            return Err("shorter than 1 characters".into());
        }
        Ok(Self(value.to_string()))
    }
}
impl ::std::convert::TryFrom<&str> for SystemInterfaceExtractorKicadMonkeyVersion {
    type Error = self::error::ConversionError;
    fn try_from(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<&::std::string::String>
    for SystemInterfaceExtractorKicadMonkeyVersion
{
    type Error = self::error::ConversionError;
    fn try_from(
        value: &::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<::std::string::String> for SystemInterfaceExtractorKicadMonkeyVersion {
    type Error = self::error::ConversionError;
    fn try_from(
        value: ::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl<'de> ::serde::Deserialize<'de> for SystemInterfaceExtractorKicadMonkeyVersion {
    fn deserialize<D>(deserializer: D) -> ::std::result::Result<Self, D::Error>
    where
        D: ::serde::Deserializer<'de>,
    {
        ::std::string::String::deserialize(deserializer)?
            .parse()
            .map_err(|e: self::error::ConversionError| {
                <D::Error as ::serde::de::Error>::custom(e.to_string())
            })
    }
}
/**Board side of a placed footprint in System Builder's spelling
(`CONTRACTS_P2.md` §14.6), not Common's `Side`: a parity document keeps
today's values.*/
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Board side of a placed footprint in System Builder's spelling\n(`CONTRACTS_P2.md` §14.6), not Common's `Side`: a parity document keeps\ntoday's values.",
///  "type": "string",
///  "enum": [
///    "top",
///    "bottom"
///  ]
///}
/// ```
/// </details>
#[derive(
    ::serde::Deserialize,
    ::serde::Serialize,
    Clone,
    Copy,
    Debug,
    Eq,
    Hash,
    Ord,
    PartialEq,
    PartialOrd,
)]
pub enum SystemInterfaceFootprintSide {
    #[serde(rename = "top")]
    Top,
    #[serde(rename = "bottom")]
    Bottom,
}
impl ::std::fmt::Display for SystemInterfaceFootprintSide {
    fn fmt(&self, f: &mut ::std::fmt::Formatter<'_>) -> ::std::fmt::Result {
        match *self {
            Self::Top => f.write_str("top"),
            Self::Bottom => f.write_str("bottom"),
        }
    }
}
impl ::std::str::FromStr for SystemInterfaceFootprintSide {
    type Err = self::error::ConversionError;
    fn from_str(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        match value {
            "top" => Ok(Self::Top),
            "bottom" => Ok(Self::Bottom),
            _ => Err("invalid value".into()),
        }
    }
}
impl ::std::convert::TryFrom<&str> for SystemInterfaceFootprintSide {
    type Error = self::error::ConversionError;
    fn try_from(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<&::std::string::String> for SystemInterfaceFootprintSide {
    type Error = self::error::ConversionError;
    fn try_from(
        value: &::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<::std::string::String> for SystemInterfaceFootprintSide {
    type Error = self::error::ConversionError;
    fn try_from(
        value: ::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
/**Where one component's footprint sits on the board, extractor v6
(`interface_extractor.py:213-252`; `CONTRACTS_P2.md` §14.6). Numbers are
rounded to 1e-4.*/
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Where one component's footprint sits on the board, extractor v6\n(`interface_extractor.py:213-252`; `CONTRACTS_P2.md` §14.6). Numbers are\nrounded to 1e-4.",
///  "type": "object",
///  "required": [
///    "courtyard",
///    "footprintName",
///    "model",
///    "pads",
///    "positionMm",
///    "rotationDeg",
///    "side"
///  ],
///  "properties": {
///    "courtyard": {
///      "description": "Axis-aligned bounds of the footprint's `F.CrtYd`/`B.CrtYd` graphics in\nthe footprint's own frame (+y up, before rotation and flip)\n(`interface_extractor.py:180-196`, `:237-242`). Null when the footprint\nhas no courtyard graphic.",
///      "oneOf": [
///        {
///          "$ref": "#/$defs/SystemInterfaceCourtyard"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "footprintName": {
///      "description": "The footprint's library link after its last `:`\n(`interface_extractor.py:248`). Empty when the footprint has no library\nlink.",
///      "type": "string"
///    },
///    "model": {
///      "description": "The footprint's first 3D model that is not hidden, unresolved\n(`interface_extractor.py:199-210`). Null when it has none.",
///      "oneOf": [
///        {
///          "$ref": "#/$defs/SystemInterfaceModelRef"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "pads": {
///      "description": "Every pad of the footprint, sorted by `pad` in natural order\n(conventions.md §9, `interface_extractor.py:236`); pads with the same\nnumber (including several unnumbered pads) all appear, in the\nfootprint's file order (a stable sort). Empty for a footprint with no\npads.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemInterfacePad"
///      }
///    },
///    "positionMm": {
///      "description": "Footprint anchor `[x, y]`, in that order, in millimetres in the board frame (+y up): KiCad's `(at x y)` with y negated.",
///      "$ref": "#/$defs/SystemInterfaceMmPair"
///    },
///    "rotationDeg": {
///      "description": "Footprint rotation in degrees as the board file writes it (KiCad's\ncounter-clockwise angle, `(at x y angle)`, 0 when absent), not\nnormalized, rounded to 1e-4 (`interface_extractor.py:216`, `:247`).",
///      "$ref": "#/$defs/Degrees"
///    },
///    "side": {
///      "description": "Board side of the footprint, from its layer (`interface_extractor.py:243-245`).",
///      "$ref": "#/$defs/SystemInterfaceFootprintSide"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemInterfaceGeometry {
    ///Board side of the footprint, from its layer (`interface_extractor.py:243-245`).
    pub side: SystemInterfaceFootprintSide,
    ///Footprint anchor `[x, y]`, in that order, in millimetres in the board frame (+y up): KiCad's `(at x y)` with y negated.
    #[serde(rename = "positionMm")]
    pub position_mm: SystemInterfaceMmPair,
    /**Footprint rotation in degrees as the board file writes it (KiCad's
    counter-clockwise angle, `(at x y angle)`, 0 when absent), not
    normalized, rounded to 1e-4 (`interface_extractor.py:216`, `:247`).*/
    #[serde(rename = "rotationDeg")]
    pub rotation_deg: Degrees,
    /**The footprint's library link after its last `:`
    (`interface_extractor.py:248`). Empty when the footprint has no library
    link.*/
    #[serde(rename = "footprintName")]
    pub footprint_name: ::std::string::String,
    /**Every pad of the footprint, sorted by `pad` in natural order
    (conventions.md §9, `interface_extractor.py:236`); pads with the same
    number (including several unnumbered pads) all appear, in the
    footprint's file order (a stable sort). Empty for a footprint with no
    pads.*/
    pub pads: ::std::vec::Vec<SystemInterfacePad>,
    /**Axis-aligned bounds of the footprint's `F.CrtYd`/`B.CrtYd` graphics in
    the footprint's own frame (+y up, before rotation and flip)
    (`interface_extractor.py:180-196`, `:237-242`). Null when the footprint
    has no courtyard graphic.*/
    pub courtyard: ::std::option::Option<SystemInterfaceCourtyard>,
    /**The footprint's first 3D model that is not hidden, unresolved
    (`interface_extractor.py:199-210`). Null when it has none.*/
    pub model: ::std::option::Option<SystemInterfaceModelRef>,
}
/**The occurrence keys of every unit of one component, sorted in code point
order, without duplicates, never empty (`interface_extractor.py:437`).*/
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "The occurrence keys of every unit of one component, sorted in code point\norder, without duplicates, never empty (`interface_extractor.py:437`).",
///  "type": "array",
///  "items": {
///    "$ref": "#/$defs/KiidPath"
///  },
///  "minItems": 1,
///  "uniqueItems": true
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(transparent)]
pub struct SystemInterfaceMemberKeys(pub Vec<KiidPath>);
impl ::std::ops::Deref for SystemInterfaceMemberKeys {
    type Target = Vec<KiidPath>;
    fn deref(&self) -> &Vec<KiidPath> {
        &self.0
    }
}
impl ::std::convert::From<SystemInterfaceMemberKeys> for Vec<KiidPath> {
    fn from(value: SystemInterfaceMemberKeys) -> Self {
        value.0
    }
}
impl ::std::convert::From<Vec<KiidPath>> for SystemInterfaceMemberKeys {
    fn from(value: Vec<KiidPath>) -> Self {
        Self(value)
    }
}
/**A point or size in millimetres, `[x, y]` (or `[width, height]`), each an
IEEE double rounded to 1e-4 mm as `_round` does
(`interface_extractor.py:168-170`). The field holding it states its frame.*/
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A point or size in millimetres, `[x, y]` (or `[width, height]`), each an\nIEEE double rounded to 1e-4 mm as `_round` does\n(`interface_extractor.py:168-170`). The field holding it states its frame.",
///  "type": "array",
///  "items": {
///    "type": "number"
///  },
///  "maxItems": 2,
///  "minItems": 2
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(transparent)]
pub struct SystemInterfaceMmPair(pub [f64; 2usize]);
impl ::std::ops::Deref for SystemInterfaceMmPair {
    type Target = [f64; 2usize];
    fn deref(&self) -> &[f64; 2usize] {
        &self.0
    }
}
impl ::std::convert::From<SystemInterfaceMmPair> for [f64; 2usize] {
    fn from(value: SystemInterfaceMmPair) -> Self {
        value.0
    }
}
impl ::std::convert::From<[f64; 2usize]> for SystemInterfaceMmPair {
    fn from(value: [f64; 2usize]) -> Self {
        Self(value)
    }
}
/**Three millimetre values `[x, y, z]`, each rounded to 1e-4 mm as `_round`
does (`interface_extractor.py:168-170`).*/
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Three millimetre values `[x, y, z]`, each rounded to 1e-4 mm as `_round`\ndoes (`interface_extractor.py:168-170`).",
///  "type": "array",
///  "items": {
///    "type": "number"
///  },
///  "maxItems": 3,
///  "minItems": 3
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(transparent)]
pub struct SystemInterfaceMmTriple(pub [f64; 3usize]);
impl ::std::ops::Deref for SystemInterfaceMmTriple {
    type Target = [f64; 3usize];
    fn deref(&self) -> &[f64; 3usize] {
        &self.0
    }
}
impl ::std::convert::From<SystemInterfaceMmTriple> for [f64; 3usize] {
    fn from(value: SystemInterfaceMmTriple) -> Self {
        value.0
    }
}
impl ::std::convert::From<[f64; 3usize]> for SystemInterfaceMmTriple {
    fn from(value: [f64; 3usize]) -> Self {
        Self(value)
    }
}
/**A footprint's 3D model reference, unresolved (`interface_extractor.py:199-210`).
A model with `(hide)` or `(hide yes)` is skipped.*/
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A footprint's 3D model reference, unresolved (`interface_extractor.py:199-210`).\nA model with `(hide)` or `(hide yes)` is skipped.",
///  "type": "object",
///  "required": [
///    "offsetMm",
///    "path",
///    "rotationDeg",
///    "scale"
///  ],
///  "properties": {
///    "offsetMm": {
///      "description": "The model's `(offset (xyz …))` `[x, y, z]` in millimetres, rounded to 1e-4 mm; in that order.",
///      "$ref": "#/$defs/SystemInterfaceMmTriple"
///    },
///    "path": {
///      "description": "Model path exactly as the board file writes it, environment variables such as `${KICAD10_3DMODEL_DIR}` kept.",
///      "type": "string"
///    },
///    "rotationDeg": {
///      "description": "The model's `(rotate (xyz …))` `[x, y, z]` in degrees, rounded to 1e-4; in that order.",
///      "$ref": "#/$defs/SystemInterfaceDegTriple"
///    },
///    "scale": {
///      "description": "The model's `(scale (xyz …))` `[x, y, z]`, rounded to 1e-4; in that order.",
///      "$ref": "#/$defs/SystemInterfaceScaleTriple"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemInterfaceModelRef {
    ///Model path exactly as the board file writes it, environment variables such as `${KICAD10_3DMODEL_DIR}` kept.
    pub path: ::std::string::String,
    ///The model's `(offset (xyz …))` `[x, y, z]` in millimetres, rounded to 1e-4 mm; in that order.
    #[serde(rename = "offsetMm")]
    pub offset_mm: SystemInterfaceMmTriple,
    ///The model's `(rotate (xyz …))` `[x, y, z]` in degrees, rounded to 1e-4; in that order.
    #[serde(rename = "rotationDeg")]
    pub rotation_deg: SystemInterfaceDegTriple,
    ///The model's `(scale (xyz …))` `[x, y, z]`, rounded to 1e-4; in that order.
    pub scale: SystemInterfaceScaleTriple,
}
/**Manufacturer part number of a component: the first non-empty value, with
surrounding whitespace removed, of the fields `MPN`,
`Manufacturer_Part_Number`, `Manufacturer Part Number`, `MFR_PN`,
`Mfr. No.` and `Mfr No`, field names compared case-insensitively after
trimming (`interface_extractor.py:339-345`).*/
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Manufacturer part number of a component: the first non-empty value, with\nsurrounding whitespace removed, of the fields `MPN`,\n`Manufacturer_Part_Number`, `Manufacturer Part Number`, `MFR_PN`,\n`Mfr. No.` and `Mfr No`, field names compared case-insensitively after\ntrimming (`interface_extractor.py:339-345`).",
///  "type": "string",
///  "minLength": 1
///}
/// ```
/// </details>
#[derive(::serde::Serialize, Clone, Debug, Eq, Hash, Ord, PartialEq, PartialOrd)]
#[serde(transparent)]
pub struct SystemInterfaceMpn(::std::string::String);
impl ::std::ops::Deref for SystemInterfaceMpn {
    type Target = ::std::string::String;
    fn deref(&self) -> &::std::string::String {
        &self.0
    }
}
impl ::std::convert::From<SystemInterfaceMpn> for ::std::string::String {
    fn from(value: SystemInterfaceMpn) -> Self {
        value.0
    }
}
impl ::std::str::FromStr for SystemInterfaceMpn {
    type Err = self::error::ConversionError;
    fn from_str(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        if value.chars().count() < 1usize {
            return Err("shorter than 1 characters".into());
        }
        Ok(Self(value.to_string()))
    }
}
impl ::std::convert::TryFrom<&str> for SystemInterfaceMpn {
    type Error = self::error::ConversionError;
    fn try_from(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<&::std::string::String> for SystemInterfaceMpn {
    type Error = self::error::ConversionError;
    fn try_from(
        value: &::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<::std::string::String> for SystemInterfaceMpn {
    type Error = self::error::ConversionError;
    fn try_from(
        value: ::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl<'de> ::serde::Deserialize<'de> for SystemInterfaceMpn {
    fn deserialize<D>(deserializer: D) -> ::std::result::Result<Self, D::Error>
    where
        D: ::serde::Deserializer<'de>,
    {
        ::std::string::String::deserialize(deserializer)?
            .parse()
            .map_err(|e: self::error::ConversionError| {
                <D::Error as ::serde::de::Error>::custom(e.to_string())
            })
    }
}
/**A set of KiCad net names, sorted in code point order (Python `sorted()` on
`str`), without duplicates, without the empty name and without KiCad's
generated `unconnected-(…)` names (`normalized_nets`,
`interface_extractor.py:47-49`). Empty when no named net remains.*/
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A set of KiCad net names, sorted in code point order (Python `sorted()` on\n`str`), without duplicates, without the empty name and without KiCad's\ngenerated `unconnected-(…)` names (`normalized_nets`,\n`interface_extractor.py:47-49`). Empty when no named net remains.",
///  "type": "array",
///  "items": {
///    "$ref": "#/$defs/NetName"
///  },
///  "uniqueItems": true
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(transparent)]
pub struct SystemInterfaceNetSet(pub Vec<NetName>);
impl ::std::ops::Deref for SystemInterfaceNetSet {
    type Target = Vec<NetName>;
    fn deref(&self) -> &Vec<NetName> {
        &self.0
    }
}
impl ::std::convert::From<SystemInterfaceNetSet> for Vec<NetName> {
    fn from(value: SystemInterfaceNetSet) -> Self {
        value.0
    }
}
impl ::std::convert::From<Vec<NetName>> for SystemInterfaceNetSet {
    fn from(value: Vec<NetName>) -> Self {
        Self(value)
    }
}
///What `boardOutlineMm` bounds (`interface_extractor.py:304-321`).
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "What `boardOutlineMm` bounds (`interface_extractor.py:304-321`).",
///  "type": "string",
///  "enum": [
///    "edge_cuts",
///    "items"
///  ]
///}
/// ```
/// </details>
#[derive(
    ::serde::Deserialize,
    ::serde::Serialize,
    Clone,
    Copy,
    Debug,
    Eq,
    Hash,
    Ord,
    PartialEq,
    PartialOrd,
)]
pub enum SystemInterfaceOutlineSource {
    #[serde(rename = "edge_cuts")]
    EdgeCuts,
    #[serde(rename = "items")]
    Items,
}
impl ::std::fmt::Display for SystemInterfaceOutlineSource {
    fn fmt(&self, f: &mut ::std::fmt::Formatter<'_>) -> ::std::fmt::Result {
        match *self {
            Self::EdgeCuts => f.write_str("edge_cuts"),
            Self::Items => f.write_str("items"),
        }
    }
}
impl ::std::str::FromStr for SystemInterfaceOutlineSource {
    type Err = self::error::ConversionError;
    fn from_str(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        match value {
            "edge_cuts" => Ok(Self::EdgeCuts),
            "items" => Ok(Self::Items),
            _ => Err("invalid value".into()),
        }
    }
}
impl ::std::convert::TryFrom<&str> for SystemInterfaceOutlineSource {
    type Error = self::error::ConversionError;
    fn try_from(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<&::std::string::String> for SystemInterfaceOutlineSource {
    type Error = self::error::ConversionError;
    fn try_from(
        value: &::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<::std::string::String> for SystemInterfaceOutlineSource {
    type Error = self::error::ConversionError;
    fn try_from(
        value: ::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
///One footprint pad (`interface_extractor.py:226-235`).
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "One footprint pad (`interface_extractor.py:226-235`).",
///  "type": "object",
///  "required": [
///    "pad",
///    "positionMm",
///    "shape",
///    "sizeMm",
///    "tht"
///  ],
///  "properties": {
///    "pad": {
///      "description": "Pad number as the board file writes it; empty for an unnumbered pad (a mounting or alignment hole).",
///      "$ref": "#/$defs/PadNumber"
///    },
///    "positionMm": {
///      "description": "Pad centre `[x, y]`, in that order, in millimetres in the board frame (+y up): the pad's\nfootprint-local `(at …)` rotated by the footprint angle about the anchor,\nadded to the anchor, y negated (`interface_extractor.py:220-224`, `:231`).",
///      "$ref": "#/$defs/SystemInterfaceMmPair"
///    },
///    "shape": {
///      "description": "Pad shape.",
///      "$ref": "#/$defs/SystemInterfacePadShape"
///    },
///    "sizeMm": {
///      "description": "Pad `(size w h)` as `[width, height]`, in that order, in millimetres, in the pad's own frame, unrotated; 0 for a missing dimension.",
///      "$ref": "#/$defs/SystemInterfaceMmPair"
///    },
///    "tht": {
///      "description": "True for a `thru_hole` or `np_thru_hole` pad (`interface_extractor.py:228`, `:234`).",
///      "type": "boolean"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemInterfacePad {
    ///Pad number as the board file writes it; empty for an unnumbered pad (a mounting or alignment hole).
    pub pad: PadNumber,
    /**Pad centre `[x, y]`, in that order, in millimetres in the board frame (+y up): the pad's
    footprint-local `(at …)` rotated by the footprint angle about the anchor,
    added to the anchor, y negated (`interface_extractor.py:220-224`, `:231`).*/
    #[serde(rename = "positionMm")]
    pub position_mm: SystemInterfaceMmPair,
    ///Pad `(size w h)` as `[width, height]`, in that order, in millimetres, in the pad's own frame, unrotated; 0 for a missing dimension.
    #[serde(rename = "sizeMm")]
    pub size_mm: SystemInterfaceMmPair,
    ///Pad shape.
    pub shape: SystemInterfacePadShape,
    ///True for a `thru_hole` or `np_thru_hole` pad (`interface_extractor.py:228`, `:234`).
    pub tht: bool,
}
/**Pad shape: the name of kicad_monkey's `PadShape` member in lower case
(`interface_extractor.py:233`; kicad_monkey 2026.9.7 `kicad_base.py:93-99`),
which is KiCad's pad shape token. A pad with any other token fails the
board parse, so no other value occurs.*/
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Pad shape: the name of kicad_monkey's `PadShape` member in lower case\n(`interface_extractor.py:233`; kicad_monkey 2026.9.7 `kicad_base.py:93-99`),\nwhich is KiCad's pad shape token. A pad with any other token fails the\nboard parse, so no other value occurs.",
///  "type": "string",
///  "enum": [
///    "circle",
///    "rect",
///    "oval",
///    "trapezoid",
///    "roundrect",
///    "custom"
///  ]
///}
/// ```
/// </details>
#[derive(
    ::serde::Deserialize,
    ::serde::Serialize,
    Clone,
    Copy,
    Debug,
    Eq,
    Hash,
    Ord,
    PartialEq,
    PartialOrd,
)]
pub enum SystemInterfacePadShape {
    #[serde(rename = "circle")]
    Circle,
    #[serde(rename = "rect")]
    Rect,
    #[serde(rename = "oval")]
    Oval,
    #[serde(rename = "trapezoid")]
    Trapezoid,
    #[serde(rename = "roundrect")]
    Roundrect,
    #[serde(rename = "custom")]
    Custom,
}
impl ::std::fmt::Display for SystemInterfacePadShape {
    fn fmt(&self, f: &mut ::std::fmt::Formatter<'_>) -> ::std::fmt::Result {
        match *self {
            Self::Circle => f.write_str("circle"),
            Self::Rect => f.write_str("rect"),
            Self::Oval => f.write_str("oval"),
            Self::Trapezoid => f.write_str("trapezoid"),
            Self::Roundrect => f.write_str("roundrect"),
            Self::Custom => f.write_str("custom"),
        }
    }
}
impl ::std::str::FromStr for SystemInterfacePadShape {
    type Err = self::error::ConversionError;
    fn from_str(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        match value {
            "circle" => Ok(Self::Circle),
            "rect" => Ok(Self::Rect),
            "oval" => Ok(Self::Oval),
            "trapezoid" => Ok(Self::Trapezoid),
            "roundrect" => Ok(Self::Roundrect),
            "custom" => Ok(Self::Custom),
            _ => Err("invalid value".into()),
        }
    }
}
impl ::std::convert::TryFrom<&str> for SystemInterfacePadShape {
    type Error = self::error::ConversionError;
    fn try_from(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<&::std::string::String> for SystemInterfacePadShape {
    type Error = self::error::ConversionError;
    fn try_from(
        value: &::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<::std::string::String> for SystemInterfacePadShape {
    type Error = self::error::ConversionError;
    fn try_from(
        value: ::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
/**One logical pin: every schematic pin of the reference that shares one pad
number (`CONTRACTS.md` §2.4, `interface_extractor.py:127-145`, `:413-432`).*/
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "One logical pin: every schematic pin of the reference that shares one pad\nnumber (`CONTRACTS.md` §2.4, `interface_extractor.py:127-145`, `:413-432`).",
///  "type": "object",
///  "required": [
///    "nets",
///    "pad",
///    "pcbNets",
///    "pinNames",
///    "pinTypes",
///    "powerNet"
///  ],
///  "properties": {
///    "nets": {
///      "description": "Full hierarchical schematic net names of the pin, captured from the\ncompiled schematic netlist before any board overlay (`CONTRACTS.md` §3),\nas a sorted set (`SystemInterfaceNetSet`): code point order. Empty when\nthe pin is unconnected; KiCad's `unconnected-(…)` names are removed. More\nthan one element is the `pin_net_ambiguous` case.",
///      "$ref": "#/$defs/SystemInterfaceNetSet"
///    },
///    "pad": {
///      "description": "Pad number of the pin.",
///      "$ref": "#/$defs/SystemInterfacePinPad"
///    },
///    "pcbNets": {
///      "description": "Net names of the board pads with this pad number on every board\nfootprint whose `Reference` property equals `reference` (all of them,\nnot only the first), as a sorted set (code point order) with the same\nfiltering as `nets`; empty when those pads have no net\n(`interface_extractor.py:148-165`, `:421`, `:426`). Null when there is no\nboard, or when no such footprint has a pad with this number.",
///      "oneOf": [
///        {
///          "$ref": "#/$defs/SystemInterfaceNetSet"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "pinNames": {
///      "description": "Pin names of the pins sharing this pad, sorted in code point order\n(`interface_extractor.py:141-142`, `:427`). Null when none of them has a\nnon-empty name. Best effort; never drives drift (`CONTRACTS.md` §3).",
///      "oneOf": [
///        {
///          "$ref": "#/$defs/SystemInterfacePinNameSet"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "pinTypes": {
///      "description": "Electrical types of the pins sharing this pad, sorted in code point\norder of their values (`interface_extractor.py:143-144`, `:428`). Null\nwhen none of them has a type. Best effort; never drives drift.",
///      "oneOf": [
///        {
///          "$ref": "#/$defs/SystemInterfacePinTypeSet"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "powerNet": {
///      "description": "Extractor v5 (`CONTRACTS_P2.md` §8.4): true when any name in `nets` is\nthe `Value` of a placed symbol whose library symbol has the `power`\nflag, anywhere in the hierarchy (`interface_extractor.py:324-336`,\n`:430`). False for a pin with no net.",
///      "type": "boolean"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemInterfacePin {
    ///Pad number of the pin.
    pub pad: SystemInterfacePinPad,
    /**Full hierarchical schematic net names of the pin, captured from the
    compiled schematic netlist before any board overlay (`CONTRACTS.md` §3),
    as a sorted set (`SystemInterfaceNetSet`): code point order. Empty when
    the pin is unconnected; KiCad's `unconnected-(…)` names are removed. More
    than one element is the `pin_net_ambiguous` case.*/
    pub nets: SystemInterfaceNetSet,
    /**Net names of the board pads with this pad number on every board
    footprint whose `Reference` property equals `reference` (all of them,
    not only the first), as a sorted set (code point order) with the same
    filtering as `nets`; empty when those pads have no net
    (`interface_extractor.py:148-165`, `:421`, `:426`). Null when there is no
    board, or when no such footprint has a pad with this number.*/
    #[serde(rename = "pcbNets")]
    pub pcb_nets: ::std::option::Option<SystemInterfaceNetSet>,
    /**Pin names of the pins sharing this pad, sorted in code point order
    (`interface_extractor.py:141-142`, `:427`). Null when none of them has a
    non-empty name. Best effort; never drives drift (`CONTRACTS.md` §3).*/
    #[serde(rename = "pinNames")]
    pub pin_names: ::std::option::Option<SystemInterfacePinNameSet>,
    /**Electrical types of the pins sharing this pad, sorted in code point
    order of their values (`interface_extractor.py:143-144`, `:428`). Null
    when none of them has a type. Best effort; never drives drift.*/
    #[serde(rename = "pinTypes")]
    pub pin_types: ::std::option::Option<SystemInterfacePinTypeSet>,
    /**Extractor v5 (`CONTRACTS_P2.md` §8.4): true when any name in `nets` is
    the `Value` of a placed symbol whose library symbol has the `power`
    flag, anywhere in the hierarchy (`interface_extractor.py:324-336`,
    `:430`). False for a pin with no net.*/
    #[serde(rename = "powerNet")]
    pub power_net: bool,
}
/**A pin name as the symbol's library pin writes it (kicad_monkey's terminal
`pin_name`), never empty. Kept exactly as written, including KiCad's `~`
(a KiCad 9 file's "no name") and overbar markup such as `~{RESET}`.*/
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A pin name as the symbol's library pin writes it (kicad_monkey's terminal\n`pin_name`), never empty. Kept exactly as written, including KiCad's `~`\n(a KiCad 9 file's \"no name\") and overbar markup such as `~{RESET}`.",
///  "type": "string",
///  "minLength": 1
///}
/// ```
/// </details>
#[derive(::serde::Serialize, Clone, Debug, Eq, Hash, Ord, PartialEq, PartialOrd)]
#[serde(transparent)]
pub struct SystemInterfacePinName(::std::string::String);
impl ::std::ops::Deref for SystemInterfacePinName {
    type Target = ::std::string::String;
    fn deref(&self) -> &::std::string::String {
        &self.0
    }
}
impl ::std::convert::From<SystemInterfacePinName> for ::std::string::String {
    fn from(value: SystemInterfacePinName) -> Self {
        value.0
    }
}
impl ::std::str::FromStr for SystemInterfacePinName {
    type Err = self::error::ConversionError;
    fn from_str(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        if value.chars().count() < 1usize {
            return Err("shorter than 1 characters".into());
        }
        Ok(Self(value.to_string()))
    }
}
impl ::std::convert::TryFrom<&str> for SystemInterfacePinName {
    type Error = self::error::ConversionError;
    fn try_from(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<&::std::string::String> for SystemInterfacePinName {
    type Error = self::error::ConversionError;
    fn try_from(
        value: &::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<::std::string::String> for SystemInterfacePinName {
    type Error = self::error::ConversionError;
    fn try_from(
        value: ::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl<'de> ::serde::Deserialize<'de> for SystemInterfacePinName {
    fn deserialize<D>(deserializer: D) -> ::std::result::Result<Self, D::Error>
    where
        D: ::serde::Deserializer<'de>,
    {
        ::std::string::String::deserialize(deserializer)?
            .parse()
            .map_err(|e: self::error::ConversionError| {
                <D::Error as ::serde::de::Error>::custom(e.to_string())
            })
    }
}
/**A non-empty set of pin names, sorted in code point order, without
duplicates (`interface_extractor.py:427`).*/
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A non-empty set of pin names, sorted in code point order, without\nduplicates (`interface_extractor.py:427`).",
///  "type": "array",
///  "items": {
///    "$ref": "#/$defs/SystemInterfacePinName"
///  },
///  "minItems": 1,
///  "uniqueItems": true
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(transparent)]
pub struct SystemInterfacePinNameSet(pub Vec<SystemInterfacePinName>);
impl ::std::ops::Deref for SystemInterfacePinNameSet {
    type Target = Vec<SystemInterfacePinName>;
    fn deref(&self) -> &Vec<SystemInterfacePinName> {
        &self.0
    }
}
impl ::std::convert::From<SystemInterfacePinNameSet> for Vec<SystemInterfacePinName> {
    fn from(value: SystemInterfacePinNameSet) -> Self {
        value.0
    }
}
impl ::std::convert::From<Vec<SystemInterfacePinName>> for SystemInterfacePinNameSet {
    fn from(value: Vec<SystemInterfacePinName>) -> Self {
        Self(value)
    }
}
/**Pad number of a schematic pin as the compiled schematic netlist reports it
(kicad_monkey's terminal `pin`): never empty, because a terminal with an
empty pin is skipped (`interface_extractor.py:137-138`) and KiCad's `~`
placeholder is read as empty (kicad_monkey 2026.9.7
`kicad_netlist_compiler.py:406-408`). Always a string: `01`, `1` and `A1`
are distinct (`CONTRACTS.md` §2.4).*/
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Pad number of a schematic pin as the compiled schematic netlist reports it\n(kicad_monkey's terminal `pin`): never empty, because a terminal with an\nempty pin is skipped (`interface_extractor.py:137-138`) and KiCad's `~`\nplaceholder is read as empty (kicad_monkey 2026.9.7\n`kicad_netlist_compiler.py:406-408`). Always a string: `01`, `1` and `A1`\nare distinct (`CONTRACTS.md` §2.4).",
///  "type": "string",
///  "minLength": 1
///}
/// ```
/// </details>
#[derive(::serde::Serialize, Clone, Debug, Eq, Hash, Ord, PartialEq, PartialOrd)]
#[serde(transparent)]
pub struct SystemInterfacePinPad(::std::string::String);
impl ::std::ops::Deref for SystemInterfacePinPad {
    type Target = ::std::string::String;
    fn deref(&self) -> &::std::string::String {
        &self.0
    }
}
impl ::std::convert::From<SystemInterfacePinPad> for ::std::string::String {
    fn from(value: SystemInterfacePinPad) -> Self {
        value.0
    }
}
impl ::std::str::FromStr for SystemInterfacePinPad {
    type Err = self::error::ConversionError;
    fn from_str(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        if value.chars().count() < 1usize {
            return Err("shorter than 1 characters".into());
        }
        Ok(Self(value.to_string()))
    }
}
impl ::std::convert::TryFrom<&str> for SystemInterfacePinPad {
    type Error = self::error::ConversionError;
    fn try_from(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<&::std::string::String> for SystemInterfacePinPad {
    type Error = self::error::ConversionError;
    fn try_from(
        value: &::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<::std::string::String> for SystemInterfacePinPad {
    type Error = self::error::ConversionError;
    fn try_from(
        value: ::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl<'de> ::serde::Deserialize<'de> for SystemInterfacePinPad {
    fn deserialize<D>(deserializer: D) -> ::std::result::Result<Self, D::Error>
    where
        D: ::serde::Deserializer<'de>,
    {
        ::std::string::String::deserialize(deserializer)?
            .parse()
            .map_err(|e: self::error::ConversionError| {
                <D::Error as ::serde::de::Error>::custom(e.to_string())
            })
    }
}
/**Electrical type of a schematic pin as the compiled netlist reports it:
KiCad's pin type token, lower case, as the symbol file writes it
(kicad_monkey 2026.9.7 `kicad_sch_enums.py:12-37`, `PinElectricalType`;
the netlist copies its value, `kicad_netlist_compiler.py:1086-1092`). A
library pin with no type reads as `unspecified`; the pre-2021 token
`unconnected` reads as `no_connect`. Not the semantic index's upper-case
spelling.*/
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Electrical type of a schematic pin as the compiled netlist reports it:\nKiCad's pin type token, lower case, as the symbol file writes it\n(kicad_monkey 2026.9.7 `kicad_sch_enums.py:12-37`, `PinElectricalType`;\nthe netlist copies its value, `kicad_netlist_compiler.py:1086-1092`). A\nlibrary pin with no type reads as `unspecified`; the pre-2021 token\n`unconnected` reads as `no_connect`. Not the semantic index's upper-case\nspelling.",
///  "type": "string",
///  "enum": [
///    "input",
///    "output",
///    "bidirectional",
///    "tri_state",
///    "passive",
///    "free",
///    "unspecified",
///    "power_in",
///    "power_out",
///    "open_collector",
///    "open_emitter",
///    "no_connect"
///  ]
///}
/// ```
/// </details>
#[derive(
    ::serde::Deserialize,
    ::serde::Serialize,
    Clone,
    Copy,
    Debug,
    Eq,
    Hash,
    Ord,
    PartialEq,
    PartialOrd,
)]
pub enum SystemInterfacePinType {
    #[serde(rename = "input")]
    Input,
    #[serde(rename = "output")]
    Output,
    #[serde(rename = "bidirectional")]
    Bidirectional,
    #[serde(rename = "tri_state")]
    TriState,
    #[serde(rename = "passive")]
    Passive,
    #[serde(rename = "free")]
    Free,
    #[serde(rename = "unspecified")]
    Unspecified,
    #[serde(rename = "power_in")]
    PowerIn,
    #[serde(rename = "power_out")]
    PowerOut,
    #[serde(rename = "open_collector")]
    OpenCollector,
    #[serde(rename = "open_emitter")]
    OpenEmitter,
    #[serde(rename = "no_connect")]
    NoConnect,
}
impl ::std::fmt::Display for SystemInterfacePinType {
    fn fmt(&self, f: &mut ::std::fmt::Formatter<'_>) -> ::std::fmt::Result {
        match *self {
            Self::Input => f.write_str("input"),
            Self::Output => f.write_str("output"),
            Self::Bidirectional => f.write_str("bidirectional"),
            Self::TriState => f.write_str("tri_state"),
            Self::Passive => f.write_str("passive"),
            Self::Free => f.write_str("free"),
            Self::Unspecified => f.write_str("unspecified"),
            Self::PowerIn => f.write_str("power_in"),
            Self::PowerOut => f.write_str("power_out"),
            Self::OpenCollector => f.write_str("open_collector"),
            Self::OpenEmitter => f.write_str("open_emitter"),
            Self::NoConnect => f.write_str("no_connect"),
        }
    }
}
impl ::std::str::FromStr for SystemInterfacePinType {
    type Err = self::error::ConversionError;
    fn from_str(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        match value {
            "input" => Ok(Self::Input),
            "output" => Ok(Self::Output),
            "bidirectional" => Ok(Self::Bidirectional),
            "tri_state" => Ok(Self::TriState),
            "passive" => Ok(Self::Passive),
            "free" => Ok(Self::Free),
            "unspecified" => Ok(Self::Unspecified),
            "power_in" => Ok(Self::PowerIn),
            "power_out" => Ok(Self::PowerOut),
            "open_collector" => Ok(Self::OpenCollector),
            "open_emitter" => Ok(Self::OpenEmitter),
            "no_connect" => Ok(Self::NoConnect),
            _ => Err("invalid value".into()),
        }
    }
}
impl ::std::convert::TryFrom<&str> for SystemInterfacePinType {
    type Error = self::error::ConversionError;
    fn try_from(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<&::std::string::String> for SystemInterfacePinType {
    type Error = self::error::ConversionError;
    fn try_from(
        value: &::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<::std::string::String> for SystemInterfacePinType {
    type Error = self::error::ConversionError;
    fn try_from(
        value: ::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
/**A non-empty set of pin electrical types, sorted in code point order of
their string values, without duplicates (`interface_extractor.py:428`).*/
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A non-empty set of pin electrical types, sorted in code point order of\ntheir string values, without duplicates (`interface_extractor.py:428`).",
///  "type": "array",
///  "items": {
///    "$ref": "#/$defs/SystemInterfacePinType"
///  },
///  "minItems": 1,
///  "uniqueItems": true
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(transparent)]
pub struct SystemInterfacePinTypeSet(pub Vec<SystemInterfacePinType>);
impl ::std::ops::Deref for SystemInterfacePinTypeSet {
    type Target = Vec<SystemInterfacePinType>;
    fn deref(&self) -> &Vec<SystemInterfacePinType> {
        &self.0
    }
}
impl ::std::convert::From<SystemInterfacePinTypeSet> for Vec<SystemInterfacePinType> {
    fn from(value: SystemInterfacePinTypeSet) -> Self {
        value.0
    }
}
impl ::std::convert::From<Vec<SystemInterfacePinType>> for SystemInterfacePinTypeSet {
    fn from(value: Vec<SystemInterfacePinType>) -> Self {
        Self(value)
    }
}
/**Three unitless factors `[x, y, z]`, each rounded to 1e-4 as `_round` does
(`interface_extractor.py:168-170`).*/
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Three unitless factors `[x, y, z]`, each rounded to 1e-4 as `_round` does\n(`interface_extractor.py:168-170`).",
///  "type": "array",
///  "items": {
///    "type": "number"
///  },
///  "maxItems": 3,
///  "minItems": 3
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(transparent)]
pub struct SystemInterfaceScaleTriple(pub [f64; 3usize]);
impl ::std::ops::Deref for SystemInterfaceScaleTriple {
    type Target = [f64; 3usize];
    fn deref(&self) -> &[f64; 3usize] {
        &self.0
    }
}
impl ::std::convert::From<SystemInterfaceScaleTriple> for [f64; 3usize] {
    fn from(value: SystemInterfaceScaleTriple) -> Self {
        value.0
    }
}
impl ::std::convert::From<[f64; 3usize]> for SystemInterfaceScaleTriple {
    fn from(value: [f64; 3usize]) -> Self {
        Self(value)
    }
}
/**One project's System Builder interface: every placed symbol reference with
pins, keyed by occurrence, with the schematic nets of each pin, the board
pad nets for the PCB-sync warning, the footprint geometry, the board
thickness and outline, extraction diagnostics, and a digest over all of
those facts. A project with no board has `hasPcb` false and every board
field null. The bundle member is a pure function of the parsed sources: it
carries `digest` but not `projectId`, `commit` or `extractor`.*/
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "title": "System interface v1",
///  "description": "One project's System Builder interface: every placed symbol reference with\npins, keyed by occurrence, with the schematic nets of each pin, the board\npad nets for the PCB-sync warning, the footprint geometry, the board\nthickness and outline, extraction diagnostics, and a digest over all of\nthose facts. A project with no board has `hasPcb` false and every board\nfield null. The bundle member is a pure function of the parsed sources: it\ncarries `digest` but not `projectId`, `commit` or `extractor`.",
///  "type": "object",
///  "required": [
///    "boardOutlineMm",
///    "boardThicknessMm",
///    "components",
///    "diagnostics",
///    "digest",
///    "hasPcb",
///    "schema"
///  ],
///  "properties": {
///    "boardOutlineMm": {
///      "description": "Axis-aligned bounds of the board outline in the board frame (+y up),\nextractor v8 (`interface_extractor.py:304-321`, `:459`;\n`CONTRACTS_P2.md` §14.6). Null when there is no board, or when the board\nhas no Edge.Cuts graphic and no items with bounds.",
///      "oneOf": [
///        {
///          "$ref": "#/$defs/SystemInterfaceBoardOutline"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "boardThicknessMm": {
///      "description": "Board thickness in millimetres from the board's `(general (thickness …))`,\nrounded to 1e-4 mm (`interface_extractor.py:458`). Null when there is no\nboard, or when the board's thickness is missing or zero.",
///      "oneOf": [
///        {
///          "type": "number"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "commit": {
///      "description": "Git commit the artifact was extracted at (`interface_extractor.py:455`,\nfrom `extract_for_revision` at `:478`). Absent in the bundle member,\nwhich is keyed by revision key, not by commit. Null when the extractor\nran on a working tree without a commit (`commit=None` passed to\n`extract_interface`, as the test suite does); the stored artifacts always hold\na 40-digit SHA-1 (`system_interface_artifacts.commit` check,\n`backend/app/services/workspace_migrations/m026_system_builder.py:186`).\nNot digested.",
///      "oneOf": [
///        {
///          "$ref": "#/$defs/GitObjectId"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "components": {
///      "description": "Every placed symbol reference that has at least one schematic pin, one\nentry per reference (all units of a multi-unit symbol together), sorted\nby `reference` in natural order (conventions.md §9, `_natural`,\n`interface_extractor.py:89-92`, `:391`); `reference` is unique. A placed\nsymbol counts when it has a `lib_id` and an instance record for its sheet\npath with a non-empty reference (`:104-120`). Virtual references starting\nwith `#` are excluded; unannotated references (containing `?`) are\nincluded. Empty when no symbol has pins.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemInterfaceComponent"
///      }
///    },
///    "diagnostics": {
///      "description": "Extraction diagnostics, sorted by `code`, then `portKey`, then `pad`\n(null as the empty string), each in code point order\n(`interface_extractor.py:461-463`). Empty when there are none.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemInterfaceDiagnostic"
///      }
///    },
///    "digest": {
///      "description": "SHA-256 over the canonical JSON of this document without `digest`,\n`extractor`, `projectId` and `commit` (`interface_digest`,\n`interface_extractor.py:52-62`, `:465`). Two revisions with the same\ninterface facts have the same digest whatever their project, commit or\nextractor build. The Rust producer computes it over the same bytes\nPython does (field map, \"Digest\").",
///      "$ref": "#/$defs/SystemInterfaceDigest"
///    },
///    "extractor": {
///      "description": "Which extractor produced the artifact (`interface_extractor.py:456`).\nAbsent in the bundle member, whose generator `bundle.json` records.\nSystem Builder keys its artifact cache by `extractor.version`\n(`systems/store_reviews.py:380`). Not digested.",
///      "$ref": "#/$defs/SystemInterfaceExtractor"
///    },
///    "hasPcb": {
///      "description": "Whether the design has a board: the configured `.kicad_pcb` exists\n(`interface_extractor.py:380-382`, `:457`). When false, `boardThicknessMm`,\n`boardOutlineMm`, every `pcbNets` and every `geometry` are null.",
///      "type": "boolean"
///    },
///    "projectId": {
///      "description": "Prism project id the artifact was extracted for, `str(project.id)`\n(`interface_extractor.py:454`, from `extract_for_revision` at `:477`).\nAbsent in the bundle member, which does not know the project; present in\nevery artifact the extractor writes and in every artifact System Builder\nstores or serves (`systems/store_reviews.py:379`, read by the frontend's\n`InstanceInterface.projectId`, `frontend/src/types/system.ts:380`). Not\ndigested.",
///      "type": "string",
///      "minLength": 1
///    },
///    "schema": {
///      "description": "Schema id (`interface_extractor.py:37`), unchanged since extractor version 1. It is part of the digested body.",
///      "type": "string",
///      "const": "prism.system_interface.v1"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemInterfaceV1 {
    ///Schema id (`interface_extractor.py:37`), unchanged since extractor version 1. It is part of the digested body.
    pub schema: ::std::string::String,
    /**Prism project id the artifact was extracted for, `str(project.id)`
    (`interface_extractor.py:454`, from `extract_for_revision` at `:477`).
    Absent in the bundle member, which does not know the project; present in
    every artifact the extractor writes and in every artifact System Builder
    stores or serves (`systems/store_reviews.py:379`, read by the frontend's
    `InstanceInterface.projectId`, `frontend/src/types/system.ts:380`). Not
    digested.*/
    #[serde(
        rename = "projectId",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub project_id: ::std::option::Option<SystemInterfaceV1ProjectId>,
    /**Git commit the artifact was extracted at (`interface_extractor.py:455`,
    from `extract_for_revision` at `:478`). Absent in the bundle member,
    which is keyed by revision key, not by commit. Null when the extractor
    ran on a working tree without a commit (`commit=None` passed to
    `extract_interface`, as the test suite does); the stored artifacts always hold
    a 40-digit SHA-1 (`system_interface_artifacts.commit` check,
    `backend/app/services/workspace_migrations/m026_system_builder.py:186`).
    Not digested.*/
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub commit: ::std::option::Option<GitObjectId>,
    /**Which extractor produced the artifact (`interface_extractor.py:456`).
    Absent in the bundle member, whose generator `bundle.json` records.
    System Builder keys its artifact cache by `extractor.version`
    (`systems/store_reviews.py:380`). Not digested.*/
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub extractor: ::std::option::Option<SystemInterfaceExtractor>,
    /**Whether the design has a board: the configured `.kicad_pcb` exists
    (`interface_extractor.py:380-382`, `:457`). When false, `boardThicknessMm`,
    `boardOutlineMm`, every `pcbNets` and every `geometry` are null.*/
    #[serde(rename = "hasPcb")]
    pub has_pcb: bool,
    /**Board thickness in millimetres from the board's `(general (thickness …))`,
    rounded to 1e-4 mm (`interface_extractor.py:458`). Null when there is no
    board, or when the board's thickness is missing or zero.*/
    #[serde(rename = "boardThicknessMm")]
    pub board_thickness_mm: ::std::option::Option<f64>,
    /**Axis-aligned bounds of the board outline in the board frame (+y up),
    extractor v8 (`interface_extractor.py:304-321`, `:459`;
    `CONTRACTS_P2.md` §14.6). Null when there is no board, or when the board
    has no Edge.Cuts graphic and no items with bounds.*/
    #[serde(rename = "boardOutlineMm")]
    pub board_outline_mm: ::std::option::Option<SystemInterfaceBoardOutline>,
    /**Every placed symbol reference that has at least one schematic pin, one
    entry per reference (all units of a multi-unit symbol together), sorted
    by `reference` in natural order (conventions.md §9, `_natural`,
    `interface_extractor.py:89-92`, `:391`); `reference` is unique. A placed
    symbol counts when it has a `lib_id` and an instance record for its sheet
    path with a non-empty reference (`:104-120`). Virtual references starting
    with `#` are excluded; unannotated references (containing `?`) are
    included. Empty when no symbol has pins.*/
    pub components: ::std::vec::Vec<SystemInterfaceComponent>,
    /**Extraction diagnostics, sorted by `code`, then `portKey`, then `pad`
    (null as the empty string), each in code point order
    (`interface_extractor.py:461-463`). Empty when there are none.*/
    pub diagnostics: ::std::vec::Vec<SystemInterfaceDiagnostic>,
    /**SHA-256 over the canonical JSON of this document without `digest`,
    `extractor`, `projectId` and `commit` (`interface_digest`,
    `interface_extractor.py:52-62`, `:465`). Two revisions with the same
    interface facts have the same digest whatever their project, commit or
    extractor build. The Rust producer computes it over the same bytes
    Python does (field map, "Digest").*/
    pub digest: SystemInterfaceDigest,
}
/**Prism project id the artifact was extracted for, `str(project.id)`
(`interface_extractor.py:454`, from `extract_for_revision` at `:477`).
Absent in the bundle member, which does not know the project; present in
every artifact the extractor writes and in every artifact System Builder
stores or serves (`systems/store_reviews.py:379`, read by the frontend's
`InstanceInterface.projectId`, `frontend/src/types/system.ts:380`). Not
digested.*/
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Prism project id the artifact was extracted for, `str(project.id)`\n(`interface_extractor.py:454`, from `extract_for_revision` at `:477`).\nAbsent in the bundle member, which does not know the project; present in\nevery artifact the extractor writes and in every artifact System Builder\nstores or serves (`systems/store_reviews.py:379`, read by the frontend's\n`InstanceInterface.projectId`, `frontend/src/types/system.ts:380`). Not\ndigested.",
///  "type": "string",
///  "minLength": 1
///}
/// ```
/// </details>
#[derive(::serde::Serialize, Clone, Debug, Eq, Hash, Ord, PartialEq, PartialOrd)]
#[serde(transparent)]
pub struct SystemInterfaceV1ProjectId(::std::string::String);
impl ::std::ops::Deref for SystemInterfaceV1ProjectId {
    type Target = ::std::string::String;
    fn deref(&self) -> &::std::string::String {
        &self.0
    }
}
impl ::std::convert::From<SystemInterfaceV1ProjectId> for ::std::string::String {
    fn from(value: SystemInterfaceV1ProjectId) -> Self {
        value.0
    }
}
impl ::std::str::FromStr for SystemInterfaceV1ProjectId {
    type Err = self::error::ConversionError;
    fn from_str(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        if value.chars().count() < 1usize {
            return Err("shorter than 1 characters".into());
        }
        Ok(Self(value.to_string()))
    }
}
impl ::std::convert::TryFrom<&str> for SystemInterfaceV1ProjectId {
    type Error = self::error::ConversionError;
    fn try_from(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<&::std::string::String> for SystemInterfaceV1ProjectId {
    type Error = self::error::ConversionError;
    fn try_from(
        value: &::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<::std::string::String> for SystemInterfaceV1ProjectId {
    type Error = self::error::ConversionError;
    fn try_from(
        value: ::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl<'de> ::serde::Deserialize<'de> for SystemInterfaceV1ProjectId {
    fn deserialize<D>(deserializer: D) -> ::std::result::Result<Self, D::Error>
    where
        D: ::serde::Deserializer<'de>,
    {
        ::std::string::String::deserialize(deserializer)?
            .parse()
            .map_err(|e: self::error::ConversionError| {
                <D::Error as ::serde::de::Error>::custom(e.to_string())
            })
    }
}
///How a mated pair's keys relate (D16).
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "How a mated pair's keys relate (D16).",
///  "type": "string",
///  "enum": [
///    "aligned",
///    "opposite",
///    "either"
///  ]
///}
/// ```
/// </details>
#[derive(
    ::serde::Deserialize,
    ::serde::Serialize,
    Clone,
    Copy,
    Debug,
    Eq,
    Hash,
    Ord,
    PartialEq,
    PartialOrd,
)]
pub enum SystemKeyRelation {
    #[serde(rename = "aligned")]
    Aligned,
    #[serde(rename = "opposite")]
    Opposite,
    #[serde(rename = "either")]
    Either,
}
impl ::std::fmt::Display for SystemKeyRelation {
    fn fmt(&self, f: &mut ::std::fmt::Formatter<'_>) -> ::std::fmt::Result {
        match *self {
            Self::Aligned => f.write_str("aligned"),
            Self::Opposite => f.write_str("opposite"),
            Self::Either => f.write_str("either"),
        }
    }
}
impl ::std::str::FromStr for SystemKeyRelation {
    type Err = self::error::ConversionError;
    fn from_str(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        match value {
            "aligned" => Ok(Self::Aligned),
            "opposite" => Ok(Self::Opposite),
            "either" => Ok(Self::Either),
            _ => Err("invalid value".into()),
        }
    }
}
impl ::std::convert::TryFrom<&str> for SystemKeyRelation {
    type Error = self::error::ConversionError;
    fn try_from(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<&::std::string::String> for SystemKeyRelation {
    type Error = self::error::ConversionError;
    fn try_from(
        value: &::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<::std::string::String> for SystemKeyRelation {
    type Error = self::error::ConversionError;
    fn try_from(
        value: ::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
///An axis-aligned box, mm.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "An axis-aligned box, mm.",
///  "type": "object",
///  "required": [
///    "maxMm",
///    "minMm"
///  ],
///  "properties": {
///    "maxMm": {
///      "description": "The greatest corner, in axis order `[x, y, z]`.",
///      "type": "array",
///      "items": {
///        "type": "number"
///      }
///    },
///    "minMm": {
///      "description": "The least corner, in axis order `[x, y, z]`.",
///      "type": "array",
///      "items": {
///        "type": "number"
///      }
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemModelBox {
    ///The least corner, in axis order `[x, y, z]`.
    #[serde(rename = "minMm")]
    pub min_mm: ::std::vec::Vec<f64>,
    ///The greatest corner, in axis order `[x, y, z]`.
    #[serde(rename = "maxMm")]
    pub max_mm: ::std::vec::Vec<f64>,
}
///The edited system and the releases that contain it.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "The edited system and the releases that contain it.",
///  "type": "object",
///  "required": [
///    "system"
///  ],
///  "properties": {
///    "containing": {
///      "description": "Every release (`systemId@number`) that contains the system at any depth, in any order.",
///      "type": "array",
///      "items": {
///        "type": "string"
///      }
///    },
///    "system": {
///      "description": "The system's id.",
///      "type": "string"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemNesting {
    ///The system's id.
    pub system: ::std::string::String,
    ///Every release (`systemId@number`) that contains the system at any depth, in any order.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub containing: ::std::option::Option<::std::vec::Vec<::std::string::String>>,
}
///What an occurrence places.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "What an occurrence places.",
///  "type": "string",
///  "enum": [
///    "board",
///    "device",
///    "package"
///  ]
///}
/// ```
/// </details>
#[derive(
    ::serde::Deserialize,
    ::serde::Serialize,
    Clone,
    Copy,
    Debug,
    Eq,
    Hash,
    Ord,
    PartialEq,
    PartialOrd,
)]
pub enum SystemOccurrenceKind {
    #[serde(rename = "board")]
    Board,
    #[serde(rename = "device")]
    Device,
    #[serde(rename = "package")]
    Package,
}
impl ::std::fmt::Display for SystemOccurrenceKind {
    fn fmt(&self, f: &mut ::std::fmt::Formatter<'_>) -> ::std::fmt::Result {
        match *self {
            Self::Board => f.write_str("board"),
            Self::Device => f.write_str("device"),
            Self::Package => f.write_str("package"),
        }
    }
}
impl ::std::str::FromStr for SystemOccurrenceKind {
    type Err = self::error::ConversionError;
    fn from_str(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        match value {
            "board" => Ok(Self::Board),
            "device" => Ok(Self::Device),
            "package" => Ok(Self::Package),
            _ => Err("invalid value".into()),
        }
    }
}
impl ::std::convert::TryFrom<&str> for SystemOccurrenceKind {
    type Error = self::error::ConversionError;
    fn try_from(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<&::std::string::String> for SystemOccurrenceKind {
    type Error = self::error::ConversionError;
    fn try_from(
        value: &::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<::std::string::String> for SystemOccurrenceKind {
    type Error = self::error::ConversionError;
    fn try_from(
        value: ::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
///One engine operation.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "One engine operation.",
///  "oneOf": [
///    {
///      "description": "Apply an op batch.",
///      "$ref": "#/$defs/SystemApplyOperation"
///    },
///    {
///      "description": "Derive the view.",
///      "$ref": "#/$defs/SystemViewOperation"
///    },
///    {
///      "description": "Trace a pin.",
///      "$ref": "#/$defs/SystemTraceOperation"
///    },
///    {
///      "description": "Review changes.",
///      "$ref": "#/$defs/SystemChangesOperation"
///    },
///    {
///      "description": "Check and freeze a release.",
///      "$ref": "#/$defs/SystemReleaseOperation"
///    }
///  ]
///}
/// ```
/// </details>
#[derive(::serde::Serialize, Clone, Debug)]
#[serde(untagged)]
#[allow(
    clippy::large_enum_variant,
    reason = "generated: a union holds its variants inline, as the contract does"
)]
pub enum SystemOperation {
    ApplyOperation(SystemApplyOperation),
    ViewOperation(SystemViewOperation),
    TraceOperation(SystemTraceOperation),
    ChangesOperation(SystemChangesOperation),
    ReleaseOperation(SystemReleaseOperation),
}
impl ::std::convert::From<SystemApplyOperation> for SystemOperation {
    fn from(value: SystemApplyOperation) -> Self {
        Self::ApplyOperation(value)
    }
}
impl ::std::convert::From<SystemViewOperation> for SystemOperation {
    fn from(value: SystemViewOperation) -> Self {
        Self::ViewOperation(value)
    }
}
impl ::std::convert::From<SystemTraceOperation> for SystemOperation {
    fn from(value: SystemTraceOperation) -> Self {
        Self::TraceOperation(value)
    }
}
impl ::std::convert::From<SystemChangesOperation> for SystemOperation {
    fn from(value: SystemChangesOperation) -> Self {
        Self::ChangesOperation(value)
    }
}
impl ::std::convert::From<SystemReleaseOperation> for SystemOperation {
    fn from(value: SystemReleaseOperation) -> Self {
        Self::ReleaseOperation(value)
    }
}
///A pad in its connector's frame, mm.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A pad in its connector's frame, mm.",
///  "type": "object",
///  "required": [
///    "pin",
///    "x",
///    "y"
///  ],
///  "properties": {
///    "pin": {
///      "description": "The pin number the pad belongs to.",
///      "type": "string"
///    },
///    "x": {
///      "description": "X, mm.",
///      "type": "number"
///    },
///    "y": {
///      "description": "Y, mm.",
///      "type": "number"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemPad {
    ///The pin number the pad belongs to.
    pub pin: ::std::string::String,
    ///X, mm.
    pub x: f64,
    ///Y, mm.
    pub y: f64,
}
///Pair data seen from one part (D16, D29).
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Pair data seen from one part (D16, D29).",
///  "type": "object",
///  "properties": {
///    "keyRelation": {
///      "description": "How the keys relate; absent when unset.",
///      "$ref": "#/$defs/SystemKeyRelation"
///    },
///    "matedGapMm": {
///      "description": "The mated gap, mm; absent when unset.",
///      "type": "number"
///    },
///    "matedGapTolMm": {
///      "description": "The mated gap's tolerance, mm; absent when unset.",
///      "type": "number"
///    },
///    "pinMap": {
///      "description": "This part's pin → the partner's pin, keys in the catalog's order; absent when there is none.",
///      "$ref": "#/$defs/RecordString"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemPair {
    ///The mated gap, mm; absent when unset.
    #[serde(
        rename = "matedGapMm",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub mated_gap_mm: ::std::option::Option<f64>,
    ///The mated gap's tolerance, mm; absent when unset.
    #[serde(
        rename = "matedGapTolMm",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub mated_gap_tol_mm: ::std::option::Option<f64>,
    ///How the keys relate; absent when unset.
    #[serde(
        rename = "keyRelation",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub key_relation: ::std::option::Option<SystemKeyRelation>,
    ///This part's pin → the partner's pin, keys in the catalog's order; absent when there is none.
    #[serde(
        rename = "pinMap",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub pin_map: ::std::option::Option<RecordString>,
}
impl ::std::default::Default for SystemPair {
    fn default() -> Self {
        Self {
            key_relation: Default::default(),
            mated_gap_mm: Default::default(),
            mated_gap_tol_mm: Default::default(),
            pin_map: Default::default(),
        }
    }
}
///A catalog part.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A catalog part.",
///  "type": "object",
///  "required": [
///    "componentId",
///    "connector",
///    "mpn"
///  ],
///  "properties": {
///    "componentId": {
///      "description": "The catalog component.",
///      "type": "string"
///    },
///    "connector": {
///      "description": "Whether its category files it as a connector.",
///      "type": "boolean"
///    },
///    "datum": {
///      "description": "Its connector datum; absent when it has none or it cannot be read.",
///      "$ref": "#/$defs/SystemDatum"
///    },
///    "datumError": {
///      "description": "Why the datum cannot be read; absent when it can or there is none.",
///      "type": "string"
///    },
///    "footprintDatums": {
///      "description": "Footprint id → its datum for connectors placed with that footprint (D61); it wins over\n`datum`. A board footprint matches a key by its full `Lib:Name` id first, then a key that is\nonly the name, then the one key whose name after the colon is the same. Absent when none.",
///      "$ref": "#/$defs/RecordSystemFootprintDatum"
///    },
///    "harness": {
///      "description": "Its harness fields (catalog migration 15); absent when it has no harness role.",
///      "$ref": "#/$defs/SystemPartHarness"
///    },
///    "manufacturer": {
///      "description": "The manufacturer; absent when it has none.",
///      "type": "string"
///    },
///    "mount": {
///      "description": "`board`, `panel` or `cable` (D30); absent when unset.",
///      "type": "string"
///    },
///    "mpn": {
///      "description": "The MPN as the catalog files it.",
///      "type": "string"
///    },
///    "name": {
///      "description": "The part name; absent when it has none.",
///      "type": "string"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemPart {
    ///The catalog component.
    #[serde(rename = "componentId")]
    pub component_id: ::std::string::String,
    ///The MPN as the catalog files it.
    pub mpn: ::std::string::String,
    ///The part name; absent when it has none.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub name: ::std::option::Option<::std::string::String>,
    ///The manufacturer; absent when it has none.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub manufacturer: ::std::option::Option<::std::string::String>,
    ///Whether its category files it as a connector.
    pub connector: bool,
    ///`board`, `panel` or `cable` (D30); absent when unset.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub mount: ::std::option::Option<::std::string::String>,
    ///Its connector datum; absent when it has none or it cannot be read.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub datum: ::std::option::Option<SystemDatum>,
    ///Why the datum cannot be read; absent when it can or there is none.
    #[serde(
        rename = "datumError",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub datum_error: ::std::option::Option<::std::string::String>,
    /**Footprint id → its datum for connectors placed with that footprint (D61); it wins over
    `datum`. A board footprint matches a key by its full `Lib:Name` id first, then a key that is
    only the name, then the one key whose name after the colon is the same. Absent when none.*/
    #[serde(
        rename = "footprintDatums",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub footprint_datums: ::std::option::Option<RecordSystemFootprintDatum>,
    ///Its harness fields (catalog migration 15); absent when it has no harness role.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub harness: ::std::option::Option<SystemPartHarness>,
}
///A part's harness fields, as `harness_fields.harness_facts` reads them (PHASE2-DESIGN §5).
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A part's harness fields, as `harness_fields.harness_facts` reads them (PHASE2-DESIGN §5).",
///  "type": "object",
///  "required": [
///    "role"
///  ],
///  "properties": {
///    "cavities": {
///      "description": "How many cavities a housing has; absent when unset.",
///      "type": "integer",
///      "maximum": 2147483647.0,
///      "minimum": -2147483648.0
///    },
///    "conductors": {
///      "description": "How many wires a cable carries; absent when unset.",
///      "type": "integer",
///      "maximum": 2147483647.0,
///      "minimum": -2147483648.0
///    },
///    "contactFamily": {
///      "description": "The contact family a housing takes or a contact belongs to; absent when unset.",
///      "type": "string"
///    },
///    "contactResistanceMohm": {
///      "description": "Contact resistance per mated contact, in milliohms; absent when unset.",
///      "type": "number"
///    },
///    "currentRatingA": {
///      "description": "Rated continuous current per contact or conductor, in amps; absent when unset.",
///      "type": "number"
///    },
///    "dcResistanceOhmPerM": {
///      "description": "Conductor DC resistance, in ohms per metre at 20 °C; absent when unset.",
///      "type": "number"
///    },
///    "diameterMaxMm": {
///      "description": "Maximum bundle diameter a covering fits, in mm; absent when unset.",
///      "type": "number"
///    },
///    "diameterMinMm": {
///      "description": "Minimum bundle diameter a covering fits, in mm; absent when unset.",
///      "type": "number"
///    },
///    "gaugeMaxAwg": {
///      "description": "The thinnest gauge a contact takes, as filed; absent when unset.",
///      "type": "string"
///    },
///    "gaugeMinAwg": {
///      "description": "The thickest gauge a contact takes, as filed; absent when unset.",
///      "type": "string"
///    },
///    "odMm": {
///      "description": "A wire's or cable's outer diameter in mm, for the bend check (D56); absent when unset.",
///      "type": "number"
///    },
///    "role": {
///      "description": "`housing`, `contact`, `cable` or another harness role.",
///      "type": "string"
///    },
///    "shielded": {
///      "description": "Whether a cable has a shield; absent when unset.",
///      "type": "boolean"
///    },
///    "shrinkRatio": {
///      "description": "Heat-shrink recovery ratio; absent when unset.",
///      "type": "number"
///    },
///    "tempRatingC": {
///      "description": "Maximum rated operating temperature, in °C; absent when unset.",
///      "type": "number"
///    },
///    "voltageRatingV": {
///      "description": "Rated working voltage, in volts; absent when unset.",
///      "type": "number"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemPartHarness {
    ///`housing`, `contact`, `cable` or another harness role.
    pub role: ::std::string::String,
    ///How many cavities a housing has; absent when unset.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub cavities: ::std::option::Option<i32>,
    ///The contact family a housing takes or a contact belongs to; absent when unset.
    #[serde(
        rename = "contactFamily",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub contact_family: ::std::option::Option<::std::string::String>,
    ///The thickest gauge a contact takes, as filed; absent when unset.
    #[serde(
        rename = "gaugeMinAwg",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub gauge_min_awg: ::std::option::Option<::std::string::String>,
    ///The thinnest gauge a contact takes, as filed; absent when unset.
    #[serde(
        rename = "gaugeMaxAwg",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub gauge_max_awg: ::std::option::Option<::std::string::String>,
    ///How many wires a cable carries; absent when unset.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub conductors: ::std::option::Option<i32>,
    ///A wire's or cable's outer diameter in mm, for the bend check (D56); absent when unset.
    #[serde(
        rename = "odMm",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub od_mm: ::std::option::Option<f64>,
    ///Whether a cable has a shield; absent when unset.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub shielded: ::std::option::Option<bool>,
    ///Minimum bundle diameter a covering fits, in mm; absent when unset.
    #[serde(
        rename = "diameterMinMm",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub diameter_min_mm: ::std::option::Option<f64>,
    ///Maximum bundle diameter a covering fits, in mm; absent when unset.
    #[serde(
        rename = "diameterMaxMm",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub diameter_max_mm: ::std::option::Option<f64>,
    ///Heat-shrink recovery ratio; absent when unset.
    #[serde(
        rename = "shrinkRatio",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub shrink_ratio: ::std::option::Option<f64>,
    ///Rated continuous current per contact or conductor, in amps; absent when unset.
    #[serde(
        rename = "currentRatingA",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub current_rating_a: ::std::option::Option<f64>,
    ///Rated working voltage, in volts; absent when unset.
    #[serde(
        rename = "voltageRatingV",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub voltage_rating_v: ::std::option::Option<f64>,
    ///Contact resistance per mated contact, in milliohms; absent when unset.
    #[serde(
        rename = "contactResistanceMohm",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub contact_resistance_mohm: ::std::option::Option<f64>,
    ///Conductor DC resistance, in ohms per metre at 20 °C; absent when unset.
    #[serde(
        rename = "dcResistanceOhmPerM",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub dc_resistance_ohm_per_m: ::std::option::Option<f64>,
    ///Maximum rated operating temperature, in °C; absent when unset.
    #[serde(
        rename = "tempRatingC",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub temp_rating_c: ::std::option::Option<f64>,
}
///A pin as the view shows it.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A pin as the view shows it.",
///  "type": "object",
///  "required": [
///    "name",
///    "net",
///    "number",
///    "type"
///  ],
///  "properties": {
///    "name": {
///      "description": "The pin name; null when the source has none.",
///      "oneOf": [
///        {
///          "type": "string"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "net": {
///      "description": "The board net; null for a device pin or an unconnected one.",
///      "oneOf": [
///        {
///          "type": "string"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "number": {
///      "description": "The pin number.",
///      "type": "string"
///    },
///    "type": {
///      "description": "The electrical type; null when the source has none.",
///      "oneOf": [
///        {
///          "type": "string"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemPin {
    ///The pin number.
    pub number: ::std::string::String,
    ///The pin name; null when the source has none.
    pub name: ::std::option::Option<::std::string::String>,
    ///The electrical type; null when the source has none.
    #[serde(rename = "type")]
    pub type_: ::std::option::Option<::std::string::String>,
    ///The board net; null for a device pin or an unconnected one.
    pub net: ::std::option::Option<::std::string::String>,
}
///A system release as a nesting system reads it.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A system release as a nesting system reads it.",
///  "type": "object",
///  "required": [
///    "exports"
///  ],
///  "properties": {
///    "bodyBoxesMm": {
///      "description": "Each placed body's box in its root body frame, in the release scene's occurrence-id order; absent in releases made before they were frozen, or with no placed body.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemModelBox"
///      }
///    },
///    "contains": {
///      "description": "Every system it contains, at any depth, sorted; absent is none.",
///      "type": "array",
///      "items": {
///        "type": "string"
///      }
///    },
///    "exports": {
///      "description": "Its frozen exports, the package's ports, in the release's order.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemExport"
///      }
///    },
///    "restricted": {
///      "description": "True when the caller is not authorized to read this release.",
///      "type": "boolean"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemRelease {
    ///Its frozen exports, the package's ports, in the release's order.
    pub exports: ::std::vec::Vec<SystemExport>,
    ///Every system it contains, at any depth, sorted; absent is none.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub contains: ::std::option::Option<::std::vec::Vec<::std::string::String>>,
    ///Each placed body's box in its root body frame, in the release scene's occurrence-id order; absent in releases made before they were frozen, or with no placed body.
    #[serde(
        rename = "bodyBoxesMm",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub body_boxes_mm: ::std::option::Option<::std::vec::Vec<SystemModelBox>>,
    ///True when the caller is not authorized to read this release.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub restricted: ::std::option::Option<bool>,
}
///What a release of the document would freeze, and what stops it (PHASE1-DESIGN §8).
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "What a release of the document would freeze, and what stops it (PHASE1-DESIGN §8).",
///  "type": "object",
///  "required": [
///    "document",
///    "kind",
///    "sources",
///    "systemId"
///  ],
///  "properties": {
///    "document": {
///      "description": "The `prism.system.v4` document as JSON text.",
///      "type": "string"
///    },
///    "kind": {
///      "description": "The operation.",
///      "type": "string",
///      "const": "release"
///    },
///    "sources": {
///      "description": "The document's sources.",
///      "$ref": "#/$defs/SystemSources"
///    },
///    "systemId": {
///      "description": "The system's id, to find a package that contains it.",
///      "type": "string"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemReleaseOperation {
    ///The operation.
    pub kind: ::std::string::String,
    ///The `prism.system.v4` document as JSON text.
    pub document: ::std::string::String,
    ///The document's sources.
    pub sources: SystemSources,
    ///The system's id, to find a package that contains it.
    #[serde(rename = "systemId")]
    pub system_id: ::std::string::String,
}
///A finding's severity.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A finding's severity.",
///  "type": "string",
///  "enum": [
///    "error",
///    "warning",
///    "info"
///  ]
///}
/// ```
/// </details>
#[derive(
    ::serde::Deserialize,
    ::serde::Serialize,
    Clone,
    Copy,
    Debug,
    Eq,
    Hash,
    Ord,
    PartialEq,
    PartialOrd,
)]
pub enum SystemSeverity {
    #[serde(rename = "error")]
    Error,
    #[serde(rename = "warning")]
    Warning,
    #[serde(rename = "info")]
    Info,
}
impl ::std::fmt::Display for SystemSeverity {
    fn fmt(&self, f: &mut ::std::fmt::Formatter<'_>) -> ::std::fmt::Result {
        match *self {
            Self::Error => f.write_str("error"),
            Self::Warning => f.write_str("warning"),
            Self::Info => f.write_str("info"),
        }
    }
}
impl ::std::str::FromStr for SystemSeverity {
    type Err = self::error::ConversionError;
    fn from_str(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        match value {
            "error" => Ok(Self::Error),
            "warning" => Ok(Self::Warning),
            "info" => Ok(Self::Info),
            _ => Err("invalid value".into()),
        }
    }
}
impl ::std::convert::TryFrom<&str> for SystemSeverity {
    type Error = self::error::ConversionError;
    fn try_from(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<&::std::string::String> for SystemSeverity {
    type Error = self::error::ConversionError;
    fn try_from(
        value: &::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<::std::string::String> for SystemSeverity {
    type Error = self::error::ConversionError;
    fn try_from(
        value: ::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
/**A pinned or offered source. A board has `projectId`, `commit` and `follow`;
a device `componentId` and `revisionId`; a package `systemId` and `release`.
A change names only the field it moves.*/
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A pinned or offered source. A board has `projectId`, `commit` and `follow`;\na device `componentId` and `revisionId`; a package `systemId` and `release`.\nA change names only the field it moves.",
///  "type": "object",
///  "properties": {
///    "commit": {
///      "description": "The board's commit.",
///      "type": "string"
///    },
///    "componentId": {
///      "description": "The device's catalog component.",
///      "type": "string"
///    },
///    "follow": {
///      "description": "Whether the board's branch tip is offered for review.",
///      "type": "boolean"
///    },
///    "projectId": {
///      "description": "The board's project.",
///      "type": "string"
///    },
///    "release": {
///      "description": "The package's release number.",
///      "type": "integer",
///      "maximum": 2147483647.0,
///      "minimum": 1.0
///    },
///    "revisionId": {
///      "description": "The device's catalog revision.",
///      "type": "string"
///    },
///    "systemId": {
///      "description": "The package's system.",
///      "type": "string"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemSource {
    ///The board's project.
    #[serde(
        rename = "projectId",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub project_id: ::std::option::Option<::std::string::String>,
    ///The board's commit.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub commit: ::std::option::Option<::std::string::String>,
    ///Whether the board's branch tip is offered for review.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub follow: ::std::option::Option<bool>,
    ///The device's catalog component.
    #[serde(
        rename = "componentId",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub component_id: ::std::option::Option<::std::string::String>,
    ///The device's catalog revision.
    #[serde(
        rename = "revisionId",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub revision_id: ::std::option::Option<::std::string::String>,
    ///The package's system.
    #[serde(
        rename = "systemId",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub system_id: ::std::option::Option<::std::string::String>,
    ///The package's release number.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub release: ::std::option::Option<::std::num::NonZeroU64>,
}
impl ::std::default::Default for SystemSource {
    fn default() -> Self {
        Self {
            commit: Default::default(),
            component_id: Default::default(),
            follow: Default::default(),
            project_id: Default::default(),
            release: Default::default(),
            revision_id: Default::default(),
            system_id: Default::default(),
        }
    }
}
///How far a source could be read.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "How far a source could be read.",
///  "type": "string",
///  "enum": [
///    "ready",
///    "pending",
///    "failed",
///    "restricted"
///  ]
///}
/// ```
/// </details>
#[derive(
    ::serde::Deserialize,
    ::serde::Serialize,
    Clone,
    Copy,
    Debug,
    Eq,
    Hash,
    Ord,
    PartialEq,
    PartialOrd,
)]
pub enum SystemSourceStatus {
    #[serde(rename = "ready")]
    Ready,
    #[serde(rename = "pending")]
    Pending,
    #[serde(rename = "failed")]
    Failed,
    #[serde(rename = "restricted")]
    Restricted,
}
impl ::std::fmt::Display for SystemSourceStatus {
    fn fmt(&self, f: &mut ::std::fmt::Formatter<'_>) -> ::std::fmt::Result {
        match *self {
            Self::Ready => f.write_str("ready"),
            Self::Pending => f.write_str("pending"),
            Self::Failed => f.write_str("failed"),
            Self::Restricted => f.write_str("restricted"),
        }
    }
}
impl ::std::str::FromStr for SystemSourceStatus {
    type Err = self::error::ConversionError;
    fn from_str(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        match value {
            "ready" => Ok(Self::Ready),
            "pending" => Ok(Self::Pending),
            "failed" => Ok(Self::Failed),
            "restricted" => Ok(Self::Restricted),
            _ => Err("invalid value".into()),
        }
    }
}
impl ::std::convert::TryFrom<&str> for SystemSourceStatus {
    type Error = self::error::ConversionError;
    fn try_from(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<&::std::string::String> for SystemSourceStatus {
    type Error = self::error::ConversionError;
    fn try_from(
        value: &::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<::std::string::String> for SystemSourceStatus {
    type Error = self::error::ConversionError;
    fn try_from(
        value: ::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
///Every source a request's documents pin or are offered.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Every source a request's documents pin or are offered.",
///  "type": "object",
///  "required": [
///    "boards",
///    "catalog",
///    "latestReleases",
///    "releases",
///    "tips"
///  ],
///  "properties": {
///    "boards": {
///      "description": "Boards; the keys are `projectId@commit`.",
///      "$ref": "#/$defs/RecordSystemBoardSource"
///    },
///    "catalog": {
///      "description": "The catalog facts.",
///      "$ref": "#/$defs/SystemCatalog"
///    },
///    "latestReleases": {
///      "description": "Latest release numbers; the keys are system ids.",
///      "$ref": "#/$defs/RecordInt32"
///    },
///    "releases": {
///      "description": "Releases; the keys are `systemId@release`, and a missing key is a release that does not exist.",
///      "$ref": "#/$defs/RecordSystemRelease"
///    },
///    "tips": {
///      "description": "Branch tips of followed boards; the keys are project ids.",
///      "$ref": "#/$defs/RecordString"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemSources {
    ///Boards; the keys are `projectId@commit`.
    pub boards: RecordSystemBoardSource,
    ///Releases; the keys are `systemId@release`, and a missing key is a release that does not exist.
    pub releases: RecordSystemRelease,
    ///The catalog facts.
    pub catalog: SystemCatalog,
    ///Branch tips of followed boards; the keys are project ids.
    pub tips: RecordString,
    ///Latest release numbers; the keys are system ids.
    #[serde(rename = "latestReleases")]
    pub latest_releases: RecordInt32,
}
///How deep a trace expands inside each board.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "How deep a trace expands inside each board.",
///  "type": "string",
///  "enum": [
///    "connector",
///    "silicon"
///  ]
///}
/// ```
/// </details>
#[derive(
    ::serde::Deserialize,
    ::serde::Serialize,
    Clone,
    Copy,
    Debug,
    Eq,
    Hash,
    Ord,
    PartialEq,
    PartialOrd,
)]
pub enum SystemTraceDepth {
    #[serde(rename = "connector")]
    Connector,
    #[serde(rename = "silicon")]
    Silicon,
}
impl ::std::fmt::Display for SystemTraceDepth {
    fn fmt(&self, f: &mut ::std::fmt::Formatter<'_>) -> ::std::fmt::Result {
        match *self {
            Self::Connector => f.write_str("connector"),
            Self::Silicon => f.write_str("silicon"),
        }
    }
}
impl ::std::str::FromStr for SystemTraceDepth {
    type Err = self::error::ConversionError;
    fn from_str(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        match value {
            "connector" => Ok(Self::Connector),
            "silicon" => Ok(Self::Silicon),
            _ => Err("invalid value".into()),
        }
    }
}
impl ::std::convert::TryFrom<&str> for SystemTraceDepth {
    type Error = self::error::ConversionError;
    fn try_from(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<&::std::string::String> for SystemTraceDepth {
    type Error = self::error::ConversionError;
    fn try_from(
        value: &::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<::std::string::String> for SystemTraceDepth {
    type Error = self::error::ConversionError;
    fn try_from(
        value: ::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
///Trace one pin or net through the system.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Trace one pin or net through the system.",
///  "type": "object",
///  "required": [
///    "document",
///    "kind",
///    "pin",
///    "sources"
///  ],
///  "properties": {
///    "bridgePassives": {
///      "description": "When true at silicon depth, bridge 2-pin non-DNP series passives (R, L, FB, F, D) between non-power nets.",
///      "type": "boolean"
///    },
///    "depth": {
///      "description": "Whether to stop at board connectors (`connector`) or expand to silicon ICs and test points (`silicon`).",
///      "$ref": "#/$defs/SystemTraceDepth"
///    },
///    "document": {
///      "description": "The `prism.system.v4` document as JSON text.",
///      "type": "string"
///    },
///    "frozen": {
///      "description": "The stored views of the releases packages pin, at any depth; the keys are `systemId@release`. The trace goes on inside them.",
///      "$ref": "#/$defs/RecordSystemFrozenView"
///    },
///    "kind": {
///      "description": "The operation.",
///      "type": "string",
///      "const": "trace"
///    },
///    "pin": {
///      "description": "`occurrence/connector/pin`, `occurrence/ref/pin` (silicon depth), or `net:<id>`.",
///      "type": "string"
///    },
///    "sources": {
///      "description": "The document's sources.",
///      "$ref": "#/$defs/SystemSources"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemTraceOperation {
    ///The operation.
    pub kind: ::std::string::String,
    ///The `prism.system.v4` document as JSON text.
    pub document: ::std::string::String,
    ///The document's sources.
    pub sources: SystemSources,
    ///`occurrence/connector/pin`, `occurrence/ref/pin` (silicon depth), or `net:<id>`.
    pub pin: ::std::string::String,
    ///The stored views of the releases packages pin, at any depth; the keys are `systemId@release`. The trace goes on inside them.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub frozen: ::std::option::Option<RecordSystemFrozenView>,
    ///Whether to stop at board connectors (`connector`) or expand to silicon ICs and test points (`silicon`).
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub depth: ::std::option::Option<SystemTraceDepth>,
    ///When true at silicon depth, bridge 2-pin non-DNP series passives (R, L, FB, F, D) between non-power nets.
    #[serde(
        rename = "bridgePassives",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub bridge_passives: ::std::option::Option<bool>,
}
///What to keep of a view.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "What to keep of a view.",
///  "type": "object",
///  "properties": {
///    "connection": {
///      "description": "Only this connection, its nets and findings.",
///      "type": "string"
///    },
///    "net": {
///      "description": "Only the system net with this id, name or label (names ignore case).",
///      "type": "string"
///    },
///    "occurrence": {
///      "description": "Only this occurrence and what touches it.",
///      "type": "string"
///    },
///    "severity": {
///      "description": "Only findings of this severity or worse.",
///      "$ref": "#/$defs/SystemSeverity"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemViewFilter {
    ///Only this occurrence and what touches it.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub occurrence: ::std::option::Option<::std::string::String>,
    ///Only this connection, its nets and findings.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub connection: ::std::option::Option<::std::string::String>,
    ///Only the system net with this id, name or label (names ignore case).
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub net: ::std::option::Option<::std::string::String>,
    ///Only findings of this severity or worse.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub severity: ::std::option::Option<SystemSeverity>,
}
impl ::std::default::Default for SystemViewFilter {
    fn default() -> Self {
        Self {
            connection: Default::default(),
            net: Default::default(),
            occurrence: Default::default(),
            severity: Default::default(),
        }
    }
}
///Derive a document's view.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Derive a document's view.",
///  "type": "object",
///  "required": [
///    "document",
///    "kind",
///    "sources"
///  ],
///  "properties": {
///    "baseline": {
///      "description": "Another document as JSON text; when present, the result's `delta` compares the view with this one's.",
///      "type": "string"
///    },
///    "document": {
///      "description": "The `prism.system.v4` document as JSON text.",
///      "type": "string"
///    },
///    "filter": {
///      "description": "What to keep of the view; the delta is of the whole views.",
///      "$ref": "#/$defs/SystemViewFilter"
///    },
///    "kind": {
///      "description": "The operation.",
///      "type": "string",
///      "const": "view"
///    },
///    "sources": {
///      "description": "The sources of both documents.",
///      "$ref": "#/$defs/SystemSources"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemViewOperation {
    ///The operation.
    pub kind: ::std::string::String,
    ///The `prism.system.v4` document as JSON text.
    pub document: ::std::string::String,
    ///Another document as JSON text; when present, the result's `delta` compares the view with this one's.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub baseline: ::std::option::Option<::std::string::String>,
    ///The sources of both documents.
    pub sources: SystemSources,
    ///What to keep of the view; the delta is of the whole views.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub filter: ::std::option::Option<SystemViewFilter>,
}
impl<'de> ::serde::Deserialize<'de> for SystemOperation {
    #[allow(
        clippy::too_many_lines,
        reason = "generated: one dispatch arm per union variant"
    )]
    fn deserialize<D: ::serde::Deserializer<'de>>(
        deserializer: D,
    ) -> ::std::result::Result<Self, D::Error> {
        let value = <::serde_json::Value as ::serde::Deserialize>::deserialize(deserializer)?;
        if value.get("kind").and_then(::serde_json::Value::as_str) == Some("apply") {
            return ::serde_json::from_value::<SystemApplyOperation>(value)
                .map(Self::ApplyOperation)
                .map_err(<D::Error as ::serde::de::Error>::custom);
        }
        if value.get("kind").and_then(::serde_json::Value::as_str) == Some("view") {
            return ::serde_json::from_value::<SystemViewOperation>(value)
                .map(Self::ViewOperation)
                .map_err(<D::Error as ::serde::de::Error>::custom);
        }
        if value.get("kind").and_then(::serde_json::Value::as_str) == Some("trace") {
            return ::serde_json::from_value::<SystemTraceOperation>(value)
                .map(Self::TraceOperation)
                .map_err(<D::Error as ::serde::de::Error>::custom);
        }
        if value.get("kind").and_then(::serde_json::Value::as_str) == Some("changes") {
            return ::serde_json::from_value::<SystemChangesOperation>(value)
                .map(Self::ChangesOperation)
                .map_err(<D::Error as ::serde::de::Error>::custom);
        }
        if value.get("kind").and_then(::serde_json::Value::as_str) == Some("release") {
            return ::serde_json::from_value::<SystemReleaseOperation>(value)
                .map(Self::ReleaseOperation)
                .map_err(<D::Error as ::serde::de::Error>::custom);
        }
        Err(<D::Error as ::serde::de::Error>::custom(
            "data did not match any variant of untagged enum SystemOperation",
        ))
    }
}
