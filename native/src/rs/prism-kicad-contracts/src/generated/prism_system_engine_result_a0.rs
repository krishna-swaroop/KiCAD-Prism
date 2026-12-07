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
///      "description": "The new commit or revision, or the new release number.",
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
    ///The new commit or revision, or the new release number.
    pub to: SystemAcceptTo,
}
///The new commit or revision, or the new release number.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "The new commit or revision, or the new release number.",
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
#[allow(
    clippy::large_enum_variant,
    reason = "generated: a union holds its variants inline, as the contract does"
)]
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
///What a connector accessory is.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "What a connector accessory is.",
///  "type": "string",
///  "enum": [
///    "backshell",
///    "boot",
///    "dust-cover",
///    "lock",
///    "seal",
///    "cavity-plug"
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
pub enum SystemAccessoryKind {
    #[serde(rename = "backshell")]
    Backshell,
    #[serde(rename = "boot")]
    Boot,
    #[serde(rename = "dust-cover")]
    DustCover,
    #[serde(rename = "lock")]
    Lock,
    #[serde(rename = "seal")]
    Seal,
    #[serde(rename = "cavity-plug")]
    CavityPlug,
}
impl ::std::fmt::Display for SystemAccessoryKind {
    fn fmt(&self, f: &mut ::std::fmt::Formatter<'_>) -> ::std::fmt::Result {
        match *self {
            Self::Backshell => f.write_str("backshell"),
            Self::Boot => f.write_str("boot"),
            Self::DustCover => f.write_str("dust-cover"),
            Self::Lock => f.write_str("lock"),
            Self::Seal => f.write_str("seal"),
            Self::CavityPlug => f.write_str("cavity-plug"),
        }
    }
}
impl ::std::str::FromStr for SystemAccessoryKind {
    type Err = self::error::ConversionError;
    fn from_str(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        match value {
            "backshell" => Ok(Self::Backshell),
            "boot" => Ok(Self::Boot),
            "dust-cover" => Ok(Self::DustCover),
            "lock" => Ok(Self::Lock),
            "seal" => Ok(Self::Seal),
            "cavity-plug" => Ok(Self::CavityPlug),
            _ => Err("invalid value".into()),
        }
    }
}
impl ::std::convert::TryFrom<&str> for SystemAccessoryKind {
    type Error = self::error::ConversionError;
    fn try_from(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<&::std::string::String> for SystemAccessoryKind {
    type Error = self::error::ConversionError;
    fn try_from(
        value: &::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<::std::string::String> for SystemAccessoryKind {
    type Error = self::error::ConversionError;
    fn try_from(
        value: ::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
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
///A pin mapping the system's author decided for a mate (D35).
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A pin mapping the system's author decided for a mate (D35).",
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
///How an authored mapping joins pins (D35).
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "How an authored mapping joins pins (D35).",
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
///One core of a cable.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "One core of a cable.",
///  "type": "object",
///  "required": [
///    "core",
///    "wire"
///  ],
///  "properties": {
///    "core": {
///      "description": "`1`, `2`… or `S` for the shield.",
///      "type": "string"
///    },
///    "wire": {
///      "description": "The wire.",
///      "type": "string"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemCableCore {
    ///`1`, `2`… or `S` for the shield.
    pub core: ::std::string::String,
    ///The wire.
    pub wire: ::std::string::String,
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
///    "to"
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
///    "harnesses": {
///      "description": "Harnesses ending on changed or removed connectors, sorted.",
///      "type": "array",
///      "items": {
///        "type": "string"
///      }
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
    ///Harnesses ending on changed or removed connectors, sorted.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub harnesses: ::std::option::Option<::std::vec::Vec<::std::string::String>>,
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
///      "description": "Whether the datum or a pad moved.",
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
    ///Whether the datum or a pad moved.
    #[serde(rename = "datumMoved")]
    pub datum_moved: bool,
}
///Emergent shared 3D routing corridor summary along an authored pathway.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Emergent shared 3D routing corridor summary along an authored pathway.",
///  "type": "object",
///  "required": [
///    "bundleIds",
///    "combinedOdMm",
///    "emcClasses",
///    "name",
///    "pathwayId"
///  ],
///  "properties": {
///    "bundleIds": {
///      "description": "Co-routed `harness/bundle` ids snapped along this pathway, in document order.",
///      "type": "array",
///      "items": {
///        "type": "string"
///      }
///    },
///    "combinedOdMm": {
///      "description": "Combined packed outer diameter of all co-routed bundles in mm.",
///      "type": "number"
///    },
///    "emcClasses": {
///      "description": "Distinct EMC signal classes present in this corridor, sorted lexicographically.",
///      "type": "array",
///      "items": {
///        "type": "string"
///      }
///    },
///    "emcConflict": {
///      "description": "Human-readable EMC co-routing conflict description; absent when clean.",
///      "type": "string"
///    },
///    "name": {
///      "description": "Pathway display name.",
///      "type": "string"
///    },
///    "pathwayId": {
///      "description": "Pathway id.",
///      "type": "string"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemCorridor {
    ///Pathway id.
    #[serde(rename = "pathwayId")]
    pub pathway_id: ::std::string::String,
    ///Pathway display name.
    pub name: ::std::string::String,
    ///Co-routed `harness/bundle` ids snapped along this pathway, in document order.
    #[serde(rename = "bundleIds")]
    pub bundle_ids: ::std::vec::Vec<::std::string::String>,
    ///Combined packed outer diameter of all co-routed bundles in mm.
    #[serde(rename = "combinedOdMm")]
    pub combined_od_mm: f64,
    ///Distinct EMC signal classes present in this corridor, sorted lexicographically.
    #[serde(rename = "emcClasses")]
    pub emc_classes: ::std::vec::Vec<::std::string::String>,
    ///Human-readable EMC co-routing conflict description; absent when clean.
    #[serde(
        rename = "emcConflict",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub emc_conflict: ::std::option::Option<::std::string::String>,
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
///What a bundle covering is.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "What a bundle covering is.",
///  "type": "string",
///  "enum": [
///    "sleeve",
///    "heat-shrink",
///    "tape",
///    "conduit",
///    "braid"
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
pub enum SystemCoveringKind {
    #[serde(rename = "sleeve")]
    Sleeve,
    #[serde(rename = "heat-shrink")]
    HeatShrink,
    #[serde(rename = "tape")]
    Tape,
    #[serde(rename = "conduit")]
    Conduit,
    #[serde(rename = "braid")]
    Braid,
}
impl ::std::fmt::Display for SystemCoveringKind {
    fn fmt(&self, f: &mut ::std::fmt::Formatter<'_>) -> ::std::fmt::Result {
        match *self {
            Self::Sleeve => f.write_str("sleeve"),
            Self::HeatShrink => f.write_str("heat-shrink"),
            Self::Tape => f.write_str("tape"),
            Self::Conduit => f.write_str("conduit"),
            Self::Braid => f.write_str("braid"),
        }
    }
}
impl ::std::str::FromStr for SystemCoveringKind {
    type Err = self::error::ConversionError;
    fn from_str(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        match value {
            "sleeve" => Ok(Self::Sleeve),
            "heat-shrink" => Ok(Self::HeatShrink),
            "tape" => Ok(Self::Tape),
            "conduit" => Ok(Self::Conduit),
            "braid" => Ok(Self::Braid),
            _ => Err("invalid value".into()),
        }
    }
}
impl ::std::convert::TryFrom<&str> for SystemCoveringKind {
    type Error = self::error::ConversionError;
    fn try_from(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<&::std::string::String> for SystemCoveringKind {
    type Error = self::error::ConversionError;
    fn try_from(
        value: &::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<::std::string::String> for SystemCoveringKind {
    type Error = self::error::ConversionError;
    fn try_from(
        value: ::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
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
///What a batch or a change does to the view (D25).
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "What a batch or a change does to the view (D25).",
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
///Set an end's housing and contact to the catalog's first proposals (PHASE2-DESIGN §5).
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Set an end's housing and contact to the catalog's first proposals (PHASE2-DESIGN §5).",
///  "type": "object",
///  "required": [
///    "kind",
///    "op"
///  ],
///  "properties": {
///    "kind": {
///      "description": "`set-harness-end-parts`: apply `op` as it is.",
///      "type": "string",
///      "const": "set-harness-end-parts"
///    },
///    "op": {
///      "description": "The op to apply.",
///      "$ref": "#/$defs/SystemEndPartsOp"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemEndPartsAction {
    ///`set-harness-end-parts`: apply `op` as it is.
    pub kind: ::std::string::String,
    ///The op to apply.
    pub op: SystemEndPartsOp,
}
///The `set-harness-end-parts` op an end-parts action carries.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "The `set-harness-end-parts` op an end-parts action carries.",
///  "type": "object",
///  "required": [
///    "end",
///    "harness",
///    "op"
///  ],
///  "properties": {
///    "contact": {
///      "description": "The proposed contact MPN; absent when the catalog proposes none.",
///      "type": "string"
///    },
///    "end": {
///      "description": "The harness end.",
///      "type": "string"
///    },
///    "harness": {
///      "description": "The harness.",
///      "type": "string"
///    },
///    "housing": {
///      "description": "The proposed housing MPN; absent when the catalog proposes none.",
///      "type": "string"
///    },
///    "op": {
///      "description": "The op.",
///      "type": "string",
///      "const": "set-harness-end-parts"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemEndPartsOp {
    ///The op.
    pub op: ::std::string::String,
    ///The harness.
    pub harness: ::std::string::String,
    ///The harness end.
    pub end: ::std::string::String,
    ///The proposed housing MPN; absent when the catalog proposes none.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub housing: ::std::option::Option<::std::string::String>,
    ///The proposed contact MPN; absent when the catalog proposes none.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub contact: ::std::option::Option<::std::string::String>,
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
///          "$ref": "#/$defs/SystemFindingAction"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "code": {
///      "description": "The finding code (PHASE1-DESIGN §6).",
///      "type": "string"
///    },
///    "fingerprint": {
///      "description": "SHA-256 prefix over the underlying fault payload; reopens stale acceptances when faults change.",
///      "type": "string"
///    },
///    "items": {
///      "description": "The ids it concerns, sorted.",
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
    ///The finding code (PHASE1-DESIGN §6).
    pub code: ::std::string::String,
    ///Its severity.
    pub severity: SystemSeverity,
    ///What is wrong.
    pub message: ::std::string::String,
    ///The ids it concerns, sorted.
    pub items: ::std::vec::Vec<::std::string::String>,
    ///What resolves it; null when only the user can.
    pub action: ::std::option::Option<SystemFindingAction>,
    ///Its acceptance; null when open.
    pub accepted: ::std::option::Option<SystemAcceptance>,
    ///SHA-256 prefix over the underlying fault payload; reopens stale acceptances when faults change.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub fingerprint: ::std::option::Option<::std::string::String>,
}
///What resolves a finding when Prism can do it for the user (D35).
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "What resolves a finding when Prism can do it for the user (D35).",
///  "oneOf": [
///    {
///      "description": "A catalog import.",
///      "$ref": "#/$defs/SystemImportAction"
///    },
///    {
///      "description": "Set an end's parts.",
///      "$ref": "#/$defs/SystemEndPartsAction"
///    },
///    {
///      "description": "Twist a pair.",
///      "$ref": "#/$defs/SystemMakeCableAction"
///    },
///    {
///      "description": "Place an occurrence.",
///      "$ref": "#/$defs/SystemSetPoseAction"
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
pub enum SystemFindingAction {
    ImportAction(SystemImportAction),
    EndPartsAction(SystemEndPartsAction),
    MakeCableAction(SystemMakeCableAction),
    SetPoseAction(SystemSetPoseAction),
}
impl ::std::convert::From<SystemImportAction> for SystemFindingAction {
    fn from(value: SystemImportAction) -> Self {
        Self::ImportAction(value)
    }
}
impl ::std::convert::From<SystemEndPartsAction> for SystemFindingAction {
    fn from(value: SystemEndPartsAction) -> Self {
        Self::EndPartsAction(value)
    }
}
impl ::std::convert::From<SystemMakeCableAction> for SystemFindingAction {
    fn from(value: SystemMakeCableAction) -> Self {
        Self::MakeCableAction(value)
    }
}
impl ::std::convert::From<SystemSetPoseAction> for SystemFindingAction {
    fn from(value: SystemSetPoseAction) -> Self {
        Self::SetPoseAction(value)
    }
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
///A harness as the view shows it (PHASE2-DESIGN §4).
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A harness as the view shows it (PHASE2-DESIGN §4).",
///  "type": "object",
///  "required": [
///    "assemblies",
///    "bom",
///    "bundles",
///    "cables",
///    "designators",
///    "ends",
///    "id",
///    "name",
///    "nodes",
///    "numbering",
///    "wires"
///  ],
///  "properties": {
///    "assemblies": {
///      "description": "Assemblies: the bundle graph cut at patch connectors, in number order from 1.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemHarnessAssembly"
///      }
///    },
///    "bom": {
///      "description": "Parts and wire per assembly, in order of first use: ends, patch connectors, then wire segments.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemHarnessBomLine"
///      }
///    },
///    "bundles": {
///      "description": "Bundles, in document order.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemHarnessBundle"
///      }
///    },
///    "cables": {
///      "description": "Cables and twisted groups (F7), in document order.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemHarnessCable"
///      }
///    },
///    "designators": {
///      "description": "Designators (F16): the keys are the harness's port, node, bundle, wire and cable ids, the values `C1`, `W3`, `CB1`…, keys in id order.",
///      "$ref": "#/$defs/RecordString"
///    },
///    "ends": {
///      "description": "Ends, in document order.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemHarnessEnd"
///      }
///    },
///    "id": {
///      "description": "The harness id.",
///      "type": "string"
///    },
///    "name": {
///      "description": "The harness name.",
///      "type": "string"
///    },
///    "nodes": {
///      "description": "Breakouts and patch connectors, in document order.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemHarnessNode"
///      }
///    },
///    "numbering": {
///      "description": "How the designators are numbered (F16).",
///      "$ref": "#/$defs/SystemHarnessNumbering"
///    },
///    "wires": {
///      "description": "Wires, in document order.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemHarnessWire"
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
    ///The harness id.
    pub id: ::std::string::String,
    ///The harness name.
    pub name: ::std::string::String,
    ///How the designators are numbered (F16).
    pub numbering: SystemHarnessNumbering,
    ///Designators (F16): the keys are the harness's port, node, bundle, wire and cable ids, the values `C1`, `W3`, `CB1`…, keys in id order.
    pub designators: RecordString,
    ///Ends, in document order.
    pub ends: ::std::vec::Vec<SystemHarnessEnd>,
    ///Breakouts and patch connectors, in document order.
    pub nodes: ::std::vec::Vec<SystemHarnessNode>,
    ///Bundles, in document order.
    pub bundles: ::std::vec::Vec<SystemHarnessBundle>,
    ///Wires, in document order.
    pub wires: ::std::vec::Vec<SystemHarnessWire>,
    ///Assemblies: the bundle graph cut at patch connectors, in number order from 1.
    pub assemblies: ::std::vec::Vec<SystemHarnessAssembly>,
    ///Cables and twisted groups (F7), in document order.
    pub cables: ::std::vec::Vec<SystemHarnessCable>,
    ///Parts and wire per assembly, in order of first use: ends, patch connectors, then wire segments.
    pub bom: ::std::vec::Vec<SystemHarnessBomLine>,
}
///A connector accessory (F6).
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A connector accessory (F6).",
///  "type": "object",
///  "required": [
///    "kind",
///    "mpn",
///    "qty"
///  ],
///  "properties": {
///    "kind": {
///      "description": "What it is.",
///      "$ref": "#/$defs/SystemAccessoryKind"
///    },
///    "mpn": {
///      "description": "The part.",
///      "type": "string"
///    },
///    "qty": {
///      "description": "How many: as typed, one by default; a cavity plug's is the end's unwired cavities.",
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
pub struct SystemHarnessAccessory {
    ///What it is.
    pub kind: SystemAccessoryKind,
    ///The part.
    pub mpn: ::std::string::String,
    ///How many: as typed, one by default; a cavity plug's is the end's unwired cavities.
    pub qty: i64,
}
///An assembly: what is built and tested as one piece.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "An assembly: what is built and tested as one piece.",
///  "type": "object",
///  "required": [
///    "ends",
///    "id",
///    "name",
///    "nodes",
///    "segments"
///  ],
///  "properties": {
///    "ends": {
///      "description": "End ids, in document order.",
///      "type": "array",
///      "items": {
///        "type": "string"
///      }
///    },
///    "id": {
///      "description": "`<harness>.a<n>`.",
///      "type": "string"
///    },
///    "name": {
///      "description": "`Assembly <n>`.",
///      "type": "string"
///    },
///    "nodes": {
///      "description": "Breakout ids, in document order.",
///      "type": "array",
///      "items": {
///        "type": "string"
///      }
///    },
///    "segments": {
///      "description": "Segment ids, in wire order.",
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
pub struct SystemHarnessAssembly {
    ///`<harness>.a<n>`.
    pub id: ::std::string::String,
    ///`Assembly <n>`.
    pub name: ::std::string::String,
    ///End ids, in document order.
    pub ends: ::std::vec::Vec<::std::string::String>,
    ///Breakout ids, in document order.
    pub nodes: ::std::vec::Vec<::std::string::String>,
    ///Segment ids, in wire order.
    pub segments: ::std::vec::Vec<::std::string::String>,
}
///One BOM line per assembly.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "One BOM line per assembly.",
///  "type": "object",
///  "required": [
///    "assembly",
///    "awg",
///    "colour",
///    "kind",
///    "mpn",
///    "quantity",
///    "refs",
///    "unit",
///    "unknownLength"
///  ],
///  "properties": {
///    "assembly": {
///      "description": "The assembly; null when unknown.",
///      "oneOf": [
///        {
///          "type": "string"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "awg": {
///      "description": "A wire line's gauge; null for parts or an unset gauge.",
///      "oneOf": [
///        {
///          "$ref": "#/$defs/Count"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "colour": {
///      "description": "A wire line's colour, `base` or `base/stripe`; null for parts or an unset colour.",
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
///      "description": "`housing`, `contact`, an accessory kind (`backshell`, `boot`, `dust-cover`, `lock`, `seal`, `cavity-plug`), `patch-plug`, `patch-receptacle`, `splice`, `wire`, `cable` or `covering`.",
///      "type": "string"
///    },
///    "mpn": {
///      "description": "The part or wire type MPN; null when unset.",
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
///      "description": "Pieces, or millimetres of wire or cable.",
///      "type": "number"
///    },
///    "refs": {
///      "description": "End, node or segment ids, in order of use.",
///      "type": "array",
///      "items": {
///        "type": "string"
///      }
///    },
///    "unit": {
///      "description": "`pcs` or `mm`.",
///      "type": "string"
///    },
///    "unknownLength": {
///      "description": "Wire segments whose length is still unknown.",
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
    ///The assembly; null when unknown.
    pub assembly: ::std::option::Option<::std::string::String>,
    ///`housing`, `contact`, an accessory kind (`backshell`, `boot`, `dust-cover`, `lock`, `seal`, `cavity-plug`), `patch-plug`, `patch-receptacle`, `splice`, `wire`, `cable` or `covering`.
    pub kind: ::std::string::String,
    ///The part or wire type MPN; null when unset.
    pub mpn: ::std::option::Option<::std::string::String>,
    ///Pieces, or millimetres of wire or cable.
    pub quantity: f64,
    ///`pcs` or `mm`.
    pub unit: ::std::string::String,
    ///A wire line's gauge; null for parts or an unset gauge.
    pub awg: ::std::option::Option<Count>,
    ///A wire line's colour, `base` or `base/stripe`; null for parts or an unset colour.
    pub colour: ::std::option::Option<::std::string::String>,
    ///End, node or segment ids, in order of use.
    pub refs: ::std::vec::Vec<::std::string::String>,
    ///Wire segments whose length is still unknown.
    #[serde(rename = "unknownLength")]
    pub unknown_length: Count,
}
///A bundle between two ends or nodes.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A bundle between two ends or nodes.",
///  "type": "object",
///  "required": [
///    "a",
///    "assembly",
///    "b",
///    "covering",
///    "id",
///    "lengthMm",
///    "lengthSource",
///    "minBendMm",
///    "pointsMm",
///    "routedMm",
///    "section",
///    "suggestedMm",
///    "usedMm",
///    "wires"
///  ],
///  "properties": {
///    "a": {
///      "description": "One end or node id.",
///      "type": "string"
///    },
///    "assembly": {
///      "description": "Its assembly; null when a patch connector is on both of its ends.",
///      "oneOf": [
///        {
///          "type": "string"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "b": {
///      "description": "The other end or node id.",
///      "type": "string"
///    },
///    "covering": {
///      "description": "Its covering (F6); null when bare.",
///      "oneOf": [
///        {
///          "$ref": "#/$defs/SystemHarnessCovering"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "id": {
///      "description": "The bundle id.",
///      "type": "string"
///    },
///    "lengthMm": {
///      "description": "Its typed length in mm; null until typed.",
///      "oneOf": [
///        {
///          "type": "number"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "lengthSource": {
///      "description": "Which length its wires use: typed wins over routed, routed over the suggested route (D55).",
///      "$ref": "#/$defs/SystemLengthSource"
///    },
///    "minBendMm": {
///      "description": "Its route's tightest turn radius in mm (D56); null when the route does not bend.",
///      "oneOf": [
///        {
///          "type": "number"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "pointsMm": {
///      "description": "The polyline in route order: the `a` anchor, each waypoint, then the `b` anchor; each point is `[x, y, z]` in mm in the root frame. Null while an anchor is not placed.",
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
///    },
///    "routedMm": {
///      "description": "Its route's polyline length in mm (D55); null without a route or with an end not placed.",
///      "oneOf": [
///        {
///          "type": "number"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "section": {
///      "description": "The packed cross section (F12), whose outline is the bundle OD the bend check uses; null when any member has no OD or no wire runs through.",
///      "oneOf": [
///        {
///          "$ref": "#/$defs/SystemHarnessSection"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "suggestedMm": {
///      "description": "For a bundle with no route: suggested waypoints in route order from `a` to `b`, each `[x, y, z]` in mm in the root frame, that leave each connector along its datum normal and keep clear of the placed bodies. Null when routed, while an anchor is not placed, or when no path is found. A suggestion is never a route; its length is used only while no length is typed (D55).",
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
///    },
///    "usedMm": {
///      "description": "The length its wires use in mm; null when none is known.",
///      "oneOf": [
///        {
///          "type": "number"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "wires": {
///      "description": "Wires routed through it, in document order.",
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
    ///The bundle id.
    pub id: ::std::string::String,
    ///One end or node id.
    pub a: ::std::string::String,
    ///The other end or node id.
    pub b: ::std::string::String,
    ///Its typed length in mm; null until typed.
    #[serde(rename = "lengthMm")]
    pub length_mm: ::std::option::Option<f64>,
    ///Its route's polyline length in mm (D55); null without a route or with an end not placed.
    #[serde(rename = "routedMm")]
    pub routed_mm: ::std::option::Option<f64>,
    ///Its route's tightest turn radius in mm (D56); null when the route does not bend.
    #[serde(rename = "minBendMm")]
    pub min_bend_mm: ::std::option::Option<f64>,
    ///The polyline in route order: the `a` anchor, each waypoint, then the `b` anchor; each point is `[x, y, z]` in mm in the root frame. Null while an anchor is not placed.
    #[serde(rename = "pointsMm")]
    pub points_mm: ::std::option::Option<::std::vec::Vec<::std::vec::Vec<f64>>>,
    ///For a bundle with no route: suggested waypoints in route order from `a` to `b`, each `[x, y, z]` in mm in the root frame, that leave each connector along its datum normal and keep clear of the placed bodies. Null when routed, while an anchor is not placed, or when no path is found. A suggestion is never a route; its length is used only while no length is typed (D55).
    #[serde(rename = "suggestedMm")]
    pub suggested_mm: ::std::option::Option<::std::vec::Vec<::std::vec::Vec<f64>>>,
    ///Which length its wires use: typed wins over routed, routed over the suggested route (D55).
    #[serde(rename = "lengthSource")]
    pub length_source: SystemLengthSource,
    ///The length its wires use in mm; null when none is known.
    #[serde(rename = "usedMm")]
    pub used_mm: ::std::option::Option<f64>,
    ///Its assembly; null when a patch connector is on both of its ends.
    pub assembly: ::std::option::Option<::std::string::String>,
    ///Wires routed through it, in document order.
    pub wires: ::std::vec::Vec<::std::string::String>,
    ///Its covering (F6); null when bare.
    pub covering: ::std::option::Option<SystemHarnessCovering>,
    ///The packed cross section (F12), whose outline is the bundle OD the bend check uses; null when any member has no OD or no wire runs through.
    pub section: ::std::option::Option<SystemHarnessSection>,
}
///A cable or twisted group (F7) and its cores.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A cable or twisted group (F7) and its cores.",
///  "type": "object",
///  "required": [
///    "cores",
///    "id",
///    "jacket",
///    "lengthMm",
///    "mpn",
///    "name",
///    "shield"
///  ],
///  "properties": {
///    "cores": {
///      "description": "Cores in number order, the shield last.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemCableCore"
///      }
///    },
///    "id": {
///      "description": "The cable id.",
///      "type": "string"
///    },
///    "jacket": {
///      "description": "Jacketed; false for wires twisted together.",
///      "type": "boolean"
///    },
///    "lengthMm": {
///      "description": "The longest core's length; null while no core's length is known.",
///      "oneOf": [
///        {
///          "type": "number"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "mpn": {
///      "description": "The cable MPN; null when unset.",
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
///      "description": "The cable name.",
///      "type": "string"
///    },
///    "shield": {
///      "description": "It has a shield, wired as core `S`.",
///      "type": "boolean"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemHarnessCable {
    ///The cable id.
    pub id: ::std::string::String,
    ///The cable name.
    pub name: ::std::string::String,
    ///Jacketed; false for wires twisted together.
    pub jacket: bool,
    ///It has a shield, wired as core `S`.
    pub shield: bool,
    ///The cable MPN; null when unset.
    pub mpn: ::std::option::Option<::std::string::String>,
    ///Cores in number order, the shield last.
    pub cores: ::std::vec::Vec<SystemCableCore>,
    ///The longest core's length; null while no core's length is known.
    #[serde(rename = "lengthMm")]
    pub length_mm: ::std::option::Option<f64>,
}
///A cavity: the pin it mates with, and the wire on it.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A cavity: the pin it mates with, and the wire on it.",
///  "type": "object",
///  "required": [
///    "atMm",
///    "contact",
///    "name",
///    "net",
///    "number",
///    "pads",
///    "type",
///    "wire"
///  ],
///  "properties": {
///    "atMm": {
///      "description": "Its first pad on the board connector's mating face, ordered `[x, y, z]`, in the root frame, mm: where its wire terminates in 3D. Null while unplaced or without a footprint or datum.",
///      "oneOf": [
///        {
///          "type": "array",
///          "items": {
///            "type": "number"
///          }
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "contact": {
///      "description": "The cavity's own contact MPN (F6); null when it takes the end's.",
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
///    "pads": {
///      "description": "Its pads' centres in the board connector's footprint frame, mm (F13), in footprint pad order; empty for a device or package port.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemHarnessPadCentre"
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
///    },
///    "wire": {
///      "description": "The wire id; null when the cavity is empty.",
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
pub struct SystemHarnessCavity {
    ///The pin number.
    pub number: ::std::string::String,
    ///The pin name; null when the source has none.
    pub name: ::std::option::Option<::std::string::String>,
    ///The electrical type; null when the source has none.
    #[serde(rename = "type")]
    pub type_: ::std::option::Option<::std::string::String>,
    ///The board net; null for a device pin or an unconnected one.
    pub net: ::std::option::Option<::std::string::String>,
    ///The wire id; null when the cavity is empty.
    pub wire: ::std::option::Option<::std::string::String>,
    ///The cavity's own contact MPN (F6); null when it takes the end's.
    pub contact: ::std::option::Option<::std::string::String>,
    ///Its pads' centres in the board connector's footprint frame, mm (F13), in footprint pad order; empty for a device or package port.
    pub pads: ::std::vec::Vec<SystemHarnessPadCentre>,
    ///Its first pad on the board connector's mating face, ordered `[x, y, z]`, in the root frame, mm: where its wire terminates in 3D. Null while unplaced or without a footprint or datum.
    #[serde(rename = "atMm")]
    pub at_mm: ::std::option::Option<::std::vec::Vec<f64>>,
}
///A bundle's covering along its length (F6).
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A bundle's covering along its length (F6).",
///  "type": "object",
///  "required": [
///    "kind",
///    "mpn"
///  ],
///  "properties": {
///    "kind": {
///      "description": "What it is.",
///      "$ref": "#/$defs/SystemCoveringKind"
///    },
///    "mpn": {
///      "description": "The part; null until chosen.",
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
pub struct SystemHarnessCovering {
    ///What it is.
    pub kind: SystemCoveringKind,
    ///The part; null until chosen.
    pub mpn: ::std::option::Option<::std::string::String>,
}
///A harness end and the connector it mates with.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A harness end and the connector it mates with.",
///  "type": "object",
///  "required": [
///    "accessories",
///    "assembly",
///    "backshell",
///    "cavities",
///    "conn",
///    "contact",
///    "housing",
///    "id",
///    "mount",
///    "mpn",
///    "occ",
///    "occurrence",
///    "pose",
///    "proposals",
///    "side",
///    "status",
///    "subport"
///  ],
///  "properties": {
///    "accessories": {
///      "description": "The connector's other parts (F6), in kind order.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemHarnessAccessory"
///      }
///    },
///    "assembly": {
///      "description": "The assembly the end belongs to.",
///      "type": "string"
///    },
///    "backshell": {
///      "description": "The backshell accessory's MPN; null when none.",
///      "oneOf": [
///        {
///          "type": "string"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "cavities": {
///      "description": "Every pin of the connector, or of its sub-port, in connector order, with the wire on its cavity.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemHarnessCavity"
///      }
///    },
///    "conn": {
///      "description": "The connector name; empty while the end is unbound.",
///      "type": "string"
///    },
///    "contact": {
///      "description": "The contact MPN; null until chosen.",
///      "oneOf": [
///        {
///          "type": "string"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "housing": {
///      "description": "The housing MPN; null until chosen.",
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
///      "description": "The end id, unique in its harness: a port of the harness block.",
///      "type": "string"
///    },
///    "mount": {
///      "description": "The connector's mount; null when unknown.",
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
///    "occ": {
///      "description": "The occurrence id; empty while the end is unbound.",
///      "type": "string"
///    },
///    "occurrence": {
///      "description": "The occurrence's name; empty while the end is unbound.",
///      "type": "string"
///    },
///    "path": {
///      "description": "Where a nested package's port comes from inside it, in nesting order, outermost first (F20); absent for a board's or device's connector.",
///      "type": "array",
///      "items": {
///        "type": "string"
///      }
///    },
///    "pose": {
///      "description": "The board connector's mating datum in the system's root frame (D-H13), where the harness connector sits; null while the occurrence is unplaced or the part has no datum.",
///      "oneOf": [
///        {
///          "$ref": "#/$defs/SystemDatum"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "proposals": {
///      "description": "Parts the catalog proposes, best first.",
///      "$ref": "#/$defs/SystemHarnessProposals"
///    },
///    "side": {
///      "description": "The block side the port sits on.",
///      "$ref": "#/$defs/SystemHarnessEndSide"
///    },
///    "status": {
///      "description": "Whether the connector was found.",
///      "$ref": "#/$defs/SystemHarnessEndStatus"
///    },
///    "subport": {
///      "description": "The sub-port the end binds (D-H11); null when it binds the whole connector or nothing.",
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
pub struct SystemHarnessEnd {
    ///The end id, unique in its harness: a port of the harness block.
    pub id: ::std::string::String,
    ///The occurrence id; empty while the end is unbound.
    pub occ: ::std::string::String,
    ///The occurrence's name; empty while the end is unbound.
    pub occurrence: ::std::string::String,
    ///The connector name; empty while the end is unbound.
    pub conn: ::std::string::String,
    ///The sub-port the end binds (D-H11); null when it binds the whole connector or nothing.
    pub subport: ::std::option::Option<::std::string::String>,
    ///Where a nested package's port comes from inside it, in nesting order, outermost first (F20); absent for a board's or device's connector.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub path: ::std::option::Option<::std::vec::Vec<::std::string::String>>,
    ///The block side the port sits on.
    pub side: SystemHarnessEndSide,
    ///Whether the connector was found.
    pub status: SystemHarnessEndStatus,
    ///The connector's MPN; null when it has none.
    pub mpn: ::std::option::Option<::std::string::String>,
    ///The connector's mount; null when unknown.
    pub mount: ::std::option::Option<::std::string::String>,
    ///The housing MPN; null until chosen.
    pub housing: ::std::option::Option<::std::string::String>,
    ///The contact MPN; null until chosen.
    pub contact: ::std::option::Option<::std::string::String>,
    ///The backshell accessory's MPN; null when none.
    pub backshell: ::std::option::Option<::std::string::String>,
    ///The connector's other parts (F6), in kind order.
    pub accessories: ::std::vec::Vec<SystemHarnessAccessory>,
    ///Parts the catalog proposes, best first.
    pub proposals: SystemHarnessProposals,
    ///The assembly the end belongs to.
    pub assembly: ::std::string::String,
    ///Every pin of the connector, or of its sub-port, in connector order, with the wire on its cavity.
    pub cavities: ::std::vec::Vec<SystemHarnessCavity>,
    ///The board connector's mating datum in the system's root frame (D-H13), where the harness connector sits; null while the occurrence is unplaced or the part has no datum.
    pub pose: ::std::option::Option<SystemDatum>,
}
///A side of the harness block.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A side of the harness block.",
///  "type": "string",
///  "enum": [
///    "left",
///    "right"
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
pub enum SystemHarnessEndSide {
    #[serde(rename = "left")]
    Left,
    #[serde(rename = "right")]
    Right,
}
impl ::std::fmt::Display for SystemHarnessEndSide {
    fn fmt(&self, f: &mut ::std::fmt::Formatter<'_>) -> ::std::fmt::Result {
        match *self {
            Self::Left => f.write_str("left"),
            Self::Right => f.write_str("right"),
        }
    }
}
impl ::std::str::FromStr for SystemHarnessEndSide {
    type Err = self::error::ConversionError;
    fn from_str(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        match value {
            "left" => Ok(Self::Left),
            "right" => Ok(Self::Right),
            _ => Err("invalid value".into()),
        }
    }
}
impl ::std::convert::TryFrom<&str> for SystemHarnessEndSide {
    type Error = self::error::ConversionError;
    fn try_from(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<&::std::string::String> for SystemHarnessEndSide {
    type Error = self::error::ConversionError;
    fn try_from(
        value: &::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<::std::string::String> for SystemHarnessEndSide {
    type Error = self::error::ConversionError;
    fn try_from(
        value: ::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
///Whether an end's connector was found.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Whether an end's connector was found.",
///  "type": "string",
///  "enum": [
///    "ok",
///    "missing",
///    "unknown",
///    "unbound"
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
pub enum SystemHarnessEndStatus {
    #[serde(rename = "ok")]
    Ok,
    #[serde(rename = "missing")]
    Missing,
    #[serde(rename = "unknown")]
    Unknown,
    #[serde(rename = "unbound")]
    Unbound,
}
impl ::std::fmt::Display for SystemHarnessEndStatus {
    fn fmt(&self, f: &mut ::std::fmt::Formatter<'_>) -> ::std::fmt::Result {
        match *self {
            Self::Ok => f.write_str("ok"),
            Self::Missing => f.write_str("missing"),
            Self::Unknown => f.write_str("unknown"),
            Self::Unbound => f.write_str("unbound"),
        }
    }
}
impl ::std::str::FromStr for SystemHarnessEndStatus {
    type Err = self::error::ConversionError;
    fn from_str(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        match value {
            "ok" => Ok(Self::Ok),
            "missing" => Ok(Self::Missing),
            "unknown" => Ok(Self::Unknown),
            "unbound" => Ok(Self::Unbound),
            _ => Err("invalid value".into()),
        }
    }
}
impl ::std::convert::TryFrom<&str> for SystemHarnessEndStatus {
    type Error = self::error::ConversionError;
    fn try_from(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<&::std::string::String> for SystemHarnessEndStatus {
    type Error = self::error::ConversionError;
    fn try_from(
        value: &::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<::std::string::String> for SystemHarnessEndStatus {
    type Error = self::error::ConversionError;
    fn try_from(
        value: ::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
///A breakout or a patch connector.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A breakout or a patch connector.",
///  "type": "object",
///  "required": [
///    "assemblies",
///    "id",
///    "kind",
///    "mpn",
///    "name",
///    "plug",
///    "receptacle",
///    "used",
///    "ways"
///  ],
///  "properties": {
///    "assemblies": {
///      "description": "A patch's two assemblies, in order plug side first; a breakout's or splice's one.",
///      "type": "array",
///      "items": {
///        "type": "string"
///      }
///    },
///    "id": {
///      "description": "The node id.",
///      "type": "string"
///    },
///    "kind": {
///      "description": "`breakout`, `patch` or `splice`.",
///      "type": "string"
///    },
///    "mpn": {
///      "description": "A splice's MPN; null otherwise or when unset.",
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
///      "description": "The node name.",
///      "type": "string"
///    },
///    "plug": {
///      "description": "The patch plug MPN; null when unset.",
///      "oneOf": [
///        {
///          "type": "string"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "receptacle": {
///      "description": "The patch receptacle MPN; null when unset.",
///      "oneOf": [
///        {
///          "type": "string"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "used": {
///      "description": "Wires through it, or meeting at a splice.",
///      "$ref": "#/$defs/Count"
///    },
///    "ways": {
///      "description": "A patch connector's ways; null otherwise or when unset.",
///      "oneOf": [
///        {
///          "$ref": "#/$defs/Count"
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
pub struct SystemHarnessNode {
    ///The node id.
    pub id: ::std::string::String,
    ///`breakout`, `patch` or `splice`.
    pub kind: ::std::string::String,
    ///The node name.
    pub name: ::std::string::String,
    ///A patch connector's ways; null otherwise or when unset.
    pub ways: ::std::option::Option<Count>,
    ///The patch plug MPN; null when unset.
    pub plug: ::std::option::Option<::std::string::String>,
    ///The patch receptacle MPN; null when unset.
    pub receptacle: ::std::option::Option<::std::string::String>,
    ///A splice's MPN; null otherwise or when unset.
    pub mpn: ::std::option::Option<::std::string::String>,
    ///Wires through it, or meeting at a splice.
    pub used: Count,
    ///A patch's two assemblies, in order plug side first; a breakout's or splice's one.
    pub assemblies: ::std::vec::Vec<::std::string::String>,
}
///How a harness numbers its designators (F16).
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "How a harness numbers its designators (F16).",
///  "type": "string",
///  "enum": [
///    "static",
///    "position"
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
pub enum SystemHarnessNumbering {
    #[serde(rename = "static")]
    Static,
    #[serde(rename = "position")]
    Position,
}
impl ::std::fmt::Display for SystemHarnessNumbering {
    fn fmt(&self, f: &mut ::std::fmt::Formatter<'_>) -> ::std::fmt::Result {
        match *self {
            Self::Static => f.write_str("static"),
            Self::Position => f.write_str("position"),
        }
    }
}
impl ::std::str::FromStr for SystemHarnessNumbering {
    type Err = self::error::ConversionError;
    fn from_str(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        match value {
            "static" => Ok(Self::Static),
            "position" => Ok(Self::Position),
            _ => Err("invalid value".into()),
        }
    }
}
impl ::std::convert::TryFrom<&str> for SystemHarnessNumbering {
    type Error = self::error::ConversionError;
    fn try_from(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<&::std::string::String> for SystemHarnessNumbering {
    type Error = self::error::ConversionError;
    fn try_from(
        value: &::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<::std::string::String> for SystemHarnessNumbering {
    type Error = self::error::ConversionError;
    fn try_from(
        value: ::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
///A pad centre, `[x, y]` in mm.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A pad centre, `[x, y]` in mm.",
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
pub struct SystemHarnessPadCentre(pub [f64; 2usize]);
impl ::std::ops::Deref for SystemHarnessPadCentre {
    type Target = [f64; 2usize];
    fn deref(&self) -> &[f64; 2usize] {
        &self.0
    }
}
impl ::std::convert::From<SystemHarnessPadCentre> for [f64; 2usize] {
    fn from(value: SystemHarnessPadCentre) -> Self {
        value.0
    }
}
impl ::std::convert::From<[f64; 2usize]> for SystemHarnessPadCentre {
    fn from(value: [f64; 2usize]) -> Self {
        Self(value)
    }
}
///Parts the catalog proposes for an end.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Parts the catalog proposes for an end.",
///  "type": "object",
///  "required": [
///    "contact",
///    "housing"
///  ],
///  "properties": {
///    "contact": {
///      "description": "Contact MPNs, best first (ordered by preference).",
///      "type": "array",
///      "items": {
///        "type": "string"
///      }
///    },
///    "housing": {
///      "description": "Housing MPNs, best first (ordered by preference).",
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
pub struct SystemHarnessProposals {
    ///Housing MPNs, best first (ordered by preference).
    pub housing: ::std::vec::Vec<::std::string::String>,
    ///Contact MPNs, best first (ordered by preference).
    pub contact: ::std::vec::Vec<::std::string::String>,
}
///A bundle's cross section (F12): its members packed in the smallest circle found.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A bundle's cross section (F12): its members packed in the smallest circle found.",
///  "type": "object",
///  "required": [
///    "members",
///    "packedMm"
///  ],
///  "properties": {
///    "members": {
///      "description": "The members, ordered largest first, then by id.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemHarnessSectionMember"
///      }
///    },
///    "packedMm": {
///      "description": "The outline's diameter: the bundle OD, mm.",
///      "type": "number"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemHarnessSection {
    ///The outline's diameter: the bundle OD, mm.
    #[serde(rename = "packedMm")]
    pub packed_mm: f64,
    ///The members, ordered largest first, then by id.
    pub members: ::std::vec::Vec<SystemHarnessSectionMember>,
}
///What a cross-section member is.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "What a cross-section member is.",
///  "type": "string",
///  "enum": [
///    "wire",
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
pub enum SystemHarnessSectionKind {
    #[serde(rename = "wire")]
    Wire,
    #[serde(rename = "cable")]
    Cable,
    #[serde(rename = "twist")]
    Twist,
}
impl ::std::fmt::Display for SystemHarnessSectionKind {
    fn fmt(&self, f: &mut ::std::fmt::Formatter<'_>) -> ::std::fmt::Result {
        match *self {
            Self::Wire => f.write_str("wire"),
            Self::Cable => f.write_str("cable"),
            Self::Twist => f.write_str("twist"),
        }
    }
}
impl ::std::str::FromStr for SystemHarnessSectionKind {
    type Err = self::error::ConversionError;
    fn from_str(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        match value {
            "wire" => Ok(Self::Wire),
            "cable" => Ok(Self::Cable),
            "twist" => Ok(Self::Twist),
            _ => Err("invalid value".into()),
        }
    }
}
impl ::std::convert::TryFrom<&str> for SystemHarnessSectionKind {
    type Error = self::error::ConversionError;
    fn try_from(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<&::std::string::String> for SystemHarnessSectionKind {
    type Error = self::error::ConversionError;
    fn try_from(
        value: &::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<::std::string::String> for SystemHarnessSectionKind {
    type Error = self::error::ConversionError;
    fn try_from(
        value: ::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
///One circle of a cross section: a wire, or a cable with the wires it carries here.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "One circle of a cross section: a wire, or a cable with the wires it carries here.",
///  "type": "object",
///  "required": [
///    "dMm",
///    "id",
///    "kind",
///    "layMm",
///    "wires",
///    "xMm",
///    "yMm"
///  ],
///  "properties": {
///    "dMm": {
///      "description": "Its outer diameter, mm.",
///      "type": "number"
///    },
///    "id": {
///      "description": "The wire id, the harness cable id, or `MPN#n` for a catalog cable part.",
///      "type": "string"
///    },
///    "kind": {
///      "description": "A wire or a cable.",
///      "$ref": "#/$defs/SystemHarnessSectionKind"
///    },
///    "layMm": {
///      "description": "A twist's lay length, mm; null when unset or not a twist.",
///      "oneOf": [
///        {
///          "type": "number"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "wires": {
///      "description": "The wires it carries, in the order they run through the bundle.",
///      "type": "array",
///      "items": {
///        "type": "string"
///      }
///    },
///    "xMm": {
///      "description": "Its centre's x about the outline's centre, mm.",
///      "type": "number"
///    },
///    "yMm": {
///      "description": "Its centre's y about the outline's centre, mm.",
///      "type": "number"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemHarnessSectionMember {
    ///A wire or a cable.
    pub kind: SystemHarnessSectionKind,
    ///The wire id, the harness cable id, or `MPN#n` for a catalog cable part.
    pub id: ::std::string::String,
    ///The wires it carries, in the order they run through the bundle.
    pub wires: ::std::vec::Vec<::std::string::String>,
    ///Its outer diameter, mm.
    #[serde(rename = "dMm")]
    pub d_mm: f64,
    ///Its centre's x about the outline's centre, mm.
    #[serde(rename = "xMm")]
    pub x_mm: f64,
    ///Its centre's y about the outline's centre, mm.
    #[serde(rename = "yMm")]
    pub y_mm: f64,
    ///A twist's lay length, mm; null when unset or not a twist.
    #[serde(rename = "layMm")]
    pub lay_mm: ::std::option::Option<f64>,
}
///A wire's piece inside one assembly.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A wire's piece inside one assembly.",
///  "type": "object",
///  "required": [
///    "assembly",
///    "bundles",
///    "from",
///    "id",
///    "lengthMm",
///    "to"
///  ],
///  "properties": {
///    "assembly": {
///      "description": "Its assembly; null when it runs only between patch connectors.",
///      "oneOf": [
///        {
///          "type": "string"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "bundles": {
///      "description": "Bundle ids, in route order.",
///      "type": "array",
///      "items": {
///        "type": "string"
///      }
///    },
///    "from": {
///      "description": "Where it starts.",
///      "$ref": "#/$defs/SystemHarnessSegmentPoint"
///    },
///    "id": {
///      "description": "`w1` when no patch splits the wire, else `w1.1`, `w1.2`, …",
///      "type": "string"
///    },
///    "lengthMm": {
///      "description": "Its length in mm; null until every bundle on it has one.",
///      "oneOf": [
///        {
///          "type": "number"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "to": {
///      "description": "Where it ends.",
///      "$ref": "#/$defs/SystemHarnessSegmentPoint"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemHarnessSegment {
    ///`w1` when no patch splits the wire, else `w1.1`, `w1.2`, …
    pub id: ::std::string::String,
    ///Where it starts.
    pub from: SystemHarnessSegmentPoint,
    ///Where it ends.
    pub to: SystemHarnessSegmentPoint,
    ///Bundle ids, in route order.
    pub bundles: ::std::vec::Vec<::std::string::String>,
    ///Its assembly; null when it runs only between patch connectors.
    pub assembly: ::std::option::Option<::std::string::String>,
    ///Its length in mm; null until every bundle on it has one.
    #[serde(rename = "lengthMm")]
    pub length_mm: ::std::option::Option<f64>,
}
///A point of a wire segment: an end or node, and the cavity there.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A point of a wire segment: an end or node, and the cavity there.",
///  "type": "object",
///  "required": [
///    "cavity",
///    "point"
///  ],
///  "properties": {
///    "cavity": {
///      "description": "The cavity.",
///      "type": "string"
///    },
///    "point": {
///      "description": "The end or node id.",
///      "type": "string"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemHarnessSegmentPoint {
    ///The end or node id.
    pub point: ::std::string::String,
    ///The cavity.
    pub cavity: ::std::string::String,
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
///A wire from cavity to cavity.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A wire from cavity to cavity.",
///  "type": "object",
///  "required": [
///    "a",
///    "awg",
///    "b",
///    "cable",
///    "colour",
///    "conductorMm",
///    "id",
///    "lengthMm",
///    "lengthSource",
///    "net",
///    "odMm",
///    "route",
///    "segments",
///    "signal",
///    "signalTyped",
///    "spec",
///    "type"
///  ],
///  "properties": {
///    "a": {
///      "description": "The A end.",
///      "$ref": "#/$defs/SystemHarnessWireEnd"
///    },
///    "awg": {
///      "description": "The gauge; null when unset.",
///      "oneOf": [
///        {
///          "$ref": "#/$defs/Count"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "b": {
///      "description": "The B end.",
///      "$ref": "#/$defs/SystemHarnessWireEnd"
///    },
///    "cable": {
///      "description": "The cable it is a core of; null when loose.",
///      "oneOf": [
///        {
///          "$ref": "#/$defs/SystemWireCable"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "colour": {
///      "description": "The colour; null when unset.",
///      "oneOf": [
///        {
///          "$ref": "#/$defs/SystemWireColour"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "conductorMm": {
///      "description": "The conductor's diameter, mm; null without a gauge or strand data.",
///      "oneOf": [
///        {
///          "type": "number"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "currentA": {
///      "description": "Optional design load current carried by this wire, in amps.",
///      "type": "number"
///    },
///    "id": {
///      "description": "The wire id.",
///      "type": "string"
///    },
///    "lengthMm": {
///      "description": "The whole length in mm; null until known.",
///      "oneOf": [
///        {
///          "type": "number"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "lengthSource": {
///      "description": "`typed` when every bundle on its route is typed, `routed` when any is routed, `suggested` when any follows a suggested route, else `none`.",
///      "$ref": "#/$defs/SystemLengthSource"
///    },
///    "net": {
///      "description": "The system net id; null when a pin is missing.",
///      "oneOf": [
///        {
///          "type": "string"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "odMm": {
///      "description": "The outer diameter, mm: the type part's, else conductor and wall; null without either.",
///      "oneOf": [
///        {
///          "type": "number"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "route": {
///      "description": "Bundle ids, in order from A to B; null when the ends are not joined.",
///      "oneOf": [
///        {
///          "type": "array",
///          "items": {
///            "type": "string"
///          }
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "segments": {
///      "description": "Its pieces per assembly, in order from A to B.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemHarnessSegment"
///      }
///    },
///    "signal": {
///      "description": "The typed signal, else the nets' shared short name, else both, else the pin names.",
///      "type": "string"
///    },
///    "signalTyped": {
///      "description": "The signal was typed on the wire (F10).",
///      "type": "boolean"
///    },
///    "spec": {
///      "description": "Its construction over the harness default's (F21); null when neither gives one.",
///      "oneOf": [
///        {
///          "$ref": "#/$defs/SystemWireSpec"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "type": {
///      "description": "The wire type MPN; null when unset.",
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
pub struct SystemHarnessWire {
    ///The wire id.
    pub id: ::std::string::String,
    ///The A end.
    pub a: SystemHarnessWireEnd,
    ///The B end.
    pub b: SystemHarnessWireEnd,
    ///The typed signal, else the nets' shared short name, else both, else the pin names.
    pub signal: ::std::string::String,
    ///The signal was typed on the wire (F10).
    #[serde(rename = "signalTyped")]
    pub signal_typed: bool,
    ///The system net id; null when a pin is missing.
    pub net: ::std::option::Option<::std::string::String>,
    ///The gauge; null when unset.
    pub awg: ::std::option::Option<Count>,
    ///The colour; null when unset.
    pub colour: ::std::option::Option<SystemWireColour>,
    ///The wire type MPN; null when unset.
    #[serde(rename = "type")]
    pub type_: ::std::option::Option<::std::string::String>,
    ///Its construction over the harness default's (F21); null when neither gives one.
    pub spec: ::std::option::Option<SystemWireSpec>,
    ///The conductor's diameter, mm; null without a gauge or strand data.
    #[serde(rename = "conductorMm")]
    pub conductor_mm: ::std::option::Option<f64>,
    ///The outer diameter, mm: the type part's, else conductor and wall; null without either.
    #[serde(rename = "odMm")]
    pub od_mm: ::std::option::Option<f64>,
    ///The cable it is a core of; null when loose.
    pub cable: ::std::option::Option<SystemWireCable>,
    ///Bundle ids, in order from A to B; null when the ends are not joined.
    pub route: ::std::option::Option<::std::vec::Vec<::std::string::String>>,
    ///Its pieces per assembly, in order from A to B.
    pub segments: ::std::vec::Vec<SystemHarnessSegment>,
    ///The whole length in mm; null until known.
    #[serde(rename = "lengthMm")]
    pub length_mm: ::std::option::Option<f64>,
    ///`typed` when every bundle on its route is typed, `routed` when any is routed, `suggested` when any follows a suggested route, else `none`.
    #[serde(rename = "lengthSource")]
    pub length_source: SystemLengthSource,
    ///Optional design load current carried by this wire, in amps.
    #[serde(
        rename = "currentA",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub current_a: ::std::option::Option<f64>,
}
///One end of a wire with the pin it lands on.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "One end of a wire with the pin it lands on.",
///  "type": "object",
///  "required": [
///    "cavity",
///    "conn",
///    "end",
///    "occ",
///    "pin",
///    "termination"
///  ],
///  "properties": {
///    "cavity": {
///      "description": "The cavity: the mated connector's pin number; empty at a splice or a termination.",
///      "type": "string"
///    },
///    "conn": {
///      "description": "The connector name; empty at a splice.",
///      "type": "string"
///    },
///    "end": {
///      "description": "The end id, or the splice node id.",
///      "type": "string"
///    },
///    "occ": {
///      "description": "The occurrence id; empty at a splice.",
///      "type": "string"
///    },
///    "pin": {
///      "description": "The pin; null when the connector has no such pin.",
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
///      "description": "Where the end lands without a cavity; null when it takes a cavity or a splice.",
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
pub struct SystemHarnessWireEnd {
    ///The end id, or the splice node id.
    pub end: ::std::string::String,
    ///The occurrence id; empty at a splice.
    pub occ: ::std::string::String,
    ///The connector name; empty at a splice.
    pub conn: ::std::string::String,
    ///The cavity: the mated connector's pin number; empty at a splice or a termination.
    pub cavity: ::std::string::String,
    ///Where the end lands without a cavity; null when it takes a cavity or a splice.
    pub termination: ::std::option::Option<SystemHarnessTermination>,
    ///The pin; null when the connector has no such pin.
    pub pin: ::std::option::Option<SystemPin>,
}
///A catalog import that resolves a finding (D35).
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A catalog import that resolves a finding (D35).",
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
///Where a harness length comes from (D55).
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Where a harness length comes from (D55).",
///  "type": "string",
///  "enum": [
///    "typed",
///    "routed",
///    "suggested",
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
pub enum SystemLengthSource {
    #[serde(rename = "typed")]
    Typed,
    #[serde(rename = "routed")]
    Routed,
    #[serde(rename = "suggested")]
    Suggested,
    #[serde(rename = "none")]
    None,
}
impl ::std::fmt::Display for SystemLengthSource {
    fn fmt(&self, f: &mut ::std::fmt::Formatter<'_>) -> ::std::fmt::Result {
        match *self {
            Self::Typed => f.write_str("typed"),
            Self::Routed => f.write_str("routed"),
            Self::Suggested => f.write_str("suggested"),
            Self::None => f.write_str("none"),
        }
    }
}
impl ::std::str::FromStr for SystemLengthSource {
    type Err = self::error::ConversionError;
    fn from_str(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        match value {
            "typed" => Ok(Self::Typed),
            "routed" => Ok(Self::Routed),
            "suggested" => Ok(Self::Suggested),
            "none" => Ok(Self::None),
            _ => Err("invalid value".into()),
        }
    }
}
impl ::std::convert::TryFrom<&str> for SystemLengthSource {
    type Error = self::error::ConversionError;
    fn try_from(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<&::std::string::String> for SystemLengthSource {
    type Error = self::error::ConversionError;
    fn try_from(
        value: &::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<::std::string::String> for SystemLengthSource {
    type Error = self::error::ConversionError;
    fn try_from(
        value: ::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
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
///Physical harness allocation summary and 3D airwire anchors for a logical connection.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Physical harness allocation summary and 3D airwire anchors for a logical connection.",
///  "type": "object",
///  "required": [
///    "harnessIds",
///    "status",
///    "totalPins",
///    "wiredPins"
///  ],
///  "properties": {
///    "estimatedOdMm": {
///      "description": "Estimated outer diameter in mm based on pin count and requirements.",
///      "type": "number"
///    },
///    "harnessIds": {
///      "description": "Harness ids carrying wires for this logical link, in document order.",
///      "type": "array",
///      "items": {
///        "type": "string"
///      }
///    },
///    "pointAMm": {
///      "description": "Placed 3D anchor of endpoint A in root frame (mm), ordered `[x, y, z]`, for 3D airwires.",
///      "type": "array",
///      "items": {
///        "type": "number"
///      },
///      "maxItems": 3,
///      "minItems": 3
///    },
///    "pointBMm": {
///      "description": "Placed 3D anchor of endpoint B in root frame (mm), ordered `[x, y, z]`, for 3D airwires.",
///      "type": "array",
///      "items": {
///        "type": "number"
///      },
///      "maxItems": 3,
///      "minItems": 3
///    },
///    "status": {
///      "description": "Realization status.",
///      "$ref": "#/$defs/SystemLogicalAllocationStatus"
///    },
///    "totalPins": {
///      "description": "Total number of pins on the logical link.",
///      "$ref": "#/$defs/Count"
///    },
///    "wiredPins": {
///      "description": "Number of mapped pins realized in physical harness wires.",
///      "$ref": "#/$defs/Count"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemLogicalAllocation {
    ///Realization status.
    pub status: SystemLogicalAllocationStatus,
    ///Number of mapped pins realized in physical harness wires.
    #[serde(rename = "wiredPins")]
    pub wired_pins: Count,
    ///Total number of pins on the logical link.
    #[serde(rename = "totalPins")]
    pub total_pins: Count,
    ///Harness ids carrying wires for this logical link, in document order.
    #[serde(rename = "harnessIds")]
    pub harness_ids: ::std::vec::Vec<::std::string::String>,
    ///Estimated outer diameter in mm based on pin count and requirements.
    #[serde(
        rename = "estimatedOdMm",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub estimated_od_mm: ::std::option::Option<f64>,
    ///Placed 3D anchor of endpoint A in root frame (mm), ordered `[x, y, z]`, for 3D airwires.
    #[serde(
        rename = "pointAMm",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub point_a_mm: ::std::option::Option<[f64; 3usize]>,
    ///Placed 3D anchor of endpoint B in root frame (mm), ordered `[x, y, z]`, for 3D airwires.
    #[serde(
        rename = "pointBMm",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub point_b_mm: ::std::option::Option<[f64; 3usize]>,
}
///Physical harness realization status for a logical connection.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Physical harness realization status for a logical connection.",
///  "type": "string",
///  "enum": [
///    "unallocated",
///    "partial",
///    "routed"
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
pub enum SystemLogicalAllocationStatus {
    #[serde(rename = "unallocated")]
    Unallocated,
    #[serde(rename = "partial")]
    Partial,
    #[serde(rename = "routed")]
    Routed,
}
impl ::std::fmt::Display for SystemLogicalAllocationStatus {
    fn fmt(&self, f: &mut ::std::fmt::Formatter<'_>) -> ::std::fmt::Result {
        match *self {
            Self::Unallocated => f.write_str("unallocated"),
            Self::Partial => f.write_str("partial"),
            Self::Routed => f.write_str("routed"),
        }
    }
}
impl ::std::str::FromStr for SystemLogicalAllocationStatus {
    type Err = self::error::ConversionError;
    fn from_str(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        match value {
            "unallocated" => Ok(Self::Unallocated),
            "partial" => Ok(Self::Partial),
            "routed" => Ok(Self::Routed),
            _ => Err("invalid value".into()),
        }
    }
}
impl ::std::convert::TryFrom<&str> for SystemLogicalAllocationStatus {
    type Error = self::error::ConversionError;
    fn try_from(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<&::std::string::String> for SystemLogicalAllocationStatus {
    type Error = self::error::ConversionError;
    fn try_from(
        value: &::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<::std::string::String> for SystemLogicalAllocationStatus {
    type Error = self::error::ConversionError;
    fn try_from(
        value: ::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
///Electrical and routing intent attached to a logical connection.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Electrical and routing intent attached to a logical connection.",
///  "type": "object",
///  "properties": {
///    "emcClass": {
///      "description": "EMC segregation class.",
///      "type": "string"
///    },
///    "maxCurrentA": {
///      "description": "Maximum expected current in amperes.",
///      "type": "number"
///    },
///    "maxDropMv": {
///      "description": "Maximum allowable voltage drop in millivolts.",
///      "type": "number"
///    },
///    "note": {
///      "description": "Freeform engineering notes.",
///      "type": "string"
///    },
///    "shielded": {
///      "description": "Whether the link requires shielding.",
///      "type": "boolean"
///    },
///    "signalClass": {
///      "description": "Signal class (e.g. Power, Digital, Analog, RF, Pyro).",
///      "type": "string"
///    },
///    "twistedPair": {
///      "description": "Whether the link requires twisted-pair construction.",
///      "type": "boolean"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemLogicalRequirements {
    ///Signal class (e.g. Power, Digital, Analog, RF, Pyro).
    #[serde(
        rename = "signalClass",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub signal_class: ::std::option::Option<::std::string::String>,
    ///Maximum expected current in amperes.
    #[serde(
        rename = "maxCurrentA",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub max_current_a: ::std::option::Option<f64>,
    ///Maximum allowable voltage drop in millivolts.
    #[serde(
        rename = "maxDropMv",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub max_drop_mv: ::std::option::Option<f64>,
    ///Whether the link requires shielding.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub shielded: ::std::option::Option<bool>,
    ///Whether the link requires twisted-pair construction.
    #[serde(
        rename = "twistedPair",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub twisted_pair: ::std::option::Option<bool>,
    ///EMC segregation class.
    #[serde(
        rename = "emcClass",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub emc_class: ::std::option::Option<::std::string::String>,
    ///Freeform engineering notes.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub note: ::std::option::Option<::std::string::String>,
}
impl ::std::default::Default for SystemLogicalRequirements {
    fn default() -> Self {
        Self {
            emc_class: Default::default(),
            max_current_a: Default::default(),
            max_drop_mv: Default::default(),
            note: Default::default(),
            shielded: Default::default(),
            signal_class: Default::default(),
            twisted_pair: Default::default(),
        }
    }
}
///Twist a differential pair's two wires together as an unjacketed cable (F7).
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Twist a differential pair's two wires together as an unjacketed cable (F7).",
///  "type": "object",
///  "required": [
///    "kind",
///    "op"
///  ],
///  "properties": {
///    "kind": {
///      "description": "`make-cable`: apply `op` as it is.",
///      "type": "string",
///      "const": "make-cable"
///    },
///    "op": {
///      "description": "The op to apply.",
///      "$ref": "#/$defs/SystemMakeCableOp"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemMakeCableAction {
    ///`make-cable`: apply `op` as it is.
    pub kind: ::std::string::String,
    ///The op to apply.
    pub op: SystemMakeCableOp,
}
///The `make-cable` op a twist action carries.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "The `make-cable` op a twist action carries.",
///  "type": "object",
///  "required": [
///    "harness",
///    "name",
///    "op",
///    "wires"
///  ],
///  "properties": {
///    "harness": {
///      "description": "The harness.",
///      "type": "string"
///    },
///    "name": {
///      "description": "The new cable's name, the pair's signal stem.",
///      "type": "string"
///    },
///    "op": {
///      "description": "The op.",
///      "type": "string",
///      "const": "make-cable"
///    },
///    "wires": {
///      "description": "The pair's wires, in order: positive leg, then negative.",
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
pub struct SystemMakeCableOp {
    ///The op.
    pub op: ::std::string::String,
    ///The harness.
    pub harness: ::std::string::String,
    ///The pair's wires, in order: positive leg, then negative.
    pub wires: ::std::vec::Vec<::std::string::String>,
    ///The new cable's name, the pair's signal stem.
    pub name: ::std::string::String,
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
///    "system",
///    "net-match",
///    "by-order"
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
    #[serde(rename = "system")]
    System,
    #[serde(rename = "net-match")]
    NetMatch,
    #[serde(rename = "by-order")]
    ByOrder,
}
impl ::std::fmt::Display for SystemMappingBasis {
    fn fmt(&self, f: &mut ::std::fmt::Formatter<'_>) -> ::std::fmt::Result {
        match *self {
            Self::Geometry => f.write_str("geometry"),
            Self::PinMap => f.write_str("pin-map"),
            Self::System => f.write_str("system"),
            Self::NetMatch => f.write_str("net-match"),
            Self::ByOrder => f.write_str("by-order"),
        }
    }
}
impl ::std::str::FromStr for SystemMappingBasis {
    type Err = self::error::ConversionError;
    fn from_str(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        match value {
            "geometry" => Ok(Self::Geometry),
            "pin-map" => Ok(Self::PinMap),
            "system" => Ok(Self::System),
            "net-match" => Ok(Self::NetMatch),
            "by-order" => Ok(Self::ByOrder),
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
///A suggested B2B mate (D28) between two free rigid connectors.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A suggested B2B mate (D28) between two free rigid connectors.",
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
///      "description": "The catalog component.",
///      "type": "string"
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
    ///The catalog component.
    #[serde(rename = "componentId")]
    pub component_id: ::std::string::String,
    ///Its MPN.
    pub mpn: ::std::string::String,
    ///Its name; null when it has none.
    pub name: ::std::option::Option<::std::string::String>,
    ///Its manufacturer; null when it has none.
    pub manufacturer: ::std::option::Option<::std::string::String>,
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
///3D placement (PHASE3-DESIGN §8, D49–D52).
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "3D placement (PHASE3-DESIGN §8, D49–D52).",
///  "type": "object",
///  "required": [
///    "loops",
///    "occurrences",
///    "root"
///  ],
///  "properties": {
///    "loops": {
///      "description": "Mates outside the placement tree, with how far each closes its loop, in connection-id order.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemPlacementLoop"
///      }
///    },
///    "occurrences": {
///      "description": "Each occurrence's pose, in document order.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemPlacementOccurrence"
///      }
///    },
///    "root": {
///      "description": "The root occurrence: the document's `rootOccurrence`, else its first occurrence.",
///      "type": "string"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemPlacement {
    ///The root occurrence: the document's `rootOccurrence`, else its first occurrence.
    pub root: ::std::string::String,
    ///Each occurrence's pose, in document order.
    pub occurrences: ::std::vec::Vec<SystemPlacementOccurrence>,
    ///Mates outside the placement tree, with how far each closes its loop, in connection-id order.
    pub loops: ::std::vec::Vec<SystemPlacementLoop>,
}
///A mate that closes a loop: where it would put its child against where the placement tree did.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A mate that closes a loop: where it would put its child against where the placement tree did.",
///  "type": "object",
///  "required": [
///    "angleDeg",
///    "connection",
///    "offsetMm"
///  ],
///  "properties": {
///    "angleDeg": {
///      "description": "Rotation between the two poses, degrees, in the root's body frame.",
///      "$ref": "#/$defs/Degrees"
///    },
///    "connection": {
///      "description": "The connection id.",
///      "type": "string"
///    },
///    "offsetMm": {
///      "description": "Translation between the two poses, mm.",
///      "type": "number"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemPlacementLoop {
    ///The connection id.
    pub connection: ::std::string::String,
    ///Translation between the two poses, mm.
    #[serde(rename = "offsetMm")]
    pub offset_mm: f64,
    ///Rotation between the two poses, degrees, in the root's body frame.
    #[serde(rename = "angleDeg")]
    pub angle_deg: Degrees,
}
///One occurrence's pose.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "One occurrence's pose.",
///  "type": "object",
///  "required": [
///    "occ",
///    "pose",
///    "source"
///  ],
///  "properties": {
///    "occ": {
///      "description": "The occurrence id.",
///      "type": "string"
///    },
///    "pose": {
///      "description": "The pose in the root's body frame.",
///      "$ref": "#/$defs/SystemPose"
///    },
///    "source": {
///      "description": "`root`, `mate` (through `via`), `free` (its stored pose) or `unplaced` (at the root's origin, no data to place it).",
///      "$ref": "#/$defs/SystemPlacementSource"
///    },
///    "via": {
///      "description": "The mate that places it, when `source` is `mate`.",
///      "type": "string"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemPlacementOccurrence {
    ///The occurrence id.
    pub occ: ::std::string::String,
    ///`root`, `mate` (through `via`), `free` (its stored pose) or `unplaced` (at the root's origin, no data to place it).
    pub source: SystemPlacementSource,
    ///The mate that places it, when `source` is `mate`.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub via: ::std::option::Option<::std::string::String>,
    ///The pose in the root's body frame.
    pub pose: SystemPose,
}
///How an occurrence is placed.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "How an occurrence is placed.",
///  "type": "string",
///  "enum": [
///    "root",
///    "mate",
///    "free",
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
pub enum SystemPlacementSource {
    #[serde(rename = "root")]
    Root,
    #[serde(rename = "mate")]
    Mate,
    #[serde(rename = "free")]
    Free,
    #[serde(rename = "unplaced")]
    Unplaced,
}
impl ::std::fmt::Display for SystemPlacementSource {
    fn fmt(&self, f: &mut ::std::fmt::Formatter<'_>) -> ::std::fmt::Result {
        match *self {
            Self::Root => f.write_str("root"),
            Self::Mate => f.write_str("mate"),
            Self::Free => f.write_str("free"),
            Self::Unplaced => f.write_str("unplaced"),
        }
    }
}
impl ::std::str::FromStr for SystemPlacementSource {
    type Err = self::error::ConversionError;
    fn from_str(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        match value {
            "root" => Ok(Self::Root),
            "mate" => Ok(Self::Mate),
            "free" => Ok(Self::Free),
            "unplaced" => Ok(Self::Unplaced),
            _ => Err("invalid value".into()),
        }
    }
}
impl ::std::convert::TryFrom<&str> for SystemPlacementSource {
    type Error = self::error::ConversionError;
    fn try_from(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<&::std::string::String> for SystemPlacementSource {
    type Error = self::error::ConversionError;
    fn try_from(
        value: &::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<::std::string::String> for SystemPlacementSource {
    type Error = self::error::ConversionError;
    fn try_from(
        value: ::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
///A rigid pose: position in mm, angles in degrees about fixed X, then Y, then Z, and the same as a column-major 4×4 matrix.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A rigid pose: position in mm, angles in degrees about fixed X, then Y, then Z, and the same as a column-major 4×4 matrix.",
///  "type": "object",
///  "required": [
///    "matrix",
///    "rx",
///    "ry",
///    "rz",
///    "x",
///    "y",
///    "z"
///  ],
///  "properties": {
///    "matrix": {
///      "description": "The 4×4 matrix in column-major order: column 0 (x axis), 1, 2, then the translation column.",
///      "type": "array",
///      "items": {
///        "type": "number"
///      },
///      "maxItems": 16,
///      "minItems": 16
///    },
///    "rx": {
///      "description": "Rotation about X, degrees.",
///      "type": "number"
///    },
///    "ry": {
///      "description": "Rotation about Y, degrees.",
///      "type": "number"
///    },
///    "rz": {
///      "description": "Rotation about Z, degrees.",
///      "type": "number"
///    },
///    "x": {
///      "description": "Position x, mm.",
///      "type": "number"
///    },
///    "y": {
///      "description": "Position y, mm.",
///      "type": "number"
///    },
///    "z": {
///      "description": "Position z, mm.",
///      "type": "number"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemPose {
    ///Position x, mm.
    pub x: f64,
    ///Position y, mm.
    pub y: f64,
    ///Position z, mm.
    pub z: f64,
    ///Rotation about X, degrees.
    pub rx: f64,
    ///Rotation about Y, degrees.
    pub ry: f64,
    ///Rotation about Z, degrees.
    pub rz: f64,
    ///The 4×4 matrix in column-major order: column 0 (x axis), 1, 2, then the translation column.
    pub matrix: [f64; 16usize],
}
///The pose a set-pose action proposes: millimetres and degrees.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "The pose a set-pose action proposes: millimetres and degrees.",
///  "type": "object",
///  "required": [
///    "rx",
///    "ry",
///    "rz",
///    "x",
///    "y",
///    "z"
///  ],
///  "properties": {
///    "rx": {
///      "description": "Rotation about X, degrees.",
///      "type": "number"
///    },
///    "ry": {
///      "description": "Rotation about Y, degrees.",
///      "type": "number"
///    },
///    "rz": {
///      "description": "Rotation about Z, degrees.",
///      "type": "number"
///    },
///    "x": {
///      "description": "X, mm.",
///      "type": "number"
///    },
///    "y": {
///      "description": "Y, mm.",
///      "type": "number"
///    },
///    "z": {
///      "description": "Z, mm.",
///      "type": "number"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemPoseValue {
    ///X, mm.
    pub x: f64,
    ///Y, mm.
    pub y: f64,
    ///Z, mm.
    pub z: f64,
    ///Rotation about X, degrees.
    pub rx: f64,
    ///Rotation about Y, degrees.
    pub ry: f64,
    ///Rotation about Z, degrees.
    pub rz: f64,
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
///Why a release cannot be made.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Why a release cannot be made.",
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
///      "$ref": "#/$defs/SystemReleaseBlockerReason"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemReleaseBlocker {
    ///Why.
    pub reason: SystemReleaseBlockerReason,
    ///What, in words.
    pub detail: ::std::string::String,
}
///What stops a release.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "What stops a release.",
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
pub enum SystemReleaseBlockerReason {
    #[serde(rename = "pending")]
    Pending,
    #[serde(rename = "errors")]
    Errors,
    #[serde(rename = "cycle")]
    Cycle,
}
impl ::std::fmt::Display for SystemReleaseBlockerReason {
    fn fmt(&self, f: &mut ::std::fmt::Formatter<'_>) -> ::std::fmt::Result {
        match *self {
            Self::Pending => f.write_str("pending"),
            Self::Errors => f.write_str("errors"),
            Self::Cycle => f.write_str("cycle"),
        }
    }
}
impl ::std::str::FromStr for SystemReleaseBlockerReason {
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
impl ::std::convert::TryFrom<&str> for SystemReleaseBlockerReason {
    type Error = self::error::ConversionError;
    fn try_from(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<&::std::string::String> for SystemReleaseBlockerReason {
    type Error = self::error::ConversionError;
    fn try_from(
        value: &::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<::std::string::String> for SystemReleaseBlockerReason {
    type Error = self::error::ConversionError;
    fn try_from(
        value: ::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
///A release as the system would make it now.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A release as the system would make it now.",
///  "type": "object",
///  "required": [
///    "blockers",
///    "contains",
///    "kind",
///    "scene",
///    "view"
///  ],
///  "properties": {
///    "blockers": {
///      "description": "Empty when the release can be made; pending, errors, cycle, in that order.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemReleaseBlocker"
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
///      "const": "release"
///    },
///    "scene": {
///      "description": "The scene the release freezes (P3-02b, D53); null when the system has no occurrences.",
///      "oneOf": [
///        {
///          "$ref": "#/$defs/SystemReleaseScene"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "view": {
///      "description": "The whole view the release freezes.",
///      "$ref": "#/$defs/SystemView"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemReleaseResult {
    ///The answer.
    pub kind: ::std::string::String,
    ///The whole view the release freezes.
    pub view: SystemView,
    ///Every system its packages contain, at any depth, sorted.
    pub contains: ::std::vec::Vec<::std::string::String>,
    ///The scene the release freezes (P3-02b, D53); null when the system has no occurrences.
    pub scene: ::std::option::Option<SystemReleaseScene>,
    ///Empty when the release can be made; pending, errors, cycle, in that order.
    pub blockers: ::std::vec::Vec<SystemReleaseBlocker>,
}
/**A release's frozen scene (P3-02b, D53): every occurrence's pose in the system's
root body frame. A package occurrence names the release whose own scene goes
inside it, so a reader flattens nesting one release at a time:
`pose(inner) = pose(package) ∘ pose(inner in the package's root)`.*/
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A release's frozen scene (P3-02b, D53): every occurrence's pose in the system's\nroot body frame. A package occurrence names the release whose own scene goes\ninside it, so a reader flattens nesting one release at a time:\n`pose(inner) = pose(package) ∘ pose(inner in the package's root)`.",
///  "type": "object",
///  "required": [
///    "occurrences",
///    "root"
///  ],
///  "properties": {
///    "bodyBoxesMm": {
///      "description": "Each placed body's box in the root body frame, in occurrence-id order; absent with no placed body.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemModelBox"
///      }
///    },
///    "occurrences": {
///      "description": "Every occurrence, in document order.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemSceneOccurrence"
///      }
///    },
///    "root": {
///      "description": "The root occurrence: its body frame is the package's body frame.",
///      "type": "string"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemReleaseScene {
    ///The root occurrence: its body frame is the package's body frame.
    pub root: ::std::string::String,
    ///Every occurrence, in document order.
    pub occurrences: ::std::vec::Vec<SystemSceneOccurrence>,
    ///Each placed body's box in the root body frame, in occurrence-id order; absent with no placed body.
    #[serde(
        rename = "bodyBoxesMm",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub body_boxes_mm: ::std::option::Option<::std::vec::Vec<SystemModelBox>>,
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
///      "description": "A trace.",
///      "$ref": "#/$defs/SystemTraceResult"
///    },
///    {
///      "description": "A review.",
///      "$ref": "#/$defs/SystemChangesResult"
///    },
///    {
///      "description": "A release.",
///      "$ref": "#/$defs/SystemReleaseResult"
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
pub enum SystemResult {
    AppliedResult(SystemAppliedResult),
    RefusedResult(SystemRefusedResult),
    ViewResult(SystemViewResult),
    TraceResult(SystemTraceResult),
    ChangesResult(SystemChangesResult),
    ReleaseResult(SystemReleaseResult),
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
impl ::std::convert::From<SystemTraceResult> for SystemResult {
    fn from(value: SystemTraceResult) -> Self {
        Self::TraceResult(value)
    }
}
impl ::std::convert::From<SystemChangesResult> for SystemResult {
    fn from(value: SystemChangesResult) -> Self {
        Self::ChangesResult(value)
    }
}
impl ::std::convert::From<SystemReleaseResult> for SystemResult {
    fn from(value: SystemReleaseResult) -> Self {
        Self::ReleaseResult(value)
    }
}
///One occurrence of a frozen scene.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "One occurrence of a frozen scene.",
///  "type": "object",
///  "required": [
///    "kind",
///    "occ",
///    "placedBy",
///    "pose",
///    "source"
///  ],
///  "properties": {
///    "kind": {
///      "description": "What it is.",
///      "$ref": "#/$defs/SystemOccurrenceKind"
///    },
///    "occ": {
///      "description": "The occurrence id.",
///      "type": "string"
///    },
///    "placedBy": {
///      "description": "How the release placed it; `unplaced` is at the root's origin with no data to place it.",
///      "$ref": "#/$defs/SystemPlacementSource"
///    },
///    "pose": {
///      "description": "The pose in the root's body frame.",
///      "$ref": "#/$defs/SystemPose"
///    },
///    "source": {
///      "description": "The pinned source, without `follow`.",
///      "$ref": "#/$defs/SystemSource"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemSceneOccurrence {
    ///The occurrence id.
    pub occ: ::std::string::String,
    ///What it is.
    pub kind: SystemOccurrenceKind,
    ///The pinned source, without `follow`.
    pub source: SystemSource,
    ///How the release placed it; `unplaced` is at the root's origin with no data to place it.
    #[serde(rename = "placedBy")]
    pub placed_by: SystemPlacementSource,
    ///The pose in the root's body frame.
    pub pose: SystemPose,
}
///Place an unplaced occurrence beside the placed ones so its harnesses can route.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Place an unplaced occurrence beside the placed ones so its harnesses can route.",
///  "type": "object",
///  "required": [
///    "kind",
///    "op"
///  ],
///  "properties": {
///    "kind": {
///      "description": "`set-pose`: apply `op` as it is.",
///      "type": "string",
///      "const": "set-pose"
///    },
///    "op": {
///      "description": "The op to apply.",
///      "$ref": "#/$defs/SystemSetPoseOp"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemSetPoseAction {
    ///`set-pose`: apply `op` as it is.
    pub kind: ::std::string::String,
    ///The op to apply.
    pub op: SystemSetPoseOp,
}
///The `set-pose` op a place action carries.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "The `set-pose` op a place action carries.",
///  "type": "object",
///  "required": [
///    "id",
///    "op",
///    "pose"
///  ],
///  "properties": {
///    "id": {
///      "description": "The occurrence.",
///      "type": "string"
///    },
///    "op": {
///      "description": "The op.",
///      "type": "string",
///      "const": "set-pose"
///    },
///    "pose": {
///      "description": "The proposed pose: beside the placed boards.",
///      "$ref": "#/$defs/SystemPoseValue"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemSetPoseOp {
    ///The op.
    pub op: ::std::string::String,
    ///The occurrence.
    pub id: ::std::string::String,
    ///The proposed pose: beside the placed boards.
    pub pose: SystemPoseValue,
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
///A suggested sub-port (D33).
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A suggested sub-port (D33).",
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
///Every pin joined to one pin.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Every pin joined to one pin.",
///  "type": "object",
///  "required": [
///    "hops",
///    "members",
///    "net"
///  ],
///  "properties": {
///    "hops": {
///      "description": "The joined pins once each, with how each was reached, in breadth-first order from the start.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemTraceHop"
///      }
///    },
///    "members": {
///      "description": "The joined pins, by occurrence id, then connector and pin order.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemTraceMember"
///      }
///    },
///    "net": {
///      "description": "Its system net; null when the pin is on no mapped mate.",
///      "oneOf": [
///        {
///          "$ref": "#/$defs/SystemTraceNet"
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
pub struct SystemTrace {
    ///Its system net; null when the pin is on no mapped mate.
    pub net: ::std::option::Option<SystemTraceNet>,
    ///The joined pins, by occurrence id, then connector and pin order.
    pub members: ::std::vec::Vec<SystemTraceMember>,
    ///The joined pins once each, with how each was reached, in breadth-first order from the start.
    pub hops: ::std::vec::Vec<SystemTraceHop>,
}
///A traced pin, in reach order.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A traced pin, in reach order.",
///  "type": "object",
///  "required": [
///    "conn",
///    "from",
///    "name",
///    "net",
///    "number",
///    "occ",
///    "occurrence",
///    "type",
///    "via"
///  ],
///  "properties": {
///    "conn": {
///      "description": "The connector.",
///      "type": "string"
///    },
///    "dnp": {
///      "description": "True when the component is marked DNP (silicon depth).",
///      "type": "boolean"
///    },
///    "from": {
///      "description": "The index of the hop before it; null for the start.",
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
///    "mpn": {
///      "description": "Component MPN when available (silicon depth).",
///      "type": "string"
///    },
///    "name": {
///      "description": "The pin name; null when it has none.",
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
///      "description": "The board net; null when it has none.",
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
///    "occ": {
///      "description": "The occurrence id.",
///      "type": "string"
///    },
///    "occurrence": {
///      "description": "The occurrence name.",
///      "type": "string"
///    },
///    "path": {
///      "description": "For a package's port: the inner occurrences it comes from, in order, outermost first.",
///      "type": "array",
///      "items": {
///        "type": "string"
///      }
///    },
///    "role": {
///      "description": "Component role (`connector`, `ic`, `test_point`, `passive`, `component`); present in silicon depth.",
///      "type": "string"
///    },
///    "type": {
///      "description": "The electrical type; null when it has none.",
///      "oneOf": [
///        {
///          "type": "string"
///        },
///        {
///          "type": "null"
///        }
///      ]
///    },
///    "via": {
///      "description": "How it was reached.",
///      "$ref": "#/$defs/SystemTraceVia"
///    },
///    "within": {
///      "description": "Inside packages: the package occurrences' names, in order, outermost first; absent on the system's own pins.",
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
pub struct SystemTraceHop {
    ///The occurrence id.
    pub occ: ::std::string::String,
    ///The occurrence name.
    pub occurrence: ::std::string::String,
    ///The connector.
    pub conn: ::std::string::String,
    ///The pin number.
    pub number: ::std::string::String,
    ///The pin name; null when it has none.
    pub name: ::std::option::Option<::std::string::String>,
    ///The electrical type; null when it has none.
    #[serde(rename = "type")]
    pub type_: ::std::option::Option<::std::string::String>,
    ///The board net; null when it has none.
    pub net: ::std::option::Option<::std::string::String>,
    ///Component role (`connector`, `ic`, `test_point`, `passive`, `component`); present in silicon depth.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub role: ::std::option::Option<::std::string::String>,
    ///Component MPN when available (silicon depth).
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub mpn: ::std::option::Option<::std::string::String>,
    ///True when the component is marked DNP (silicon depth).
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub dnp: ::std::option::Option<bool>,
    ///How it was reached.
    pub via: SystemTraceVia,
    ///The index of the hop before it; null for the start.
    pub from: ::std::option::Option<i32>,
    ///For a package's port: the inner occurrences it comes from, in order, outermost first.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub path: ::std::option::Option<::std::vec::Vec<::std::string::String>>,
    ///Inside packages: the package occurrences' names, in order, outermost first; absent on the system's own pins.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub within: ::std::option::Option<::std::vec::Vec<::std::string::String>>,
}
///One pin joined to the traced pin.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "One pin joined to the traced pin.",
///  "type": "object",
///  "required": [
///    "conn",
///    "name",
///    "net",
///    "number",
///    "occ",
///    "occurrence",
///    "type"
///  ],
///  "properties": {
///    "conn": {
///      "description": "The connector.",
///      "type": "string"
///    },
///    "dnp": {
///      "description": "True when the component is marked DNP (silicon depth).",
///      "type": "boolean"
///    },
///    "mpn": {
///      "description": "Component MPN when available (silicon depth).",
///      "type": "string"
///    },
///    "name": {
///      "description": "The pin name; null when it has none.",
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
///      "description": "The board net; null when it has none.",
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
///    "occ": {
///      "description": "The occurrence id.",
///      "type": "string"
///    },
///    "occurrence": {
///      "description": "The occurrence name.",
///      "type": "string"
///    },
///    "role": {
///      "description": "Component role (`connector`, `ic`, `test_point`, `passive`, `component`); present in silicon depth.",
///      "type": "string"
///    },
///    "type": {
///      "description": "The electrical type; null when it has none.",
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
pub struct SystemTraceMember {
    ///The occurrence id.
    pub occ: ::std::string::String,
    ///The occurrence name.
    pub occurrence: ::std::string::String,
    ///The connector.
    pub conn: ::std::string::String,
    ///The pin number.
    pub number: ::std::string::String,
    ///The pin name; null when it has none.
    pub name: ::std::option::Option<::std::string::String>,
    ///The electrical type; null when it has none.
    #[serde(rename = "type")]
    pub type_: ::std::option::Option<::std::string::String>,
    ///The board net; null when it has none.
    pub net: ::std::option::Option<::std::string::String>,
    ///Component role (`connector`, `ic`, `test_point`, `passive`, `component`); present in silicon depth.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub role: ::std::option::Option<::std::string::String>,
    ///Component MPN when available (silicon depth).
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub mpn: ::std::option::Option<::std::string::String>,
    ///True when the component is marked DNP (silicon depth).
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub dnp: ::std::option::Option<bool>,
}
///The system net a traced pin is on.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "The system net a traced pin is on.",
///  "type": "object",
///  "required": [
///    "id",
///    "label",
///    "name"
///  ],
///  "properties": {
///    "id": {
///      "description": "Its id.",
///      "type": "string"
///    },
///    "label": {
///      "description": "Its label.",
///      "type": "string"
///    },
///    "name": {
///      "description": "Its name; null when its board nets' names differ.",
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
pub struct SystemTraceNet {
    ///Its id.
    pub id: ::std::string::String,
    ///Its name; null when its board nets' names differ.
    pub name: ::std::option::Option<::std::string::String>,
    ///Its label.
    pub label: ::std::string::String,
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
///    "kind"
///  ],
///  "properties": {
///    "kind": {
///      "description": "The answer.",
///      "type": "string",
///      "const": "trace"
///    },
///    "trace": {
///      "description": "The trace; absent when the system has no such pin.",
///      "$ref": "#/$defs/SystemTrace"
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
    ///The trace; absent when the system has no such pin.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub trace: ::std::option::Option<SystemTrace>,
}
///How a traced pin was reached.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "How a traced pin was reached.",
///  "type": "object",
///  "required": [
///    "id",
///    "kind",
///    "label"
///  ],
///  "properties": {
///    "detail": {
///      "description": "Optional physical detail (AWG/colour/cable/length/patch vias on a wire, or MPN on a passive bridge).",
///      "type": "string"
///    },
///    "id": {
///      "description": "The mate's id, `harness/wire`, or `occ/ref`; null otherwise.",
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
///      "description": "What joined it to the hop before.",
///      "$ref": "#/$defs/SystemTraceViaKind"
///    },
///    "label": {
///      "description": "The net's name, the harness name and wire designator, passive ref/value, or the port's name; null otherwise.",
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
pub struct SystemTraceVia {
    ///What joined it to the hop before.
    pub kind: SystemTraceViaKind,
    ///The mate's id, `harness/wire`, or `occ/ref`; null otherwise.
    pub id: ::std::option::Option<::std::string::String>,
    ///The net's name, the harness name and wire designator, passive ref/value, or the port's name; null otherwise.
    pub label: ::std::option::Option<::std::string::String>,
    ///Optional physical detail (AWG/colour/cable/length/patch vias on a wire, or MPN on a passive bridge).
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub detail: ::std::option::Option<::std::string::String>,
}
///How a traced pin was reached.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "How a traced pin was reached.",
///  "type": "string",
///  "enum": [
///    "start",
///    "port",
///    "net",
///    "package",
///    "mate",
///    "wire",
///    "passive_bridge"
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
pub enum SystemTraceViaKind {
    #[serde(rename = "start")]
    Start,
    #[serde(rename = "port")]
    Port,
    #[serde(rename = "net")]
    Net,
    #[serde(rename = "package")]
    Package,
    #[serde(rename = "mate")]
    Mate,
    #[serde(rename = "wire")]
    Wire,
    #[serde(rename = "passive_bridge")]
    PassiveBridge,
}
impl ::std::fmt::Display for SystemTraceViaKind {
    fn fmt(&self, f: &mut ::std::fmt::Formatter<'_>) -> ::std::fmt::Result {
        match *self {
            Self::Start => f.write_str("start"),
            Self::Port => f.write_str("port"),
            Self::Net => f.write_str("net"),
            Self::Package => f.write_str("package"),
            Self::Mate => f.write_str("mate"),
            Self::Wire => f.write_str("wire"),
            Self::PassiveBridge => f.write_str("passive_bridge"),
        }
    }
}
impl ::std::str::FromStr for SystemTraceViaKind {
    type Err = self::error::ConversionError;
    fn from_str(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        match value {
            "start" => Ok(Self::Start),
            "port" => Ok(Self::Port),
            "net" => Ok(Self::Net),
            "package" => Ok(Self::Package),
            "mate" => Ok(Self::Mate),
            "wire" => Ok(Self::Wire),
            "passive_bridge" => Ok(Self::PassiveBridge),
            _ => Err("invalid value".into()),
        }
    }
}
impl ::std::convert::TryFrom<&str> for SystemTraceViaKind {
    type Error = self::error::ConversionError;
    fn try_from(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<&::std::string::String> for SystemTraceViaKind {
    type Error = self::error::ConversionError;
    fn try_from(
        value: &::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<::std::string::String> for SystemTraceViaKind {
    type Error = self::error::ConversionError;
    fn try_from(
        value: ::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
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
///    "connections",
///    "counts",
///    "exports",
///    "findings",
///    "nets",
///    "occurrences",
///    "status",
///    "subportSuggestions",
///    "suggestions"
///  ],
///  "properties": {
///    "connections": {
///      "description": "Connections, in document order.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemViewConnection"
///      }
///    },
///    "corridors": {
///      "description": "Emergent shared 3D pathway corridors with combined packed OD and EMC checks, in document order; absent when none.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemCorridor"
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
///      "description": "Harnesses (phase 2), in document order; absent when the system has none.",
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
///    "placement": {
///      "description": "3D placement (phase 3): every occurrence's pose in the root's body frame; absent when the system has no occurrences.",
///      "$ref": "#/$defs/SystemPlacement"
///    },
///    "status": {
///      "description": "Whether every source was read.",
///      "$ref": "#/$defs/SystemViewStatus"
///    },
///    "subportSuggestions": {
///      "description": "Sub-ports the boards' nets suggest (D33), by occurrence and connector order; never stored until accepted.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemSubportSuggestion"
///      }
///    },
///    "suggestions": {
///      "description": "B2B mates the catalog suggests (D28), ordered by key; never stored until accepted.",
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
    ///Sub-ports the boards' nets suggest (D33), by occurrence and connector order; never stored until accepted.
    #[serde(rename = "subportSuggestions")]
    pub subport_suggestions: ::std::vec::Vec<SystemSubportSuggestion>,
    ///B2B mates the catalog suggests (D28), ordered by key; never stored until accepted.
    pub suggestions: ::std::vec::Vec<SystemMateSuggestion>,
    ///Harnesses (phase 2), in document order; absent when the system has none.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub harnesses: ::std::option::Option<::std::vec::Vec<SystemHarness>>,
    ///Emergent shared 3D pathway corridors with combined packed OD and EMC checks, in document order; absent when none.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub corridors: ::std::option::Option<::std::vec::Vec<SystemCorridor>>,
    ///3D placement (phase 3): every occurrence's pose in the root's body frame; absent when the system has no occurrences.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub placement: ::std::option::Option<SystemPlacement>,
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
///    "id",
///    "kind",
///    "mapping",
///    "pair",
///    "pins",
///    "status",
///    "unpaired"
///  ],
///  "properties": {
///    "a": {
///      "description": "The A end.",
///      "$ref": "#/$defs/SystemEnd"
///    },
///    "allocation": {
///      "description": "Physical harness realization status and 3D airwire anchors for a logical connection.",
///      "$ref": "#/$defs/SystemLogicalAllocation"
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
///    "id": {
///      "description": "Its id.",
///      "type": "string"
///    },
///    "kind": {
///      "description": "`b2b` direct mate, or `logical` decoupled electrical link.",
///      "type": "string"
///    },
///    "mapping": {
///      "description": "The authored mapping; null when the catalog decides.",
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
///    "requirements": {
///      "description": "Electrical and routing requirements on a logical connection.",
///      "$ref": "#/$defs/SystemLogicalRequirements"
///    },
///    "status": {
///      "description": "Its mapping state.",
///      "$ref": "#/$defs/SystemConnectionStatus"
///    },
///    "unpaired": {
///      "description": "Pins without a partner when mapped or partial: A's, then B's, each in connector order.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/SystemUnpairedPin"
///      }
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
    ///`b2b` direct mate, or `logical` decoupled electrical link.
    pub kind: ::std::string::String,
    ///The A end.
    pub a: SystemEnd,
    ///The B end.
    pub b: SystemEnd,
    ///Its mapping state.
    pub status: SystemConnectionStatus,
    ///Where the mapping came from; null when unmapped.
    pub basis: ::std::option::Option<SystemMappingBasis>,
    ///The authored mapping; null when the catalog decides.
    pub mapping: ::std::option::Option<SystemAuthoredMapping>,
    ///The catalog pair data; null when the parts are unknown or not paired.
    pub pair: ::std::option::Option<SystemPairData>,
    ///The mapped pairs, in natural order of A's pin.
    pub pins: ::std::vec::Vec<SystemPinRow>,
    ///Pins without a partner when mapped or partial: A's, then B's, each in connector order.
    pub unpaired: ::std::vec::Vec<SystemUnpairedPin>,
    ///Electrical and routing requirements on a logical connection.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub requirements: ::std::option::Option<SystemLogicalRequirements>,
    ///Physical harness realization status and 3D airwire anchors for a logical connection.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub allocation: ::std::option::Option<SystemLogicalAllocation>,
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
///A wire's cable and core.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A wire's cable and core.",
///  "type": "object",
///  "required": [
///    "core",
///    "id",
///    "jacket",
///    "label",
///    "name"
///  ],
///  "properties": {
///    "core": {
///      "description": "The core.",
///      "type": "string"
///    },
///    "id": {
///      "description": "The cable id.",
///      "type": "string"
///    },
///    "jacket": {
///      "description": "The cable is jacketed.",
///      "type": "boolean"
///    },
///    "label": {
///      "description": "The cable name and core, `CB1.2`.",
///      "type": "string"
///    },
///    "name": {
///      "description": "The cable name.",
///      "type": "string"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemWireCable {
    ///The cable id.
    pub id: ::std::string::String,
    ///The cable name.
    pub name: ::std::string::String,
    ///The core.
    pub core: ::std::string::String,
    ///The cable name and core, `CB1.2`.
    pub label: ::std::string::String,
    ///The cable is jacketed.
    pub jacket: bool,
}
///Insulation colour.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Insulation colour.",
///  "type": "object",
///  "required": [
///    "base"
///  ],
///  "properties": {
///    "base": {
///      "description": "The base colour.",
///      "type": "string"
///    },
///    "stripe": {
///      "description": "The stripe colour, when there is one.",
///      "type": "string"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemWireColour {
    ///The base colour.
    pub base: ::std::string::String,
    ///The stripe colour, when there is one.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub stripe: ::std::option::Option<::std::string::String>,
}
///Solid or stranded copper.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "Solid or stranded copper.",
///  "type": "string",
///  "enum": [
///    "solid",
///    "stranded"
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
pub enum SystemWireConductor {
    #[serde(rename = "solid")]
    Solid,
    #[serde(rename = "stranded")]
    Stranded,
}
impl ::std::fmt::Display for SystemWireConductor {
    fn fmt(&self, f: &mut ::std::fmt::Formatter<'_>) -> ::std::fmt::Result {
        match *self {
            Self::Solid => f.write_str("solid"),
            Self::Stranded => f.write_str("stranded"),
        }
    }
}
impl ::std::str::FromStr for SystemWireConductor {
    type Err = self::error::ConversionError;
    fn from_str(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        match value {
            "solid" => Ok(Self::Solid),
            "stranded" => Ok(Self::Stranded),
            _ => Err("invalid value".into()),
        }
    }
}
impl ::std::convert::TryFrom<&str> for SystemWireConductor {
    type Error = self::error::ConversionError;
    fn try_from(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<&::std::string::String> for SystemWireConductor {
    type Error = self::error::ConversionError;
    fn try_from(
        value: &::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<::std::string::String> for SystemWireConductor {
    type Error = self::error::ConversionError;
    fn try_from(
        value: ::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
///A wire's construction (F21); every field optional.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "A wire's construction (F21); every field optional.",
///  "type": "object",
///  "properties": {
///    "conductor": {
///      "description": "Solid or stranded.",
///      "$ref": "#/$defs/SystemWireConductor"
///    },
///    "insulation": {
///      "description": "The insulation material.",
///      "type": "string"
///    },
///    "strandMm": {
///      "description": "One strand's diameter, mm.",
///      "type": "number"
///    },
///    "strands": {
///      "description": "The strand count.",
///      "$ref": "#/$defs/Count"
///    },
///    "wallMm": {
///      "description": "The insulation wall, mm.",
///      "type": "number"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct SystemWireSpec {
    ///Solid or stranded.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub conductor: ::std::option::Option<SystemWireConductor>,
    ///The strand count.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub strands: ::std::option::Option<Count>,
    ///One strand's diameter, mm.
    #[serde(
        rename = "strandMm",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub strand_mm: ::std::option::Option<f64>,
    ///The insulation wall, mm.
    #[serde(
        rename = "wallMm",
        default,
        skip_serializing_if = "::std::option::Option::is_none"
    )]
    pub wall_mm: ::std::option::Option<f64>,
    ///The insulation material.
    #[serde(default, skip_serializing_if = "::std::option::Option::is_none")]
    pub insulation: ::std::option::Option<::std::string::String>,
}
impl ::std::default::Default for SystemWireSpec {
    fn default() -> Self {
        Self {
            conductor: Default::default(),
            insulation: Default::default(),
            strand_mm: Default::default(),
            strands: Default::default(),
            wall_mm: Default::default(),
        }
    }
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
impl<'de> ::serde::Deserialize<'de> for SystemFindingAction {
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
        if value.get("kind").and_then(::serde_json::Value::as_str) == Some("set-harness-end-parts")
        {
            return ::serde_json::from_value::<SystemEndPartsAction>(value)
                .map(Self::EndPartsAction)
                .map_err(<D::Error as ::serde::de::Error>::custom);
        }
        if value.get("kind").and_then(::serde_json::Value::as_str) == Some("make-cable") {
            return ::serde_json::from_value::<SystemMakeCableAction>(value)
                .map(Self::MakeCableAction)
                .map_err(<D::Error as ::serde::de::Error>::custom);
        }
        if value.get("kind").and_then(::serde_json::Value::as_str) == Some("set-pose") {
            return ::serde_json::from_value::<SystemSetPoseAction>(value)
                .map(Self::SetPoseAction)
                .map_err(<D::Error as ::serde::de::Error>::custom);
        }
        Err(<D::Error as ::serde::de::Error>::custom(
            "data did not match any variant of untagged enum SystemFindingAction",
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
        if value.get("kind").and_then(::serde_json::Value::as_str) == Some("trace") {
            return ::serde_json::from_value::<SystemTraceResult>(value)
                .map(Self::TraceResult)
                .map_err(<D::Error as ::serde::de::Error>::custom);
        }
        if value.get("kind").and_then(::serde_json::Value::as_str) == Some("changes") {
            return ::serde_json::from_value::<SystemChangesResult>(value)
                .map(Self::ChangesResult)
                .map_err(<D::Error as ::serde::de::Error>::custom);
        }
        if value.get("kind").and_then(::serde_json::Value::as_str) == Some("release") {
            return ::serde_json::from_value::<SystemReleaseResult>(value)
                .map(Self::ReleaseResult)
                .map_err(<D::Error as ::serde::de::Error>::custom);
        }
        Err(<D::Error as ::serde::de::Error>::custom(
            "data did not match any variant of untagged enum SystemResult",
        ))
    }
}
