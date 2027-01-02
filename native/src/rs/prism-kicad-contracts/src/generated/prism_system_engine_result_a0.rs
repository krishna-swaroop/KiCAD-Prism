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
///A count of things: a non-negative safe integer.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A count of things: a non-negative safe integer.",
///  "type": "integer",
///  "minimum": 0.0
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(transparent)]
pub struct Count(pub u64);
impl ::std::ops::Deref for Count {
    type Target = u64;
    fn deref(&self) -> &u64 {
        &self.0
    }
}
impl ::std::convert::From<Count> for u64 {
    fn from(value: Count) -> Self {
        value.0
    }
}
impl ::std::convert::From<u64> for Count {
    fn from(value: u64) -> Self {
        Self(value)
    }
}
impl ::std::str::FromStr for Count {
    type Err = <u64 as ::std::str::FromStr>::Err;
    fn from_str(value: &str) -> ::std::result::Result<Self, Self::Err> {
        Ok(Self(value.parse()?))
    }
}
impl ::std::convert::TryFrom<&str> for Count {
    type Error = <u64 as ::std::str::FromStr>::Err;
    fn try_from(value: &str) -> ::std::result::Result<Self, Self::Error> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<String> for Count {
    type Error = <u64 as ::std::str::FromStr>::Err;
    fn try_from(value: String) -> ::std::result::Result<Self, Self::Error> {
        value.parse()
    }
}
impl ::std::fmt::Display for Count {
    fn fmt(&self, f: &mut ::std::fmt::Formatter<'_>) -> ::std::fmt::Result {
        self.0.fmt(f)
    }
}
///`RecordArrayFloat64`
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "type": "object",
///  "additionalProperties": {
///    "type": "array",
///    "items": {
///      "type": "number"
///    }
///  }
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(transparent)]
pub struct RecordArrayFloat64(
    pub ::std::collections::BTreeMap<::std::string::String, ::std::vec::Vec<f64>>,
);
impl ::std::ops::Deref for RecordArrayFloat64 {
    type Target = ::std::collections::BTreeMap<::std::string::String, ::std::vec::Vec<f64>>;
    fn deref(&self) -> &::std::collections::BTreeMap<::std::string::String, ::std::vec::Vec<f64>> {
        &self.0
    }
}
impl ::std::convert::From<RecordArrayFloat64>
    for ::std::collections::BTreeMap<::std::string::String, ::std::vec::Vec<f64>>
{
    fn from(value: RecordArrayFloat64) -> Self {
        value.0
    }
}
impl ::std::convert::From<::std::collections::BTreeMap<::std::string::String, ::std::vec::Vec<f64>>>
    for RecordArrayFloat64
{
    fn from(
        value: ::std::collections::BTreeMap<::std::string::String, ::std::vec::Vec<f64>>,
    ) -> Self {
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
///`RecordSystemHarnessCavity`
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "type": "object",
///  "additionalProperties": {
///    "$ref": "#/$defs/SystemHarnessCavity"
///  }
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(transparent)]
pub struct RecordSystemHarnessCavity(
    pub ::std::collections::BTreeMap<::std::string::String, SystemHarnessCavity>,
);
impl ::std::ops::Deref for RecordSystemHarnessCavity {
    type Target = ::std::collections::BTreeMap<::std::string::String, SystemHarnessCavity>;
    fn deref(&self) -> &::std::collections::BTreeMap<::std::string::String, SystemHarnessCavity> {
        &self.0
    }
}
impl ::std::convert::From<RecordSystemHarnessCavity>
    for ::std::collections::BTreeMap<::std::string::String, SystemHarnessCavity>
{
    fn from(value: RecordSystemHarnessCavity) -> Self {
        value.0
    }
}
impl ::std::convert::From<::std::collections::BTreeMap<::std::string::String, SystemHarnessCavity>>
    for RecordSystemHarnessCavity
{
    fn from(
        value: ::std::collections::BTreeMap<::std::string::String, SystemHarnessCavity>,
    ) -> Self {
        Self(value)
    }
}
///The op that accepts a change.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "The op that accepts a change.",
///  "type": "object",
///  "required": [
///    "id",
///    "op",
///    "to"
///  ],
///  "properties": {
///    "id": {
///      "description": "The occurrence.",
///      "type": "string"
///    },
///    "op": {
///      "description": "Always `accept-change`.",
///      "type": "string",
///      "const": "accept-change"
///    },
///    "to": {
///      "description": "The new commit or revision, or the new revision number.",
///      "oneOf": [
///        {
///          "type": "string"
///        },
///        {
///          "type": "integer",
///          "maximum": 2147483647.0,
///          "minimum": -2147483648.0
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
pub struct SystemAccept {
    ///Always `accept-change`.
    pub op: ::std::string::String,
    ///The occurrence.
    pub id: ::std::string::String,
    ///The new commit or revision, or the new revision number.
    pub to: SystemAcceptTo,
}
///The new commit or revision, or the new revision number.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "The new commit or revision, or the new revision number.",
///  "oneOf": [
///    {
///      "type": "string"
///    },
///    {
///      "type": "integer",
///      "maximum": 2147483647.0,
///      "minimum": -2147483648.0
///    }
///  ]
///}
/// ```
/// </details>
#[derive(::serde::Serialize, Clone, Debug)]
#[serde(untagged)]
pub enum SystemAcceptTo {
    String(::std::string::String),
    Integer(i32),
}
impl ::std::fmt::Display for SystemAcceptTo {
    fn fmt(&self, f: &mut ::std::fmt::Formatter<'_>) -> ::std::fmt::Result {
        match self {
            Self::String(x) => x.fmt(f),
            Self::Integer(x) => x.fmt(f),
        }
    }
}
impl ::std::convert::From<i32> for SystemAcceptTo {
    fn from(value: i32) -> Self {
        Self::Integer(value)
    }
}
///Who accepted a finding.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Who accepted a finding.",
///  "type": "object",
///  "required": [
///    "at",
///    "by",
///    "note"
///  ],
///  "properties": {
///    "at": {
///      "description": "When.",
///      "type": "string"
///    },
///    "by": {
///      "description": "Who.",
///      "type": "string"
///    },
///    "note": {
///      "description": "Why.",
///      "type": "string"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemAcceptance {
    ///Why.
    pub note: ::std::string::String,
    ///Who.
    pub by: ::std::string::String,
    ///When.
    pub at: ::std::string::String,
}
///What resolves a finding.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "What resolves a finding.",
///  "oneOf": [
///    {
///      "description": "Import a part.",
///      "$ref": "#/$defs/SystemImportAction"
///    },
///    {
///      "description": "Edit the system.",
///      "$ref": "#/$defs/SystemEditAction"
///    }
///  ]
///}
/// ```
/// </details>
#[derive(::serde::Serialize, Clone, Debug)]
#[serde(untagged)]
pub enum SystemAction {
    ImportAction(SystemImportAction),
    EditAction(SystemEditAction),
}
impl ::std::convert::From<SystemImportAction> for SystemAction {
    fn from(value: SystemImportAction) -> Self {
        Self::ImportAction(value)
    }
}
impl ::std::convert::From<SystemEditAction> for SystemAction {
    fn from(value: SystemEditAction) -> Self {
        Self::EditAction(value)
    }
}
///An op batch was applied.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "An op batch was applied.",
///  "type": "object",
///  "required": [
///    "document",
///    "kind"
///  ],
///  "properties": {
///    "document": {
///      "description": "The new document as JSON text.",
///      "type": "string"
///    },
///    "kind": {
///      "description": "The answer.",
///      "type": "string",
///      "const": "applied"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemAppliedResult {
    ///The answer.
    pub kind: ::std::string::String,
    ///The new document as JSON text.
    pub document: ::std::string::String,
}
///Something taken from the assembly, against the file.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Something taken from the assembly, against the file.",
///  "type": "object",
///  "required": [
///    "at",
///    "candidates",
///    "id",
///    "path",
///    "pose",
///    "state"
///  ],
///  "properties": {
///    "at": {
///      "description": "Where the part is now; null when it is unclear or gone.",
///      "oneOf": [
///        {
///          "$ref": "#/$defs/SystemAssemblyPlace"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "candidates": {
///      "description": "The paths it may be, when unclear. Order: the file's.",
///      "type": "array",
///      "items": {
///        "type": "string"
///      }
///    },
///    "id": {
///      "description": "The occurrence, body, patch connector or section.",
///      "type": "string"
///    },
///    "path": {
///      "description": "The part's path in the file; null when it is unclear or gone.",
///      "oneOf": [
///        {
///          "type": "string"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "pose": {
///      "description": "Where that puts the thing; null when it has no place of its own.",
///      "oneOf": [
///        {
///          "$ref": "#/$defs/SystemAssemblyPlace"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "state": {
///      "description": "What became of its part.",
///      "$ref": "#/$defs/SystemAssemblyState"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemAssemblyPart {
    ///The occurrence, body, patch connector or section.
    pub id: ::std::string::String,
    ///What became of its part.
    pub state: SystemAssemblyState,
    ///The part's path in the file; null when it is unclear or gone.
    pub path: ::std::option::Option<::std::string::String>,
    ///Where the part is now; null when it is unclear or gone.
    pub at: ::std::option::Option<SystemAssemblyPlace>,
    ///Where that puts the thing; null when it has no place of its own.
    pub pose: ::std::option::Option<SystemAssemblyPlace>,
    ///The paths it may be, when unclear. Order: the file's.
    pub candidates: ::std::vec::Vec<::std::string::String>,
}
///A place in the assembly.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A place in the assembly.",
///  "type": "object",
///  "required": [
///    "rotation",
///    "translationMm"
///  ],
///  "properties": {
///    "rotation": {
///      "description": "Its unit quaternion. Order: x, y, z, w.",
///      "type": "array",
///      "items": {
///        "type": "number"
///      },
///      "maxItems": 4,
///      "minItems": 4
///    },
///    "translationMm": {
///      "description": "Its origin, mm. Order: x, y, z.",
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
pub struct SystemAssemblyPlace {
    ///Its origin, mm. Order: x, y, z.
    #[serde(rename = "translationMm")]
    pub translation_mm: [f64; 3usize],
    ///Its unit quaternion. Order: x, y, z, w.
    pub rotation: [f64; 4usize],
}
///A file of the mechanical team's CAD assembly against the document.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A file of the mechanical team's CAD assembly against the document.",
///  "type": "object",
///  "required": [
///    "added",
///    "kind",
///    "parts"
///  ],
///  "properties": {
///    "added": {
///      "description": "Paths of the parts whose name has a use and that nothing is taken from. Order: the file's.",
///      "type": "array",
///      "items": {
///        "type": "string"
///      }
///    },
///    "kind": {
///      "description": "The answer.",
///      "type": "string",
///      "const": "assembly"
///    },
///    "parts": {
///      "description": "Everything taken from the assembly. Order: id.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemAssemblyPart"
///      }
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemAssemblyResult {
    ///The answer.
    pub kind: ::std::string::String,
    ///Everything taken from the assembly. Order: id.
    pub parts: ::std::vec::Vec<SystemAssemblyPart>,
    ///Paths of the parts whose name has a use and that nothing is taken from. Order: the file's.
    pub added: ::std::vec::Vec<::std::string::String>,
}
///What became of a part something was taken from.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "What became of a part something was taken from.",
///  "type": "string",
///  "enum": [
///    "same",
///    "moved",
///    "renamed",
///    "unclear",
///    "gone"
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
pub enum SystemAssemblyState {
    #[serde(rename = "same")]
    Same,
    #[serde(rename = "moved")]
    Moved,
    #[serde(rename = "renamed")]
    Renamed,
    #[serde(rename = "unclear")]
    Unclear,
    #[serde(rename = "gone")]
    Gone,
}
impl ::std::fmt::Display for SystemAssemblyState {
    fn fmt(&self, f: &mut ::std::fmt::Formatter<'_>) -> ::std::fmt::Result {
        match *self {
            Self::Same => f.write_str("same"),
            Self::Moved => f.write_str("moved"),
            Self::Renamed => f.write_str("renamed"),
            Self::Unclear => f.write_str("unclear"),
            Self::Gone => f.write_str("gone"),
        }
    }
}
impl ::std::str::FromStr for SystemAssemblyState {
    type Err = self::error::ConversionError;
    fn from_str(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        match value {
            "same" => Ok(Self::Same),
            "moved" => Ok(Self::Moved),
            "renamed" => Ok(Self::Renamed),
            "unclear" => Ok(Self::Unclear),
            "gone" => Ok(Self::Gone),
            _ => Err("invalid value".into()),
        }
    }
}
impl ::std::convert::TryFrom<&str> for SystemAssemblyState {
    type Error = self::error::ConversionError;
    fn try_from(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<&::std::string::String> for SystemAssemblyState {
    type Error = self::error::ConversionError;
    fn try_from(
        value: &::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<::std::string::String> for SystemAssemblyState {
    type Error = self::error::ConversionError;
    fn try_from(
        value: ::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
///A pin mapping the system's author decided for a mate.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A pin mapping the system's author decided for a mate.",
///  "type": "object",
///  "required": [
///    "kind"
///  ],
///  "properties": {
///    "kind": {
///      "description": "By number or by pin map.",
///      "$ref": "#/$defs/SystemAuthoredMappingKind"
///    },
///    "pinMap": {
///      "description": "A pin → B pin; the keys are A's pin numbers, in the author's order. Present only for `pin-map`.",
///      "$ref": "#/$defs/RecordString"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemAuthoredMapping {
    ///By number or by pin map.
    pub kind: SystemAuthoredMappingKind,
    ///A pin → B pin; the keys are A's pin numbers, in the author's order. Present only for `pin-map`.
    #[serde(
        rename = "pinMap",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub pin_map: ::std::option::Option<RecordString>,
}
///How an authored mapping joins pins.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "How an authored mapping joins pins.",
///  "type": "string",
///  "enum": [
///    "by-number",
///    "pin-map"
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
pub enum SystemAuthoredMappingKind {
    #[serde(rename = "by-number")]
    ByNumber,
    #[serde(rename = "pin-map")]
    PinMap,
}
impl ::std::fmt::Display for SystemAuthoredMappingKind {
    fn fmt(&self, f: &mut ::std::fmt::Formatter<'_>) -> ::std::fmt::Result {
        match *self {
            Self::ByNumber => f.write_str("by-number"),
            Self::PinMap => f.write_str("pin-map"),
        }
    }
}
impl ::std::str::FromStr for SystemAuthoredMappingKind {
    type Err = self::error::ConversionError;
    fn from_str(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        match value {
            "by-number" => Ok(Self::ByNumber),
            "pin-map" => Ok(Self::PinMap),
            _ => Err("invalid value".into()),
        }
    }
}
impl ::std::convert::TryFrom<&str> for SystemAuthoredMappingKind {
    type Error = self::error::ConversionError;
    fn try_from(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<&::std::string::String> for SystemAuthoredMappingKind {
    type Error = self::error::ConversionError;
    fn try_from(
        value: &::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<::std::string::String> for SystemAuthoredMappingKind {
    type Error = self::error::ConversionError;
    fn try_from(
        value: ::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
///An item that takes a part.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "An item that takes a part.",
///  "type": "object",
///  "required": [
///    "id",
///    "name"
///  ],
///  "properties": {
///    "id": {
///      "description": "Its id in the harness, or in the system: a patch connector's id, or `occurrence/connector`.",
///      "type": "string"
///    },
///    "name": {
///      "description": "What it is called.",
///      "type": "string"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemBomItem {
    ///Its id in the harness, or in the system: a patch connector's id, or `occurrence/connector`.
    pub id: ::std::string::String,
    ///What it is called.
    pub name: ::std::string::String,
}
///One thing to buy or cut for the whole system.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "One thing to buy or cut for the whole system.",
///  "type": "object",
///  "required": [
///    "description",
///    "kind",
///    "lengthMm",
///    "manufacturer",
///    "mpn",
///    "quantity",
///    "unknownLengths",
///    "uses"
///  ],
///  "properties": {
///    "description": {
///      "description": "What it is, where the MPN does not say; null when there is nothing to add.",
///      "oneOf": [
///        {
///          "type": "string"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "kind": {
///      "description": "Such as `housing`, `contact`, `wire`, `feed-through`, `connector-saver` or a fitting's own kind.",
///      "type": "string"
///    },
///    "lengthMm": {
///      "description": "Their total length, mm, of those whose length is known; null for what is not cut.",
///      "oneOf": [
///        {
///          "type": "number"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "manufacturer": {
///      "description": "Its manufacturer; null when unknown.",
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
///      "description": "Its MPN; null when not chosen.",
///      "oneOf": [
///        {
///          "type": "string"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "quantity": {
///      "description": "How many pieces.",
///      "$ref": "#/$defs/Count"
///    },
///    "unknownLengths": {
///      "description": "How many pieces have an unknown length.",
///      "$ref": "#/$defs/Count"
///    },
///    "uses": {
///      "description": "What takes them, in document order.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemBomUse"
///      }
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemBomLine {
    ///Such as `housing`, `contact`, `wire`, `feed-through`, `connector-saver` or a fitting's own kind.
    pub kind: ::std::string::String,
    ///Its MPN; null when not chosen.
    pub mpn: ::std::option::Option<::std::string::String>,
    ///Its manufacturer; null when unknown.
    pub manufacturer: ::std::option::Option<::std::string::String>,
    ///What it is, where the MPN does not say; null when there is nothing to add.
    pub description: ::std::option::Option<::std::string::String>,
    ///How many pieces.
    pub quantity: Count,
    ///Their total length, mm, of those whose length is known; null for what is not cut.
    #[serde(rename = "lengthMm")]
    pub length_mm: ::std::option::Option<f64>,
    ///How many pieces have an unknown length.
    #[serde(rename = "unknownLengths")]
    pub unknown_lengths: Count,
    ///What takes them, in document order.
    pub uses: ::std::vec::Vec<SystemBomUse>,
}
///How much of a line one harness takes, or the system itself.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "How much of a line one harness takes, or the system itself.",
///  "type": "object",
///  "required": [
///    "harness",
///    "items",
///    "lengthMm",
///    "quantity",
///    "unknownLengths"
///  ],
///  "properties": {
///    "harness": {
///      "description": "The harness; null for a feed-through or a connector saver, which no harness brings.",
///      "oneOf": [
///        {
///          "type": "string"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "items": {
///      "description": "The items that take them, in document order.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemBomItem"
///      }
///    },
///    "lengthMm": {
///      "description": "Their length, mm, of those whose length is known; null for what is not cut.",
///      "oneOf": [
///        {
///          "type": "number"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "quantity": {
///      "description": "How many of the pieces.",
///      "$ref": "#/$defs/Count"
///    },
///    "unknownLengths": {
///      "description": "How many of them have an unknown length.",
///      "$ref": "#/$defs/Count"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemBomUse {
    ///The harness; null for a feed-through or a connector saver, which no harness brings.
    pub harness: ::std::option::Option<::std::string::String>,
    ///How many of the pieces.
    pub quantity: Count,
    ///Their length, mm, of those whose length is known; null for what is not cut.
    #[serde(rename = "lengthMm")]
    pub length_mm: ::std::option::Option<f64>,
    ///How many of them have an unknown length.
    #[serde(rename = "unknownLengths")]
    pub unknown_lengths: Count,
    ///The items that take them, in document order.
    pub items: ::std::vec::Vec<SystemBomItem>,
}
///A connector boolean attribute changed (such as DNP).
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A connector boolean attribute changed (such as DNP).",
///  "type": "object",
///  "required": [
///    "from",
///    "to"
///  ],
///  "properties": {
///    "from": {
///      "description": "Before.",
///      "type": "boolean"
///    },
///    "to": {
///      "description": "After.",
///      "type": "boolean"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemBoolChange {
    ///Before.
    pub from: bool,
    ///After.
    pub to: bool,
}
///A box, mm.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A box, mm.",
///  "type": "object",
///  "required": [
///    "maxMm",
///    "minMm"
///  ],
///  "properties": {
///    "maxMm": {
///      "description": "Its greatest corner. Order: x, y, z.",
///      "type": "array",
///      "items": {
///        "type": "number"
///      },
///      "maxItems": 3,
///      "minItems": 3
///    },
///    "minMm": {
///      "description": "Its least corner. Order: x, y, z.",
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
pub struct SystemBounds {
    ///Its least corner. Order: x, y, z.
    #[serde(rename = "minMm")]
    pub min_mm: [f64; 3usize],
    ///Its greatest corner. Order: x, y, z.
    #[serde(rename = "maxMm")]
    pub max_mm: [f64; 3usize],
}
///A wire, twist or cable in a bundle's cross section.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A wire, twist or cable in a bundle's cross section.",
///  "type": "object",
///  "required": [
///    "d",
///    "id",
///    "x",
///    "y"
///  ],
///  "properties": {
///    "d": {
///      "description": "Its diameter, mm.",
///      "type": "number"
///    },
///    "id": {
///      "description": "The wire's or cable's id.",
///      "type": "string"
///    },
///    "x": {
///      "description": "Its middle from the bundle's, mm.",
///      "type": "number"
///    },
///    "y": {
///      "description": "Its middle from the bundle's, square to `x`, mm.",
///      "type": "number"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemBundleMember {
    ///The wire's or cable's id.
    pub id: ::std::string::String,
    ///Its middle from the bundle's, mm.
    pub x: f64,
    ///Its middle from the bundle's, square to `x`, mm.
    pub y: f64,
    ///Its diameter, mm.
    pub d: f64,
}
///A bundle in 3D.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A bundle in 3D.",
///  "type": "object",
///  "required": [
///    "diameterMm",
///    "points",
///    "section",
///    "source"
///  ],
///  "properties": {
///    "diameterMm": {
///      "description": "The diameter to draw it at, mm; sizes nobody gave are guessed.",
///      "type": "number"
///    },
///    "pathId": {
///      "description": "What tells its CAD path from any other; absent for a run that is from none.",
///      "type": "string"
///    },
///    "points": {
///      "description": "Points along it, mm, in the frame of the system. Order: from its `a` end.",
///      "type": "array",
///      "items": {
///        "type": "array",
///        "items": {
///          "type": "number"
///        }
///      }
///    },
///    "section": {
///      "description": "What runs in it, by its cross section. Order: largest first.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemBundleMember"
///      }
///    },
///    "source": {
///      "description": "What says so.",
///      "$ref": "#/$defs/SystemRunSource"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemBundleRun {
    ///Points along it, mm, in the frame of the system. Order: from its `a` end.
    pub points: ::std::vec::Vec<::std::vec::Vec<f64>>,
    ///What says so.
    pub source: SystemRunSource,
    ///What tells its CAD path from any other; absent for a run that is from none.
    #[serde(
        rename = "pathId",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub path_id: ::std::option::Option<::std::string::String>,
    ///The diameter to draw it at, mm; sizes nobody gave are guessed.
    #[serde(rename = "diameterMm")]
    pub diameter_mm: f64,
    ///What runs in it, by its cross section. Order: largest first.
    pub section: ::std::vec::Vec<SystemBundleMember>,
}
///A cable or twisted group.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A cable or twisted group.",
///  "type": "object",
///  "required": [
///    "cutMm",
///    "designator",
///    "id",
///    "kind",
///    "wires"
///  ],
///  "properties": {
///    "bought": {
///      "description": "Whether it is bought ready-made with its connectors; absent when not.",
///      "type": "boolean"
///    },
///    "cutMm": {
///      "description": "The length to cut, mm; null while a wire's is unknown.",
///      "oneOf": [
///        {
///          "type": "number"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "designator": {
///      "description": "Its fixed designator, such as `CB1`.",
///      "type": "string"
///    },
///    "id": {
///      "description": "Its id, unique in the harness.",
///      "type": "string"
///    },
///    "kind": {
///      "description": "What it is.",
///      "$ref": "#/$defs/SystemCableKind"
///    },
///    "label": {
///      "description": "The author's own name for it; absent when unset.",
///      "type": "string"
///    },
///    "odMm": {
///      "description": "Its own diameter, mm; absent when it follows its part.",
///      "type": "number"
///    },
///    "part": {
///      "description": "Its MPN; absent when not chosen.",
///      "type": "string"
///    },
///    "pinout": {
///      "description": "The wires its part is bought with; absent unless it is ready-made and the catalog has them.",
///      "$ref": "#/$defs/SystemPinout"
///    },
///    "shielded": {
///      "description": "Whether it has a shield; absent when not.",
///      "type": "boolean"
///    },
///    "wires": {
///      "description": "The ids of its wires, in document order.",
///      "type": "array",
///      "items": {
///        "type": "string"
///      }
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemCable {
    ///Its id, unique in the harness.
    pub id: ::std::string::String,
    ///Its fixed designator, such as `CB1`.
    pub designator: ::std::string::String,
    ///What it is.
    pub kind: SystemCableKind,
    ///The author's own name for it; absent when unset.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub label: ::std::option::Option<::std::string::String>,
    ///Its MPN; absent when not chosen.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub part: ::std::option::Option<::std::string::String>,
    ///Whether it has a shield; absent when not.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub shielded: ::std::option::Option<bool>,
    ///Whether it is bought ready-made with its connectors; absent when not.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub bought: ::std::option::Option<bool>,
    ///The wires its part is bought with; absent unless it is ready-made and the catalog has them.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub pinout: ::std::option::Option<SystemPinout>,
    ///Its own diameter, mm; absent when it follows its part.
    #[serde(
        rename = "odMm",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub od_mm: ::std::option::Option<f64>,
    ///The ids of its wires, in document order.
    pub wires: ::std::vec::Vec<::std::string::String>,
    ///The length to cut, mm; null while a wire's is unknown.
    #[serde(rename = "cutMm")]
    pub cut_mm: ::std::option::Option<f64>,
}
///What a group of wires is.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "What a group of wires is.",
///  "type": "string",
///  "enum": [
///    "cable",
///    "twist"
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
pub enum SystemCableKind {
    #[serde(rename = "cable")]
    Cable,
    #[serde(rename = "twist")]
    Twist,
}
impl ::std::fmt::Display for SystemCableKind {
    fn fmt(&self, f: &mut ::std::fmt::Formatter<'_>) -> ::std::fmt::Result {
        match *self {
            Self::Cable => f.write_str("cable"),
            Self::Twist => f.write_str("twist"),
        }
    }
}
impl ::std::str::FromStr for SystemCableKind {
    type Err = self::error::ConversionError;
    fn from_str(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        match value {
            "cable" => Ok(Self::Cable),
            "twist" => Ok(Self::Twist),
            _ => Err("invalid value".into()),
        }
    }
}
impl ::std::convert::TryFrom<&str> for SystemCableKind {
    type Error = self::error::ConversionError;
    fn try_from(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<&::std::string::String> for SystemCableKind {
    type Error = self::error::ConversionError;
    fn try_from(
        value: &::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<::std::string::String> for SystemCableKind {
    type Error = self::error::ConversionError;
    fn try_from(
        value: ::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
///A bundle and the CAD route named after it.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A bundle and the CAD route named after it.",
///  "type": "object",
///  "required": [
///    "bundle",
///    "lengthMm",
///    "odMm",
///    "path",
///    "reason",
///    "state"
///  ],
///  "properties": {
///    "bundle": {
///      "description": "The bundle's id.",
///      "type": "string"
///    },
///    "lengthMm": {
///      "description": "The route's length, mm; null unless measured.",
///      "oneOf": [
///        {
///          "type": "number"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "odMm": {
///      "description": "The diameter CAD draws, mm; null when it has none.",
///      "oneOf": [
///        {
///          "type": "number"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "path": {
///      "description": "Where the route runs, each point x, y, z in mm. Order: from the route's first anchor to its last.",
///      "type": "array",
///      "items": {
///        "type": "array",
///        "items": {
///          "type": "number"
///        }
///      }
///    },
///    "reason": {
///      "description": "Why it cannot be measured: `lost-anchor`, `too-short`, `reversal`, `bend-does-not-fit`, `not-one-path` or `reshaped`; null otherwise.",
///      "oneOf": [
///        {
///          "type": "string"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "state": {
///      "description": "How they compare.",
///      "$ref": "#/$defs/SystemCadState"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemCadBundle {
    ///The bundle's id.
    pub bundle: ::std::string::String,
    ///How they compare.
    pub state: SystemCadState,
    ///The route's length, mm; null unless measured.
    #[serde(rename = "lengthMm")]
    pub length_mm: ::std::option::Option<f64>,
    ///The diameter CAD draws, mm; null when it has none.
    #[serde(rename = "odMm")]
    pub od_mm: ::std::option::Option<f64>,
    ///Where the route runs, each point x, y, z in mm. Order: from the route's first anchor to its last.
    pub path: ::std::vec::Vec<::std::vec::Vec<f64>>,
    ///Why it cannot be measured: `lost-anchor`, `too-short`, `reversal`, `bend-does-not-fit`, `not-one-path` or `reshaped`; null otherwise.
    pub reason: ::std::option::Option<::std::string::String>,
}
///Part of a bundle.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Part of a bundle.",
///  "type": "object",
///  "required": [
///    "bundle",
///    "share"
///  ],
///  "properties": {
///    "bundle": {
///      "description": "The bundle's id.",
///      "type": "string"
///    },
///    "share": {
///      "description": "How much of it, 0 to 1.",
///      "type": "number"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemCadPortion {
    ///The bundle's id.
    pub bundle: ::std::string::String,
    ///How much of it, 0 to 1.
    pub share: f64,
}
///A harness against a CAD design.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A harness against a CAD design.",
///  "type": "object",
///  "required": [
///    "bundles",
///    "kind",
///    "shape",
///    "unmatched"
///  ],
///  "properties": {
///    "bundles": {
///      "description": "Order: the document's bundle order.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemCadBundle"
///      }
///    },
///    "kind": {
///      "description": "The answer.",
///      "type": "string",
///      "const": "cad"
///    },
///    "shape": {
///      "description": "How the harness's own sketch branches; null when it has none.",
///      "oneOf": [
///        {
///          "$ref": "#/$defs/SystemCadShape"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "unmatched": {
///      "description": "Names of routes that belong to no bundle of this harness. Order: the design's.",
///      "type": "array",
///      "items": {
///        "type": "string"
///      }
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemCadResult {
    ///The answer.
    pub kind: ::std::string::String,
    ///Order: the document's bundle order.
    pub bundles: ::std::vec::Vec<SystemCadBundle>,
    ///Names of routes that belong to no bundle of this harness. Order: the design's.
    pub unmatched: ::std::vec::Vec<::std::string::String>,
    ///How the harness's own sketch branches; null when it has none.
    pub shape: ::std::option::Option<SystemCadShape>,
}
///How a harness's own sketch branches.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "How a harness's own sketch branches.",
///  "type": "object",
///  "required": [
///    "bundles",
///    "point",
///    "points",
///    "reason",
///    "state"
///  ],
///  "properties": {
///    "bundles": {
///      "description": "Every bundle as drawn; empty while held or behind. Order: the design's.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemCadShaped"
///      }
///    },
///    "point": {
///      "description": "The connector or branch the reason is about; null when it is about none.",
///      "oneOf": [
///        {
///          "type": "string"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "points": {
///      "description": "Where its connectors and branches are, in mm. Keys: a connector's or branch's id, or `new1`, `new2` and so on for a new branch. Order: x, y, z.",
///      "$ref": "#/$defs/RecordArrayFloat64"
///    },
///    "reason": {
///      "description": "Why it is held: `not-joined`, `loose-end`, `loop`, `same-point` or `changed-in-both`; null otherwise.",
///      "oneOf": [
///        {
///          "type": "string"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "state": {
///      "description": "How it compares with the harness.",
///      "$ref": "#/$defs/SystemCadStanding"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemCadShape {
    ///How it compares with the harness.
    pub state: SystemCadStanding,
    ///Why it is held: `not-joined`, `loose-end`, `loop`, `same-point` or `changed-in-both`; null otherwise.
    pub reason: ::std::option::Option<::std::string::String>,
    ///The connector or branch the reason is about; null when it is about none.
    pub point: ::std::option::Option<::std::string::String>,
    ///Every bundle as drawn; empty while held or behind. Order: the design's.
    pub bundles: ::std::vec::Vec<SystemCadShaped>,
    ///Where its connectors and branches are, in mm. Keys: a connector's or branch's id, or `new1`, `new2` and so on for a new branch. Order: x, y, z.
    pub points: RecordArrayFloat64,
}
///A bundle as it is drawn.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A bundle as it is drawn.",
///  "type": "object",
///  "required": [
///    "a",
///    "b",
///    "curves",
///    "from",
///    "id",
///    "kept",
///    "lengthMm",
///    "path"
///  ],
///  "properties": {
///    "a": {
///      "description": "One end: a connector, a branch or a new branch.",
///      "type": "string"
///    },
///    "b": {
///      "description": "The other end.",
///      "type": "string"
///    },
///    "curves": {
///      "description": "The curves it runs along. Order: along the bundle's parts.",
///      "type": "array",
///      "items": {
///        "type": "string"
///      }
///    },
///    "from": {
///      "description": "What it is made of. Order: the document's bundle order.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemCadPortion"
///      }
///    },
///    "id": {
///      "description": "The bundle it is, or is most of; null for a new one.",
///      "oneOf": [
///        {
///          "type": "string"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "kept": {
///      "description": "Whether it joins the same connectors as the bundle in Prism.",
///      "type": "boolean"
///    },
///    "lengthMm": {
///      "description": "Its length, mm; null while part of it is as Prism drew it.",
///      "oneOf": [
///        {
///          "type": "number"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "path": {
///      "description": "Where it runs, mm. Order: from its `a` end; null while part of it is as Prism drew it, or the tool does not tell.",
///      "oneOf": [
///        {
///          "type": "array",
///          "items": {
///            "type": "array",
///            "items": {
///              "type": "number"
///            }
///          }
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
pub struct SystemCadShaped {
    ///The bundle it is, or is most of; null for a new one.
    pub id: ::std::option::Option<::std::string::String>,
    ///One end: a connector, a branch or a new branch.
    pub a: ::std::string::String,
    ///The other end.
    pub b: ::std::string::String,
    ///Its length, mm; null while part of it is as Prism drew it.
    #[serde(rename = "lengthMm")]
    pub length_mm: ::std::option::Option<f64>,
    ///What it is made of. Order: the document's bundle order.
    pub from: ::std::vec::Vec<SystemCadPortion>,
    ///The curves it runs along. Order: along the bundle's parts.
    pub curves: ::std::vec::Vec<::std::string::String>,
    ///Where it runs, mm. Order: from its `a` end; null while part of it is as Prism drew it, or the tool does not tell.
    pub path: ::std::option::Option<::std::vec::Vec<::std::vec::Vec<f64>>>,
    ///Whether it joins the same connectors as the bundle in Prism.
    pub kept: bool,
}
///Whether a harness's own sketch branches as the harness does.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Whether a harness's own sketch branches as the harness does.",
///  "type": "string",
///  "enum": [
///    "same",
///    "proposed",
///    "behind",
///    "held"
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
pub enum SystemCadStanding {
    #[serde(rename = "same")]
    Same,
    #[serde(rename = "proposed")]
    Proposed,
    #[serde(rename = "behind")]
    Behind,
    #[serde(rename = "held")]
    Held,
}
impl ::std::fmt::Display for SystemCadStanding {
    fn fmt(&self, f: &mut ::std::fmt::Formatter<'_>) -> ::std::fmt::Result {
        match *self {
            Self::Same => f.write_str("same"),
            Self::Proposed => f.write_str("proposed"),
            Self::Behind => f.write_str("behind"),
            Self::Held => f.write_str("held"),
        }
    }
}
impl ::std::str::FromStr for SystemCadStanding {
    type Err = self::error::ConversionError;
    fn from_str(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        match value {
            "same" => Ok(Self::Same),
            "proposed" => Ok(Self::Proposed),
            "behind" => Ok(Self::Behind),
            "held" => Ok(Self::Held),
            _ => Err("invalid value".into()),
        }
    }
}
impl ::std::convert::TryFrom<&str> for SystemCadStanding {
    type Error = self::error::ConversionError;
    fn try_from(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<&::std::string::String> for SystemCadStanding {
    type Error = self::error::ConversionError;
    fn try_from(
        value: &::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<::std::string::String> for SystemCadStanding {
    type Error = self::error::ConversionError;
    fn try_from(
        value: ::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
///How a bundle and its CAD route compare.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "How a bundle and its CAD route compare.",
///  "type": "string",
///  "enum": [
///    "same",
///    "changed",
///    "broken",
///    "ambiguous",
///    "missing"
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
pub enum SystemCadState {
    #[serde(rename = "same")]
    Same,
    #[serde(rename = "changed")]
    Changed,
    #[serde(rename = "broken")]
    Broken,
    #[serde(rename = "ambiguous")]
    Ambiguous,
    #[serde(rename = "missing")]
    Missing,
}
impl ::std::fmt::Display for SystemCadState {
    fn fmt(&self, f: &mut ::std::fmt::Formatter<'_>) -> ::std::fmt::Result {
        match *self {
            Self::Same => f.write_str("same"),
            Self::Changed => f.write_str("changed"),
            Self::Broken => f.write_str("broken"),
            Self::Ambiguous => f.write_str("ambiguous"),
            Self::Missing => f.write_str("missing"),
        }
    }
}
impl ::std::str::FromStr for SystemCadState {
    type Err = self::error::ConversionError;
    fn from_str(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        match value {
            "same" => Ok(Self::Same),
            "changed" => Ok(Self::Changed),
            "broken" => Ok(Self::Broken),
            "ambiguous" => Ok(Self::Ambiguous),
            "missing" => Ok(Self::Missing),
            _ => Err("invalid value".into()),
        }
    }
}
impl ::std::convert::TryFrom<&str> for SystemCadState {
    type Error = self::error::ConversionError;
    fn try_from(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<&::std::string::String> for SystemCadState {
    type Error = self::error::ConversionError;
    fn try_from(
        value: &::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<::std::string::String> for SystemCadState {
    type Error = self::error::ConversionError;
    fn try_from(
        value: ::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
///One available change.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "One available change.",
///  "type": "object",
///  "required": [
///    "accept",
///    "connections",
///    "delta",
///    "detail",
///    "exports",
///    "from",
///    "interface",
///    "kind",
///    "name",
///    "occurrence",
///    "status",
///    "to",
///    "wires"
///  ],
///  "properties": {
///    "accept": {
///      "description": "The op that accepts it.",
///      "$ref": "#/$defs/SystemAccept"
///    },
///    "connections": {
///      "description": "Connections on changed or removed connectors, sorted.",
///      "type": "array",
///      "items": {
///        "type": "string"
///      }
///    },
///    "delta": {
///      "description": "What accepting does to the view.",
///      "$ref": "#/$defs/SystemDelta"
///    },
///    "detail": {
///      "description": "Why it failed; null otherwise.",
///      "oneOf": [
///        {
///          "type": "string"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "exports": {
///      "description": "Exports on changed or removed connectors, sorted.",
///      "type": "array",
///      "items": {
///        "type": "string"
///      }
///    },
///    "from": {
///      "description": "The pinned value of the field the change moves.",
///      "$ref": "#/$defs/SystemSource"
///    },
///    "interface": {
///      "description": "The connector differences.",
///      "$ref": "#/$defs/SystemInterfaceDiff"
///    },
///    "kind": {
///      "description": "What it places.",
///      "$ref": "#/$defs/SystemOccurrenceKind"
///    },
///    "name": {
///      "description": "Its name.",
///      "type": "string"
///    },
///    "occurrence": {
///      "description": "The occurrence.",
///      "type": "string"
///    },
///    "status": {
///      "description": "How far the offered source could be read.",
///      "$ref": "#/$defs/SystemSourceStatus"
///    },
///    "to": {
///      "description": "The offered value.",
///      "$ref": "#/$defs/SystemSource"
///    },
///    "wires": {
///      "description": "Wires on pins that changed or went, as `h1/w1`, in document order.",
///      "type": "array",
///      "items": {
///        "type": "string"
///      }
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemChange {
    ///The occurrence.
    pub occurrence: ::std::string::String,
    ///Its name.
    pub name: ::std::string::String,
    ///What it places.
    pub kind: SystemOccurrenceKind,
    ///The pinned value of the field the change moves.
    pub from: SystemSource,
    ///The offered value.
    pub to: SystemSource,
    ///How far the offered source could be read.
    pub status: SystemSourceStatus,
    ///Why it failed; null otherwise.
    pub detail: ::std::option::Option<::std::string::String>,
    ///The connector differences.
    pub interface: SystemInterfaceDiff,
    ///Connections on changed or removed connectors, sorted.
    pub connections: ::std::vec::Vec<::std::string::String>,
    ///Exports on changed or removed connectors, sorted.
    pub exports: ::std::vec::Vec<::std::string::String>,
    ///Wires on pins that changed or went, as `h1/w1`, in document order.
    pub wires: ::std::vec::Vec<::std::string::String>,
    ///What accepting does to the view.
    pub delta: SystemDelta,
    ///The op that accepts it.
    pub accept: SystemAccept,
}
///A change review.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A change review.",
///  "type": "object",
///  "required": [
///    "changes",
///    "kind"
///  ],
///  "properties": {
///    "changes": {
///      "description": "The available changes, sorted by occurrence id.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemChange"
///      }
///    },
///    "kind": {
///      "description": "The answer.",
///      "type": "string",
///      "const": "changes"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemChangesResult {
    ///The answer.
    pub kind: ::std::string::String,
    ///The available changes, sorted by occurrence id.
    pub changes: ::std::vec::Vec<SystemChange>,
}
///Which end of a connection.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Which end of a connection.",
///  "type": "string",
///  "enum": [
///    "a",
///    "b"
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
pub enum SystemConnectionSide {
    #[serde(rename = "a")]
    A,
    #[serde(rename = "b")]
    B,
}
impl ::std::fmt::Display for SystemConnectionSide {
    fn fmt(&self, f: &mut ::std::fmt::Formatter<'_>) -> ::std::fmt::Result {
        match *self {
            Self::A => f.write_str("a"),
            Self::B => f.write_str("b"),
        }
    }
}
impl ::std::str::FromStr for SystemConnectionSide {
    type Err = self::error::ConversionError;
    fn from_str(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        match value {
            "a" => Ok(Self::A),
            "b" => Ok(Self::B),
            _ => Err("invalid value".into()),
        }
    }
}
impl ::std::convert::TryFrom<&str> for SystemConnectionSide {
    type Error = self::error::ConversionError;
    fn try_from(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<&::std::string::String> for SystemConnectionSide {
    type Error = self::error::ConversionError;
    fn try_from(
        value: &::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<::std::string::String> for SystemConnectionSide {
    type Error = self::error::ConversionError;
    fn try_from(
        value: ::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
///A connection's mapping state.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A connection's mapping state.",
///  "type": "string",
///  "enum": [
///    "mapped",
///    "partial",
///    "unmapped",
///    "unknown"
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
pub enum SystemConnectionStatus {
    #[serde(rename = "mapped")]
    Mapped,
    #[serde(rename = "partial")]
    Partial,
    #[serde(rename = "unmapped")]
    Unmapped,
    #[serde(rename = "unknown")]
    Unknown,
}
impl ::std::fmt::Display for SystemConnectionStatus {
    fn fmt(&self, f: &mut ::std::fmt::Formatter<'_>) -> ::std::fmt::Result {
        match *self {
            Self::Mapped => f.write_str("mapped"),
            Self::Partial => f.write_str("partial"),
            Self::Unmapped => f.write_str("unmapped"),
            Self::Unknown => f.write_str("unknown"),
        }
    }
}
impl ::std::str::FromStr for SystemConnectionStatus {
    type Err = self::error::ConversionError;
    fn from_str(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        match value {
            "mapped" => Ok(Self::Mapped),
            "partial" => Ok(Self::Partial),
            "unmapped" => Ok(Self::Unmapped),
            "unknown" => Ok(Self::Unknown),
            _ => Err("invalid value".into()),
        }
    }
}
impl ::std::convert::TryFrom<&str> for SystemConnectionStatus {
    type Error = self::error::ConversionError;
    fn try_from(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<&::std::string::String> for SystemConnectionStatus {
    type Error = self::error::ConversionError;
    fn try_from(
        value: &::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<::std::string::String> for SystemConnectionStatus {
    type Error = self::error::ConversionError;
    fn try_from(
        value: ::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
///A connector of an occurrence.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A connector of an occurrence.",
///  "type": "object",
///  "required": [
///    "hasDatum",
///    "mount",
///    "mpn",
///    "name",
///    "part",
///    "pinCount",
///    "pins"
///  ],
///  "properties": {
///    "hasDatum": {
///      "description": "Whether a datum is known for it.",
///      "type": "boolean"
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
///      "description": "Its MPN; null when it has none.",
///      "oneOf": [
///        {
///          "type": "string"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "name": {
///      "description": "Its name.",
///      "type": "string"
///    },
///    "part": {
///      "description": "Its catalog part; null when the MPN is not in the catalog.",
///      "oneOf": [
///        {
///          "$ref": "#/$defs/SystemPartRef"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "pinCount": {
///      "description": "How many pins it has.",
///      "$ref": "#/$defs/Count"
///    },
///    "pins": {
///      "description": "Its pins, in the source's order.",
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
pub struct SystemConnector {
    ///Its name.
    pub name: ::std::string::String,
    ///Its MPN; null when it has none.
    pub mpn: ::std::option::Option<::std::string::String>,
    ///Its catalog part; null when the MPN is not in the catalog.
    pub part: ::std::option::Option<SystemPartRef>,
    ///Its mount; null when unknown.
    pub mount: ::std::option::Option<::std::string::String>,
    ///Whether a datum is known for it.
    #[serde(rename = "hasDatum")]
    pub has_datum: bool,
    ///How many pins it has.
    #[serde(rename = "pinCount")]
    pub pin_count: Count,
    ///Its pins, in the source's order.
    pub pins: ::std::vec::Vec<SystemPin>,
}
///What changed on a kept connector.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "What changed on a kept connector.",
///  "type": "object",
///  "required": [
///    "datumMoved",
///    "mpnChanged",
///    "name",
///    "netsChanged",
///    "pinsAdded",
///    "pinsRemoved",
///    "pinsRenamed"
///  ],
///  "properties": {
///    "datumMoved": {
///      "description": "Whether the datum, a pad or its place on a package moved or turned.",
///      "type": "boolean"
///    },
///    "dnpChanged": {
///      "description": "The DNP flag change; null when it is the same.",
///      "oneOf": [
///        {
///          "$ref": "#/$defs/SystemBoolChange"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "mpnChanged": {
///      "description": "The MPN change; null when it is the same.",
///      "oneOf": [
///        {
///          "$ref": "#/$defs/SystemMpnChange"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "name": {
///      "description": "The connector.",
///      "type": "string"
///    },
///    "netsChanged": {
///      "description": "Nets changed, sorted by pin.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemPinChange"
///      }
///    },
///    "pinJoinsChanged": {
///      "description": "Changes to what a device joins a pin to inside it, sorted by pin.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemPinChange"
///      }
///    },
///    "pinTypesChanged": {
///      "description": "Electrical pin types changed, sorted by pin.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemPinChange"
///      }
///    },
///    "pinsAdded": {
///      "description": "Pins added, sorted.",
///      "type": "array",
///      "items": {
///        "type": "string"
///      }
///    },
///    "pinsRemoved": {
///      "description": "Pins removed, sorted.",
///      "type": "array",
///      "items": {
///        "type": "string"
///      }
///    },
///    "pinsRenamed": {
///      "description": "Pins renamed, sorted by pin.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemPinChange"
///      }
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemConnectorChange {
    ///The connector.
    pub name: ::std::string::String,
    ///Pins added, sorted.
    #[serde(rename = "pinsAdded")]
    pub pins_added: ::std::vec::Vec<::std::string::String>,
    ///Pins removed, sorted.
    #[serde(rename = "pinsRemoved")]
    pub pins_removed: ::std::vec::Vec<::std::string::String>,
    ///Pins renamed, sorted by pin.
    #[serde(rename = "pinsRenamed")]
    pub pins_renamed: ::std::vec::Vec<SystemPinChange>,
    ///Nets changed, sorted by pin.
    #[serde(rename = "netsChanged")]
    pub nets_changed: ::std::vec::Vec<SystemPinChange>,
    ///Electrical pin types changed, sorted by pin.
    #[serde(
        rename = "pinTypesChanged",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub pin_types_changed: ::std::option::Option<::std::vec::Vec<SystemPinChange>>,
    ///Changes to what a device joins a pin to inside it, sorted by pin.
    #[serde(
        rename = "pinJoinsChanged",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub pin_joins_changed: ::std::option::Option<::std::vec::Vec<SystemPinChange>>,
    ///The MPN change; null when it is the same.
    #[serde(rename = "mpnChanged")]
    pub mpn_changed: ::std::option::Option<SystemMpnChange>,
    ///The DNP flag change; null when it is the same.
    #[serde(
        rename = "dnpChanged",
        default,
        deserialize_with = "crate::deserialize_present_nullable",
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub dnp_changed: ::std::option::Option<::std::option::Option<SystemBoolChange>>,
    ///Whether the datum, a pad or its place on a package moved or turned.
    #[serde(rename = "datumMoved")]
    pub datum_moved: bool,
}
///A side of a stack-through connector.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A side of a stack-through connector.",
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
pub enum SystemConnectorFace {
    #[serde(rename = "top")]
    Top,
    #[serde(rename = "bottom")]
    Bottom,
}
impl ::std::fmt::Display for SystemConnectorFace {
    fn fmt(&self, f: &mut ::std::fmt::Formatter<'_>) -> ::std::fmt::Result {
        match *self {
            Self::Top => f.write_str("top"),
            Self::Bottom => f.write_str("bottom"),
        }
    }
}
impl ::std::str::FromStr for SystemConnectorFace {
    type Err = self::error::ConversionError;
    fn from_str(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        match value {
            "top" => Ok(Self::Top),
            "bottom" => Ok(Self::Bottom),
            _ => Err("invalid value".into()),
        }
    }
}
impl ::std::convert::TryFrom<&str> for SystemConnectorFace {
    type Error = self::error::ConversionError;
    fn try_from(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<&::std::string::String> for SystemConnectorFace {
    type Error = self::error::ConversionError;
    fn try_from(
        value: &::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<::std::string::String> for SystemConnectorFace {
    type Error = self::error::ConversionError;
    fn try_from(
        value: ::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
///The op that gives harness ends a contact that fits.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "The op that gives harness ends a contact that fits.",
///  "type": "object",
///  "required": [
///    "harness",
///    "ids",
///    "list",
///    "op",
///    "set"
///  ],
///  "properties": {
///    "harness": {
///      "description": "The harness.",
///      "type": "string"
///    },
///    "ids": {
///      "description": "The ends, in any order.",
///      "type": "array",
///      "items": {
///        "type": "string"
///      }
///    },
///    "list": {
///      "description": "Always `ends`.",
///      "type": "string",
///      "const": "ends"
///    },
///    "op": {
///      "description": "Always `set-harness-items`.",
///      "type": "string",
///      "const": "set-harness-items"
///    },
///    "set": {
///      "description": "What to set.",
///      "$ref": "#/$defs/SystemContactsSet"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemContactsOp {
    ///Always `set-harness-items`.
    pub op: ::std::string::String,
    ///The harness.
    pub harness: ::std::string::String,
    ///Always `ends`.
    pub list: ::std::string::String,
    ///The ends, in any order.
    pub ids: ::std::vec::Vec<::std::string::String>,
    ///What to set.
    pub set: SystemContactsSet,
}
///The contacts of a harness end.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "The contacts of a harness end.",
///  "type": "object",
///  "required": [
///    "cavities",
///    "contacts"
///  ],
///  "properties": {
///    "cavities": {
///      "description": "The cavities that do not follow the choice; the keys are cavity numbers.",
///      "$ref": "#/$defs/RecordSystemHarnessCavity"
///    },
///    "contacts": {
///      "description": "The contacts to choose from, in the author's order.",
///      "type": "array",
///      "items": {
///        "type": "string"
///      }
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemContactsSet {
    ///The contacts to choose from, in the author's order.
    pub contacts: ::std::vec::Vec<::std::string::String>,
    ///The cavities that do not follow the choice; the keys are cavity numbers.
    pub cavities: RecordSystemHarnessCavity,
}
///Open findings per severity, and how many are accepted.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Open findings per severity, and how many are accepted.",
///  "type": "object",
///  "required": [
///    "accepted",
///    "error",
///    "info",
///    "warning"
///  ],
///  "properties": {
///    "accepted": {
///      "description": "Accepted findings.",
///      "$ref": "#/$defs/Count"
///    },
///    "error": {
///      "description": "Open errors.",
///      "$ref": "#/$defs/Count"
///    },
///    "info": {
///      "description": "Open infos.",
///      "$ref": "#/$defs/Count"
///    },
///    "warning": {
///      "description": "Open warnings.",
///      "$ref": "#/$defs/Count"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemCounts {
    ///Open errors.
    pub error: Count,
    ///Open warnings.
    pub warning: Count,
    ///Open infos.
    pub info: Count,
    ///Accepted findings.
    pub accepted: Count,
}
///Finding counts before and after.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Finding counts before and after.",
///  "type": "object",
///  "required": [
///    "after",
///    "before"
///  ],
///  "properties": {
///    "after": {
///      "description": "After.",
///      "$ref": "#/$defs/SystemCounts"
///    },
///    "before": {
///      "description": "Before.",
///      "$ref": "#/$defs/SystemCounts"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemCountsChange {
    ///Before.
    pub before: SystemCounts,
    ///After.
    pub after: SystemCounts,
}
///A connector datum: origin, mating normal and key direction, mm.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A connector datum: origin, mating normal and key direction, mm.",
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
///What a batch or a change does to the view.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "What a batch or a change does to the view.",
///  "type": "object",
///  "required": [
///    "connections",
///    "counts",
///    "findings",
///    "nets",
///    "status"
///  ],
///  "properties": {
///    "connections": {
///      "description": "Connections whose status changed, sorted by id.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemStatusChange"
///      }
///    },
///    "counts": {
///      "description": "Finding counts.",
///      "$ref": "#/$defs/SystemCountsChange"
///    },
///    "findings": {
///      "description": "Findings raised and cleared.",
///      "$ref": "#/$defs/SystemFindingsDelta"
///    },
///    "nets": {
///      "description": "Net counts.",
///      "$ref": "#/$defs/SystemNetCounts"
///    },
///    "status": {
///      "description": "The after side's status.",
///      "$ref": "#/$defs/SystemSourceStatus"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemDelta {
    ///Findings raised and cleared.
    pub findings: SystemFindingsDelta,
    ///Connections whose status changed, sorted by id.
    pub connections: ::std::vec::Vec<SystemStatusChange>,
    ///Net counts.
    pub nets: SystemNetCounts,
    ///Finding counts.
    pub counts: SystemCountsChange,
    ///The after side's status.
    pub status: SystemSourceStatus,
}
///An edit that resolves a finding.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "An edit that resolves a finding.",
///  "type": "object",
///  "required": [
///    "kind",
///    "label",
///    "ops"
///  ],
///  "properties": {
///    "kind": {
///      "description": "`edit`: ops of this system.",
///      "type": "string",
///      "const": "edit"
///    },
///    "label": {
///      "description": "What it does, in a few words.",
///      "type": "string"
///    },
///    "ops": {
///      "description": "The ops to send, in order.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemContactsOp"
///      }
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemEditAction {
    ///`edit`: ops of this system.
    pub kind: ::std::string::String,
    ///What it does, in a few words.
    pub label: ::std::string::String,
    ///The ops to send, in order.
    pub ops: ::std::vec::Vec<SystemContactsOp>,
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
///The lengths at one end of a wire. Each is absent where there is nothing to have one.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "The lengths at one end of a wire. Each is absent where there is nothing to have one.",
///  "type": "object",
///  "properties": {
///    "entry": {
///      "description": "Its way through the backshell.",
///      "$ref": "#/$defs/SystemLengthTerm"
///    },
///    "extra": {
///      "description": "To spare.",
///      "$ref": "#/$defs/SystemLengthTerm"
///    },
///    "insertion": {
///      "description": "How far the wire goes into its contact, terminal or splice.",
///      "$ref": "#/$defs/SystemLengthTerm"
///    },
///    "strip": {
///      "description": "Insulation to take off; no part of the cut.",
///      "$ref": "#/$defs/SystemLengthTerm"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemEndLengths {
    ///Insulation to take off; no part of the cut.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub strip: ::std::option::Option<SystemLengthTerm>,
    ///How far the wire goes into its contact, terminal or splice.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub insertion: ::std::option::Option<SystemLengthTerm>,
    ///Its way through the backshell.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub entry: ::std::option::Option<SystemLengthTerm>,
    ///To spare.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub extra: ::std::option::Option<SystemLengthTerm>,
}
impl ::std::default::Default for SystemEndLengths {
    fn default() -> Self {
        Self {
            entry: Default::default(),
            extra: Default::default(),
            insertion: Default::default(),
            strip: Default::default(),
        }
    }
}
///What `prism-kicad system` prints on stdout.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "$id": "urn:prism:schema:prism.system_engine.result:a0",
///  "title": "SystemEngineResultA0",
///  "description": "What `prism-kicad system` prints on stdout.",
///  "type": "object",
///  "required": [
///    "result",
///    "schema"
///  ],
///  "properties": {
///    "result": {
///      "description": "The answer.",
///      "$ref": "#/$defs/SystemResult"
///    },
///    "schema": {
///      "description": "Schema id.",
///      "type": "string",
///      "const": "prism.system_engine.result.a0"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemEngineResultA0 {
    ///Schema id.
    pub schema: ::std::string::String,
    ///The answer.
    pub result: SystemResult,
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
///      "description": "What a revision freezes; null when the end is missing or not ready.",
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
///      "description": "The occurrence names it comes from, in nesting order, outermost first: its end's occurrence, then that connector's own path when the end is a nested package's port.",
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
    ///What a revision freezes; null when the end is missing or not ready.
    pub connector: ::std::option::Option<SystemExported>,
    ///The occurrence names it comes from, in nesting order, outermost first: its end's occurrence, then that connector's own path when the end is a nested package's port.
    pub path: ::std::vec::Vec<::std::string::String>,
}
///What a revision freezes for a package port.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "What a revision freezes for a package port.",
///  "type": "object",
///  "required": [
///    "datum",
///    "mount",
///    "mpn",
///    "pads"
///  ],
///  "properties": {
///    "at": {
///      "description": "Where it is in the system; null when nothing says so, absent when the revision was made before it was kept.",
///      "oneOf": [
///        {
///          "$ref": "#/$defs/SystemSeat"
///        },
///        {
///          "type": "null"
///        }
///      ]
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
    ///Where it is in the system; null when nothing says so, absent when the revision was made before it was kept.
    #[serde(
        default,
        deserialize_with = "crate::deserialize_present_nullable",
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub at: ::std::option::Option<::std::option::Option<SystemSeat>>,
}
///A finding with its stable key.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A finding with its stable key.",
///  "type": "object",
///  "required": [
///    "accepted",
///    "action",
///    "code",
///    "items",
///    "key",
///    "message",
///    "severity"
///  ],
///  "properties": {
///    "accepted": {
///      "description": "Its acceptance; null when open.",
///      "oneOf": [
///        {
///          "$ref": "#/$defs/SystemAcceptance"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "action": {
///      "description": "What resolves it; null when only the user can.",
///      "oneOf": [
///        {
///          "$ref": "#/$defs/SystemAction"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "code": {
///      "description": "The finding code.",
///      "type": "string"
///    },
///    "fingerprint": {
///      "description": "SHA-256 prefix over the underlying fault payload; reopens stale acceptances when faults change.",
///      "type": "string"
///    },
///    "items": {
///      "description": "The ids it concerns, sorted; about a net, also one pin on it as `occurrence/connector/pin`.",
///      "type": "array",
///      "items": {
///        "type": "string"
///      }
///    },
///    "key": {
///      "description": "`code:subject`, stable across recomputation.",
///      "type": "string"
///    },
///    "message": {
///      "description": "What is wrong.",
///      "type": "string"
///    },
///    "pins": {
///      "description": "The pins it counts, in the connector's order, where the schematic and the board do not agree on the net; absent on others.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemPinNets"
///      }
///    },
///    "severity": {
///      "description": "Its severity.",
///      "$ref": "#/$defs/SystemSeverity"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemFinding {
    ///`code:subject`, stable across recomputation.
    pub key: ::std::string::String,
    ///The finding code.
    pub code: ::std::string::String,
    ///Its severity.
    pub severity: SystemSeverity,
    ///What is wrong.
    pub message: ::std::string::String,
    ///The ids it concerns, sorted; about a net, also one pin on it as `occurrence/connector/pin`.
    pub items: ::std::vec::Vec<::std::string::String>,
    ///The pins it counts, in the connector's order, where the schematic and the board do not agree on the net; absent on others.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub pins: ::std::option::Option<::std::vec::Vec<SystemPinNets>>,
    ///What resolves it; null when only the user can.
    pub action: ::std::option::Option<SystemAction>,
    ///Its acceptance; null when open.
    pub accepted: ::std::option::Option<SystemAcceptance>,
    ///SHA-256 prefix over the underlying fault payload; reopens stale acceptances when faults change.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub fingerprint: ::std::option::Option<::std::string::String>,
}
///Findings raised and cleared.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Findings raised and cleared.",
///  "type": "object",
///  "required": [
///    "cleared",
///    "raised"
///  ],
///  "properties": {
///    "cleared": {
///      "description": "Keys of findings gone, sorted.",
///      "type": "array",
///      "items": {
///        "type": "string"
///      }
///    },
///    "raised": {
///      "description": "New findings, sorted by key.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemFinding"
///      }
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemFindingsDelta {
    ///New findings, sorted by key.
    pub raised: ::std::vec::Vec<SystemFinding>,
    ///Keys of findings gone, sorted.
    pub cleared: ::std::vec::Vec<::std::string::String>,
}
///A harness: what the document stores of it, and what follows.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A harness: what the document stores of it, and what follows.",
///  "type": "object",
///  "required": [
///    "bom",
///    "bundles",
///    "cables",
///    "continuity",
///    "defaults",
///    "ends",
///    "id",
///    "links",
///    "name",
///    "nodes",
///    "proposed",
///    "wires"
///  ],
///  "properties": {
///    "bom": {
///      "description": "What to buy and cut, in order of first use.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemHarnessBomLine"
///      }
///    },
///    "bundles": {
///      "description": "Its bundles, in document order.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemHarnessBundle"
///      }
///    },
///    "cables": {
///      "description": "Its cables and twisted groups, in document order.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemCable"
///      }
///    },
///    "continuity": {
///      "description": "What a continuity tester should find on it by itself.",
///      "$ref": "#/$defs/SystemHarnessContinuity"
///    },
///    "defaults": {
///      "description": "What its wires and bundles take unless they say otherwise.",
///      "$ref": "#/$defs/SystemHarnessDefaults"
///    },
///    "ends": {
///      "description": "Its ends, in document order.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemHarnessEnd"
///      }
///    },
///    "id": {
///      "description": "Its id.",
///      "type": "string"
///    },
///    "links": {
///      "description": "What it carries, in the author's order.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemHarnessLink"
///      }
///    },
///    "name": {
///      "description": "Its name.",
///      "type": "string"
///    },
///    "nodes": {
///      "description": "Its branches, splices, resistors, diodes and fuses, in document order.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemHarnessNode"
///      }
///    },
///    "notes": {
///      "description": "What whoever builds it has to know, in the order it is printed; absent without any.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemHarnessNote"
///      }
///    },
///    "partNumber": {
///      "description": "What the finished harness is ordered and filed under; absent when unset.",
///      "type": "string"
///    },
///    "partRevision": {
///      "description": "Its revision under that number, which is not the system's; absent when unset.",
///      "type": "string"
///    },
///    "pictures": {
///      "description": "Pictures printed with the notes, in order; absent without any.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemHarnessPicture"
///      }
///    },
///    "proposed": {
///      "description": "Wires that could be added, in link order; never stored until added.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemProposedWire"
///      }
///    },
///    "wires": {
///      "description": "Its wires, in document order.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemWire"
///      }
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemHarness {
    ///Its id.
    pub id: ::std::string::String,
    ///Its name.
    pub name: ::std::string::String,
    ///What the finished harness is ordered and filed under; absent when unset.
    #[serde(
        rename = "partNumber",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub part_number: ::std::option::Option<::std::string::String>,
    ///Its revision under that number, which is not the system's; absent when unset.
    #[serde(
        rename = "partRevision",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub part_revision: ::std::option::Option<::std::string::String>,
    ///What it carries, in the author's order.
    pub links: ::std::vec::Vec<SystemHarnessLink>,
    ///What its wires and bundles take unless they say otherwise.
    pub defaults: SystemHarnessDefaults,
    ///Its ends, in document order.
    pub ends: ::std::vec::Vec<SystemHarnessEnd>,
    ///Its branches, splices, resistors, diodes and fuses, in document order.
    pub nodes: ::std::vec::Vec<SystemHarnessNode>,
    ///Its bundles, in document order.
    pub bundles: ::std::vec::Vec<SystemHarnessBundle>,
    ///Its wires, in document order.
    pub wires: ::std::vec::Vec<SystemWire>,
    ///Its cables and twisted groups, in document order.
    pub cables: ::std::vec::Vec<SystemCable>,
    ///Wires that could be added, in link order; never stored until added.
    pub proposed: ::std::vec::Vec<SystemProposedWire>,
    ///What to buy and cut, in order of first use.
    pub bom: ::std::vec::Vec<SystemHarnessBomLine>,
    ///What a continuity tester should find on it by itself.
    pub continuity: SystemHarnessContinuity,
    ///What whoever builds it has to know, in the order it is printed; absent without any.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub notes: ::std::option::Option<::std::vec::Vec<SystemHarnessNote>>,
    ///Pictures printed with the notes, in order; absent without any.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub pictures: ::std::option::Option<::std::vec::Vec<SystemHarnessPicture>>,
}
///One thing to buy or cut.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "One thing to buy or cut.",
///  "type": "object",
///  "required": [
///    "description",
///    "items",
///    "kind",
///    "lengthMm",
///    "manufacturer",
///    "mpn",
///    "quantity",
///    "unknownLengths"
///  ],
///  "properties": {
///    "description": {
///      "description": "What it is, where the MPN does not say; null when there is nothing to add.",
///      "oneOf": [
///        {
///          "type": "string"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "items": {
///      "description": "The designators of the items that take it, in document order.",
///      "type": "array",
///      "items": {
///        "type": "string"
///      }
///    },
///    "kind": {
///      "description": "Such as `housing`, `contact`, `wire` or a fitting's own kind.",
///      "type": "string"
///    },
///    "lengthMm": {
///      "description": "Their total length, mm, of those whose length is known; null for what is not cut.",
///      "oneOf": [
///        {
///          "type": "number"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "manufacturer": {
///      "description": "Its manufacturer; null when unknown.",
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
///      "description": "Its MPN; null when not chosen.",
///      "oneOf": [
///        {
///          "type": "string"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "quantity": {
///      "description": "How many pieces.",
///      "$ref": "#/$defs/Count"
///    },
///    "unknownLengths": {
///      "description": "How many pieces have an unknown length.",
///      "$ref": "#/$defs/Count"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemHarnessBomLine {
    ///Such as `housing`, `contact`, `wire` or a fitting's own kind.
    pub kind: ::std::string::String,
    ///Its MPN; null when not chosen.
    pub mpn: ::std::option::Option<::std::string::String>,
    ///Its manufacturer; null when unknown.
    pub manufacturer: ::std::option::Option<::std::string::String>,
    ///What it is, where the MPN does not say; null when there is nothing to add.
    pub description: ::std::option::Option<::std::string::String>,
    ///How many pieces.
    pub quantity: Count,
    ///Their total length, mm, of those whose length is known; null for what is not cut.
    #[serde(rename = "lengthMm")]
    pub length_mm: ::std::option::Option<f64>,
    ///How many pieces have an unknown length.
    #[serde(rename = "unknownLengths")]
    pub unknown_lengths: Count,
    ///The designators of the items that take it, in document order.
    pub items: ::std::vec::Vec<::std::string::String>,
}
///A run between two ends or nodes.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A run between two ends or nodes.",
///  "type": "object",
///  "required": [
///    "a",
///    "b",
///    "designator",
///    "diameterMm",
///    "id",
///    "minBendMm",
///    "run",
///    "wires"
///  ],
///  "properties": {
///    "a": {
///      "description": "The end or node it starts at.",
///      "type": "string"
///    },
///    "b": {
///      "description": "The end or node it finishes at.",
///      "type": "string"
///    },
///    "coverings": {
///      "description": "Sleeves, braids and tapes, in the author's order; absent when none.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemHarnessFitting"
///      }
///    },
///    "designator": {
///      "description": "Its fixed designator, such as `B1`.",
///      "type": "string"
///    },
///    "diameterMm": {
///      "description": "Its estimated diameter over the coverings along all of it whose wall is known, mm; null while a wire's is unknown.",
///      "oneOf": [
///        {
///          "type": "number"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "estimated": {
///      "description": "The length came from cutting or gathering bundles on the drawing: nobody has measured or typed it. Absent when not.",
///      "type": "boolean"
///    },
///    "id": {
///      "description": "Its id, unique in the harness.",
///      "type": "string"
///    },
///    "label": {
///      "description": "The author's own name for it; absent when unset.",
///      "type": "string"
///    },
///    "lengthMm": {
///      "description": "Its length, mm; absent when unknown.",
///      "type": "number"
///    },
///    "measured": {
///      "description": "The CAD design the length came from; absent when typed.",
///      "$ref": "#/$defs/SystemMeasured"
///    },
///    "minBendMm": {
///      "description": "Its least bend radius, mm: the most that its wires, its cables or the bend ratio ask for; null when none does.",
///      "oneOf": [
///        {
///          "type": "number"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "parts": {
///      "description": "Ferrites, clips and other parts that only the parts list knows of, in the author's order; absent when none.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemHarnessExtra"
///      }
///    },
///    "points": {
///      "description": "The points someone had it run through in Prism, without its ends; absent when nobody did. Order: from its `a` end.",
///      "type": "array",
///      "items": {
///        "type": "array",
///        "items": {
///          "type": "number"
///        }
///      }
///    },
///    "replaces": {
///      "description": "The `pathId` of the CAD path those were given on; absent when none.",
///      "type": "string"
///    },
///    "run": {
///      "description": "Where it runs in 3D; null while a connector it joins has no place.",
///      "oneOf": [
///        {
///          "$ref": "#/$defs/SystemBundleRun"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "wires": {
///      "description": "The ids of the wires in it, in document order.",
///      "type": "array",
///      "items": {
///        "type": "string"
///      }
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemHarnessBundle {
    ///Its id, unique in the harness.
    pub id: ::std::string::String,
    ///Its fixed designator, such as `B1`.
    pub designator: ::std::string::String,
    ///The end or node it starts at.
    pub a: ::std::string::String,
    ///The end or node it finishes at.
    pub b: ::std::string::String,
    ///The author's own name for it; absent when unset.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub label: ::std::option::Option<::std::string::String>,
    ///Its length, mm; absent when unknown.
    #[serde(
        rename = "lengthMm",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub length_mm: ::std::option::Option<f64>,
    ///The CAD design the length came from; absent when typed.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub measured: ::std::option::Option<SystemMeasured>,
    ///The length came from cutting or gathering bundles on the drawing: nobody has measured or typed it. Absent when not.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub estimated: ::std::option::Option<bool>,
    ///The points someone had it run through in Prism, without its ends; absent when nobody did. Order: from its `a` end.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub points: ::std::option::Option<::std::vec::Vec<::std::vec::Vec<f64>>>,
    ///The `pathId` of the CAD path those were given on; absent when none.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub replaces: ::std::option::Option<::std::string::String>,
    ///Sleeves, braids and tapes, in the author's order; absent when none.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub coverings: ::std::option::Option<::std::vec::Vec<SystemHarnessFitting>>,
    ///Ferrites, clips and other parts that only the parts list knows of, in the author's order; absent when none.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub parts: ::std::option::Option<::std::vec::Vec<SystemHarnessExtra>>,
    ///The ids of the wires in it, in document order.
    pub wires: ::std::vec::Vec<::std::string::String>,
    ///Its estimated diameter over the coverings along all of it whose wall is known, mm; null while a wire's is unknown.
    #[serde(rename = "diameterMm")]
    pub diameter_mm: ::std::option::Option<f64>,
    ///Its least bend radius, mm: the most that its wires, its cables or the bend ratio ask for; null when none does.
    #[serde(rename = "minBendMm")]
    pub min_bend_mm: ::std::option::Option<f64>,
    ///Where it runs in 3D; null while a connector it joins has no place.
    pub run: ::std::option::Option<SystemBundleRun>,
}
///What a cavity takes instead of the choice by size. An absent field follows the choice.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "What a cavity takes instead of the choice by size. An absent field follows the choice.",
///  "type": "object",
///  "properties": {
///    "contact": {
///      "description": "The contact's MPN.",
///      "type": "string"
///    },
///    "finish": {
///      "description": "How its wire finishes; absent when as at the rest of the connector.",
///      "$ref": "#/$defs/SystemHarnessFinish"
///    },
///    "seal": {
///      "description": "The seal's MPN.",
///      "type": "string"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemHarnessCavity {
    ///How its wire finishes; absent when as at the rest of the connector.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub finish: ::std::option::Option<SystemHarnessFinish>,
    ///The contact's MPN.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub contact: ::std::option::Option<::std::string::String>,
    ///The seal's MPN.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub seal: ::std::option::Option<::std::string::String>,
}
impl ::std::default::Default for SystemHarnessCavity {
    fn default() -> Self {
        Self {
            contact: Default::default(),
            finish: Default::default(),
            seal: Default::default(),
        }
    }
}
///A harness as a tester should find it, with nothing plugged in: each net joined, and open to every other but through a part.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A harness as a tester should find it, with nothing plugged in: each net joined, and open to every other but through a part.",
///  "type": "object",
///  "required": [
///    "nets",
///    "parts"
///  ],
///  "properties": {
///    "nets": {
///      "description": "What its wires join, in the order of its ends; those no probe reaches come last.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemNetCheck"
///      }
///    },
///    "parts": {
///      "description": "Its resistors, diodes and fuses, in document order.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemPartCheck"
///      }
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemHarnessContinuity {
    ///What its wires join, in the order of its ends; those no probe reaches come last.
    pub nets: ::std::vec::Vec<SystemNetCheck>,
    ///Its resistors, diodes and fuses, in document order.
    pub parts: ::std::vec::Vec<SystemPartCheck>,
}
///What a wire or bundle that does not say otherwise takes. An absent field is unset.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "What a wire or bundle that does not say otherwise takes. An absent field is unset.",
///  "type": "object",
///  "properties": {
///    "awg": {
///      "description": "The gauge, AWG.",
///      "type": "integer",
///      "maximum": 2147483647.0,
///      "minimum": -2147483648.0
///    },
///    "bendRatio": {
///      "description": "Least bend radius over a bundle's diameter.",
///      "type": "number"
///    },
///    "endAllowanceMm": {
///      "description": "Added to a routed wire at each end, mm.",
///      "type": "number"
///    },
///    "mm2": {
///      "description": "The conductor's area, mm²; never together with `awg`.",
///      "type": "number"
///    },
///    "odMm": {
///      "description": "The diameter over the insulation, mm.",
///      "type": "number"
///    },
///    "part": {
///      "description": "The wire part's MPN.",
///      "type": "string"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemHarnessDefaults {
    ///The gauge, AWG.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub awg: ::std::option::Option<i32>,
    ///The conductor's area, mm²; never together with `awg`.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub mm2: ::std::option::Option<f64>,
    ///The wire part's MPN.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub part: ::std::option::Option<::std::string::String>,
    ///The diameter over the insulation, mm.
    #[serde(
        rename = "odMm",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub od_mm: ::std::option::Option<f64>,
    ///Added to a routed wire at each end, mm.
    #[serde(
        rename = "endAllowanceMm",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub end_allowance_mm: ::std::option::Option<f64>,
    ///Least bend radius over a bundle's diameter.
    #[serde(
        rename = "bendRatio",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub bend_ratio: ::std::option::Option<f64>,
}
impl ::std::default::Default for SystemHarnessDefaults {
    fn default() -> Self {
        Self {
            awg: Default::default(),
            bend_ratio: Default::default(),
            end_allowance_mm: Default::default(),
            mm2: Default::default(),
            od_mm: Default::default(),
            part: Default::default(),
        }
    }
}
///Where wires finish.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Where wires finish.",
///  "type": "object",
///  "required": [
///    "assembly",
///    "at",
///    "designator",
///    "id",
///    "kind",
///    "name",
///    "pins",
///    "proposedBackshell",
///    "proposedContacts",
///    "proposedParts",
///    "saver",
///    "wireLengths"
///  ],
///  "properties": {
///    "accessories": {
///      "description": "Backshells, boots and the like, in the author's order; absent when none.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemHarnessFitting"
///      }
///    },
///    "assembly": {
///      "description": "Which of the harness's parts it is in, from 1. A finished harness has one.",
///      "type": "integer",
///      "maximum": 2147483647.0,
///      "minimum": 1.0
///    },
///    "at": {
///      "description": "Where it is in 3D; null when nothing says so, and for a terminal or lead.",
///      "oneOf": [
///        {
///          "$ref": "#/$defs/SystemSeat"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "cavities": {
///      "description": "The cavities that do not follow the choice; the keys are cavity numbers. Absent when none.",
///      "$ref": "#/$defs/RecordSystemHarnessCavity"
///    },
///    "comesWith": {
///      "description": "The ready-made cable it is a connector of, which brings all that is on its pins; absent when none.",
///      "type": "string"
///    },
///    "conn": {
///      "description": "The connector it mates; absent unless `connector`.",
///      "type": "string"
///    },
///    "contacts": {
///      "description": "Contacts to choose from; each cavity takes the first that fits. Order: the author's. Absent when none.",
///      "type": "array",
///      "items": {
///        "type": "string"
///      }
///    },
///    "designator": {
///      "description": "Its fixed designator, such as `C1`.",
///      "type": "string"
///    },
///    "finish": {
///      "description": "How its wires finish when no housing mates it; absent for a housing, and unless `connector`.",
///      "$ref": "#/$defs/SystemHarnessFinish"
///    },
///    "half": {
///      "description": "The half of it; absent unless `patch`.",
///      "$ref": "#/$defs/SystemPatchHalf"
///    },
///    "housingIn": {
///      "description": "The harness that brings the housing both share; absent when this one brings its own.",
///      "type": "string"
///    },
///    "id": {
///      "description": "Its id, unique in the harness.",
///      "type": "string"
///    },
///    "kind": {
///      "description": "What it is.",
///      "$ref": "#/$defs/SystemHarnessEndKind"
///    },
///    "label": {
///      "description": "The author's own name for it; absent when unset.",
///      "type": "string"
///    },
///    "lengths": {
///      "description": "The lengths typed for all its wires; absent when none is.",
///      "$ref": "#/$defs/SystemOwnLengths"
///    },
///    "name": {
///      "description": "What it mates, in words; null for a terminal or lead.",
///      "oneOf": [
///        {
///          "type": "string"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "occ": {
///      "description": "The occurrence it mates; absent unless `connector`.",
///      "type": "string"
///    },
///    "part": {
///      "description": "The housing's, terminal's or pre-wired connector's MPN; absent when not chosen.",
///      "type": "string"
///    },
///    "parts": {
///      "description": "Ferrites, clips and other parts that only the parts list knows of, in the author's order; absent when none.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemHarnessExtra"
///      }
///    },
///    "patch": {
///      "description": "The patch connector it mates; absent unless `patch`.",
///      "type": "string"
///    },
///    "pinout": {
///      "description": "The wires its part is bought with; absent unless it is pre-wired and the catalog has them.",
///      "$ref": "#/$defs/SystemPinout"
///    },
///    "pins": {
///      "description": "Its cavities, in the connector's order.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemHarnessPin"
///      }
///    },
///    "plug": {
///      "description": "What closes an empty cavity; absent when unset.",
///      "type": "string"
///    },
///    "proposedBackshell": {
///      "description": "The backshell the device's maker lists for its mating part; null without one, or once one is fitted.",
///      "oneOf": [
///        {
///          "$ref": "#/$defs/SystemPartRef"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "proposedContacts": {
///      "description": "Contacts the device's maker lists for its mating part, in the maker's order; empty once some are chosen.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemPartRef"
///      }
///    },
///    "proposedParts": {
///      "description": "Parts that mate the connector, while none is chosen. A device's own mating parts come first, in\nits maker's order, then the catalog's, sorted by MPN.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemPartRef"
///      }
///    },
///    "proposedSets": {
///      "description": "The part sets the catalog has for the connector it mates, in the author's order but for the default, which is first; absent without one, or once a housing or contact is chosen.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemPartSet"
///      }
///    },
///    "saver": {
///      "description": "The connector saver on what it mates; null without one.",
///      "oneOf": [
///        {
///          "$ref": "#/$defs/SystemSaver"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "seals": {
///      "description": "Seals to choose from. Order: the author's. Absent when none.",
///      "type": "array",
///      "items": {
///        "type": "string"
///      }
///    },
///    "wireLengths": {
///      "description": "The lengths its wires take unless they say otherwise.",
///      "$ref": "#/$defs/SystemEndLengths"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemHarnessEnd {
    ///Its id, unique in the harness.
    pub id: ::std::string::String,
    ///Its fixed designator, such as `C1`.
    pub designator: ::std::string::String,
    ///What it is.
    pub kind: SystemHarnessEndKind,
    ///The author's own name for it; absent when unset.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub label: ::std::option::Option<::std::string::String>,
    ///The occurrence it mates; absent unless `connector`.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub occ: ::std::option::Option<::std::string::String>,
    ///The connector it mates; absent unless `connector`.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub conn: ::std::option::Option<::std::string::String>,
    ///The patch connector it mates; absent unless `patch`.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub patch: ::std::option::Option<::std::string::String>,
    ///The half of it; absent unless `patch`.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub half: ::std::option::Option<SystemPatchHalf>,
    ///How its wires finish when no housing mates it; absent for a housing, and unless `connector`.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub finish: ::std::option::Option<SystemHarnessFinish>,
    ///The housing's, terminal's or pre-wired connector's MPN; absent when not chosen.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub part: ::std::option::Option<::std::string::String>,
    ///Contacts to choose from; each cavity takes the first that fits. Order: the author's. Absent when none.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub contacts: ::std::option::Option<::std::vec::Vec<::std::string::String>>,
    ///Seals to choose from. Order: the author's. Absent when none.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub seals: ::std::option::Option<::std::vec::Vec<::std::string::String>>,
    ///What closes an empty cavity; absent when unset.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub plug: ::std::option::Option<::std::string::String>,
    ///Backshells, boots and the like, in the author's order; absent when none.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub accessories: ::std::option::Option<::std::vec::Vec<SystemHarnessFitting>>,
    ///Ferrites, clips and other parts that only the parts list knows of, in the author's order; absent when none.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub parts: ::std::option::Option<::std::vec::Vec<SystemHarnessExtra>>,
    ///The cavities that do not follow the choice; the keys are cavity numbers. Absent when none.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub cavities: ::std::option::Option<RecordSystemHarnessCavity>,
    ///The lengths typed for all its wires; absent when none is.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub lengths: ::std::option::Option<SystemOwnLengths>,
    ///What it mates, in words; null for a terminal or lead.
    pub name: ::std::option::Option<::std::string::String>,
    ///The connector saver on what it mates; null without one.
    pub saver: ::std::option::Option<SystemSaver>,
    ///The harness that brings the housing both share; absent when this one brings its own.
    #[serde(
        rename = "housingIn",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub housing_in: ::std::option::Option<::std::string::String>,
    ///The ready-made cable it is a connector of, which brings all that is on its pins; absent when none.
    #[serde(
        rename = "comesWith",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub comes_with: ::std::option::Option<::std::string::String>,
    ///The wires its part is bought with; absent unless it is pre-wired and the catalog has them.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub pinout: ::std::option::Option<SystemPinout>,
    ///Where it is in 3D; null when nothing says so, and for a terminal or lead.
    pub at: ::std::option::Option<SystemSeat>,
    ///Which of the harness's parts it is in, from 1. A finished harness has one.
    pub assembly: ::std::num::NonZeroU64,
    ///Its cavities, in the connector's order.
    pub pins: ::std::vec::Vec<SystemHarnessPin>,
    /**Parts that mate the connector, while none is chosen. A device's own mating parts come first, in
    its maker's order, then the catalog's, sorted by MPN.*/
    #[serde(rename = "proposedParts")]
    pub proposed_parts: ::std::vec::Vec<SystemPartRef>,
    ///Contacts the device's maker lists for its mating part, in the maker's order; empty once some are chosen.
    #[serde(rename = "proposedContacts")]
    pub proposed_contacts: ::std::vec::Vec<SystemPartRef>,
    ///The backshell the device's maker lists for its mating part; null without one, or once one is fitted.
    #[serde(rename = "proposedBackshell")]
    pub proposed_backshell: ::std::option::Option<SystemPartRef>,
    ///The part sets the catalog has for the connector it mates, in the author's order but for the default, which is first; absent without one, or once a housing or contact is chosen.
    #[serde(
        rename = "proposedSets",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub proposed_sets: ::std::option::Option<::std::vec::Vec<SystemPartSet>>,
    ///The lengths its wires take unless they say otherwise.
    #[serde(rename = "wireLengths")]
    pub wire_lengths: SystemEndLengths,
}
///What an end is.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "What an end is.",
///  "type": "string",
///  "enum": [
///    "connector",
///    "patch",
///    "terminal",
///    "lead"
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
pub enum SystemHarnessEndKind {
    #[serde(rename = "connector")]
    Connector,
    #[serde(rename = "patch")]
    Patch,
    #[serde(rename = "terminal")]
    Terminal,
    #[serde(rename = "lead")]
    Lead,
}
impl ::std::fmt::Display for SystemHarnessEndKind {
    fn fmt(&self, f: &mut ::std::fmt::Formatter<'_>) -> ::std::fmt::Result {
        match *self {
            Self::Connector => f.write_str("connector"),
            Self::Patch => f.write_str("patch"),
            Self::Terminal => f.write_str("terminal"),
            Self::Lead => f.write_str("lead"),
        }
    }
}
impl ::std::str::FromStr for SystemHarnessEndKind {
    type Err = self::error::ConversionError;
    fn from_str(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        match value {
            "connector" => Ok(Self::Connector),
            "patch" => Ok(Self::Patch),
            "terminal" => Ok(Self::Terminal),
            "lead" => Ok(Self::Lead),
            _ => Err("invalid value".into()),
        }
    }
}
impl ::std::convert::TryFrom<&str> for SystemHarnessEndKind {
    type Error = self::error::ConversionError;
    fn try_from(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<&::std::string::String> for SystemHarnessEndKind {
    type Error = self::error::ConversionError;
    fn try_from(
        value: &::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<::std::string::String> for SystemHarnessEndKind {
    type Error = self::error::ConversionError;
    fn try_from(
        value: ::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
///Any other part that goes with an end or a bundle.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Any other part that goes with an end or a bundle.",
///  "type": "object",
///  "properties": {
///    "part": {
///      "description": "Its MPN; absent when not chosen.",
///      "type": "string"
///    },
///    "quantity": {
///      "description": "How many; absent for one.",
///      "type": "integer",
///      "maximum": 2147483647.0,
///      "minimum": 1.0
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemHarnessExtra {
    ///Its MPN; absent when not chosen.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub part: ::std::option::Option<::std::string::String>,
    ///How many; absent for one.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub quantity: ::std::option::Option<::std::num::NonZeroU64>,
}
impl ::std::default::Default for SystemHarnessExtra {
    fn default() -> Self {
        Self {
            part: Default::default(),
            quantity: Default::default(),
        }
    }
}
///How wires finish on a board or device without a housing that mates it.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "How wires finish on a board or device without a housing that mates it.",
///  "type": "string",
///  "enum": [
///    "ring",
///    "spade",
///    "ferrule",
///    "solder",
///    "prewired"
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
pub enum SystemHarnessFinish {
    #[serde(rename = "ring")]
    Ring,
    #[serde(rename = "spade")]
    Spade,
    #[serde(rename = "ferrule")]
    Ferrule,
    #[serde(rename = "solder")]
    Solder,
    #[serde(rename = "prewired")]
    Prewired,
}
impl ::std::fmt::Display for SystemHarnessFinish {
    fn fmt(&self, f: &mut ::std::fmt::Formatter<'_>) -> ::std::fmt::Result {
        match *self {
            Self::Ring => f.write_str("ring"),
            Self::Spade => f.write_str("spade"),
            Self::Ferrule => f.write_str("ferrule"),
            Self::Solder => f.write_str("solder"),
            Self::Prewired => f.write_str("prewired"),
        }
    }
}
impl ::std::str::FromStr for SystemHarnessFinish {
    type Err = self::error::ConversionError;
    fn from_str(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        match value {
            "ring" => Ok(Self::Ring),
            "spade" => Ok(Self::Spade),
            "ferrule" => Ok(Self::Ferrule),
            "solder" => Ok(Self::Solder),
            "prewired" => Ok(Self::Prewired),
            _ => Err("invalid value".into()),
        }
    }
}
impl ::std::convert::TryFrom<&str> for SystemHarnessFinish {
    type Error = self::error::ConversionError;
    fn try_from(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<&::std::string::String> for SystemHarnessFinish {
    type Error = self::error::ConversionError;
    fn try_from(
        value: &::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<::std::string::String> for SystemHarnessFinish {
    type Error = self::error::ConversionError;
    fn try_from(
        value: ::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
///A part fitted to an end, bundle or branch.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A part fitted to an end, bundle or branch.",
///  "type": "object",
///  "required": [
///    "kind"
///  ],
///  "properties": {
///    "kind": {
///      "description": "What it is, such as `backshell` or `braid`.",
///      "type": "string"
///    },
///    "lengthMm": {
///      "description": "How much is cut, mm; absent is one piece, or a bundle's whole length.",
///      "type": "number"
///    },
///    "part": {
///      "description": "Its MPN; absent when not chosen.",
///      "type": "string"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemHarnessFitting {
    ///What it is, such as `backshell` or `braid`.
    pub kind: ::std::string::String,
    ///Its MPN; absent when not chosen.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub part: ::std::option::Option<::std::string::String>,
    ///How much is cut, mm; absent is one piece, or a bundle's whole length.
    #[serde(
        rename = "lengthMm",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub length_mm: ::std::option::Option<f64>,
}
///How a wire finishes at a connector without a cavity.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "How a wire finishes at a connector without a cavity.",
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
pub enum SystemHarnessLand {
    #[serde(rename = "backshell")]
    Backshell,
    #[serde(rename = "open")]
    Open,
}
impl ::std::fmt::Display for SystemHarnessLand {
    fn fmt(&self, f: &mut ::std::fmt::Formatter<'_>) -> ::std::fmt::Result {
        match *self {
            Self::Backshell => f.write_str("backshell"),
            Self::Open => f.write_str("open"),
        }
    }
}
impl ::std::str::FromStr for SystemHarnessLand {
    type Err = self::error::ConversionError;
    fn from_str(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        match value {
            "backshell" => Ok(Self::Backshell),
            "open" => Ok(Self::Open),
            _ => Err("invalid value".into()),
        }
    }
}
impl ::std::convert::TryFrom<&str> for SystemHarnessLand {
    type Error = self::error::ConversionError;
    fn try_from(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<&::std::string::String> for SystemHarnessLand {
    type Error = self::error::ConversionError;
    fn try_from(
        value: &::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<::std::string::String> for SystemHarnessLand {
    type Error = self::error::ConversionError;
    fn try_from(
        value: ::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
///What a harness carries: a link, whole or between patch connectors.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "What a harness carries: a link, whole or between patch connectors.",
///  "type": "object",
///  "required": [
///    "link"
///  ],
///  "properties": {
///    "from": {
///      "description": "The patch connector it starts at; absent at the link's `a` end.",
///      "type": "string"
///    },
///    "link": {
///      "description": "The link's id.",
///      "type": "string"
///    },
///    "to": {
///      "description": "The patch connector it finishes at; absent at the link's `b` end.",
///      "type": "string"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemHarnessLink {
    ///The link's id.
    pub link: ::std::string::String,
    ///The patch connector it starts at; absent at the link's `a` end.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub from: ::std::option::Option<::std::string::String>,
    ///The patch connector it finishes at; absent at the link's `b` end.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub to: ::std::option::Option<::std::string::String>,
}
///A point inside the harness.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A point inside the harness.",
///  "type": "object",
///  "required": [
///    "assembly",
///    "designator",
///    "id",
///    "kind"
///  ],
///  "properties": {
///    "assembly": {
///      "description": "Which of the harness's parts it is in, from 1.",
///      "type": "integer",
///      "maximum": 2147483647.0,
///      "minimum": 1.0
///    },
///    "at": {
///      "description": "Where someone put it in 3D, mm, in the frame of the system; absent when nobody did. Order: x, y, z.",
///      "type": "array",
///      "items": {
///        "type": "number"
///      }
///    },
///    "coverings": {
///      "description": "Boots and the like, in the author's order; absent when none.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemHarnessFitting"
///      }
///    },
///    "designator": {
///      "description": "Its fixed designator, such as `S1`.",
///      "type": "string"
///    },
///    "fuse": {
///      "description": "The fuse's own MPN, where `part` is its holder; absent unless a `fuse`, and when not chosen.",
///      "type": "string"
///    },
///    "id": {
///      "description": "Its id, unique in the harness.",
///      "type": "string"
///    },
///    "kind": {
///      "description": "What it is.",
///      "$ref": "#/$defs/SystemHarnessNodeKind"
///    },
///    "label": {
///      "description": "The author's own name for it; absent when unset.",
///      "type": "string"
///    },
///    "part": {
///      "description": "Its MPN; absent when not chosen.",
///      "type": "string"
///    },
///    "value": {
///      "description": "Its value; absent when unset.",
///      "type": "string"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemHarnessNode {
    ///Its id, unique in the harness.
    pub id: ::std::string::String,
    ///Its fixed designator, such as `S1`.
    pub designator: ::std::string::String,
    ///What it is.
    pub kind: SystemHarnessNodeKind,
    ///The author's own name for it; absent when unset.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub label: ::std::option::Option<::std::string::String>,
    ///Its MPN; absent when not chosen.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub part: ::std::option::Option<::std::string::String>,
    ///The fuse's own MPN, where `part` is its holder; absent unless a `fuse`, and when not chosen.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub fuse: ::std::option::Option<::std::string::String>,
    ///Its value; absent when unset.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub value: ::std::option::Option<::std::string::String>,
    ///Where someone put it in 3D, mm, in the frame of the system; absent when nobody did. Order: x, y, z.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub at: ::std::option::Option<::std::vec::Vec<f64>>,
    ///Boots and the like, in the author's order; absent when none.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub coverings: ::std::option::Option<::std::vec::Vec<SystemHarnessFitting>>,
    ///Which of the harness's parts it is in, from 1.
    pub assembly: ::std::num::NonZeroU64,
}
///What a node is.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "What a node is.",
///  "type": "string",
///  "enum": [
///    "branch",
///    "splice",
///    "resistor",
///    "diode",
///    "fuse"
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
pub enum SystemHarnessNodeKind {
    #[serde(rename = "branch")]
    Branch,
    #[serde(rename = "splice")]
    Splice,
    #[serde(rename = "resistor")]
    Resistor,
    #[serde(rename = "diode")]
    Diode,
    #[serde(rename = "fuse")]
    Fuse,
}
impl ::std::fmt::Display for SystemHarnessNodeKind {
    fn fmt(&self, f: &mut ::std::fmt::Formatter<'_>) -> ::std::fmt::Result {
        match *self {
            Self::Branch => f.write_str("branch"),
            Self::Splice => f.write_str("splice"),
            Self::Resistor => f.write_str("resistor"),
            Self::Diode => f.write_str("diode"),
            Self::Fuse => f.write_str("fuse"),
        }
    }
}
impl ::std::str::FromStr for SystemHarnessNodeKind {
    type Err = self::error::ConversionError;
    fn from_str(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        match value {
            "branch" => Ok(Self::Branch),
            "splice" => Ok(Self::Splice),
            "resistor" => Ok(Self::Resistor),
            "diode" => Ok(Self::Diode),
            "fuse" => Ok(Self::Fuse),
            _ => Err("invalid value".into()),
        }
    }
}
impl ::std::convert::TryFrom<&str> for SystemHarnessNodeKind {
    type Error = self::error::ConversionError;
    fn try_from(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<&::std::string::String> for SystemHarnessNodeKind {
    type Error = self::error::ConversionError;
    fn try_from(
        value: &::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<::std::string::String> for SystemHarnessNodeKind {
    type Error = self::error::ConversionError;
    fn try_from(
        value: ::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
///An instruction for the workshop.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "An instruction for the workshop.",
///  "type": "object",
///  "required": [
///    "text"
///  ],
///  "properties": {
///    "at": {
///      "description": "The ids of the items it is about, in the author's order; absent when it is about the whole harness.",
///      "type": "array",
///      "items": {
///        "type": "string"
///      }
///    },
///    "text": {
///      "description": "What to do.",
///      "type": "string"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemHarnessNote {
    ///What to do.
    pub text: ::std::string::String,
    ///The ids of the items it is about, in the author's order; absent when it is about the whole harness.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub at: ::std::option::Option<::std::vec::Vec<::std::string::String>>,
}
///A picture someone brought into the system.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A picture someone brought into the system.",
///  "type": "object",
///  "required": [
///    "file"
///  ],
///  "properties": {
///    "at": {
///      "description": "The ids of the items it shows, in the author's order; absent when it names none.",
///      "type": "array",
///      "items": {
///        "type": "string"
///      }
///    },
///    "caption": {
///      "description": "What is under it; absent when unset.",
///      "type": "string"
///    },
///    "file": {
///      "description": "Its name among the system's pictures.",
///      "type": "string"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemHarnessPicture {
    ///Its name among the system's pictures.
    pub file: ::std::string::String,
    ///What is under it; absent when unset.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub caption: ::std::option::Option<::std::string::String>,
    ///The ids of the items it shows, in the author's order; absent when it names none.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub at: ::std::option::Option<::std::vec::Vec<::std::string::String>>,
}
///A cavity: the pin it meets, its wires, and what is fitted in it.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A cavity: the pin it meets, its wires, and what is fitted in it.",
///  "type": "object",
///  "required": [
///    "contact",
///    "name",
///    "net",
///    "number",
///    "plug",
///    "reserved",
///    "seal",
///    "wires"
///  ],
///  "properties": {
///    "contact": {
///      "description": "The contact's MPN; null when none is chosen or none fits.",
///      "oneOf": [
///        {
///          "type": "string"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "name": {
///      "description": "The pin's name; null when it has none.",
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
///      "description": "The board's net; null when it has none.",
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
///      "description": "Its number.",
///      "type": "string"
///    },
///    "plug": {
///      "description": "The plug's MPN; null when it has a wire or no plug is chosen.",
///      "oneOf": [
///        {
///          "type": "string"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "reserved": {
///      "description": "Whether the board keeps the pin unconnected.",
///      "type": "boolean"
///    },
///    "seal": {
///      "description": "The seal's MPN; null when none is chosen or none fits.",
///      "oneOf": [
///        {
///          "type": "string"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "unchecked": {
///      "description": "`contact` and `seal` when one was chosen without knowing that it fits the wire. Order: contact, seal. Absent when none.",
///      "type": "array",
///      "items": {
///        "type": "string"
///      }
///    },
///    "wires": {
///      "description": "The ids of its wires, in document order.",
///      "type": "array",
///      "items": {
///        "type": "string"
///      }
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemHarnessPin {
    ///Its number.
    pub number: ::std::string::String,
    ///The pin's name; null when it has none.
    pub name: ::std::option::Option<::std::string::String>,
    ///The board's net; null when it has none.
    pub net: ::std::option::Option<::std::string::String>,
    ///Whether the board keeps the pin unconnected.
    pub reserved: bool,
    ///The ids of its wires, in document order.
    pub wires: ::std::vec::Vec<::std::string::String>,
    ///The contact's MPN; null when none is chosen or none fits.
    pub contact: ::std::option::Option<::std::string::String>,
    ///The seal's MPN; null when none is chosen or none fits.
    pub seal: ::std::option::Option<::std::string::String>,
    ///The plug's MPN; null when it has a wire or no plug is chosen.
    pub plug: ::std::option::Option<::std::string::String>,
    ///`contact` and `seal` when one was chosen without knowing that it fits the wire. Order: contact, seal. Absent when none.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub unchecked: ::std::option::Option<::std::vec::Vec<::std::string::String>>,
}
///The body of a harness's connector: about as big as what it mates needs, not a maker's drawing.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "The body of a harness's connector: about as big as what it mates needs, not a maker's drawing.",
///  "type": "object",
///  "required": [
///    "atMm",
///    "key",
///    "sizeMm"
///  ],
///  "properties": {
///    "atMm": {
///      "description": "The middle of its mating face, mm, in the frame of the system. Order: x, y, z.",
///      "type": "array",
///      "items": {
///        "type": "number"
///      },
///      "maxItems": 3,
///      "minItems": 3
///    },
///    "key": {
///      "description": "The unit direction along its rows, towards pin 1. Order: x, y, z.",
///      "type": "array",
///      "items": {
///        "type": "number"
///      },
///      "maxItems": 3,
///      "minItems": 3
///    },
///    "sizeMm": {
///      "description": "Its size, mm. Order: along its rows, across them, and out of the connector it mates.",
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
pub struct SystemHousing {
    ///The middle of its mating face, mm, in the frame of the system. Order: x, y, z.
    #[serde(rename = "atMm")]
    pub at_mm: [f64; 3usize],
    ///The unit direction along its rows, towards pin 1. Order: x, y, z.
    pub key: [f64; 3usize],
    ///Its size, mm. Order: along its rows, across them, and out of the connector it mates.
    #[serde(rename = "sizeMm")]
    pub size_mm: [f64; 3usize],
}
///A catalog import that resolves a finding.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A catalog import that resolves a finding.",
///  "type": "object",
///  "required": [
///    "kind",
///    "projectId",
///    "scope",
///    "selection",
///    "sourceRevision"
///  ],
///  "properties": {
///    "kind": {
///      "description": "`catalog-import`: the catalog's project import of one component.",
///      "type": "string",
///      "const": "catalog-import"
///    },
///    "projectId": {
///      "description": "The project to import from.",
///      "type": "string"
///    },
///    "scope": {
///      "description": "The import scope.",
///      "type": "string",
///      "const": "component"
///    },
///    "selection": {
///      "description": "The component to import.",
///      "$ref": "#/$defs/SystemImportSelection"
///    },
///    "sourceRevision": {
///      "description": "The commit the system pins.",
///      "type": "string"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemImportAction {
    ///`catalog-import`: the catalog's project import of one component.
    pub kind: ::std::string::String,
    ///The import scope.
    pub scope: ::std::string::String,
    ///The project to import from.
    #[serde(rename = "projectId")]
    pub project_id: ::std::string::String,
    ///The commit the system pins.
    #[serde(rename = "sourceRevision")]
    pub source_revision: ::std::string::String,
    ///The component to import.
    pub selection: SystemImportSelection,
}
///Which component a catalog import takes.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Which component a catalog import takes.",
///  "type": "object",
///  "required": [
///    "reference"
///  ],
///  "properties": {
///    "reference": {
///      "description": "The board component's reference designator.",
///      "type": "string"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemImportSelection {
    ///The board component's reference designator.
    pub reference: ::std::string::String,
}
///The connector differences of one occurrence.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "The connector differences of one occurrence.",
///  "type": "object",
///  "required": [
///    "connectorsAdded",
///    "connectorsChanged",
///    "connectorsRemoved"
///  ],
///  "properties": {
///    "connectorsAdded": {
///      "description": "Connectors added, sorted.",
///      "type": "array",
///      "items": {
///        "type": "string"
///      }
///    },
///    "connectorsChanged": {
///      "description": "Connectors changed, sorted by name.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemConnectorChange"
///      }
///    },
///    "connectorsRemoved": {
///      "description": "Connectors removed, sorted.",
///      "type": "array",
///      "items": {
///        "type": "string"
///      }
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemInterfaceDiff {
    ///Connectors added, sorted.
    #[serde(rename = "connectorsAdded")]
    pub connectors_added: ::std::vec::Vec<::std::string::String>,
    ///Connectors removed, sorted.
    #[serde(rename = "connectorsRemoved")]
    pub connectors_removed: ::std::vec::Vec<::std::string::String>,
    ///Connectors changed, sorted by name.
    #[serde(rename = "connectorsChanged")]
    pub connectors_changed: ::std::vec::Vec<SystemConnectorChange>,
}
///How a mated pair's keys relate.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "How a mated pair's keys relate.",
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
///What a length was taken from.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "What a length was taken from.",
///  "type": "string",
///  "enum": [
///    "wire",
///    "end",
///    "part",
///    "harness"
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
pub enum SystemLengthBasis {
    #[serde(rename = "wire")]
    Wire,
    #[serde(rename = "end")]
    End,
    #[serde(rename = "part")]
    Part,
    #[serde(rename = "harness")]
    Harness,
}
impl ::std::fmt::Display for SystemLengthBasis {
    fn fmt(&self, f: &mut ::std::fmt::Formatter<'_>) -> ::std::fmt::Result {
        match *self {
            Self::Wire => f.write_str("wire"),
            Self::End => f.write_str("end"),
            Self::Part => f.write_str("part"),
            Self::Harness => f.write_str("harness"),
        }
    }
}
impl ::std::str::FromStr for SystemLengthBasis {
    type Err = self::error::ConversionError;
    fn from_str(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        match value {
            "wire" => Ok(Self::Wire),
            "end" => Ok(Self::End),
            "part" => Ok(Self::Part),
            "harness" => Ok(Self::Harness),
            _ => Err("invalid value".into()),
        }
    }
}
impl ::std::convert::TryFrom<&str> for SystemLengthBasis {
    type Error = self::error::ConversionError;
    fn try_from(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<&::std::string::String> for SystemLengthBasis {
    type Error = self::error::ConversionError;
    fn try_from(
        value: &::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<::std::string::String> for SystemLengthBasis {
    type Error = self::error::ConversionError;
    fn try_from(
        value: ::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
///One length at the end of a wire.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "One length at the end of a wire.",
///  "type": "object",
///  "required": [
///    "basis",
///    "mm"
///  ],
///  "properties": {
///    "basis": {
///      "description": "What it was taken from; null when nothing gives it. `part` without `from` stands for several contacts.",
///      "oneOf": [
///        {
///          "$ref": "#/$defs/SystemLengthBasis"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "from": {
///      "description": "The MPN it is from, or several with commas between; absent unless the catalog's.",
///      "type": "string"
///    },
///    "given": {
///      "description": "What it would be without the length someone typed, mm; absent when nobody typed one, or nothing else gives one.",
///      "type": "number"
///    },
///    "missing": {
///      "description": "The MPN the catalog has no such length for; absent when none.",
///      "type": "string"
///    },
///    "mm": {
///      "description": "The length, mm; null while nobody has said, and it then counts as nothing.",
///      "oneOf": [
///        {
///          "type": "number"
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
pub struct SystemLengthTerm {
    ///The length, mm; null while nobody has said, and it then counts as nothing.
    pub mm: ::std::option::Option<f64>,
    ///What it was taken from; null when nothing gives it. `part` without `from` stands for several contacts.
    pub basis: ::std::option::Option<SystemLengthBasis>,
    ///The MPN it is from, or several with commas between; absent unless the catalog's.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub from: ::std::option::Option<::std::string::String>,
    ///What it would be without the length someone typed, mm; absent when nobody typed one, or nothing else gives one.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub given: ::std::option::Option<f64>,
    ///The MPN the catalog has no such length for; absent when none.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub missing: ::std::option::Option<::std::string::String>,
}
///One board net in a system net.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "One board net in a system net.",
///  "type": "object",
///  "required": [
///    "net",
///    "occ"
///  ],
///  "properties": {
///    "net": {
///      "description": "The board net.",
///      "type": "string"
///    },
///    "occ": {
///      "description": "The occurrence.",
///      "type": "string"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemLocalNet {
    ///The occurrence.
    pub occ: ::std::string::String,
    ///The board net.
    pub net: ::std::string::String,
}
///Where a connection's mapping came from.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Where a connection's mapping came from.",
///  "type": "string",
///  "enum": [
///    "geometry",
///    "pin-map",
///    "by-number",
///    "system",
///    "wires"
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
pub enum SystemMappingBasis {
    #[serde(rename = "geometry")]
    Geometry,
    #[serde(rename = "pin-map")]
    PinMap,
    #[serde(rename = "by-number")]
    ByNumber,
    #[serde(rename = "system")]
    System,
    #[serde(rename = "wires")]
    Wires,
}
impl ::std::fmt::Display for SystemMappingBasis {
    fn fmt(&self, f: &mut ::std::fmt::Formatter<'_>) -> ::std::fmt::Result {
        match *self {
            Self::Geometry => f.write_str("geometry"),
            Self::PinMap => f.write_str("pin-map"),
            Self::ByNumber => f.write_str("by-number"),
            Self::System => f.write_str("system"),
            Self::Wires => f.write_str("wires"),
        }
    }
}
impl ::std::str::FromStr for SystemMappingBasis {
    type Err = self::error::ConversionError;
    fn from_str(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        match value {
            "geometry" => Ok(Self::Geometry),
            "pin-map" => Ok(Self::PinMap),
            "by-number" => Ok(Self::ByNumber),
            "system" => Ok(Self::System),
            "wires" => Ok(Self::Wires),
            _ => Err("invalid value".into()),
        }
    }
}
impl ::std::convert::TryFrom<&str> for SystemMappingBasis {
    type Error = self::error::ConversionError;
    fn try_from(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<&::std::string::String> for SystemMappingBasis {
    type Error = self::error::ConversionError;
    fn try_from(
        value: &::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<::std::string::String> for SystemMappingBasis {
    type Error = self::error::ConversionError;
    fn try_from(
        value: ::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
///Why two connectors are suggested as a mate.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Why two connectors are suggested as a mate.",
///  "type": "string",
///  "enum": [
///    "catalog-pair",
///    "mating-part"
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
pub enum SystemMateBasis {
    #[serde(rename = "catalog-pair")]
    CatalogPair,
    #[serde(rename = "mating-part")]
    MatingPart,
}
impl ::std::fmt::Display for SystemMateBasis {
    fn fmt(&self, f: &mut ::std::fmt::Formatter<'_>) -> ::std::fmt::Result {
        match *self {
            Self::CatalogPair => f.write_str("catalog-pair"),
            Self::MatingPart => f.write_str("mating-part"),
        }
    }
}
impl ::std::str::FromStr for SystemMateBasis {
    type Err = self::error::ConversionError;
    fn from_str(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        match value {
            "catalog-pair" => Ok(Self::CatalogPair),
            "mating-part" => Ok(Self::MatingPart),
            _ => Err("invalid value".into()),
        }
    }
}
impl ::std::convert::TryFrom<&str> for SystemMateBasis {
    type Error = self::error::ConversionError;
    fn try_from(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<&::std::string::String> for SystemMateBasis {
    type Error = self::error::ConversionError;
    fn try_from(
        value: &::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<::std::string::String> for SystemMateBasis {
    type Error = self::error::ConversionError;
    fn try_from(
        value: ::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
///The side each end of a mate takes; absent for an ordinary connector, and when no side is free.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "The side each end of a mate takes; absent for an ordinary connector, and when no side is free.",
///  "type": "object",
///  "properties": {
///    "a": {
///      "description": "At the A end.",
///      "$ref": "#/$defs/SystemConnectorFace"
///    },
///    "b": {
///      "description": "At the B end.",
///      "$ref": "#/$defs/SystemConnectorFace"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemMateFaces {
    ///At the A end.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub a: ::std::option::Option<SystemConnectorFace>,
    ///At the B end.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub b: ::std::option::Option<SystemConnectorFace>,
}
impl ::std::default::Default for SystemMateFaces {
    fn default() -> Self {
        Self {
            a: Default::default(),
            b: Default::default(),
        }
    }
}
///A suggested mate between two free rigid connectors.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A suggested mate between two free rigid connectors.",
///  "type": "object",
///  "required": [
///    "a",
///    "ambiguous",
///    "b",
///    "basis",
///    "complete",
///    "group",
///    "key",
///    "nets"
///  ],
///  "properties": {
///    "a": {
///      "description": "The first end.",
///      "$ref": "#/$defs/SystemEnd"
///    },
///    "ambiguous": {
///      "description": "Whether a connector of it has another candidate; `accept-suggestions` with `all` takes only unambiguous ones.",
///      "type": "boolean"
///    },
///    "b": {
///      "description": "The second end.",
///      "$ref": "#/$defs/SystemEnd"
///    },
///    "basis": {
///      "description": "Why they are suggested.",
///      "$ref": "#/$defs/SystemMateBasis"
///    },
///    "complete": {
///      "description": "Whether the pair has a mated gap and key relation, so the mate will map.",
///      "type": "boolean"
///    },
///    "group": {
///      "description": "Its group of competing candidates, numbered from 1 in key order.",
///      "type": "integer",
///      "maximum": 2147483647.0,
///      "minimum": -2147483648.0
///    },
///    "key": {
///      "description": "`sug:<occA>/<connA>~<occB>/<connB>`, sides sorted.",
///      "type": "string"
///    },
///    "nets": {
///      "description": "How well the two boards' nets agree across the pins, to choose between rivals.",
///      "$ref": "#/$defs/SystemNetAgreement"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemMateSuggestion {
    ///`sug:<occA>/<connA>~<occB>/<connB>`, sides sorted.
    pub key: ::std::string::String,
    ///The first end.
    pub a: SystemEnd,
    ///The second end.
    pub b: SystemEnd,
    ///Why they are suggested.
    pub basis: SystemMateBasis,
    ///Its group of competing candidates, numbered from 1 in key order.
    pub group: i32,
    ///Whether a connector of it has another candidate; `accept-suggestions` with `all` takes only unambiguous ones.
    pub ambiguous: bool,
    ///Whether the pair has a mated gap and key relation, so the mate will map.
    pub complete: bool,
    ///How well the two boards' nets agree across the pins, to choose between rivals.
    pub nets: SystemNetAgreement,
}
///The CAD design a length came from.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "The CAD design a length came from.",
///  "type": "object",
///  "required": [
///    "design",
///    "tool"
///  ],
///  "properties": {
///    "design": {
///      "description": "The design's name.",
///      "type": "string"
///    },
///    "tool": {
///      "description": "The CAD tool, such as `solidcraft`.",
///      "type": "string"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemMeasured {
    ///The CAD tool, such as `solidcraft`.
    pub tool: ::std::string::String,
    ///The design's name.
    pub design: ::std::string::String,
}
///A connector's MPN changed.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A connector's MPN changed.",
///  "type": "object",
///  "required": [
///    "from",
///    "to"
///  ],
///  "properties": {
///    "from": {
///      "description": "Before; null when it had none.",
///      "oneOf": [
///        {
///          "type": "string"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "to": {
///      "description": "After; null when it has none.",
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
pub struct SystemMpnChange {
    ///Before; null when it had none.
    pub from: ::std::option::Option<::std::string::String>,
    ///After; null when it has none.
    pub to: ::std::option::Option<::std::string::String>,
}
///A system net.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A system net.",
///  "type": "object",
///  "required": [
///    "id",
///    "label",
///    "name",
///    "nets",
///    "pins"
///  ],
///  "properties": {
///    "id": {
///      "description": "`net:` and its smallest node.",
///      "type": "string"
///    },
///    "label": {
///      "description": "Its name, the names joined by ` / `, or its first node.",
///      "type": "string"
///    },
///    "name": {
///      "description": "The one short net name its board nets share; null when they differ or it has none.",
///      "oneOf": [
///        {
///          "type": "string"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "nets": {
///      "description": "Its board nets, in node order.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemLocalNet"
///      }
///    },
///    "pins": {
///      "description": "Its net-less pins as `occ/conn/pin`, in node order.",
///      "type": "array",
///      "items": {
///        "type": "string"
///      }
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemNet {
    ///`net:` and its smallest node.
    pub id: ::std::string::String,
    ///The one short net name its board nets share; null when they differ or it has none.
    pub name: ::std::option::Option<::std::string::String>,
    ///Its name, the names joined by ` / `, or its first node.
    pub label: ::std::string::String,
    ///Its board nets, in node order.
    pub nets: ::std::vec::Vec<SystemLocalNet>,
    ///Its net-less pins as `occ/conn/pin`, in node order.
    pub pins: ::std::vec::Vec<::std::string::String>,
}
///Pin pairs of a suggested mate whose nets agree: through the pair's pin map, else pin n to pin n.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Pin pairs of a suggested mate whose nets agree: through the pair's pin map, else pin n to pin n.",
///  "type": "object",
///  "required": [
///    "agree",
///    "compared"
///  ],
///  "properties": {
///    "agree": {
///      "description": "Pin pairs with a net on both sides and the same name without its sheet path.",
///      "type": "integer",
///      "maximum": 2147483647.0,
///      "minimum": 0.0
///    },
///    "compared": {
///      "description": "Pin pairs with a net on both sides.",
///      "type": "integer",
///      "maximum": 2147483647.0,
///      "minimum": 0.0
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemNetAgreement {
    ///Pin pairs with a net on both sides and the same name without its sheet path.
    pub agree: i64,
    ///Pin pairs with a net on both sides.
    pub compared: i64,
}
///Points the harness's own wires join.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Points the harness's own wires join.",
///  "type": "object",
///  "required": [
///    "points",
///    "wires"
///  ],
///  "properties": {
///    "points": {
///      "description": "Where a probe reaches it, in the order of the ends and their pins; empty when it is all inside the harness.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemTestPoint"
///      }
///    },
///    "wires": {
///      "description": "The ids of its wires, in document order.",
///      "type": "array",
///      "items": {
///        "type": "string"
///      }
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemNetCheck {
    ///Where a probe reaches it, in the order of the ends and their pins; empty when it is all inside the harness.
    pub points: ::std::vec::Vec<SystemTestPoint>,
    ///The ids of its wires, in document order.
    pub wires: ::std::vec::Vec<::std::string::String>,
}
///Net counts before and after.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Net counts before and after.",
///  "type": "object",
///  "required": [
///    "after",
///    "before"
///  ],
///  "properties": {
///    "after": {
///      "description": "After.",
///      "$ref": "#/$defs/Count"
///    },
///    "before": {
///      "description": "Before.",
///      "$ref": "#/$defs/Count"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemNetCounts {
    ///Before.
    pub before: Count,
    ///After.
    pub after: Count,
}
///A net that matches a search.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A net that matches a search.",
///  "type": "object",
///  "required": [
///    "board",
///    "boards",
///    "label",
///    "names",
///    "pins",
///    "start"
///  ],
///  "properties": {
///    "board": {
///      "description": "The names of the packages it is in, then the board it matched on, or the wire's harness. Order: outermost first.",
///      "type": "array",
///      "items": {
///        "type": "string"
///      }
///    },
///    "boards": {
///      "description": "How many boards it reaches, that one included.",
///      "type": "integer",
///      "maximum": 2147483647.0,
///      "minimum": 1.0
///    },
///    "label": {
///      "description": "The net or pin that matched, in words.",
///      "type": "string"
///    },
///    "names": {
///      "description": "The net's other names, in segment order.",
///      "type": "array",
///      "items": {
///        "type": "string"
///      }
///    },
///    "pins": {
///      "description": "How many connector pins are on it.",
///      "type": "integer",
///      "maximum": 2147483647.0,
///      "minimum": 0.0
///    },
///    "start": {
///      "description": "What matched.",
///      "$ref": "#/$defs/SystemTraceStart"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemNetHit {
    ///What matched.
    pub start: SystemTraceStart,
    ///The net or pin that matched, in words.
    pub label: ::std::string::String,
    ///The names of the packages it is in, then the board it matched on, or the wire's harness. Order: outermost first.
    pub board: ::std::vec::Vec<::std::string::String>,
    ///The net's other names, in segment order.
    pub names: ::std::vec::Vec<::std::string::String>,
    ///How many boards it reaches, that one included.
    pub boards: ::std::num::NonZeroU64,
    ///How many connector pins are on it.
    pub pins: i64,
}
///The nets that match a search.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "The nets that match a search.",
///  "type": "object",
///  "required": [
///    "kind",
///    "nets",
///    "status",
///    "total"
///  ],
///  "properties": {
///    "kind": {
///      "description": "The answer.",
///      "type": "string",
///      "const": "nets"
///    },
///    "nets": {
///      "description": "Order: best match first, then the ones on most boards.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemNetHit"
///      }
///    },
///    "status": {
///      "description": "`pending` while a board is still being prepared.",
///      "$ref": "#/$defs/SystemViewStatus"
///    },
///    "total": {
///      "description": "How many match in all.",
///      "type": "integer",
///      "maximum": 2147483647.0,
///      "minimum": 0.0
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemNetsResult {
    ///The answer.
    pub kind: ::std::string::String,
    ///`pending` while a board is still being prepared.
    pub status: SystemViewStatus,
    ///Order: best match first, then the ones on most boards.
    pub nets: ::std::vec::Vec<SystemNetHit>,
    ///How many match in all.
    pub total: i64,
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
///Lengths someone typed in place of the catalog's or the harness's. An absent field is unset.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Lengths someone typed in place of the catalog's or the harness's. An absent field is unset.",
///  "type": "object",
///  "properties": {
///    "entryMm": {
///      "description": "Its way through the backshell, mm.",
///      "type": "number"
///    },
///    "extraMm": {
///      "description": "To spare, mm, in place of the harness's.",
///      "type": "number"
///    },
///    "insertionMm": {
///      "description": "How far the wire goes into its contact, terminal or splice, mm.",
///      "type": "number"
///    },
///    "stripMm": {
///      "description": "Insulation taken off, mm; no part of the cut.",
///      "type": "number"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemOwnLengths {
    ///Insulation taken off, mm; no part of the cut.
    #[serde(
        rename = "stripMm",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub strip_mm: ::std::option::Option<f64>,
    ///How far the wire goes into its contact, terminal or splice, mm.
    #[serde(
        rename = "insertionMm",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub insertion_mm: ::std::option::Option<f64>,
    ///Its way through the backshell, mm.
    #[serde(
        rename = "entryMm",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub entry_mm: ::std::option::Option<f64>,
    ///To spare, mm, in place of the harness's.
    #[serde(
        rename = "extraMm",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub extra_mm: ::std::option::Option<f64>,
}
impl ::std::default::Default for SystemOwnLengths {
    fn default() -> Self {
        Self {
            entry_mm: Default::default(),
            extra_mm: Default::default(),
            insertion_mm: Default::default(),
            strip_mm: Default::default(),
        }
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
///The pair data a connection used.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "The pair data a connection used.",
///  "type": "object",
///  "required": [
///    "keyRelation",
///    "matedGapMm",
///    "matedGapTolMm",
///    "pinMap"
///  ],
///  "properties": {
///    "keyRelation": {
///      "description": "How the keys relate; null when unset.",
///      "oneOf": [
///        {
///          "$ref": "#/$defs/SystemKeyRelation"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "matedGapMm": {
///      "description": "The mated gap, mm; null when unset.",
///      "oneOf": [
///        {
///          "type": "number"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "matedGapTolMm": {
///      "description": "Its tolerance, mm; null when unset.",
///      "oneOf": [
///        {
///          "type": "number"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "pinMap": {
///      "description": "Pin map; the keys are A's pins, in the catalog's order. Null when there is none.",
///      "oneOf": [
///        {
///          "$ref": "#/$defs/RecordString"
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
pub struct SystemPairData {
    ///The mated gap, mm; null when unset.
    #[serde(rename = "matedGapMm")]
    pub mated_gap_mm: ::std::option::Option<f64>,
    ///Its tolerance, mm; null when unset.
    #[serde(rename = "matedGapTolMm")]
    pub mated_gap_tol_mm: ::std::option::Option<f64>,
    ///How the keys relate; null when unset.
    #[serde(rename = "keyRelation")]
    pub key_relation: ::std::option::Option<SystemKeyRelation>,
    ///Pin map; the keys are A's pins, in the catalog's order. Null when there is none.
    #[serde(rename = "pinMap")]
    pub pin_map: ::std::option::Option<RecordString>,
}
///A resistor, diode or fuse between two nets.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A resistor, diode or fuse between two nets.",
///  "type": "object",
///  "required": [
///    "id",
///    "nets"
///  ],
///  "properties": {
///    "id": {
///      "description": "The node's id.",
///      "type": "string"
///    },
///    "nets": {
///      "description": "Two nets, as their places in `nets`, in the order of its sides: `1` then `2`, or `a` then `k`. Null where no wire is.",
///      "type": "array",
///      "items": {
///        "oneOf": [
///          {
///            "$ref": "#/$defs/Count"
///          },
///          {
///            "type": "null"
///          }
///        ]
///      }
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemPartCheck {
    ///The node's id.
    pub id: ::std::string::String,
    ///Two nets, as their places in `nets`, in the order of its sides: `1` then `2`, or `a` then `k`. Null where no wire is.
    pub nets: ::std::vec::Vec<::std::option::Option<Count>>,
}
///A catalog part as a connector names it.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A catalog part as a connector names it.",
///  "type": "object",
///  "required": [
///    "componentId",
///    "manufacturer",
///    "mpn",
///    "name"
///  ],
///  "properties": {
///    "componentId": {
///      "description": "The catalog component; null for a part the catalog does not have.",
///      "oneOf": [
///        {
///          "type": "string"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "manufacturer": {
///      "description": "Its manufacturer; null when it has none.",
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
///      "description": "Its MPN.",
///      "type": "string"
///    },
///    "name": {
///      "description": "Its name; null when it has none.",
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
pub struct SystemPartRef {
    ///The catalog component; null for a part the catalog does not have.
    #[serde(rename = "componentId")]
    pub component_id: ::std::option::Option<::std::string::String>,
    ///Its MPN.
    pub mpn: ::std::string::String,
    ///Its name; null when it has none.
    pub name: ::std::option::Option<::std::string::String>,
    ///Its manufacturer; null when it has none.
    pub manufacturer: ::std::option::Option<::std::string::String>,
}
///Parts that finish a harness on a connector together, by MPN.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Parts that finish a harness on a connector together, by MPN.",
///  "type": "object",
///  "required": [
///    "name"
///  ],
///  "properties": {
///    "backshell": {
///      "description": "The backshell; absent without one.",
///      "type": "string"
///    },
///    "contacts": {
///      "description": "Contacts to choose from by wire size, in the author's order; absent when none.",
///      "type": "array",
///      "items": {
///        "type": "string"
///      }
///    },
///    "default": {
///      "description": "Whether it is the connector's usual one; absent when not.",
///      "type": "boolean"
///    },
///    "housing": {
///      "description": "The housing; absent without one.",
///      "type": "string"
///    },
///    "name": {
///      "description": "What it is called in the catalog.",
///      "type": "string"
///    },
///    "plug": {
///      "description": "What closes an empty cavity; absent without one.",
///      "type": "string"
///    },
///    "seals": {
///      "description": "Seals to choose from by wire diameter, in the author's order; absent when none.",
///      "type": "array",
///      "items": {
///        "type": "string"
///      }
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemPartSet {
    ///What it is called in the catalog.
    pub name: ::std::string::String,
    ///Whether it is the connector's usual one; absent when not.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub default: ::std::option::Option<bool>,
    ///The housing; absent without one.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub housing: ::std::option::Option<::std::string::String>,
    ///Contacts to choose from by wire size, in the author's order; absent when none.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub contacts: ::std::option::Option<::std::vec::Vec<::std::string::String>>,
    ///Seals to choose from by wire diameter, in the author's order; absent when none.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub seals: ::std::option::Option<::std::vec::Vec<::std::string::String>>,
    ///What closes an empty cavity; absent without one.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub plug: ::std::option::Option<::std::string::String>,
    ///The backshell; absent without one.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub backshell: ::std::option::Option<::std::string::String>,
}
///Where harnesses plug into each other.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Where harnesses plug into each other.",
///  "type": "object",
///  "required": [
///    "harnesses",
///    "id",
///    "kind",
///    "mounting",
///    "name",
///    "part",
///    "pinCount",
///    "pins"
///  ],
///  "properties": {
///    "harnesses": {
///      "description": "The ids of the harnesses on each half, in order: half `a`'s, then half `b`'s, each in document order.",
///      "type": "array",
///      "items": {
///        "type": "array",
///        "items": {
///          "type": "string"
///        }
///      }
///    },
///    "id": {
///      "description": "Its id.",
///      "type": "string"
///    },
///    "kind": {
///      "description": "How it is made.",
///      "$ref": "#/$defs/SystemPatchKind"
///    },
///    "mounting": {
///      "description": "How it is held.",
///      "$ref": "#/$defs/SystemPatchMounting"
///    },
///    "name": {
///      "description": "Its name.",
///      "type": "string"
///    },
///    "part": {
///      "description": "The feed-through's MPN; null when not chosen, or for a plug and socket.",
///      "oneOf": [
///        {
///          "type": "string"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "pinCount": {
///      "description": "How many pins each half has.",
///      "type": "integer",
///      "maximum": 2147483647.0,
///      "minimum": 1.0
///    },
///    "pins": {
///      "description": "Its pins, in order from 1.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemPatchPin"
///      }
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemPatch {
    ///Its id.
    pub id: ::std::string::String,
    ///Its name.
    pub name: ::std::string::String,
    ///How it is made.
    pub kind: SystemPatchKind,
    ///How it is held.
    pub mounting: SystemPatchMounting,
    ///How many pins each half has.
    #[serde(rename = "pinCount")]
    pub pin_count: ::std::num::NonZeroU64,
    ///The feed-through's MPN; null when not chosen, or for a plug and socket.
    pub part: ::std::option::Option<::std::string::String>,
    ///The ids of the harnesses on each half, in order: half `a`'s, then half `b`'s, each in document order.
    pub harnesses: ::std::vec::Vec<::std::vec::Vec<::std::string::String>>,
    ///Its pins, in order from 1.
    pub pins: ::std::vec::Vec<SystemPatchPin>,
}
///A half of a patch connector.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A half of a patch connector.",
///  "type": "string",
///  "enum": [
///    "a",
///    "b"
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
pub enum SystemPatchHalf {
    #[serde(rename = "a")]
    A,
    #[serde(rename = "b")]
    B,
}
impl ::std::fmt::Display for SystemPatchHalf {
    fn fmt(&self, f: &mut ::std::fmt::Formatter<'_>) -> ::std::fmt::Result {
        match *self {
            Self::A => f.write_str("a"),
            Self::B => f.write_str("b"),
        }
    }
}
impl ::std::str::FromStr for SystemPatchHalf {
    type Err = self::error::ConversionError;
    fn from_str(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        match value {
            "a" => Ok(Self::A),
            "b" => Ok(Self::B),
            _ => Err("invalid value".into()),
        }
    }
}
impl ::std::convert::TryFrom<&str> for SystemPatchHalf {
    type Error = self::error::ConversionError;
    fn try_from(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<&::std::string::String> for SystemPatchHalf {
    type Error = self::error::ConversionError;
    fn try_from(
        value: &::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<::std::string::String> for SystemPatchHalf {
    type Error = self::error::ConversionError;
    fn try_from(
        value: ::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
///How a patch connector is made.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "How a patch connector is made.",
///  "type": "string",
///  "enum": [
///    "plug-socket",
///    "feed-through"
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
pub enum SystemPatchKind {
    #[serde(rename = "plug-socket")]
    PlugSocket,
    #[serde(rename = "feed-through")]
    FeedThrough,
}
impl ::std::fmt::Display for SystemPatchKind {
    fn fmt(&self, f: &mut ::std::fmt::Formatter<'_>) -> ::std::fmt::Result {
        match *self {
            Self::PlugSocket => f.write_str("plug-socket"),
            Self::FeedThrough => f.write_str("feed-through"),
        }
    }
}
impl ::std::str::FromStr for SystemPatchKind {
    type Err = self::error::ConversionError;
    fn from_str(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        match value {
            "plug-socket" => Ok(Self::PlugSocket),
            "feed-through" => Ok(Self::FeedThrough),
            _ => Err("invalid value".into()),
        }
    }
}
impl ::std::convert::TryFrom<&str> for SystemPatchKind {
    type Error = self::error::ConversionError;
    fn try_from(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<&::std::string::String> for SystemPatchKind {
    type Error = self::error::ConversionError;
    fn try_from(
        value: &::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<::std::string::String> for SystemPatchKind {
    type Error = self::error::ConversionError;
    fn try_from(
        value: ::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
///A link's pin on a patch connector's pin.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A link's pin on a patch connector's pin.",
///  "type": "object",
///  "required": [
///    "link",
///    "pin"
///  ],
///  "properties": {
///    "link": {
///      "description": "The link's id.",
///      "type": "string"
///    },
///    "pin": {
///      "description": "The pin's number on the link's `a` connector.",
///      "type": "string"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemPatchLinkPin {
    ///The link's id.
    pub link: ::std::string::String,
    ///The pin's number on the link's `a` connector.
    pub pin: ::std::string::String,
}
///How a patch connector is held.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "How a patch connector is held.",
///  "type": "string",
///  "enum": [
///    "loose",
///    "panel"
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
pub enum SystemPatchMounting {
    #[serde(rename = "loose")]
    Loose,
    #[serde(rename = "panel")]
    Panel,
}
impl ::std::fmt::Display for SystemPatchMounting {
    fn fmt(&self, f: &mut ::std::fmt::Formatter<'_>) -> ::std::fmt::Result {
        match *self {
            Self::Loose => f.write_str("loose"),
            Self::Panel => f.write_str("panel"),
        }
    }
}
impl ::std::str::FromStr for SystemPatchMounting {
    type Err = self::error::ConversionError;
    fn from_str(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        match value {
            "loose" => Ok(Self::Loose),
            "panel" => Ok(Self::Panel),
            _ => Err("invalid value".into()),
        }
    }
}
impl ::std::convert::TryFrom<&str> for SystemPatchMounting {
    type Error = self::error::ConversionError;
    fn try_from(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<&::std::string::String> for SystemPatchMounting {
    type Error = self::error::ConversionError;
    fn try_from(
        value: &::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<::std::string::String> for SystemPatchMounting {
    type Error = self::error::ConversionError;
    fn try_from(
        value: ::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
///A pin of a patch connector, the same on both halves.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A pin of a patch connector, the same on both halves.",
///  "type": "object",
///  "required": [
///    "a",
///    "b",
///    "net",
///    "number",
///    "on"
///  ],
///  "properties": {
///    "a": {
///      "description": "The wires on it at half `a`, as `h1/w3`, in document order.",
///      "type": "array",
///      "items": {
///        "type": "string"
///      }
///    },
///    "b": {
///      "description": "The wires on it at half `b`, in document order.",
///      "type": "array",
///      "items": {
///        "type": "string"
///      }
///    },
///    "net": {
///      "description": "What it carries, by name; null when nothing named is on it.",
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
///      "description": "Its number.",
///      "type": "string"
///    },
///    "on": {
///      "description": "The link pins it carries, in the author's order.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemPatchLinkPin"
///      }
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemPatchPin {
    ///Its number.
    pub number: ::std::string::String,
    ///The link pins it carries, in the author's order.
    pub on: ::std::vec::Vec<SystemPatchLinkPin>,
    ///What it carries, by name; null when nothing named is on it.
    pub net: ::std::option::Option<::std::string::String>,
    ///The wires on it at half `a`, as `h1/w3`, in document order.
    pub a: ::std::vec::Vec<::std::string::String>,
    ///The wires on it at half `b`, in document order.
    pub b: ::std::vec::Vec<::std::string::String>,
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
///    "group": {
///      "description": "Pins with the same group share a net: on an export in the exported system, on a device inside it. Absent elsewhere.",
///      "type": "integer",
///      "maximum": 2147483647.0,
///      "minimum": 0.0
///    },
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
    ///Pins with the same group share a net: on an export in the exported system, on a device inside it. Absent elsewhere.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub group: ::std::option::Option<i64>,
}
///A pin whose name or net changed.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A pin whose name or net changed.",
///  "type": "object",
///  "required": [
///    "from",
///    "pin",
///    "to"
///  ],
///  "properties": {
///    "from": {
///      "description": "Before; null when it had none.",
///      "oneOf": [
///        {
///          "type": "string"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "pin": {
///      "description": "The pin.",
///      "type": "string"
///    },
///    "to": {
///      "description": "After; null when it has none.",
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
pub struct SystemPinChange {
    ///The pin.
    pub pin: ::std::string::String,
    ///Before; null when it had none.
    pub from: ::std::option::Option<::std::string::String>,
    ///After; null when it has none.
    pub to: ::std::option::Option<::std::string::String>,
}
///A pin whose net the schematic and the board do not agree on.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A pin whose net the schematic and the board do not agree on.",
///  "type": "object",
///  "required": [
///    "number",
///    "pcb",
///    "schematic"
///  ],
///  "properties": {
///    "number": {
///      "description": "The pin's number.",
///      "type": "string"
///    },
///    "pcb": {
///      "description": "The nets its pads are on, in the board's order; empty when they are on none.",
///      "type": "array",
///      "items": {
///        "type": "string"
///      }
///    },
///    "schematic": {
///      "description": "Its net in the schematic; null when unconnected there.",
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
pub struct SystemPinNets {
    ///The pin's number.
    pub number: ::std::string::String,
    ///Its net in the schematic; null when unconnected there.
    pub schematic: ::std::option::Option<::std::string::String>,
    ///The nets its pads are on, in the board's order; empty when they are on none.
    pub pcb: ::std::vec::Vec<::std::string::String>,
}
///One mapped pin pair.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "One mapped pin pair.",
///  "type": "object",
///  "required": [
///    "a",
///    "b",
///    "net"
///  ],
///  "properties": {
///    "a": {
///      "description": "A's pin.",
///      "$ref": "#/$defs/SystemPin"
///    },
///    "b": {
///      "description": "B's pin.",
///      "$ref": "#/$defs/SystemPin"
///    },
///    "net": {
///      "description": "The system net id it joins.",
///      "type": "string"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemPinRow {
    ///A's pin.
    pub a: SystemPin,
    ///B's pin.
    pub b: SystemPin,
    ///The system net id it joins.
    pub net: ::std::string::String,
}
///The wires a pre-wired connector or a ready-made cable is bought with.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "The wires a pre-wired connector or a ready-made cable is bought with.",
///  "type": "object",
///  "required": [
///    "wires"
///  ],
///  "properties": {
///    "lengthMm": {
///      "description": "How long they are, mm; absent when the catalog has no length.",
///      "type": "number"
///    },
///    "wires": {
///      "description": "The wires, in the catalog's order.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemPinoutWire"
///      }
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemPinout {
    ///How long they are, mm; absent when the catalog has no length.
    #[serde(
        rename = "lengthMm",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub length_mm: ::std::option::Option<f64>,
    ///The wires, in the catalog's order.
    pub wires: ::std::vec::Vec<SystemPinoutWire>,
}
///A wire of a part that is bought with wires.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A wire of a part that is bought with wires.",
///  "type": "object",
///  "required": [
///    "pin"
///  ],
///  "properties": {
///    "awg": {
///      "description": "Its gauge, AWG; absent when sized in mm², or unknown.",
///      "type": "integer",
///      "maximum": 2147483647.0,
///      "minimum": -2147483648.0
///    },
///    "color": {
///      "description": "Its color; absent when the catalog has none.",
///      "type": "string"
///    },
///    "mm2": {
///      "description": "Its conductor's area, mm²; absent when sized in AWG, or unknown.",
///      "type": "number"
///    },
///    "pin": {
///      "description": "The pin it is on.",
///      "type": "string"
///    },
///    "stripe": {
///      "description": "Its stripe's color; absent without one.",
///      "type": "string"
///    },
///    "to": {
///      "description": "The pin of a ready-made cable's other connector; absent for a pre-wired connector.",
///      "type": "string"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemPinoutWire {
    ///The pin it is on.
    pub pin: ::std::string::String,
    ///The pin of a ready-made cable's other connector; absent for a pre-wired connector.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub to: ::std::option::Option<::std::string::String>,
    ///Its color; absent when the catalog has none.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub color: ::std::option::Option<::std::string::String>,
    ///Its stripe's color; absent without one.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub stripe: ::std::option::Option<::std::string::String>,
    ///Its gauge, AWG; absent when sized in mm², or unknown.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub awg: ::std::option::Option<i32>,
    ///Its conductor's area, mm²; absent when sized in AWG, or unknown.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub mm2: ::std::option::Option<f64>,
}
///Where an occurrence or body sits in the system's frame: right-handed, Z out of a board's top, a board's zero halfway through it.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Where an occurrence or body sits in the system's frame: right-handed, Z out of a board's top, a board's zero halfway through it.",
///  "type": "object",
///  "required": [
///    "boundsMm",
///    "id",
///    "measured",
///    "rotation",
///    "source",
///    "translationMm",
///    "via"
///  ],
///  "properties": {
///    "boundsMm": {
///      "description": "The box round it in its own frame; null when its size is not known.",
///      "oneOf": [
///        {
///          "$ref": "#/$defs/SystemBounds"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "id": {
///      "description": "The occurrence, body or patch connector.",
///      "type": "string"
///    },
///    "measured": {
///      "description": "The CAD design it was read from; null when it was not.",
///      "oneOf": [
///        {
///          "$ref": "#/$defs/SystemMeasured"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "rotation": {
///      "description": "Its unit quaternion. Order: x, y, z, w.",
///      "type": "array",
///      "items": {
///        "type": "number"
///      },
///      "maxItems": 4,
///      "minItems": 4
///    },
///    "source": {
///      "description": "What decided it.",
///      "$ref": "#/$defs/SystemPlaceSource"
///    },
///    "translationMm": {
///      "description": "Its origin, mm. Order: x, y, z.",
///      "type": "array",
///      "items": {
///        "type": "number"
///      },
///      "maxItems": 3,
///      "minItems": 3
///    },
///    "via": {
///      "description": "The mate that lined it up; null when none did.",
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
pub struct SystemPlace {
    ///The occurrence, body or patch connector.
    pub id: ::std::string::String,
    ///What decided it.
    pub source: SystemPlaceSource,
    ///The mate that lined it up; null when none did.
    pub via: ::std::option::Option<::std::string::String>,
    ///Its origin, mm. Order: x, y, z.
    #[serde(rename = "translationMm")]
    pub translation_mm: [f64; 3usize],
    ///Its unit quaternion. Order: x, y, z, w.
    pub rotation: [f64; 4usize],
    ///The CAD design it was read from; null when it was not.
    pub measured: ::std::option::Option<SystemMeasured>,
    ///The box round it in its own frame; null when its size is not known.
    #[serde(rename = "boundsMm")]
    pub bounds_mm: ::std::option::Option<SystemBounds>,
}
///What decided where something sits.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "What decided where something sits.",
///  "type": "string",
///  "enum": [
///    "set",
///    "mate",
///    "unplaced"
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
pub enum SystemPlaceSource {
    #[serde(rename = "set")]
    Set,
    #[serde(rename = "mate")]
    Mate,
    #[serde(rename = "unplaced")]
    Unplaced,
}
impl ::std::fmt::Display for SystemPlaceSource {
    fn fmt(&self, f: &mut ::std::fmt::Formatter<'_>) -> ::std::fmt::Result {
        match *self {
            Self::Set => f.write_str("set"),
            Self::Mate => f.write_str("mate"),
            Self::Unplaced => f.write_str("unplaced"),
        }
    }
}
impl ::std::str::FromStr for SystemPlaceSource {
    type Err = self::error::ConversionError;
    fn from_str(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        match value {
            "set" => Ok(Self::Set),
            "mate" => Ok(Self::Mate),
            "unplaced" => Ok(Self::Unplaced),
            _ => Err("invalid value".into()),
        }
    }
}
impl ::std::convert::TryFrom<&str> for SystemPlaceSource {
    type Error = self::error::ConversionError;
    fn try_from(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<&::std::string::String> for SystemPlaceSource {
    type Error = self::error::ConversionError;
    fn try_from(
        value: &::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<::std::string::String> for SystemPlaceSource {
    type Error = self::error::ConversionError;
    fn try_from(
        value: ::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
///A pin pair a link could join, for the author to accept.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A pin pair a link could join, for the author to accept.",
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
pub struct SystemProposedPair {
    ///A's pin.
    pub a: SystemPin,
    ///B's pin.
    pub b: SystemPin,
}
///A wire the author could add.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A wire the author could add.",
///  "type": "object",
///  "required": [
///    "a",
///    "b",
///    "basis",
///    "link",
///    "signal"
///  ],
///  "properties": {
///    "a": {
///      "description": "Where it would start.",
///      "$ref": "#/$defs/SystemWireEnd"
///    },
///    "b": {
///      "description": "Where it would finish.",
///      "$ref": "#/$defs/SystemWireEnd"
///    },
///    "basis": {
///      "description": "Why.",
///      "$ref": "#/$defs/SystemWireBasis"
///    },
///    "link": {
///      "description": "The link that asks for it.",
///      "type": "string"
///    },
///    "signal": {
///      "description": "The net it would carry, by name; null when it has none.",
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
pub struct SystemProposedWire {
    ///Where it would start.
    pub a: SystemWireEnd,
    ///Where it would finish.
    pub b: SystemWireEnd,
    ///The link that asks for it.
    pub link: ::std::string::String,
    ///Why.
    pub basis: SystemWireBasis,
    ///The net it would carry, by name; null when it has none.
    pub signal: ::std::option::Option<::std::string::String>,
}
///An op could not be applied, so nothing was.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "An op could not be applied, so nothing was.",
///  "type": "object",
///  "required": [
///    "detail",
///    "index",
///    "op",
///    "reason"
///  ],
///  "properties": {
///    "detail": {
///      "description": "What is wrong.",
///      "type": "string"
///    },
///    "index": {
///      "description": "The op's index in the batch; −1 for an empty batch.",
///      "type": "integer",
///      "maximum": 2147483647.0,
///      "minimum": -1.0
///    },
///    "op": {
///      "description": "The op's name, or `batch`.",
///      "type": "string"
///    },
///    "reason": {
///      "description": "The reason code.",
///      "type": "string"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemRefusal {
    ///The op's index in the batch; −1 for an empty batch.
    pub index: i64,
    ///The op's name, or `batch`.
    pub op: ::std::string::String,
    ///The reason code.
    pub reason: ::std::string::String,
    ///What is wrong.
    pub detail: ::std::string::String,
}
///An op batch was refused.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "An op batch was refused.",
///  "type": "object",
///  "required": [
///    "kind",
///    "refusal"
///  ],
///  "properties": {
///    "kind": {
///      "description": "The answer.",
///      "type": "string",
///      "const": "refused"
///    },
///    "refusal": {
///      "description": "The first refused op.",
///      "$ref": "#/$defs/SystemRefusal"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemRefusedResult {
    ///The answer.
    pub kind: ::std::string::String,
    ///The first refused op.
    pub refusal: SystemRefusal,
}
///One engine answer.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "One engine answer.",
///  "oneOf": [
///    {
///      "description": "Applied.",
///      "$ref": "#/$defs/SystemAppliedResult"
///    },
///    {
///      "description": "Refused.",
///      "$ref": "#/$defs/SystemRefusedResult"
///    },
///    {
///      "description": "A view.",
///      "$ref": "#/$defs/SystemViewResult"
///    },
///    {
///      "description": "A review.",
///      "$ref": "#/$defs/SystemChangesResult"
///    },
///    {
///      "description": "A revision.",
///      "$ref": "#/$defs/SystemRevisionResult"
///    },
///    {
///      "description": "A trace.",
///      "$ref": "#/$defs/SystemTraceResult"
///    },
///    {
///      "description": "Nets found.",
///      "$ref": "#/$defs/SystemNetsResult"
///    },
///    {
///      "description": "Bundles against CAD.",
///      "$ref": "#/$defs/SystemCadResult"
///    },
///    {
///      "description": "The assembly's review.",
///      "$ref": "#/$defs/SystemAssemblyResult"
///    }
///  ]
///}
/// ```
/// </details>
#[derive(::serde::Serialize, Clone, Debug)]
#[serde(untagged)]
pub enum SystemResult {
    AppliedResult(SystemAppliedResult),
    RefusedResult(SystemRefusedResult),
    ViewResult(SystemViewResult),
    ChangesResult(SystemChangesResult),
    RevisionResult(SystemRevisionResult),
    TraceResult(SystemTraceResult),
    NetsResult(SystemNetsResult),
    CadResult(SystemCadResult),
    AssemblyResult(SystemAssemblyResult),
}
impl ::std::convert::From<SystemAppliedResult> for SystemResult {
    fn from(value: SystemAppliedResult) -> Self {
        Self::AppliedResult(value)
    }
}
impl ::std::convert::From<SystemRefusedResult> for SystemResult {
    fn from(value: SystemRefusedResult) -> Self {
        Self::RefusedResult(value)
    }
}
impl ::std::convert::From<SystemViewResult> for SystemResult {
    fn from(value: SystemViewResult) -> Self {
        Self::ViewResult(value)
    }
}
impl ::std::convert::From<SystemChangesResult> for SystemResult {
    fn from(value: SystemChangesResult) -> Self {
        Self::ChangesResult(value)
    }
}
impl ::std::convert::From<SystemRevisionResult> for SystemResult {
    fn from(value: SystemRevisionResult) -> Self {
        Self::RevisionResult(value)
    }
}
impl ::std::convert::From<SystemTraceResult> for SystemResult {
    fn from(value: SystemTraceResult) -> Self {
        Self::TraceResult(value)
    }
}
impl ::std::convert::From<SystemNetsResult> for SystemResult {
    fn from(value: SystemNetsResult) -> Self {
        Self::NetsResult(value)
    }
}
impl ::std::convert::From<SystemCadResult> for SystemResult {
    fn from(value: SystemCadResult) -> Self {
        Self::CadResult(value)
    }
}
impl ::std::convert::From<SystemAssemblyResult> for SystemResult {
    fn from(value: SystemAssemblyResult) -> Self {
        Self::AssemblyResult(value)
    }
}
///Why a revision cannot be made.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Why a revision cannot be made.",
///  "type": "object",
///  "required": [
///    "detail",
///    "reason"
///  ],
///  "properties": {
///    "detail": {
///      "description": "What, in words.",
///      "type": "string"
///    },
///    "reason": {
///      "description": "Why.",
///      "$ref": "#/$defs/SystemRevisionBlockerReason"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemRevisionBlocker {
    ///Why.
    pub reason: SystemRevisionBlockerReason,
    ///What, in words.
    pub detail: ::std::string::String,
}
///What stops a revision.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "What stops a revision.",
///  "type": "string",
///  "enum": [
///    "pending",
///    "errors",
///    "cycle"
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
pub enum SystemRevisionBlockerReason {
    #[serde(rename = "pending")]
    Pending,
    #[serde(rename = "errors")]
    Errors,
    #[serde(rename = "cycle")]
    Cycle,
}
impl ::std::fmt::Display for SystemRevisionBlockerReason {
    fn fmt(&self, f: &mut ::std::fmt::Formatter<'_>) -> ::std::fmt::Result {
        match *self {
            Self::Pending => f.write_str("pending"),
            Self::Errors => f.write_str("errors"),
            Self::Cycle => f.write_str("cycle"),
        }
    }
}
impl ::std::str::FromStr for SystemRevisionBlockerReason {
    type Err = self::error::ConversionError;
    fn from_str(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        match value {
            "pending" => Ok(Self::Pending),
            "errors" => Ok(Self::Errors),
            "cycle" => Ok(Self::Cycle),
            _ => Err("invalid value".into()),
        }
    }
}
impl ::std::convert::TryFrom<&str> for SystemRevisionBlockerReason {
    type Error = self::error::ConversionError;
    fn try_from(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<&::std::string::String> for SystemRevisionBlockerReason {
    type Error = self::error::ConversionError;
    fn try_from(
        value: &::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<::std::string::String> for SystemRevisionBlockerReason {
    type Error = self::error::ConversionError;
    fn try_from(
        value: ::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
///A revision as the system would make it now.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A revision as the system would make it now.",
///  "type": "object",
///  "required": [
///    "blockers",
///    "contains",
///    "kind",
///    "view"
///  ],
///  "properties": {
///    "blockers": {
///      "description": "Empty when the revision can be made; pending, errors, cycle, in that order.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemRevisionBlocker"
///      }
///    },
///    "contains": {
///      "description": "Every system its packages contain, at any depth, sorted.",
///      "type": "array",
///      "items": {
///        "type": "string"
///      }
///    },
///    "kind": {
///      "description": "The answer.",
///      "type": "string",
///      "const": "revision"
///    },
///    "view": {
///      "description": "The whole view the revision freezes.",
///      "$ref": "#/$defs/SystemView"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemRevisionResult {
    ///The answer.
    pub kind: ::std::string::String,
    ///The whole view the revision freezes.
    pub view: SystemView,
    ///Every system its packages contain, at any depth, sorted.
    pub contains: ::std::vec::Vec<::std::string::String>,
    ///Empty when the revision can be made; pending, errors, cycle, in that order.
    pub blockers: ::std::vec::Vec<SystemRevisionBlocker>,
}
///What says where a bundle runs.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "What says where a bundle runs.",
///  "type": "string",
///  "enum": [
///    "cad",
///    "shaped",
///    "estimated"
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
pub enum SystemRunSource {
    #[serde(rename = "cad")]
    Cad,
    #[serde(rename = "shaped")]
    Shaped,
    #[serde(rename = "estimated")]
    Estimated,
}
impl ::std::fmt::Display for SystemRunSource {
    fn fmt(&self, f: &mut ::std::fmt::Formatter<'_>) -> ::std::fmt::Result {
        match *self {
            Self::Cad => f.write_str("cad"),
            Self::Shaped => f.write_str("shaped"),
            Self::Estimated => f.write_str("estimated"),
        }
    }
}
impl ::std::str::FromStr for SystemRunSource {
    type Err = self::error::ConversionError;
    fn from_str(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        match value {
            "cad" => Ok(Self::Cad),
            "shaped" => Ok(Self::Shaped),
            "estimated" => Ok(Self::Estimated),
            _ => Err("invalid value".into()),
        }
    }
}
impl ::std::convert::TryFrom<&str> for SystemRunSource {
    type Error = self::error::ConversionError;
    fn try_from(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<&::std::string::String> for SystemRunSource {
    type Error = self::error::ConversionError;
    fn try_from(
        value: &::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<::std::string::String> for SystemRunSource {
    type Error = self::error::ConversionError;
    fn try_from(
        value: ::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
///A feed-through on a connector that wears in its place.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A feed-through on a connector that wears in its place.",
///  "type": "object",
///  "properties": {
///    "part": {
///      "description": "Its MPN; absent when not chosen.",
///      "type": "string"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemSaver {
    ///Its MPN; absent when not chosen.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub part: ::std::option::Option<::std::string::String>,
}
impl ::std::default::Default for SystemSaver {
    fn default() -> Self {
        Self {
            part: Default::default(),
        }
    }
}
///Where a connector is, and the way its mating part comes off it.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Where a connector is, and the way its mating part comes off it.",
///  "type": "object",
///  "required": [
///    "normal",
///    "pointMm",
///    "source"
///  ],
///  "properties": {
///    "housing": {
///      "description": "The mating part on it, for the end of a harness.",
///      "$ref": "#/$defs/SystemHousing"
///    },
///    "normal": {
///      "description": "The unit direction out of its mating face. Order: x, y, z.",
///      "type": "array",
///      "items": {
///        "type": "number"
///      },
///      "maxItems": 3,
///      "minItems": 3
///    },
///    "pins": {
///      "description": "Where each contact comes to the mating face, mm; absent when not known. Keys: pin numbers. Order: x, y, z.",
///      "$ref": "#/$defs/RecordArrayFloat64"
///    },
///    "pointMm": {
///      "description": "The middle of its mating face, mm, in the frame of the system. Order: x, y, z.",
///      "type": "array",
///      "items": {
///        "type": "number"
///      },
///      "maxItems": 3,
///      "minItems": 3
///    },
///    "source": {
///      "description": "What says so.",
///      "$ref": "#/$defs/SystemSeatSource"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemSeat {
    ///The middle of its mating face, mm, in the frame of the system. Order: x, y, z.
    #[serde(rename = "pointMm")]
    pub point_mm: [f64; 3usize],
    ///The unit direction out of its mating face. Order: x, y, z.
    pub normal: [f64; 3usize],
    ///What says so.
    pub source: SystemSeatSource,
    ///Where each contact comes to the mating face, mm; absent when not known. Keys: pin numbers. Order: x, y, z.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub pins: ::std::option::Option<RecordArrayFloat64>,
    ///The mating part on it, for the end of a harness.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub housing: ::std::option::Option<SystemHousing>,
}
///What says where a connector is.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "What says where a connector is.",
///  "type": "string",
///  "enum": [
///    "catalog",
///    "marked",
///    "body",
///    "pads"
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
pub enum SystemSeatSource {
    #[serde(rename = "catalog")]
    Catalog,
    #[serde(rename = "marked")]
    Marked,
    #[serde(rename = "body")]
    Body,
    #[serde(rename = "pads")]
    Pads,
}
impl ::std::fmt::Display for SystemSeatSource {
    fn fmt(&self, f: &mut ::std::fmt::Formatter<'_>) -> ::std::fmt::Result {
        match *self {
            Self::Catalog => f.write_str("catalog"),
            Self::Marked => f.write_str("marked"),
            Self::Body => f.write_str("body"),
            Self::Pads => f.write_str("pads"),
        }
    }
}
impl ::std::str::FromStr for SystemSeatSource {
    type Err = self::error::ConversionError;
    fn from_str(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        match value {
            "catalog" => Ok(Self::Catalog),
            "marked" => Ok(Self::Marked),
            "body" => Ok(Self::Body),
            "pads" => Ok(Self::Pads),
            _ => Err("invalid value".into()),
        }
    }
}
impl ::std::convert::TryFrom<&str> for SystemSeatSource {
    type Error = self::error::ConversionError;
    fn try_from(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<&::std::string::String> for SystemSeatSource {
    type Error = self::error::ConversionError;
    fn try_from(
        value: &::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<::std::string::String> for SystemSeatSource {
    type Error = self::error::ConversionError;
    fn try_from(
        value: ::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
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
a device `componentId` and `revisionId`; a package `systemId` and `revision`.
A change names only the field it moves.*/
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A pinned or offered source. A board has `projectId`, `commit` and `follow`;\na device `componentId` and `revisionId`; a package `systemId` and `revision`.\nA change names only the field it moves.",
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
///    "revision": {
///      "description": "The package's revision number.",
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
    ///The package's revision number.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub revision: ::std::option::Option<::std::num::NonZeroU64>,
}
impl ::std::default::Default for SystemSource {
    fn default() -> Self {
        Self {
            commit: Default::default(),
            component_id: Default::default(),
            follow: Default::default(),
            project_id: Default::default(),
            revision: Default::default(),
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
///A connection whose status changed.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A connection whose status changed.",
///  "type": "object",
///  "required": [
///    "after",
///    "before",
///    "id"
///  ],
///  "properties": {
///    "after": {
///      "description": "Its status after; null when it no longer exists.",
///      "oneOf": [
///        {
///          "$ref": "#/$defs/SystemConnectionStatus"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "before": {
///      "description": "Its status before; null when it did not exist.",
///      "oneOf": [
///        {
///          "$ref": "#/$defs/SystemConnectionStatus"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "id": {
///      "description": "The connection.",
///      "type": "string"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemStatusChange {
    ///The connection.
    pub id: ::std::string::String,
    ///Its status before; null when it did not exist.
    pub before: ::std::option::Option<SystemConnectionStatus>,
    ///Its status after; null when it no longer exists.
    pub after: ::std::option::Option<SystemConnectionStatus>,
}
///A link between two stops: patch connectors, or its own ends.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A link between two stops: patch connectors, or its own ends.",
///  "type": "object",
///  "required": [
///    "from",
///    "harness",
///    "pins",
///    "to",
///    "wired"
///  ],
///  "properties": {
///    "from": {
///      "description": "The patch connector it starts at; null at the link's `a` end.",
///      "oneOf": [
///        {
///          "type": "string"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "harness": {
///      "description": "The harness that carries it; null while none does.",
///      "oneOf": [
///        {
///          "type": "string"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "pins": {
///      "description": "How many of the link's mapped pins go this way.",
///      "type": "integer",
///      "maximum": 2147483647.0,
///      "minimum": 0.0
///    },
///    "to": {
///      "description": "The patch connector it finishes at; null at the link's `b` end.",
///      "oneOf": [
///        {
///          "type": "string"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "wired": {
///      "description": "How many of them have a wire here.",
///      "type": "integer",
///      "maximum": 2147483647.0,
///      "minimum": 0.0
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemStretch {
    ///The patch connector it starts at; null at the link's `a` end.
    pub from: ::std::option::Option<::std::string::String>,
    ///The patch connector it finishes at; null at the link's `b` end.
    pub to: ::std::option::Option<::std::string::String>,
    ///The harness that carries it; null while none does.
    pub harness: ::std::option::Option<::std::string::String>,
    ///How many of the link's mapped pins go this way.
    pub pins: i64,
    ///How many of them have a wire here.
    pub wired: i64,
}
///The op that accepts a sub-port suggestion; the client adds the new sub-port's `id`.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "The op that accepts a sub-port suggestion; the client adds the new sub-port's `id`.",
///  "type": "object",
///  "required": [
///    "conn",
///    "key",
///    "name",
///    "occ",
///    "op",
///    "pins"
///  ],
///  "properties": {
///    "conn": {
///      "description": "The connector.",
///      "type": "string"
///    },
///    "key": {
///      "description": "The suggestion's key.",
///      "type": "string"
///    },
///    "name": {
///      "description": "The sub-port's name.",
///      "type": "string"
///    },
///    "occ": {
///      "description": "The occurrence.",
///      "type": "string"
///    },
///    "op": {
///      "description": "Always `accept-subport-suggestion`.",
///      "type": "string",
///      "const": "accept-subport-suggestion"
///    },
///    "pins": {
///      "description": "Its pin numbers, in connector order.",
///      "type": "array",
///      "items": {
///        "type": "string"
///      }
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemSubportAccept {
    ///Always `accept-subport-suggestion`.
    pub op: ::std::string::String,
    ///The suggestion's key.
    pub key: ::std::string::String,
    ///The occurrence.
    pub occ: ::std::string::String,
    ///The connector.
    pub conn: ::std::string::String,
    ///The sub-port's name.
    pub name: ::std::string::String,
    ///Its pin numbers, in connector order.
    pub pins: ::std::vec::Vec<::std::string::String>,
}
///Where a suggested sub-port comes from.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Where a suggested sub-port comes from.",
///  "type": "string",
///  "enum": [
///    "sheet",
///    "net-family"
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
pub enum SystemSubportBasis {
    #[serde(rename = "sheet")]
    Sheet,
    #[serde(rename = "net-family")]
    NetFamily,
}
impl ::std::fmt::Display for SystemSubportBasis {
    fn fmt(&self, f: &mut ::std::fmt::Formatter<'_>) -> ::std::fmt::Result {
        match *self {
            Self::Sheet => f.write_str("sheet"),
            Self::NetFamily => f.write_str("net-family"),
        }
    }
}
impl ::std::str::FromStr for SystemSubportBasis {
    type Err = self::error::ConversionError;
    fn from_str(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        match value {
            "sheet" => Ok(Self::Sheet),
            "net-family" => Ok(Self::NetFamily),
            _ => Err("invalid value".into()),
        }
    }
}
impl ::std::convert::TryFrom<&str> for SystemSubportBasis {
    type Error = self::error::ConversionError;
    fn try_from(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<&::std::string::String> for SystemSubportBasis {
    type Error = self::error::ConversionError;
    fn try_from(
        value: &::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<::std::string::String> for SystemSubportBasis {
    type Error = self::error::ConversionError;
    fn try_from(
        value: ::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
///A suggested sub-port.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A suggested sub-port.",
///  "type": "object",
///  "required": [
///    "accept",
///    "basis",
///    "conn",
///    "key",
///    "name",
///    "nets",
///    "occ",
///    "pins"
///  ],
///  "properties": {
///    "accept": {
///      "description": "The op that stores it.",
///      "$ref": "#/$defs/SystemSubportAccept"
///    },
///    "basis": {
///      "description": "Where it comes from.",
///      "$ref": "#/$defs/SystemSubportBasis"
///    },
///    "conn": {
///      "description": "The connector.",
///      "type": "string"
///    },
///    "key": {
///      "description": "`sps:<occ>/<conn>/<source>`.",
///      "type": "string"
///    },
///    "name": {
///      "description": "The suggested name.",
///      "type": "string"
///    },
///    "nets": {
///      "description": "The pins' nets, in the same order.",
///      "type": "array",
///      "items": {
///        "type": "string"
///      }
///    },
///    "occ": {
///      "description": "The occurrence.",
///      "type": "string"
///    },
///    "pins": {
///      "description": "Pin numbers, in connector order.",
///      "type": "array",
///      "items": {
///        "type": "string"
///      }
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemSubportSuggestion {
    ///`sps:<occ>/<conn>/<source>`.
    pub key: ::std::string::String,
    ///The occurrence.
    pub occ: ::std::string::String,
    ///The connector.
    pub conn: ::std::string::String,
    ///The suggested name.
    pub name: ::std::string::String,
    ///Where it comes from.
    pub basis: SystemSubportBasis,
    ///Pin numbers, in connector order.
    pub pins: ::std::vec::Vec<::std::string::String>,
    ///The pins' nets, in the same order.
    pub nets: ::std::vec::Vec<::std::string::String>,
    ///The op that stores it.
    pub accept: SystemSubportAccept,
}
///Where a probe goes.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Where a probe goes.",
///  "type": "object",
///  "required": [
///    "at",
///    "cavity",
///    "land",
///    "wire"
///  ],
///  "properties": {
///    "at": {
///      "description": "The id of the harness end.",
///      "type": "string"
///    },
///    "cavity": {
///      "description": "The cavity; null on a terminal, a lead or the backshell.",
///      "oneOf": [
///        {
///          "type": "string"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "land": {
///      "description": "`backshell` when it is there; null in a cavity, on a terminal or on a lead.",
///      "oneOf": [
///        {
///          "$ref": "#/$defs/SystemHarnessLand"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "wire": {
///      "description": "On a lead, the wire to probe; null elsewhere.",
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
pub struct SystemTestPoint {
    ///The id of the harness end.
    pub at: ::std::string::String,
    ///The cavity; null on a terminal, a lead or the backshell.
    pub cavity: ::std::option::Option<::std::string::String>,
    ///`backshell` when it is there; null in a cavity, on a terminal or on a lead.
    pub land: ::std::option::Option<SystemHarnessLand>,
    ///On a lead, the wire to probe; null elsewhere.
    pub wire: ::std::option::Option<::std::string::String>,
}
///A patch connector on a link's way.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A patch connector on a link's way.",
///  "type": "object",
///  "required": [
///    "half",
///    "patch"
///  ],
///  "properties": {
///    "half": {
///      "description": "The half that faces the link's `a` end.",
///      "$ref": "#/$defs/SystemPatchHalf"
///    },
///    "patch": {
///      "description": "The patch connector's id.",
///      "type": "string"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemThrough {
    ///The patch connector's id.
    pub patch: ::std::string::String,
    ///The half that faces the link's `a` end.
    pub half: SystemPatchHalf,
}
///Everything a net reaches.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Everything a net reaches.",
///  "type": "object",
///  "required": [
///    "names",
///    "segments",
///    "status"
///  ],
///  "properties": {
///    "names": {
///      "description": "The net's names along the way, each once, in segment order.",
///      "type": "array",
///      "items": {
///        "type": "string"
///      }
///    },
///    "segments": {
///      "description": "Order: nearest first; the first is where it started.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemTraceSegment"
///      }
///    },
///    "status": {
///      "description": "`pending` while a board is still being prepared: the trace may be partial.",
///      "$ref": "#/$defs/SystemViewStatus"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemTrace {
    ///`pending` while a board is still being prepared: the trace may be partial.
    pub status: SystemViewStatus,
    ///The net's names along the way, each once, in segment order.
    pub names: ::std::vec::Vec<::std::string::String>,
    ///Order: nearest first; the first is where it started.
    pub segments: ::std::vec::Vec<SystemTraceSegment>,
}
///A mate or link a trace crosses.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A mate or link a trace crosses.",
///  "type": "object",
///  "required": [
///    "harnesses",
///    "id",
///    "kind",
///    "patches",
///    "path"
///  ],
///  "properties": {
///    "harnesses": {
///      "description": "The harnesses crossed, in order; empty for a mate, or a link in no harness.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemTraceHarness"
///      }
///    },
///    "id": {
///      "description": "Its id, unique in its own system.",
///      "type": "string"
///    },
///    "kind": {
///      "description": "`mate` or `link`; `harness` where the wires join two connectors that no link does.",
///      "type": "string"
///    },
///    "patches": {
///      "description": "The patch connector pins gone through, as `PC1 12`, in order.",
///      "type": "array",
///      "items": {
///        "type": "string"
///      }
///    },
///    "path": {
///      "description": "The occurrence ids of the package it is drawn in, joined by `/`; empty in the traced system.",
///      "type": "string"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemTraceConnection {
    ///Its id, unique in its own system.
    pub id: ::std::string::String,
    ///`mate` or `link`; `harness` where the wires join two connectors that no link does.
    pub kind: ::std::string::String,
    ///The occurrence ids of the package it is drawn in, joined by `/`; empty in the traced system.
    pub path: ::std::string::String,
    ///The harnesses crossed, in order; empty for a mate, or a link in no harness.
    pub harnesses: ::std::vec::Vec<SystemTraceHarness>,
    ///The patch connector pins gone through, as `PC1 12`, in order.
    pub patches: ::std::vec::Vec<::std::string::String>,
}
///The pin a connector pin meets.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "The pin a connector pin meets.",
///  "type": "object",
///  "required": [
///    "conn",
///    "connection",
///    "number",
///    "segment"
///  ],
///  "properties": {
///    "conn": {
///      "description": "Its connector.",
///      "type": "string"
///    },
///    "connection": {
///      "description": "What joins them.",
///      "$ref": "#/$defs/SystemTraceConnection"
///    },
///    "number": {
///      "description": "Its number.",
///      "type": "string"
///    },
///    "segment": {
///      "description": "The index of its segment.",
///      "type": "integer",
///      "maximum": 2147483647.0,
///      "minimum": 0.0
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemTraceFar {
    ///The index of its segment.
    pub segment: i64,
    ///Its connector.
    pub conn: ::std::string::String,
    ///Its number.
    pub number: ::std::string::String,
    ///What joins them.
    pub connection: SystemTraceConnection,
}
///The harness a trace crosses.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "The harness a trace crosses.",
///  "type": "object",
///  "required": [
///    "id",
///    "name",
///    "parts",
///    "wires"
///  ],
///  "properties": {
///    "id": {
///      "description": "Its id.",
///      "type": "string"
///    },
///    "name": {
///      "description": "Its name.",
///      "type": "string"
///    },
///    "parts": {
///      "description": "The designators of the resistors, diodes and fuses gone through, in the order met.",
///      "type": "array",
///      "items": {
///        "type": "string"
///      }
///    },
///    "wires": {
///      "description": "The designators of the wires crossed, in the order met.",
///      "type": "array",
///      "items": {
///        "type": "string"
///      }
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemTraceHarness {
    ///Its id.
    pub id: ::std::string::String,
    ///Its name.
    pub name: ::std::string::String,
    ///The designators of the wires crossed, in the order met.
    pub wires: ::std::vec::Vec<::std::string::String>,
    ///The designators of the resistors, diodes and fuses gone through, in the order met.
    pub parts: ::std::vec::Vec<::std::string::String>,
}
///An active part on a segment.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "An active part on a segment.",
///  "type": "object",
///  "required": [
///    "dnp",
///    "mpn",
///    "pins",
///    "ref",
///    "value"
///  ],
///  "properties": {
///    "dnp": {
///      "description": "Whether it is left off the board.",
///      "type": "boolean"
///    },
///    "mpn": {
///      "description": "Its part number; null when it has none.",
///      "oneOf": [
///        {
///          "type": "string"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "pins": {
///      "description": "Its pins on the net, sorted by number in natural order.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemTracePartPin"
///      }
///    },
///    "ref": {
///      "description": "Its reference.",
///      "type": "string"
///    },
///    "value": {
///      "description": "Its value; null when it has none.",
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
pub struct SystemTracePart {
    ///Its reference.
    #[serde(rename = "ref")]
    pub ref_: ::std::string::String,
    ///Its value; null when it has none.
    pub value: ::std::option::Option<::std::string::String>,
    ///Its part number; null when it has none.
    pub mpn: ::std::option::Option<::std::string::String>,
    ///Whether it is left off the board.
    pub dnp: bool,
    ///Its pins on the net, sorted by number in natural order.
    pub pins: ::std::vec::Vec<SystemTracePartPin>,
}
///A pin of an active part.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A pin of an active part.",
///  "type": "object",
///  "required": [
///    "name",
///    "number",
///    "type"
///  ],
///  "properties": {
///    "name": {
///      "description": "Its name; null when the source has none.",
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
///      "description": "Its number.",
///      "type": "string"
///    },
///    "type": {
///      "description": "Its electrical type; null when the source has none.",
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
pub struct SystemTracePartPin {
    ///Its number.
    pub number: ::std::string::String,
    ///Its name; null when the source has none.
    pub name: ::std::option::Option<::std::string::String>,
    ///Its electrical type; null when the source has none.
    #[serde(rename = "type")]
    pub type_: ::std::option::Option<::std::string::String>,
}
///A connector pin on a segment.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A connector pin on a segment.",
///  "type": "object",
///  "required": [
///    "conn",
///    "name",
///    "number",
///    "schematicNet",
///    "stop",
///    "to",
///    "type"
///  ],
///  "properties": {
///    "conn": {
///      "description": "The connector.",
///      "type": "string"
///    },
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
///    "number": {
///      "description": "The pin number.",
///      "type": "string"
///    },
///    "schematicNet": {
///      "description": "The schematic's net, when the copper has the pin on another; null when they agree.",
///      "oneOf": [
///        {
///          "type": "string"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "stop": {
///      "description": "Why it goes no further; null when it does.",
///      "oneOf": [
///        {
///          "$ref": "#/$defs/SystemTraceStop"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "to": {
///      "description": "What it meets, in connection order (the document's).",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemTraceFar"
///      }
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
pub struct SystemTracePin {
    ///The connector.
    pub conn: ::std::string::String,
    ///The pin number.
    pub number: ::std::string::String,
    ///The pin name; null when the source has none.
    pub name: ::std::option::Option<::std::string::String>,
    ///The electrical type; null when the source has none.
    #[serde(rename = "type")]
    pub type_: ::std::option::Option<::std::string::String>,
    ///The schematic's net, when the copper has the pin on another; null when they agree.
    #[serde(rename = "schematicNet")]
    pub schematic_net: ::std::option::Option<::std::string::String>,
    ///What it meets, in connection order (the document's).
    pub to: ::std::vec::Vec<SystemTraceFar>,
    ///Why it goes no further; null when it does.
    pub stop: ::std::option::Option<SystemTraceStop>,
}
///A pin of a connector or part.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A pin of a connector or part.",
///  "type": "object",
///  "required": [
///    "conn",
///    "number"
///  ],
///  "properties": {
///    "conn": {
///      "description": "The reference.",
///      "type": "string"
///    },
///    "number": {
///      "description": "The pin number.",
///      "type": "string"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemTracePinRef {
    ///The reference.
    pub conn: ::std::string::String,
    ///The pin number.
    pub number: ::std::string::String,
}
///How a segment was reached.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "How a segment was reached.",
///  "type": "object",
///  "required": [
///    "a",
///    "b",
///    "connection",
///    "part",
///    "pins",
///    "segment"
///  ],
///  "properties": {
///    "a": {
///      "description": "The pin left by.",
///      "$ref": "#/$defs/SystemTracePinRef"
///    },
///    "b": {
///      "description": "The pin arrived at.",
///      "$ref": "#/$defs/SystemTracePinRef"
///    },
///    "connection": {
///      "description": "The connection crossed; null through a series part.",
///      "oneOf": [
///        {
///          "$ref": "#/$defs/SystemTraceConnection"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "part": {
///      "description": "The series part gone through; null across a connection.",
///      "oneOf": [
///        {
///          "type": "string"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "pins": {
///      "description": "How many of the two segments' pins the connection joins.",
///      "type": "integer",
///      "maximum": 2147483647.0,
///      "minimum": 1.0
///    },
///    "segment": {
///      "description": "The index of the segment before it.",
///      "type": "integer",
///      "maximum": 2147483647.0,
///      "minimum": 0.0
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemTraceReached {
    ///The index of the segment before it.
    pub segment: i64,
    ///The connection crossed; null through a series part.
    pub connection: ::std::option::Option<SystemTraceConnection>,
    ///The series part gone through; null across a connection.
    pub part: ::std::option::Option<::std::string::String>,
    ///The pin left by.
    pub a: SystemTracePinRef,
    ///The pin arrived at.
    pub b: SystemTracePinRef,
    ///How many of the two segments' pins the connection joins.
    pub pins: ::std::num::NonZeroU64,
}
///A trace.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A trace.",
///  "type": "object",
///  "required": [
///    "kind",
///    "trace"
///  ],
///  "properties": {
///    "kind": {
///      "description": "The answer.",
///      "type": "string",
///      "const": "trace"
///    },
///    "trace": {
///      "description": "Null when the system has no such net or pin that the reader may see.",
///      "oneOf": [
///        {
///          "$ref": "#/$defs/SystemTrace"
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
pub struct SystemTraceResult {
    ///The answer.
    pub kind: ::std::string::String,
    ///Null when the system has no such net or pin that the reader may see.
    pub trace: ::std::option::Option<SystemTrace>,
}
///One net on one board or device.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "One net on one board or device.",
///  "type": "object",
///  "required": [
///    "at",
///    "from",
///    "kind",
///    "name",
///    "net",
///    "parts",
///    "pins",
///    "series",
///    "source",
///    "within"
///  ],
///  "properties": {
///    "at": {
///      "description": "The occurrence ids from the traced system down, joined by `/`.",
///      "type": "string"
///    },
///    "from": {
///      "description": "How it was reached; null for the first.",
///      "oneOf": [
///        {
///          "$ref": "#/$defs/SystemTraceReached"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "kind": {
///      "description": "`board` or `device`.",
///      "type": "string"
///    },
///    "name": {
///      "description": "The board's name.",
///      "type": "string"
///    },
///    "net": {
///      "description": "The net; null for a pin that has none.",
///      "oneOf": [
///        {
///          "type": "string"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "parts": {
///      "description": "Its active parts, sorted by reference in natural order.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemTracePart"
///      }
///    },
///    "pins": {
///      "description": "Its connector pins, sorted by reference, then number, both in natural order.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemTracePin"
///      }
///    },
///    "series": {
///      "description": "The series parts it could go on through, sorted by reference in natural order.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemTraceSeries"
///      }
///    },
///    "source": {
///      "description": "Its pinned source.",
///      "$ref": "#/$defs/SystemSource"
///    },
///    "within": {
///      "description": "The packages it is in. Order: outermost first.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemTraceWithin"
///      }
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemTraceSegment {
    ///The occurrence ids from the traced system down, joined by `/`.
    pub at: ::std::string::String,
    ///The board's name.
    pub name: ::std::string::String,
    ///`board` or `device`.
    pub kind: ::std::string::String,
    ///Its pinned source.
    pub source: SystemSource,
    ///The packages it is in. Order: outermost first.
    pub within: ::std::vec::Vec<SystemTraceWithin>,
    ///The net; null for a pin that has none.
    pub net: ::std::option::Option<::std::string::String>,
    ///How it was reached; null for the first.
    pub from: ::std::option::Option<SystemTraceReached>,
    ///Its connector pins, sorted by reference, then number, both in natural order.
    pub pins: ::std::vec::Vec<SystemTracePin>,
    ///Its active parts, sorted by reference in natural order.
    pub parts: ::std::vec::Vec<SystemTracePart>,
    ///The series parts it could go on through, sorted by reference in natural order.
    pub series: ::std::vec::Vec<SystemTraceSeries>,
}
///A two-pin part between a segment's net and another, on the board or in a harness.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A two-pin part between a segment's net and another, on the board or in a harness.",
///  "type": "object",
///  "required": [
///    "dnp",
///    "harness",
///    "id",
///    "net",
///    "ref",
///    "segment",
///    "value"
///  ],
///  "properties": {
///    "dnp": {
///      "description": "Whether it is left off the board.",
///      "type": "boolean"
///    },
///    "harness": {
///      "description": "The name of the harness it is in; null for a part of the board.",
///      "oneOf": [
///        {
///          "type": "string"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "id": {
///      "description": "What `through` takes to go on past it.",
///      "type": "string"
///    },
///    "net": {
///      "description": "The net on its other side; empty when nothing there has one.",
///      "type": "string"
///    },
///    "ref": {
///      "description": "Its reference.",
///      "type": "string"
///    },
///    "segment": {
///      "description": "The index of the segment on its other side, once the trace went through; else null.",
///      "oneOf": [
///        {
///          "type": "integer",
///          "maximum": 2147483647.0,
///          "minimum": -2147483648.0
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "value": {
///      "description": "Its value; null when it has none.",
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
pub struct SystemTraceSeries {
    ///What `through` takes to go on past it.
    pub id: ::std::string::String,
    ///Its reference.
    #[serde(rename = "ref")]
    pub ref_: ::std::string::String,
    ///Its value; null when it has none.
    pub value: ::std::option::Option<::std::string::String>,
    ///Whether it is left off the board.
    pub dnp: bool,
    ///The net on its other side; empty when nothing there has one.
    pub net: ::std::string::String,
    ///The name of the harness it is in; null for a part of the board.
    pub harness: ::std::option::Option<::std::string::String>,
    ///The index of the segment on its other side, once the trace went through; else null.
    pub segment: ::std::option::Option<i32>,
}
///Where a trace starts: a net, or a pin of a connector or part. With `conn` and `pin`, `net` is ignored.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Where a trace starts: a net, or a pin of a connector or part. With `conn` and `pin`, `net` is ignored.",
///  "type": "object",
///  "required": [
///    "at"
///  ],
///  "properties": {
///    "at": {
///      "description": "The board's occurrence ids from the system down, joined by `/`; a package's for a pin of its port, or for an `item`; empty for an `item` of the system itself.",
///      "type": "string"
///    },
///    "conn": {
///      "description": "The connector's or part's reference; null when a net is given.",
///      "oneOf": [
///        {
///          "type": "string"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "item": {
///      "description": "A wire or patch connector pin instead of a net or pin, as `h1/w7` or `pc1/12`; null otherwise.",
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
///      "description": "The board's net; null when a pin is given.",
///      "oneOf": [
///        {
///          "type": "string"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "pin": {
///      "description": "The pin number; null when a net is given.",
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
pub struct SystemTraceStart {
    ///The board's occurrence ids from the system down, joined by `/`; a package's for a pin of its port, or for an `item`; empty for an `item` of the system itself.
    pub at: ::std::string::String,
    ///The board's net; null when a pin is given.
    #[serde(
        default,
        deserialize_with = "crate::deserialize_present_nullable",
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub net: ::std::option::Option<::std::option::Option<::std::string::String>>,
    ///The connector's or part's reference; null when a net is given.
    #[serde(
        default,
        deserialize_with = "crate::deserialize_present_nullable",
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub conn: ::std::option::Option<::std::option::Option<::std::string::String>>,
    ///The pin number; null when a net is given.
    #[serde(
        default,
        deserialize_with = "crate::deserialize_present_nullable",
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub pin: ::std::option::Option<::std::option::Option<::std::string::String>>,
    ///A wire or patch connector pin instead of a net or pin, as `h1/w7` or `pc1/12`; null otherwise.
    #[serde(
        default,
        deserialize_with = "crate::deserialize_present_nullable",
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub item: ::std::option::Option<::std::option::Option<::std::string::String>>,
}
///Where and why a trace ends.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Where and why a trace ends.",
///  "type": "object",
///  "required": [
///    "at",
///    "reason"
///  ],
///  "properties": {
///    "at": {
///      "description": "The far connector, the port's name, or the loose end or part in the harness; null when there is none.",
///      "oneOf": [
///        {
///          "type": "string"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "reason": {
///      "description": "Why.",
///      "$ref": "#/$defs/SystemTraceStopReason"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemTraceStop {
    ///Why.
    pub reason: SystemTraceStopReason,
    ///The far connector, the port's name, or the loose end or part in the harness; null when there is none.
    pub at: ::std::option::Option<::std::string::String>,
}
///Why a connector pin goes no further.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Why a connector pin goes no further.",
///  "type": "string",
///  "enum": [
///    "unconnected",
///    "unmapped",
///    "exported",
///    "restricted",
///    "pending",
///    "failed",
///    "missing",
///    "unwired",
///    "loose",
///    "part"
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
pub enum SystemTraceStopReason {
    #[serde(rename = "unconnected")]
    Unconnected,
    #[serde(rename = "unmapped")]
    Unmapped,
    #[serde(rename = "exported")]
    Exported,
    #[serde(rename = "restricted")]
    Restricted,
    #[serde(rename = "pending")]
    Pending,
    #[serde(rename = "failed")]
    Failed,
    #[serde(rename = "missing")]
    Missing,
    #[serde(rename = "unwired")]
    Unwired,
    #[serde(rename = "loose")]
    Loose,
    #[serde(rename = "part")]
    Part,
}
impl ::std::fmt::Display for SystemTraceStopReason {
    fn fmt(&self, f: &mut ::std::fmt::Formatter<'_>) -> ::std::fmt::Result {
        match *self {
            Self::Unconnected => f.write_str("unconnected"),
            Self::Unmapped => f.write_str("unmapped"),
            Self::Exported => f.write_str("exported"),
            Self::Restricted => f.write_str("restricted"),
            Self::Pending => f.write_str("pending"),
            Self::Failed => f.write_str("failed"),
            Self::Missing => f.write_str("missing"),
            Self::Unwired => f.write_str("unwired"),
            Self::Loose => f.write_str("loose"),
            Self::Part => f.write_str("part"),
        }
    }
}
impl ::std::str::FromStr for SystemTraceStopReason {
    type Err = self::error::ConversionError;
    fn from_str(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        match value {
            "unconnected" => Ok(Self::Unconnected),
            "unmapped" => Ok(Self::Unmapped),
            "exported" => Ok(Self::Exported),
            "restricted" => Ok(Self::Restricted),
            "pending" => Ok(Self::Pending),
            "failed" => Ok(Self::Failed),
            "missing" => Ok(Self::Missing),
            "unwired" => Ok(Self::Unwired),
            "loose" => Ok(Self::Loose),
            "part" => Ok(Self::Part),
            _ => Err("invalid value".into()),
        }
    }
}
impl ::std::convert::TryFrom<&str> for SystemTraceStopReason {
    type Error = self::error::ConversionError;
    fn try_from(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<&::std::string::String> for SystemTraceStopReason {
    type Error = self::error::ConversionError;
    fn try_from(
        value: &::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<::std::string::String> for SystemTraceStopReason {
    type Error = self::error::ConversionError;
    fn try_from(
        value: ::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
///A package a traced board sits in.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A package a traced board sits in.",
///  "type": "object",
///  "required": [
///    "name",
///    "revision"
///  ],
///  "properties": {
///    "name": {
///      "description": "Its name.",
///      "type": "string"
///    },
///    "revision": {
///      "description": "The revision it pins; null when it pins none.",
///      "oneOf": [
///        {
///          "type": "integer"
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
pub struct SystemTraceWithin {
    ///Its name.
    pub name: ::std::string::String,
    ///The revision it pins; null when it pins none.
    pub revision: ::std::option::Option<i64>,
}
///A pin the mapping gives no partner.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A pin the mapping gives no partner.",
///  "type": "object",
///  "required": [
///    "pin",
///    "side"
///  ],
///  "properties": {
///    "pin": {
///      "description": "The pin.",
///      "$ref": "#/$defs/SystemPin"
///    },
///    "side": {
///      "description": "Its end.",
///      "$ref": "#/$defs/SystemConnectionSide"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemUnpairedPin {
    ///Its end.
    pub side: SystemConnectionSide,
    ///The pin.
    pub pin: SystemPin,
}
///The derived view of a system.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "The derived view of a system.",
///  "type": "object",
///  "required": [
///    "bom",
///    "connections",
///    "counts",
///    "exports",
///    "findings",
///    "harnesses",
///    "nets",
///    "occurrences",
///    "patches",
///    "places",
///    "status",
///    "subportSuggestions",
///    "suggestions"
///  ],
///  "properties": {
///    "bom": {
///      "description": "What to buy and cut for the system: every harness's parts together in document order, then feed-throughs and connector savers.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemBomLine"
///      }
///    },
///    "connections": {
///      "description": "Connections, in document order.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemViewConnection"
///      }
///    },
///    "counts": {
///      "description": "Finding counts.",
///      "$ref": "#/$defs/SystemCounts"
///    },
///    "exports": {
///      "description": "Exports, in document order.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemExport"
///      }
///    },
///    "findings": {
///      "description": "Findings, ordered worst first, then by key.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemFinding"
///      }
///    },
///    "harnesses": {
///      "description": "Harnesses, in document order.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemHarness"
///      }
///    },
///    "nets": {
///      "description": "System nets, ordered by label ignoring case, then id.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemNet"
///      }
///    },
///    "occurrences": {
///      "description": "Occurrences, in document order.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemViewOccurrence"
///      }
///    },
///    "patches": {
///      "description": "Patch connectors, in document order.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemPatch"
///      }
///    },
///    "places": {
///      "description": "Where every occurrence, then every body, sits, in document order.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemPlace"
///      }
///    },
///    "status": {
///      "description": "Whether every source was read.",
///      "$ref": "#/$defs/SystemViewStatus"
///    },
///    "subportSuggestions": {
///      "description": "Sub-ports the boards' nets suggest, by occurrence and connector order; never stored until accepted.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemSubportSuggestion"
///      }
///    },
///    "suggestions": {
///      "description": "Mates the catalog suggests, ordered by key; never stored until accepted.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemMateSuggestion"
///      }
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemView {
    ///Whether every source was read.
    pub status: SystemViewStatus,
    ///Occurrences, in document order.
    pub occurrences: ::std::vec::Vec<SystemViewOccurrence>,
    ///Connections, in document order.
    pub connections: ::std::vec::Vec<SystemViewConnection>,
    ///System nets, ordered by label ignoring case, then id.
    pub nets: ::std::vec::Vec<SystemNet>,
    ///Exports, in document order.
    pub exports: ::std::vec::Vec<SystemExport>,
    ///Harnesses, in document order.
    pub harnesses: ::std::vec::Vec<SystemHarness>,
    ///Patch connectors, in document order.
    pub patches: ::std::vec::Vec<SystemPatch>,
    ///What to buy and cut for the system: every harness's parts together in document order, then feed-throughs and connector savers.
    pub bom: ::std::vec::Vec<SystemBomLine>,
    ///Where every occurrence, then every body, sits, in document order.
    pub places: ::std::vec::Vec<SystemPlace>,
    ///Sub-ports the boards' nets suggest, by occurrence and connector order; never stored until accepted.
    #[serde(rename = "subportSuggestions")]
    pub subport_suggestions: ::std::vec::Vec<SystemSubportSuggestion>,
    ///Mates the catalog suggests, ordered by key; never stored until accepted.
    pub suggestions: ::std::vec::Vec<SystemMateSuggestion>,
    ///Findings, ordered worst first, then by key.
    pub findings: ::std::vec::Vec<SystemFinding>,
    ///Finding counts.
    pub counts: SystemCounts,
}
///A connection with its pin mapping.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A connection with its pin mapping.",
///  "type": "object",
///  "required": [
///    "a",
///    "b",
///    "basis",
///    "harnesses",
///    "id",
///    "kind",
///    "mapping",
///    "pair",
///    "pins",
///    "status",
///    "stretches",
///    "testOnly",
///    "through",
///    "unpaired",
///    "wired"
///  ],
///  "properties": {
///    "a": {
///      "description": "The A end.",
///      "$ref": "#/$defs/SystemEnd"
///    },
///    "b": {
///      "description": "The B end.",
///      "$ref": "#/$defs/SystemEnd"
///    },
///    "basis": {
///      "description": "Where the mapping came from; null when unmapped.",
///      "oneOf": [
///        {
///          "$ref": "#/$defs/SystemMappingBasis"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "faces": {
///      "description": "The sides a mate takes of its stack-through connectors; absent when it has none.",
///      "$ref": "#/$defs/SystemMateFaces"
///    },
///    "gapMm": {
///      "description": "The space between a mate's two boards, mm; absent when nobody set it.",
///      "type": "number",
///      "minimum": 0.0
///    },
///    "harnesses": {
///      "description": "The ids of the harnesses that carry a link, in document order; their wires then join the nets, not the mapping, which says what they should join.",
///      "type": "array",
///      "items": {
///        "type": "string"
///      }
///    },
///    "id": {
///      "description": "Its id.",
///      "type": "string"
///    },
///    "kind": {
///      "description": "`mate`: two connectors joined directly; or `link`: an electrical connection a harness carries.",
///      "type": "string"
///    },
///    "mapping": {
///      "description": "The authored mapping; null when the catalog decides, or for a link nobody has mapped.",
///      "oneOf": [
///        {
///          "$ref": "#/$defs/SystemAuthoredMapping"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "pair": {
///      "description": "The catalog pair data; null when the parts are unknown or not paired.",
///      "oneOf": [
///        {
///          "$ref": "#/$defs/SystemPairData"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "pins": {
///      "description": "The mapped pairs, in natural order of A's pin.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemPinRow"
///      }
///    },
///    "proposed": {
///      "description": "Free pins whose net or pin names agree, unless the catalog maps the connection. In natural order of A's pin. They join no nets until the author maps them; absent when none.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemProposedPair"
///      }
///    },
///    "status": {
///      "description": "Its mapping state.",
///      "$ref": "#/$defs/SystemConnectionStatus"
///    },
///    "stretches": {
///      "description": "A link's way, stretch by stretch: one for each way its pins go, in the order met. Empty for a mate.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemStretch"
///      }
///    },
///    "testOnly": {
///      "description": "Whether a link is for testing only.",
///      "type": "boolean"
///    },
///    "through": {
///      "description": "The patch connectors a link goes through, in order from `a` to `b`.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemThrough"
///      }
///    },
///    "unpaired": {
///      "description": "Pins without a partner: A's, then B's, each in connector order.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemUnpairedPin"
///      }
///    },
///    "wired": {
///      "description": "How many of a link's mapped pins are wired from end to end.",
///      "type": "integer",
///      "maximum": 2147483647.0,
///      "minimum": 0.0
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemViewConnection {
    ///Its id.
    pub id: ::std::string::String,
    ///`mate`: two connectors joined directly; or `link`: an electrical connection a harness carries.
    pub kind: ::std::string::String,
    ///The A end.
    pub a: SystemEnd,
    ///The B end.
    pub b: SystemEnd,
    ///Its mapping state.
    pub status: SystemConnectionStatus,
    ///Where the mapping came from; null when unmapped.
    pub basis: ::std::option::Option<SystemMappingBasis>,
    ///The authored mapping; null when the catalog decides, or for a link nobody has mapped.
    pub mapping: ::std::option::Option<SystemAuthoredMapping>,
    ///The catalog pair data; null when the parts are unknown or not paired.
    pub pair: ::std::option::Option<SystemPairData>,
    ///The mapped pairs, in natural order of A's pin.
    pub pins: ::std::vec::Vec<SystemPinRow>,
    ///Pins without a partner: A's, then B's, each in connector order.
    pub unpaired: ::std::vec::Vec<SystemUnpairedPin>,
    ///Free pins whose net or pin names agree, unless the catalog maps the connection. In natural order of A's pin. They join no nets until the author maps them; absent when none.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub proposed: ::std::option::Option<::std::vec::Vec<SystemProposedPair>>,
    ///The ids of the harnesses that carry a link, in document order; their wires then join the nets, not the mapping, which says what they should join.
    pub harnesses: ::std::vec::Vec<::std::string::String>,
    ///The patch connectors a link goes through, in order from `a` to `b`.
    pub through: ::std::vec::Vec<SystemThrough>,
    ///A link's way, stretch by stretch: one for each way its pins go, in the order met. Empty for a mate.
    pub stretches: ::std::vec::Vec<SystemStretch>,
    ///How many of a link's mapped pins are wired from end to end.
    pub wired: i64,
    ///The sides a mate takes of its stack-through connectors; absent when it has none.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub faces: ::std::option::Option<SystemMateFaces>,
    ///The space between a mate's two boards, mm; absent when nobody set it.
    #[serde(
        rename = "gapMm",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub gap_mm: ::std::option::Option<f64>,
    ///Whether a link is for testing only.
    #[serde(rename = "testOnly")]
    pub test_only: bool,
}
///An occurrence with its source status and connectors.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "An occurrence with its source status and connectors.",
///  "type": "object",
///  "required": [
///    "change",
///    "connectors",
///    "id",
///    "kind",
///    "name",
///    "source",
///    "status"
///  ],
///  "properties": {
///    "change": {
///      "description": "The newer source offered for review; null when there is none.",
///      "oneOf": [
///        {
///          "$ref": "#/$defs/SystemSource"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "connectors": {
///      "description": "Its connectors, in the source's order.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemConnector"
///      }
///    },
///    "id": {
///      "description": "Its id.",
///      "type": "string"
///    },
///    "kind": {
///      "description": "What it places.",
///      "$ref": "#/$defs/SystemOccurrenceKind"
///    },
///    "name": {
///      "description": "Its name.",
///      "type": "string"
///    },
///    "source": {
///      "description": "Its pinned source.",
///      "$ref": "#/$defs/SystemSource"
///    },
///    "status": {
///      "description": "How far its source could be read.",
///      "$ref": "#/$defs/SystemSourceStatus"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemViewOccurrence {
    ///Its id.
    pub id: ::std::string::String,
    ///Its name.
    pub name: ::std::string::String,
    ///What it places.
    pub kind: SystemOccurrenceKind,
    ///Its pinned source.
    pub source: SystemSource,
    ///How far its source could be read.
    pub status: SystemSourceStatus,
    ///The newer source offered for review; null when there is none.
    pub change: ::std::option::Option<SystemSource>,
    ///Its connectors, in the source's order.
    pub connectors: ::std::vec::Vec<SystemConnector>,
}
///A derived view.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A derived view.",
///  "type": "object",
///  "required": [
///    "kind",
///    "view"
///  ],
///  "properties": {
///    "delta": {
///      "description": "The whole view compared with the baseline's; absent without a baseline.",
///      "$ref": "#/$defs/SystemDelta"
///    },
///    "kind": {
///      "description": "The answer.",
///      "type": "string",
///      "const": "view"
///    },
///    "view": {
///      "description": "The view, filtered as asked.",
///      "$ref": "#/$defs/SystemView"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemViewResult {
    ///The answer.
    pub kind: ::std::string::String,
    ///The view, filtered as asked.
    pub view: SystemView,
    ///The whole view compared with the baseline's; absent without a baseline.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub delta: ::std::option::Option<SystemDelta>,
}
///Whether a view is complete.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Whether a view is complete.",
///  "type": "string",
///  "enum": [
///    "ready",
///    "pending"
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
pub enum SystemViewStatus {
    #[serde(rename = "ready")]
    Ready,
    #[serde(rename = "pending")]
    Pending,
}
impl ::std::fmt::Display for SystemViewStatus {
    fn fmt(&self, f: &mut ::std::fmt::Formatter<'_>) -> ::std::fmt::Result {
        match *self {
            Self::Ready => f.write_str("ready"),
            Self::Pending => f.write_str("pending"),
        }
    }
}
impl ::std::str::FromStr for SystemViewStatus {
    type Err = self::error::ConversionError;
    fn from_str(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        match value {
            "ready" => Ok(Self::Ready),
            "pending" => Ok(Self::Pending),
            _ => Err("invalid value".into()),
        }
    }
}
impl ::std::convert::TryFrom<&str> for SystemViewStatus {
    type Error = self::error::ConversionError;
    fn try_from(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<&::std::string::String> for SystemViewStatus {
    type Error = self::error::ConversionError;
    fn try_from(
        value: &::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<::std::string::String> for SystemViewStatus {
    type Error = self::error::ConversionError;
    fn try_from(
        value: ::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
///One conductor.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "One conductor.",
///  "type": "object",
///  "required": [
///    "a",
///    "assembly",
///    "b",
///    "cutFrom",
///    "cutMm",
///    "designator",
///    "diameterMm",
///    "gauge",
///    "id",
///    "lengthBasis",
///    "lengths",
///    "net",
///    "route",
///    "signal",
///    "sizeMm2"
///  ],
///  "properties": {
///    "a": {
///      "description": "Where it starts.",
///      "$ref": "#/$defs/SystemWireEnd"
///    },
///    "assembly": {
///      "description": "Which of the harness's parts it is in, from 1.",
///      "type": "integer",
///      "maximum": 2147483647.0,
///      "minimum": 1.0
///    },
///    "awg": {
///      "description": "Its own gauge, AWG; absent when it follows the harness or is sized in mm².",
///      "type": "integer",
///      "maximum": 2147483647.0,
///      "minimum": -2147483648.0
///    },
///    "b": {
///      "description": "Where it finishes.",
///      "$ref": "#/$defs/SystemWireEnd"
///    },
///    "cable": {
///      "description": "The cable it is a core of; absent when none.",
///      "type": "string"
///    },
///    "color": {
///      "description": "Its color; absent when unset.",
///      "type": "string"
///    },
///    "comesWith": {
///      "description": "The pre-wired connector's end or the ready-made cable it is bought with, so that nobody cuts it from a reel; absent when none.",
///      "type": "string"
///    },
///    "core": {
///      "description": "Its core's name, `S` for the shield; absent when it is no core.",
///      "type": "string"
///    },
///    "cutFrom": {
///      "description": "The MPN it is cut from; null when not chosen, or for a core.",
///      "oneOf": [
///        {
///          "type": "string"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "cutMm": {
///      "description": "The length to cut, mm; null when unknown.",
///      "oneOf": [
///        {
///          "type": "number"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "designator": {
///      "description": "Its fixed designator, such as `W1`.",
///      "type": "string"
///    },
///    "diameterMm": {
///      "description": "The diameter it takes, mm; null when unknown.",
///      "oneOf": [
///        {
///          "type": "number"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "gauge": {
///      "description": "The gauge it takes, AWG; null when unknown or sized in mm².",
///      "oneOf": [
///        {
///          "type": "integer",
///          "maximum": 2147483647.0,
///          "minimum": -2147483648.0
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "id": {
///      "description": "Its id, unique in the harness.",
///      "type": "string"
///    },
///    "label": {
///      "description": "The author's own name for it; absent when unset.",
///      "type": "string"
///    },
///    "lengthBasis": {
///      "description": "Where the length comes from; null when unknown.",
///      "oneOf": [
///        {
///          "$ref": "#/$defs/SystemWireLengthBasis"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "lengthMm": {
///      "description": "Its typed cut length, mm; absent when it follows its bundles.",
///      "type": "number"
///    },
///    "lengths": {
///      "description": "What a cut that follows the bundles is made of.",
///      "$ref": "#/$defs/SystemWireLengths"
///    },
///    "markers": {
///      "description": "The texts printed on it, in order from its `a` end; absent when none.",
///      "type": "array",
///      "items": {
///        "type": "string"
///      }
///    },
///    "mm2": {
///      "description": "Its own conductor's area, mm²; absent when it follows the harness or is sized in AWG.",
///      "type": "number"
///    },
///    "net": {
///      "description": "The system net it is part of; null when it is on none.",
///      "oneOf": [
///        {
///          "type": "string"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "note": {
///      "description": "Why it is as it is; absent when unset.",
///      "type": "string"
///    },
///    "odMm": {
///      "description": "Its own diameter, mm; absent when it follows its part or the harness.",
///      "type": "number"
///    },
///    "part": {
///      "description": "Its own part's MPN; absent when it follows the harness.",
///      "type": "string"
///    },
///    "route": {
///      "description": "The ids of the bundles it runs through, in order from its `a` end.",
///      "type": "array",
///      "items": {
///        "type": "string"
///      }
///    },
///    "shared": {
///      "description": "Whether it is meant to share its contact; absent when not.",
///      "type": "boolean"
///    },
///    "signal": {
///      "description": "The net it carries, by name; null when it has none.",
///      "oneOf": [
///        {
///          "type": "string"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "sizeMm2": {
///      "description": "The conductor's area it takes, mm²; null when unknown or sized in AWG.",
///      "oneOf": [
///        {
///          "type": "number"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "stripe": {
///      "description": "Its stripe's color; absent when unset.",
///      "type": "string"
///    },
///    "twist": {
///      "description": "The group it is twisted with; absent when none.",
///      "type": "string"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemWire {
    ///Its id, unique in the harness.
    pub id: ::std::string::String,
    ///Its fixed designator, such as `W1`.
    pub designator: ::std::string::String,
    ///Where it starts.
    pub a: SystemWireEnd,
    ///Where it finishes.
    pub b: SystemWireEnd,
    ///The author's own name for it; absent when unset.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub label: ::std::option::Option<::std::string::String>,
    ///Its own gauge, AWG; absent when it follows the harness or is sized in mm².
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub awg: ::std::option::Option<i32>,
    ///Its own conductor's area, mm²; absent when it follows the harness or is sized in AWG.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub mm2: ::std::option::Option<f64>,
    ///Its own part's MPN; absent when it follows the harness.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub part: ::std::option::Option<::std::string::String>,
    ///Its own diameter, mm; absent when it follows its part or the harness.
    #[serde(
        rename = "odMm",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub od_mm: ::std::option::Option<f64>,
    ///Its color; absent when unset.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub color: ::std::option::Option<::std::string::String>,
    ///Its stripe's color; absent when unset.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub stripe: ::std::option::Option<::std::string::String>,
    ///The texts printed on it, in order from its `a` end; absent when none.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub markers: ::std::option::Option<::std::vec::Vec<::std::string::String>>,
    ///Its typed cut length, mm; absent when it follows its bundles.
    #[serde(
        rename = "lengthMm",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub length_mm: ::std::option::Option<f64>,
    ///The cable it is a core of; absent when none.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub cable: ::std::option::Option<::std::string::String>,
    ///Its core's name, `S` for the shield; absent when it is no core.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub core: ::std::option::Option<::std::string::String>,
    ///The group it is twisted with; absent when none.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub twist: ::std::option::Option<::std::string::String>,
    ///Whether it is meant to share its contact; absent when not.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub shared: ::std::option::Option<bool>,
    ///Why it is as it is; absent when unset.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub note: ::std::option::Option<::std::string::String>,
    ///The net it carries, by name; null when it has none.
    pub signal: ::std::option::Option<::std::string::String>,
    ///The system net it is part of; null when it is on none.
    pub net: ::std::option::Option<::std::string::String>,
    ///The gauge it takes, AWG; null when unknown or sized in mm².
    pub gauge: ::std::option::Option<i32>,
    ///The conductor's area it takes, mm²; null when unknown or sized in AWG.
    #[serde(rename = "sizeMm2")]
    pub size_mm2: ::std::option::Option<f64>,
    ///The MPN it is cut from; null when not chosen, or for a core.
    #[serde(rename = "cutFrom")]
    pub cut_from: ::std::option::Option<::std::string::String>,
    ///The diameter it takes, mm; null when unknown.
    #[serde(rename = "diameterMm")]
    pub diameter_mm: ::std::option::Option<f64>,
    ///The length to cut, mm; null when unknown.
    #[serde(rename = "cutMm")]
    pub cut_mm: ::std::option::Option<f64>,
    ///What a cut that follows the bundles is made of.
    pub lengths: SystemWireLengths,
    ///The pre-wired connector's end or the ready-made cable it is bought with, so that nobody cuts it from a reel; absent when none.
    #[serde(
        rename = "comesWith",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub comes_with: ::std::option::Option<::std::string::String>,
    ///Where the length comes from; null when unknown.
    #[serde(rename = "lengthBasis")]
    pub length_basis: ::std::option::Option<SystemWireLengthBasis>,
    ///The ids of the bundles it runs through, in order from its `a` end.
    pub route: ::std::vec::Vec<::std::string::String>,
    ///Which of the harness's parts it is in, from 1.
    pub assembly: ::std::num::NonZeroU64,
}
///Why a wire is proposed.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Why a wire is proposed.",
///  "type": "string",
///  "enum": [
///    "link",
///    "name",
///    "number"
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
pub enum SystemWireBasis {
    #[serde(rename = "link")]
    Link,
    #[serde(rename = "name")]
    Name,
    #[serde(rename = "number")]
    Number,
}
impl ::std::fmt::Display for SystemWireBasis {
    fn fmt(&self, f: &mut ::std::fmt::Formatter<'_>) -> ::std::fmt::Result {
        match *self {
            Self::Link => f.write_str("link"),
            Self::Name => f.write_str("name"),
            Self::Number => f.write_str("number"),
        }
    }
}
impl ::std::str::FromStr for SystemWireBasis {
    type Err = self::error::ConversionError;
    fn from_str(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        match value {
            "link" => Ok(Self::Link),
            "name" => Ok(Self::Name),
            "number" => Ok(Self::Number),
            _ => Err("invalid value".into()),
        }
    }
}
impl ::std::convert::TryFrom<&str> for SystemWireBasis {
    type Error = self::error::ConversionError;
    fn try_from(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<&::std::string::String> for SystemWireBasis {
    type Error = self::error::ConversionError;
    fn try_from(
        value: &::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<::std::string::String> for SystemWireBasis {
    type Error = self::error::ConversionError;
    fn try_from(
        value: ::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
///One end of a wire.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "One end of a wire.",
///  "type": "object",
///  "required": [
///    "at"
///  ],
///  "properties": {
///    "at": {
///      "description": "The harness end or node.",
///      "type": "string"
///    },
///    "cavity": {
///      "description": "The cavity, or a part's side; absent at a splice, terminal, lead or landing.",
///      "type": "string"
///    },
///    "land": {
///      "description": "How it finishes; absent when it takes a cavity.",
///      "$ref": "#/$defs/SystemHarnessLand"
///    },
///    "lengths": {
///      "description": "Its own lengths here; absent when it has none.",
///      "$ref": "#/$defs/SystemOwnLengths"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemWireEnd {
    ///The harness end or node.
    pub at: ::std::string::String,
    ///The cavity, or a part's side; absent at a splice, terminal, lead or landing.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub cavity: ::std::option::Option<::std::string::String>,
    ///How it finishes; absent when it takes a cavity.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub land: ::std::option::Option<SystemHarnessLand>,
    ///Its own lengths here; absent when it has none.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub lengths: ::std::option::Option<SystemOwnLengths>,
}
///Where a wire's length comes from.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Where a wire's length comes from.",
///  "type": "string",
///  "enum": [
///    "bought",
///    "typed",
///    "bundles"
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
pub enum SystemWireLengthBasis {
    #[serde(rename = "bought")]
    Bought,
    #[serde(rename = "typed")]
    Typed,
    #[serde(rename = "bundles")]
    Bundles,
}
impl ::std::fmt::Display for SystemWireLengthBasis {
    fn fmt(&self, f: &mut ::std::fmt::Formatter<'_>) -> ::std::fmt::Result {
        match *self {
            Self::Bought => f.write_str("bought"),
            Self::Typed => f.write_str("typed"),
            Self::Bundles => f.write_str("bundles"),
        }
    }
}
impl ::std::str::FromStr for SystemWireLengthBasis {
    type Err = self::error::ConversionError;
    fn from_str(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        match value {
            "bought" => Ok(Self::Bought),
            "typed" => Ok(Self::Typed),
            "bundles" => Ok(Self::Bundles),
            _ => Err("invalid value".into()),
        }
    }
}
impl ::std::convert::TryFrom<&str> for SystemWireLengthBasis {
    type Error = self::error::ConversionError;
    fn try_from(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<&::std::string::String> for SystemWireLengthBasis {
    type Error = self::error::ConversionError;
    fn try_from(
        value: &::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<::std::string::String> for SystemWireLengthBasis {
    type Error = self::error::ConversionError;
    fn try_from(
        value: ::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
///What a cut that follows the bundles is made of: the bundles, and the insertion, entry and extra at each end.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "What a cut that follows the bundles is made of: the bundles, and the insertion, entry and extra at each end.",
///  "type": "object",
///  "required": [
///    "a",
///    "b",
///    "bundlesMm"
///  ],
///  "properties": {
///    "a": {
///      "description": "At its `a` end.",
///      "$ref": "#/$defs/SystemEndLengths"
///    },
///    "b": {
///      "description": "At its `b` end.",
///      "$ref": "#/$defs/SystemEndLengths"
///    },
///    "bundlesMm": {
///      "description": "All the bundles the wire runs through, mm; null while one has no length, or it runs through none.",
///      "oneOf": [
///        {
///          "type": "number"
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
pub struct SystemWireLengths {
    ///All the bundles the wire runs through, mm; null while one has no length, or it runs through none.
    #[serde(rename = "bundlesMm")]
    pub bundles_mm: ::std::option::Option<f64>,
    ///At its `a` end.
    pub a: SystemEndLengths,
    ///At its `b` end.
    pub b: SystemEndLengths,
}
impl<'de> ::serde::Deserialize<'de> for SystemAcceptTo {
    #[allow(
        clippy::too_many_lines,
        reason = "generated: one dispatch arm per union variant"
    )]
    fn deserialize<D: ::serde::Deserializer<'de>>(
        deserializer: D,
    ) -> ::std::result::Result<Self, D::Error> {
        let value = <::serde_json::Value as ::serde::Deserialize>::deserialize(deserializer)?;
        if let Ok(inner) = ::serde_json::from_value::<::std::string::String>(value.clone()) {
            return Ok(Self::String(inner));
        }
        if let Ok(inner) = ::serde_json::from_value::<i32>(value.clone()) {
            return Ok(Self::Integer(inner));
        }
        Err(<D::Error as ::serde::de::Error>::custom(
            "data did not match any variant of untagged enum SystemAcceptTo",
        ))
    }
}
impl<'de> ::serde::Deserialize<'de> for SystemAction {
    #[allow(
        clippy::too_many_lines,
        reason = "generated: one dispatch arm per union variant"
    )]
    fn deserialize<D: ::serde::Deserializer<'de>>(
        deserializer: D,
    ) -> ::std::result::Result<Self, D::Error> {
        let value = <::serde_json::Value as ::serde::Deserialize>::deserialize(deserializer)?;
        if value.get("kind").and_then(::serde_json::Value::as_str) == Some("catalog-import") {
            return ::serde_json::from_value::<SystemImportAction>(value)
                .map(Self::ImportAction)
                .map_err(<D::Error as ::serde::de::Error>::custom);
        }
        if value.get("kind").and_then(::serde_json::Value::as_str) == Some("edit") {
            return ::serde_json::from_value::<SystemEditAction>(value)
                .map(Self::EditAction)
                .map_err(<D::Error as ::serde::de::Error>::custom);
        }
        Err(<D::Error as ::serde::de::Error>::custom(
            "data did not match any variant of untagged enum SystemAction",
        ))
    }
}
impl<'de> ::serde::Deserialize<'de> for SystemResult {
    #[allow(
        clippy::too_many_lines,
        reason = "generated: one dispatch arm per union variant"
    )]
    fn deserialize<D: ::serde::Deserializer<'de>>(
        deserializer: D,
    ) -> ::std::result::Result<Self, D::Error> {
        let value = <::serde_json::Value as ::serde::Deserialize>::deserialize(deserializer)?;
        if value.get("kind").and_then(::serde_json::Value::as_str) == Some("applied") {
            return ::serde_json::from_value::<SystemAppliedResult>(value)
                .map(Self::AppliedResult)
                .map_err(<D::Error as ::serde::de::Error>::custom);
        }
        if value.get("kind").and_then(::serde_json::Value::as_str) == Some("refused") {
            return ::serde_json::from_value::<SystemRefusedResult>(value)
                .map(Self::RefusedResult)
                .map_err(<D::Error as ::serde::de::Error>::custom);
        }
        if value.get("kind").and_then(::serde_json::Value::as_str) == Some("view") {
            return ::serde_json::from_value::<SystemViewResult>(value)
                .map(Self::ViewResult)
                .map_err(<D::Error as ::serde::de::Error>::custom);
        }
        if value.get("kind").and_then(::serde_json::Value::as_str) == Some("changes") {
            return ::serde_json::from_value::<SystemChangesResult>(value)
                .map(Self::ChangesResult)
                .map_err(<D::Error as ::serde::de::Error>::custom);
        }
        if value.get("kind").and_then(::serde_json::Value::as_str) == Some("revision") {
            return ::serde_json::from_value::<SystemRevisionResult>(value)
                .map(Self::RevisionResult)
                .map_err(<D::Error as ::serde::de::Error>::custom);
        }
        if value.get("kind").and_then(::serde_json::Value::as_str) == Some("trace") {
            return ::serde_json::from_value::<SystemTraceResult>(value)
                .map(Self::TraceResult)
                .map_err(<D::Error as ::serde::de::Error>::custom);
        }
        if value.get("kind").and_then(::serde_json::Value::as_str) == Some("nets") {
            return ::serde_json::from_value::<SystemNetsResult>(value)
                .map(Self::NetsResult)
                .map_err(<D::Error as ::serde::de::Error>::custom);
        }
        if value.get("kind").and_then(::serde_json::Value::as_str) == Some("cad") {
            return ::serde_json::from_value::<SystemCadResult>(value)
                .map(Self::CadResult)
                .map_err(<D::Error as ::serde::de::Error>::custom);
        }
        if value.get("kind").and_then(::serde_json::Value::as_str) == Some("assembly") {
            return ::serde_json::from_value::<SystemAssemblyResult>(value)
                .map(Self::AssemblyResult)
                .map_err(<D::Error as ::serde::de::Error>::custom);
        }
        Err(<D::Error as ::serde::de::Error>::custom(
            "data did not match any variant of untagged enum SystemResult",
        ))
    }
}
