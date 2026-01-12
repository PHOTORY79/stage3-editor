import type { ValidationError } from './jsonValidator';

interface AutoFixResult {
    fixed: boolean;
    json: string;
    fixes: string[];
}

/**
 * JSON 자동 수정 시도 (Stage 2 Logic)
 */
export function autoFixJson(input: string): AutoFixResult {
    let json = input;
    const fixes: string[] = [];

    // 1. 후행 쉼표 제거
    const trailingCommaPattern = /,(\s*[\}\]])/g;
    if (trailingCommaPattern.test(json)) {
        json = json.replace(trailingCommaPattern, '$1');
        fixes.push('후행 쉼표 제거');
    }

    // 2. 작은따옴표를 큰따옴표로 변환
    const singleQuoteKeyPattern = /'([^']+)'(\s*:)/g;
    if (singleQuoteKeyPattern.test(json)) {
        json = json.replace(singleQuoteKeyPattern, '"$1"$2');
        fixes.push('작은따옴표 → 큰따옴표 변환');
    }

    // 3. "null" 문자열을 null로 변환
    const stringNullPattern = /:\s*"null"/g;
    if (stringNullPattern.test(json)) {
        json = json.replace(stringNullPattern, ': null');
        fixes.push('"null" → null 변환');
    }

    // 4. 연속된 쉼표 제거
    const doubleCommaPattern = /,\s*,/g;
    if (doubleCommaPattern.test(json)) {
        json = json.replace(doubleCommaPattern, ',');
        fixes.push('연속된 쉼표 제거');
    }

    return {
        fixed: fixes.length > 0,
        json,
        fixes
    };
}

/**
 * 오류 수정 요청 프롬프트 생성
 */
export function generateErrorPrompt(errors: ValidationError[], jsonInput: string): string {
    const errorList = errors
        .filter(e => e.severity === 'error')
        .map((e, i) => `${i + 1}. ${e.path ? `${e.path}: ` : ''}${e.message}`)
        .join('\n');

    return `[Stage 3 JSON 오류 수정 요청]

■ 오류 목록
${errorList}

■ 요청
위 오류를 수정한 완전한 JSON을 다시 출력해주세요.`;
}
