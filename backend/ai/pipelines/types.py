from typing import Literal


GenerationMode = Literal["flux2_multi_reference", "flux_pulid_lora"]


MODE_FLUX2_MULTI_REFERENCE = "flux2_multi_reference"
MODE_FLUX_PULID_LORA = "flux_pulid_lora"


SUPPORTED_GENERATION_MODES = {
    MODE_FLUX2_MULTI_REFERENCE,
    MODE_FLUX_PULID_LORA,
}
