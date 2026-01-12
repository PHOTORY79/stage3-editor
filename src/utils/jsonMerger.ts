import { Stage3Root, Stage3ScenePrompt } from '../types/stage3.types';

export interface ParsedFile {
    id: string;
    name: string;
    content: string;
    parsed: Stage3Root;
    isValid: boolean;
}

export interface MergeResult {
    mergedJson: Stage3Root | null;
    warnings: string[];
}

export function parseStage3File(name: string, content: string): ParsedFile | null {
    try {
        const parsed = JSON.parse(content) as Stage3Root;
        // Simple check
        const isValid = !!(parsed.film_id && parsed.stage === 'stage3_prompt_generation');

        return {
            id: Math.random().toString(36).substr(2, 9),
            name,
            content,
            parsed,
            isValid
        };
    } catch (e) {
        console.error("Parse Error", e);
        return null;
    }
}

export function mergeStage3Files(files: ParsedFile[]): MergeResult {
    if (files.length === 0) return { mergedJson: null, warnings: [] };
    if (files.length === 1) return { mergedJson: files[0].parsed, warnings: [] };

    const warnings: string[] = [];
    const baseFile = files[0];
    const mergedJson: Stage3Root = JSON.parse(JSON.stringify(baseFile.parsed)); // Deep copy

    // Ensure video_prompts array exists
    if (!mergedJson.video_prompts) mergedJson.video_prompts = [];

    // Iterate subsequent files and merge video_prompts
    for (let i = 1; i < files.length; i++) {
        const file = files[i];

        // 1. Film ID Check
        if (file.parsed.film_id !== baseFile.parsed.film_id) {
            warnings.push(`File '${file.name}' has different film_id (${file.parsed.film_id}) than base file (${baseFile.parsed.film_id}). Merged anyway, but verify consistency.`);
        }

        // 2. Merge Video Prompts
        if (file.parsed.video_prompts && Array.isArray(file.parsed.video_prompts)) {
            // Append scenes
            // Enhancement: Logic to avoid strictly duplicate scene_ids could go here, 
            // but for now we append all, assuming user wants to combine parts.
            // Or if user provided overlapping scenes, latest overwrite?
            // "Viewer" usually implies appending distinct parts.
            // Stage 2 behavior was merging scenarios/assets. 
            // Here each file is likely a chunk of scenes.
            mergedJson.video_prompts.push(...file.parsed.video_prompts);
        }
    }

    // Sort by scene_id (Natural Sort: S1 < S2 < S10)
    mergedJson.video_prompts.sort((a, b) => {
        const idA = a.scene_id || "";
        const idB = b.scene_id || "";
        return idA.localeCompare(idB, undefined, { numeric: true, sensitivity: 'base' });
    });

    return { mergedJson, warnings };
}
