from ai.pipelines.generation import GenerationPipeline


class FluxPulidLoraPipeline(GenerationPipeline):
    """
    Local GPU path: FLUX + PuLID identity conditioning + optional per-character LoRA.

    The base GenerationPipeline owns model loading/postprocess. This wrapper keeps
    the mode explicit so API/UI can route jobs cleanly while the PuLID/LoRA internals
    are hardened over time.
    """

    pass
