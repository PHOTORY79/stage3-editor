# AIFI Stage 3 Editor 배포 가이드 (GitHub & Vercel)

이 가이드는 완성된 **Stage 3 Editor**를 GitHub에 업로드하고, Vercel을 통해 웹에 배포하는 과정을 안내합니다.

## 1. 프로젝트 준비 (로컬)

배포 전에 불필요한 파일이 업로드되지 않도록 `.gitignore` 파일을 생성해 두었습니다. (node_modules 등 제외)

### 터미널에서 GitHub 연결하기
VS Code의 터미널(Ctrl+`)을 열고 아래 명령어를 순서대로 입력하세요.

```bash
# 1. Git 초기화 (이미 되어 있을 수 있습니다)
git init

# 2. 모든 변경사항 스테이징
git add .

# 3. 커밋 생성
git commit -m "Complete Stage 3 Editor (v1.0)"

# 4. 브랜치명 변경 (main)
git branch -M main
```

이제 **GitHub 웹사이트**로 이동하여 원격 저장소(Repository)를 만들어야 합니다.

## 2. GitHub에 업로드

1.  [GitHub](https://github.com/)에 로그인합니다.
2.  우측 상단 `+` 버튼 -> **New repository** 클릭.
3.  Repository name 입력 (예: `aifi-stage3-editor`).
4.  Public/Private 선택 후 **Create repository** 클릭.
5.  생성된 화면에서 **"...or push an existing repository from the command line"** 섹션의 코드를 복사합니다.
    *   보통 다음과 같습니다:
    ```bash
    git remote add origin https://github.com/[YOUR_ID]/aifi-stage3-editor.git
    git push -u origin main
    ```
6.  복사한 코드를 **VS Code 터미널**에 붙여넣고 엔터를 누릅니다.
7.  업로드(Push)가 완료되면 GitHub 페이지를 새로고침하여 코드가 잘 올라갔는지 확인합니다.

## 3. Vercel 배포

1.  [Vercel Dashboard](https://vercel.com/dashboard)에 로그인합니다.
2.  **Add New...** -> **Project** 클릭.
3.  **Import Git Repository** 목록에서 방금 올린 `aifi-stage3-editor` 옆의 **Import** 버튼 클릭.
4.  **Configure Project** 화면이 나옵니다.
    *   **Framework Preset**: `Vite`가 자동으로 선택되어야 합니다. (안 되어 있다면 직접 선택)
    *   **Root Directory**: `./` (기본값)
    *   **Build Command**: `npm run build` (또는 `vite build`)
    *   **Output Directory**: `dist`
5.  **Environment Variables**: 특별한 환경변수(API 키 등)가 없다면 넘어갑니다.
6.  **Deploy** 버튼 클릭.

## 4. 확인

*   배포가 완료되면 화면에 폭죽 애니메이션이 나옵니다.
*   생성된 도메인(예: `aifi-stage3-editor.vercel.app`)을 클릭하여 접속해 봅니다.
*   기능(파일 업로드, 문법 오류 수정 등)이 정상 작동하는지 테스트합니다.

---

> [!TIP]
> 배포 후 코드를 수정하고 싶다면?
> 로컬에서 수정 후 `git add .` -> `git commit -m "message"` -> `git push`만 하면 Vercel이 자동으로 감지하여 **새 버전을 빌드 및 배포**합니다.
