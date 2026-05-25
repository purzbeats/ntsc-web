use ntsc_rs::{
    settings::{
        MenuItem, NtscEffectFullSettings, SettingDescriptor, SettingKind, SettingsList, Settings,
    },
    yiq_fielding::Rgbx,
    NtscEffect,
};
use serde::Serialize;
use wasm_bindgen::prelude::*;

/// Initialize the WASM module with better panic messages
#[wasm_bindgen(start)]
pub fn init() {
    console_error_panic_hook::set_once();
}

/// The main NTSC effect processor for use from JavaScript.
/// Holds the effect settings and processes video frames.
#[wasm_bindgen]
pub struct NtscProcessor {
    effect: NtscEffect,
    settings_list: SettingsList<NtscEffectFullSettings>,
}

#[wasm_bindgen]
impl NtscProcessor {
    /// Create a new processor with default settings
    #[wasm_bindgen(constructor)]
    pub fn new() -> Self {
        Self {
            effect: NtscEffect::default(),
            settings_list: SettingsList::new(),
        }
    }

    /// Process a single RGBA frame in-place.
    ///
    /// # Arguments
    /// * `buffer` - Mutable Uint8Array containing RGBA pixel data (4 bytes per pixel)
    /// * `width` - Frame width in pixels
    /// * `height` - Frame height in pixels
    /// * `frame_num` - Frame number (used for temporal effects like noise)
    #[wasm_bindgen]
    pub fn process_frame(
        &self,
        buffer: &mut [u8],
        width: u32,
        height: u32,
        frame_num: u32,
    ) {
        self.effect.apply_effect_to_buffer::<Rgbx, u8>(
            (width as usize, height as usize),
            buffer,
            frame_num as usize,
            [1.0, 1.0],
        );
    }

    /// Update settings from a JSON string.
    /// The JSON should match the format exported by `get_settings_json()`.
    #[wasm_bindgen]
    pub fn set_settings_json(&mut self, json: &str) -> Result<(), JsValue> {
        let full_settings: NtscEffectFullSettings = self
            .settings_list
            .from_json(json)
            .map_err(|e| JsValue::from_str(&format!("Failed to parse settings: {}", e)))?;

        self.effect = NtscEffect::from(&full_settings);
        Ok(())
    }

    /// Get current settings as a JSON string.
    #[wasm_bindgen]
    pub fn get_settings_json(&self) -> Result<String, JsValue> {
        let full_settings = NtscEffectFullSettings::from(&self.effect);
        self.settings_list
            .to_json_string(&full_settings)
            .map_err(|e| JsValue::from_str(&format!("Failed to serialize settings: {}", e)))
    }

    /// Get default settings as a JSON string.
    #[wasm_bindgen]
    pub fn get_default_settings_json(&self) -> Result<String, JsValue> {
        let default_settings = NtscEffectFullSettings::default();
        self.settings_list
            .to_json_string(&default_settings)
            .map_err(|e| JsValue::from_str(&format!("Failed to serialize settings: {}", e)))
    }

    /// Get settings descriptors for dynamic UI generation.
    /// Returns a JavaScript array of setting descriptors.
    #[wasm_bindgen]
    pub fn get_settings_descriptors(&self) -> Result<JsValue, JsValue> {
        let descriptors: Vec<SettingDescriptorJS> = convert_descriptors(
            self.settings_list.setting_descriptors.as_ref(),
        );
        serde_wasm_bindgen::to_value(&descriptors)
            .map_err(|e| JsValue::from_str(&format!("Failed to serialize descriptors: {}", e)))
    }
}

impl Default for NtscProcessor {
    fn default() -> Self {
        Self::new()
    }
}

// ============================================================================
// JavaScript-friendly descriptor types (serializable via serde)
// ============================================================================

#[derive(Serialize)]
pub struct MenuItemJS {
    pub label: String,
    pub description: Option<String>,
    pub index: u32,
}

impl From<&MenuItem> for MenuItemJS {
    fn from(item: &MenuItem) -> Self {
        Self {
            label: item.label.to_string(),
            description: item.description.map(|s| s.to_string()),
            index: item.index,
        }
    }
}

#[derive(Serialize)]
#[serde(tag = "type")]
pub enum SettingKindJS {
    #[serde(rename = "enumeration")]
    Enumeration { options: Vec<MenuItemJS> },
    #[serde(rename = "percentage")]
    Percentage { logarithmic: bool },
    #[serde(rename = "intRange")]
    IntRange { min: i32, max: i32 },
    #[serde(rename = "floatRange")]
    FloatRange { min: f32, max: f32, logarithmic: bool },
    #[serde(rename = "boolean")]
    Boolean,
    #[serde(rename = "group")]
    Group { children: Vec<SettingDescriptorJS> },
}

#[derive(Serialize)]
pub struct SettingDescriptorJS {
    pub label: String,
    pub description: Option<String>,
    pub kind: SettingKindJS,
    pub id: String,
}

fn convert_kind(kind: &SettingKind<NtscEffectFullSettings>) -> SettingKindJS {
    match kind {
        SettingKind::Enumeration { options } => SettingKindJS::Enumeration {
            options: options.iter().map(MenuItemJS::from).collect(),
        },
        SettingKind::Percentage { logarithmic } => SettingKindJS::Percentage {
            logarithmic: *logarithmic,
        },
        SettingKind::IntRange { range } => SettingKindJS::IntRange {
            min: *range.start(),
            max: *range.end(),
        },
        SettingKind::FloatRange { range, logarithmic } => SettingKindJS::FloatRange {
            min: *range.start(),
            max: *range.end(),
            logarithmic: *logarithmic,
        },
        SettingKind::Boolean => SettingKindJS::Boolean,
        SettingKind::Group { children } => SettingKindJS::Group {
            children: convert_descriptors(children),
        },
    }
}

fn convert_descriptors(
    descriptors: &[SettingDescriptor<NtscEffectFullSettings>],
) -> Vec<SettingDescriptorJS> {
    descriptors
        .iter()
        .map(|desc| SettingDescriptorJS {
            label: desc.label.to_string(),
            description: desc.description.map(|s| s.to_string()),
            kind: convert_kind(&desc.kind),
            id: desc.id.name.to_string(),
        })
        .collect()
}
