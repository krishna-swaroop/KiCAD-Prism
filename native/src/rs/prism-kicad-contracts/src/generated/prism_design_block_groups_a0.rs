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
///One group that KiCad made when it placed a design block.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "One group that KiCad made when it placed a design block.",
///  "type": "object",
///  "required": [
///    "document",
///    "documentPath",
///    "libId",
///    "memberUuids",
///    "name",
///    "uuid"
///  ],
///  "properties": {
///    "document": {
///      "description": "Whether the group is in the board or in a schematic file.",
///      "$ref": "#/$defs/DesignBlockGroupDocument"
///    },
///    "documentPath": {
///      "description": "Repository path of the `.kicad_pcb` or `.kicad_sch` that holds the group.",
///      "$ref": "#/$defs/RepoPath"
///    },
///    "libId": {
///      "description": "The group's `(lib_id …)`, as written: `<library nickname>:<block name>`\nof the design block it was placed from.",
///      "$ref": "#/$defs/LibId"
///    },
///    "memberUuids": {
///      "description": "The `(members …)` uuids, in file order, as written. A member is a\nsymbol, wire, label or other item of the same file (schematic), or a\nfootprint, track, via, zone or other item (board).",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/KiCadUuid"
///      }
///    },
///    "name": {
///      "description": "The group's name, the string after `group`, as written; may be empty.",
///      "type": "string"
///    },
///    "uuid": {
///      "description": "The group's `(uuid …)`, as written.",
///      "$ref": "#/$defs/KiCadUuid"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct DesignBlockGroup {
    ///Whether the group is in the board or in a schematic file.
    pub document: DesignBlockGroupDocument,
    ///Repository path of the `.kicad_pcb` or `.kicad_sch` that holds the group.
    #[serde(rename = "documentPath")]
    pub document_path: RepoPath,
    ///The group's `(uuid …)`, as written.
    pub uuid: KiCadUuid,
    ///The group's name, the string after `group`, as written; may be empty.
    pub name: ::std::string::String,
    /**The group's `(lib_id …)`, as written: `<library nickname>:<block name>`
    of the design block it was placed from.*/
    #[serde(rename = "libId")]
    pub lib_id: LibId,
    /**The `(members …)` uuids, in file order, as written. A member is a
    symbol, wire, label or other item of the same file (schematic), or a
    footprint, track, via, zone or other item (board).*/
    #[serde(rename = "memberUuids")]
    pub member_uuids: ::std::vec::Vec<KiCadUuid>,
}
///The file a group is written in.
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "description": "The file a group is written in.",
///  "type": "string",
///  "enum": [
///    "board",
///    "schematic"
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
pub enum DesignBlockGroupDocument {
    #[serde(rename = "board")]
    Board,
    #[serde(rename = "schematic")]
    Schematic,
}
impl ::std::fmt::Display for DesignBlockGroupDocument {
    fn fmt(&self, f: &mut ::std::fmt::Formatter<'_>) -> ::std::fmt::Result {
        match *self {
            Self::Board => f.write_str("board"),
            Self::Schematic => f.write_str("schematic"),
        }
    }
}
impl ::std::str::FromStr for DesignBlockGroupDocument {
    type Err = self::error::ConversionError;
    fn from_str(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        match value {
            "board" => Ok(Self::Board),
            "schematic" => Ok(Self::Schematic),
            _ => Err("invalid value".into()),
        }
    }
}
impl ::std::convert::TryFrom<&str> for DesignBlockGroupDocument {
    type Error = self::error::ConversionError;
    fn try_from(value: &str) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<&::std::string::String> for DesignBlockGroupDocument {
    type Error = self::error::ConversionError;
    fn try_from(
        value: &::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
impl ::std::convert::TryFrom<::std::string::String> for DesignBlockGroupDocument {
    type Error = self::error::ConversionError;
    fn try_from(
        value: ::std::string::String,
    ) -> ::std::result::Result<Self, self::error::ConversionError> {
        value.parse()
    }
}
/**Every design-block group of the project's schematic hierarchy and board.
The document only reports what the files say: whether the `lib_id` names
a block that exists anywhere is the reader's question.*/
///
/// <details><summary>JSON schema</summary>
///
/// ```json
///{
///  "$id": "urn:prism:schema:prism.design_block_groups:a0",
///  "title": "DesignBlockGroupsA0",
///  "description": "Every design-block group of the project's schematic hierarchy and board.\nThe document only reports what the files say: whether the `lib_id` names\na block that exists anywhere is the reader's question.",
///  "type": "object",
///  "required": [
///    "groups",
///    "schema"
///  ],
///  "properties": {
///    "groups": {
///      "description": "One entry per top-level `group` form with a non-empty `lib_id`, in each\nschematic file of the hierarchy (each file once, however many sheet\ninstances use it) and in the project's board. Sorted by `document`\n(`board` before `schematic`), then `documentPath`, then `uuid`, all in\ncode point order. Empty when no group carries a `lib_id`, or when the\nproject has no schematic and no board.",
///      "type": "array",
///      "items": {
///        "$ref": "#/$defs/DesignBlockGroup"
///      }
///    },
///    "schema": {
///      "description": "Schema id of this document.",
///      "type": "string",
///      "const": "prism.design_block_groups.a0"
///    }
///  },
///  "additionalProperties": false
///}
/// ```
/// </details>
#[derive(::serde::Deserialize, ::serde::Serialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct DesignBlockGroupsA0 {
    ///Schema id of this document.
    pub schema: ::std::string::String,
    /**One entry per top-level `group` form with a non-empty `lib_id`, in each
    schematic file of the hierarchy (each file once, however many sheet
    instances use it) and in the project's board. Sorted by `document`
    (`board` before `schematic`), then `documentPath`, then `uuid`, all in
    code point order. Empty when no group carries a `lib_id`, or when the
    project has no schematic and no board.*/
    pub groups: ::std::vec::Vec<DesignBlockGroup>,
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
