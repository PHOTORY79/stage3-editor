import { Stage3Root } from '../types/stage3.types';

export type ErrorSeverity = 'error' | 'warning' | 'info';
export type ErrorCategory = 'essential' | 'schema' | 'content' | 'other';

export interface ValidationError {
    type: 'syntax' | 'schema';
    severity: ErrorSeverity;
    category: ErrorCategory;
    path: string;
    message: string;
    suggestion?: string;
}

export interface ValidationResult {
    isValid: boolean;
    errors: ValidationError[];
    autoFixed: boolean;
    fixedJson?: string;
}

export function validateStage3Json(json: Stage3Root): ValidationError[] {
    const errors: ValidationError[] = [];

    const addError = (
        category: ErrorCategory,
        message: string,
        path: string,
        severity: ErrorSeverity = 'error'
    ) => {
        errors.push({
            type: 'schema',
            severity,
            category,
            path,
            message,
        });
    };

    // 1. Essential Fields
    if (!json.film_id) {
        addError('essential', 'film_id가 누락되었습니다.', 'film_id');
    }
    if (!json.stage) {
        addError('essential', 'stage가 누락되었습니다.', 'stage');
    } else if (json.stage !== 'stage3_prompt_generation') {
        addError('essential', `stage 값은 'stage3_prompt_generation'이어야 합니다. (현재: ${json.stage})`, 'stage');
    }
    if (!json.timestamp) {
        addError('essential', 'timestamp가 누락되었습니다.', 'timestamp');
    }
    if (!json.video_prompts) {
        addError('essential', 'video_prompts 배열이 누락되었습니다.', 'video_prompts');
    } else if (!Array.isArray(json.video_prompts)) {
        addError('essential', 'video_prompts는 배열이어야 합니다.', 'video_prompts');
    }

    // 2. Scene Prompt Validation (Deeper check sample)
    if (Array.isArray(json.video_prompts)) {
        json.video_prompts.forEach((scene, idx) => {
            if (!scene.scene_id) {
                addError('content', `Scene ${idx + 1}: scene_id가 누락되었습니다.`, `video_prompts[${idx}].scene_id`);
            }
            if (!scene.shot_prompt || !Array.isArray(scene.shot_prompt)) {
                addError('content', `Scene ${idx + 1}: shot_prompt 배열이 잘못되었습니다.`, `video_prompts[${idx}].shot_prompt`);
            } else {
                scene.shot_prompt.forEach((shot, sIdx) => {
                    const invalidDurationPattern = /^[0-9]+(\.[0-9]+)?s$/;
                    if (!shot.duration || !invalidDurationPattern.test(shot.duration)) {
                        addError('content', `Shot ${shot.shot_id || sIdx}: duration 형식이 잘못되었습니다 (예: "3.5s").`, `video_prompts[${idx}].shot_prompt[${sIdx}].duration`);
                    }
                });
            }
        });
    }

    return errors;
}
