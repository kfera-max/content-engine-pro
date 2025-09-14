# Cloudflare KV Setup Guide

## KV가 이미 생성되었습니다!

다음 KV namespace가 wrangler를 통해 생성되었습니다:

### ANALYTICS_KV
- **Namespace ID**: `a97e487f71f34355a214bdf9a3913c79`
- **Preview ID**: `2733658393f5479d87c95e98896ca901`
- **Binding Name**: `ANALYTICS_KV`

## Cloudflare 대시보드에서 Pages에 KV 연결하기

Pages Functions에서 KV를 사용하려면 Cloudflare 대시보드에서 직접 설정해야 합니다:

### 방법 1: Pages 프로젝트 설정 (새로운 UI)

1. [Cloudflare Dashboard](https://dash.cloudflare.com) 로그인
2. **Workers & Pages** 섹션으로 이동
3. **content-engine-pro** 프로젝트 선택
4. **Settings** 탭 클릭
5. **Functions** 섹션 찾기 (또는 **Bindings** 섹션)
6. **KV namespace bindings** 섹션에서:
   - **Add binding** 클릭
   - Variable name: `ANALYTICS_KV`
   - KV namespace: `ANALYTICS_KV` (드롭다운에서 선택)
7. **Save** 클릭

### 방법 2: Workers 섹션에서 설정 (UI가 병합된 경우)

1. **Workers & Pages** > **KV** 섹션으로 이동
2. 생성된 KV namespace 확인:
   - Name: `ANALYTICS_KV`
   - ID: `a97e487f71f34355a214bdf9a3913c79`
3. **Workers & Pages** > **content-engine-pro** 프로젝트로 돌아가기
4. **Settings** > **Variables** 또는 **Bindings**에서:
   - KV Namespace Binding 추가
   - Binding name: `ANALYTICS_KV`
   - Namespace: 위에서 확인한 namespace 선택

## 검증 방법

KV가 제대로 연결되었는지 확인:

```bash
# 1. 테스트 엔드포인트 호출
curl https://content-engine-pro.pages.dev/api/test/kv

# 성공 응답 예시:
{
  "success": true,
  "kv_bound": true,
  "test_write_read": {
    "key": "test-1234567890",
    "written": {...},
    "retrieved": {...},
    "match": true
  },
  "keys_in_namespace": [...]
}
```

## 테스트 엔드포인트

다음 엔드포인트로 KV 기능을 테스트할 수 있습니다:

- **GET /api/test/kv** - KV 연결 상태 및 읽기/쓰기 테스트
- **POST /api/test/kv** - KV에 데이터 쓰기
  ```json
  {
    "key": "test-key",
    "value": {"data": "test"},
    "ttl": 300
  }
  ```
- **DELETE /api/test/kv?key=test-key** - KV에서 데이터 삭제

## 문제 해결

### KV가 연결되지 않는 경우

1. **배포 재시도**:
   ```bash
   wrangler pages deploy dist --project-name content-engine-pro --commit-dirty=true
   ```

2. **프로젝트 재생성** (최후의 수단):
   ```bash
   # 프로젝트 삭제
   wrangler pages project delete content-engine-pro

   # 프로젝트 재생성
   wrangler pages project create content-engine-pro

   # 배포
   wrangler pages deploy dist --project-name content-engine-pro
   ```

   그 다음 대시보드에서 KV binding 다시 설정

3. **환경 변수 확인**:
   - 대시보드에서 Environment variables 섹션 확인
   - Production과 Preview 환경 모두에 KV가 바인딩되어 있는지 확인

## 현재 상태

- ✅ KV namespace 생성 완료
- ✅ wrangler.toml 설정 완료
- ✅ 테스트 엔드포인트 구현 완료
- ✅ middleware 글로벌 스코프 문제 해결
- ⏳ Cloudflare 대시보드에서 KV binding 설정 필요

## 다음 단계

1. 위 가이드에 따라 Cloudflare 대시보드에서 KV binding 설정
2. 테스트 엔드포인트로 연결 확인
3. 프로덕션 배포 진행

---

**Note**: Cloudflare Pages의 KV binding은 대시보드나 API를 통해서만 설정 가능합니다. wrangler.toml의 설정은 참조용이며, 실제 binding은 대시보드에서 수동으로 설정해야 합니다.