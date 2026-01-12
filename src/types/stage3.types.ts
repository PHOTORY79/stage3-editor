export type Stage3Stage = "stage3_prompt_generation";

export interface Stage3Root {
    film_id: string;
    stage: Stage3Stage;
    timestamp: string;
    video_prompts: Stage3ScenePrompt[];
}

export interface Stage3ScenePrompt {
    scene_id: string;
    common_prompt: Stage3CommonPrompt;
    shot_prompt: Stage3ShotPromptItem[];
}

export interface Stage3CommonPrompt {
    full: Stage3CommonPromptFull;
    compressed: string;
}

export interface Stage3CommonPromptFull {
    metadata: Stage3Metadata;
    scene_setup: Stage3SceneSetup;
    consistency_references: Stage3ConsistencyReferences;
    cinematic_setup: Stage3CinematicSetup;
    narration?: Stage3Narration;
}

export interface Stage3Metadata {
    scene: string;
    seed: string;
}

export interface Stage3SceneSetup {
    representation: string;
    quality_enhancement: string;
    core_concept: string;
    visual_style: string;
}

export interface Stage3ConsistencyReferences {
    characters?: Stage3CharacterReference[];
    location: string;
    product?: string;
}

export interface Stage3CharacterReference {
    name: string;
    voice_tone: string;
}

export interface Stage3CinematicSetup {
    lighting_color_design: Stage3LightingColorDesign;
    sound_atmosphere: Stage3SoundAtmosphere;
    directing_intention: Stage3DirectingIntention;
}

export interface Stage3LightingColorDesign {
    technique: string;
    quality: string;
    temperature: string;
    palette: string;
}

export interface Stage3SoundAtmosphere {
    ambient: string;
    bgm: string;
}

export interface Stage3DirectingIntention {
    purpose: string;
    visual_rule: string;
    pacing: string;
    do: string;
    dont: string;
}

export interface Stage3Narration {
    voice: string;
    pace: string;
    full_script?: string;
}

export interface Stage3ShotPromptItem {
    shot_id: string;
    shot_type: Stage3ShotType;
    duration: string;
    shot_list_prompt: string;
    timestamp_prompt: string;
}

export type Stage3ShotType =
    | "ESTABLISHING"
    | "NARRATIVE"
    | "INSERT"
    | "REACTION"
    | "FINAL";
