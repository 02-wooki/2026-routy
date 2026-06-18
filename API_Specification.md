# Routy API Specification

### 공통 에러 코드 가이드
Routy API는 일관된 에러 처리를 위해 다음 구조를 유지합니다.

*   **에러 응답 형식**:
    ```json
    {
      "error": {
        "code": "AUTH_INVALID_CREDENTIALS",
        "message": "이메일 또는 비밀번호가 일치하지 않습니다."
      }
    }
    ```

---

### 1. Auth API 명세서

#### 1.1 회원가입 (Register)
새로운 사용자를 등록합니다.

*   **HTTP 메서드**: `POST`
*   **엔드포인트**: `/api/auth/register`
*   **JSON 요청 형식**:
    ```json
    {
      "email": "user@example.com",
      "password": "securePassword123!",
      "nickname": "여행마스터"
    }
    ```
*   **JSON 응답 형식 (성공)**:
    ```json
    {
      "message": "회원가입이 완료되었습니다.",
      "user": {
        "id": "uuid-1234",
        "email": "user@example.com",
        "nickname": "여행마스터"
      }
    }
    ```
*   **상태 코드**:
    *   **201 Created**: 가입 성공
    *   **400 Bad Request**: 필수 입력 값 누락 또는 형식 오류
    *   **409 Conflict**: 이미 존재하는 이메일

#### 1.2 로그인 (Login)
이메일과 비밀번호로 인증하고 토큰을 발급받습니다.

*   **HTTP 메서드**: `POST`
*   **엔드포인트**: `/api/auth/login`
*   **JSON 요청 형식**:
    ```json
    {
      "email": "user@example.com",
      "password": "securePassword123!"
    }
    ```
*   **JSON 응답 형식 (성공)**:
    ```json
    {
      "accessToken": "eyJhbGci...",
      "refreshToken": "def456...",
      "user": {
        "id": "uuid-1234",
        "nickname": "여행마스터",
        "profileImage": "https://s3.routy.com/profiles/1.png"
      }
    }
    ```
*   **상태 코드**:
    *   **200 OK**: 로그인 성공
    *   **401 Unauthorized**: 이메일 또는 비밀번호 불일치

#### 1.3 토큰 갱신 (Refresh Token)
만료된 액세스 토큰을 리프레시 토큰을 통해 재발급합니다.

*   **HTTP 메서드**: `POST`
*   **엔드포인트**: `/api/auth/refresh`
*   **JSON 요청 형식**:
    ```json
    {
      "refreshToken": "def456..."
    }
    ```
*   **JSON 응답 형식 (성공)**:
    ```json
    {
      "accessToken": "new-eyJhbGci...",
      "refreshToken": "new-def456..." (선택적 갱신)
    }
    ```
*   **상태 코드**:
    *   **200 OK**: 토큰 재발급 성공
    *   **403 Forbidden**: 리프레시 토큰 만료 또는 유효하지 않음

---

### 2. User API 명세서

#### 2.1 내 프로필 조회 (Get My Profile)
로그인한 사용자 본인의 상세 정보와 활동 통계를 조회합니다.

*   **HTTP 메서드**: `GET`
*   **엔드포인트**: `/api/user/me`
*   **JSON 응답 형식 (성공)**:
    ```json
    {
      "id": "uuid-1234",
      "email": "user@example.com",
      "nickname": "여행마스터",
      "profileImage": "https://s3.routy.com/profiles/1.png",
      "bio": "전 세계를 누비는 여행가입니다.",
      "stats": {
        "postCount": 24,
        "followerCount": 1400,
        "followingCount": 150
      },
      "badges": ["오사카 미식 탐험가", "도쿄 야경 마스터"]
    }
    ```
*   **상태 코드**:
    *   **200 OK**: 조회 성공
    *   **401 Unauthorized**: 유효하지 않은 토큰

#### 2.2 타인 프로필 조회 (Get User Profile)
특정 사용자의 공개 프로필과 여행 경로 목록을 조회합니다.

*   **HTTP 메서드**: `GET`
*   **엔드포인트**: `/api/user/:id`
*   **JSON 응답 형식 (성공)**:
    ```json
    {
      "id": "uuid-5678",
      "nickname": "니혼진데스",
      "profileImage": "https://s3.routy.com/profiles/2.png",
      "bio": "현지인이 알려주는 찐 스팟 공유합니다.",
      "isFollowing": true,
      "stats": {
        "postCount": 12,
        "followerCount": 850,
        "followingCount": 300
      }
    }
    ```
*   **상태 코드**:
    *   **200 OK**: 조회 성공
    *   **404 Not Found**: 존재하지 않는 사용자

#### 2.3 프로필 수정 (Update Profile)
닉네임, 한 줄 소개(Bio), 프로필 이미지를 변경합니다.

*   **HTTP 메서드**: `PATCH`
*   **엔드포인트**: `/api/user/me`
*   **JSON 요청 형식**:
    ```json
    {
      "nickname": "새로운닉네임",
      "bio": "수정된 한 줄 소개입니다.",
      "profileImage": "https://s3.routy.com/profiles/new.png"
    }
    ```
*   **상태 코드**:
    *   **200 OK**: 수정 성공
    *   **400 Bad Request**: 잘못된 입력 데이터

#### 2.4 팔로우 / 언팔로우 (Follow / Unfollow)
특정 사용자를 구독하거나 구독을 해제합니다.

*   **HTTP 메서드**: `POST` (팔로우) / `DELETE` (언팔로우)
*   **엔드포인트**: `/api/user/:id/follow`
*   **JSON 응답 형식 (성공)**:
    ```json
    {
      "message": "팔로우(또는 언팔로우) 처리가 완료되었습니다.",
    }
    ```
*   **상태 코드**:
    *   **200 OK**: 처리 성공
    *   **404 Not Found**: 대상 사용자를 찾을 수 없음

#### 2.5 팔로워 및 팔로잉 목록 조회
나를 팔로우하는 사람이나 내가 팔로우하는 사람의 목록을 확인합니다.

*   **HTTP 메서드**: `GET`
*   **엔드포인트**: `/api/user/:id/followers` 또는 `/api/user/:id/following`
*   **JSON 응답 형식 (성공)**:
    ```json
    {
      "users": [
        {
          "id": "uuid-9999",
          "nickname": "길치탈출",
          "profileImage": "https://s3.routy.com/profiles/3.png"
        }
      ],
      "total": 1
    }
    ```
*   **상태 코드**: 
    *   **200 OK**: 목록 조회 성공

---

### 3. Route API 명세서

#### 3.1 드래프트 생성 (Generate Draft)
업로드된 사진들의 메타데이터(시간, 좌표)와 GPS 로그 파일을 분석하여 방문지별로 클러스터링된 동선 초안을 반환합니다.

*   **HTTP 메서드**: `POST`
*   **엔드포인트**: `/api/route/draft`
*   **JSON 요청 형식**:
    ```json
    {
      "photos": [
        {"id": "p1", "exif": {"lat": 34.66, "lng": 135.50, "time": "2024-05-15T10:00Z"}},
        {"id": "p2", "exif": {"lat": 34.68, "lng": 135.52, "time": "2024-05-15T14:00Z"}}
      ],
      "gpsLogUrl": "https://s3.routy.com/logs/user123.gpx"
    }
    ```
*   **JSON 응답 형식 (성공)**:
    ```json
    {
      "draftId": "draft-789",
      "suggestedRoute": [
        {
          "placeName": "오사카 난바",
          "photos": ["p1"],
          "visitTime": "2024-05-15T10:00Z",
          "isVerified": true
        },
        {
          "placeName": "오사카성",
          "photos": ["p2"],
          "visitTime": "2024-05-15T14:00Z",
          "isVerified": true
        }
      ],
      "polyline": "encoded_polyline_string"
    }
    ```

#### 3.2 게시글 작성 (Create Post)
확정된 동선과 후기를 등록합니다. 서버는 내부적으로 사진의 위치와 GPS 경로가 일치하는지 확인하여 **'Proof of Visit' 배지** 부여 여부를 결정합니다.

*   **HTTP 메서드**: `POST`
*   **엔드포인트**: `/api/route`
*   **JSON 요청 형식**:
    ```json
    {
      "title": "오사카 1박 2일 정복",
      "content": "선배들의 동선을 따라갔더니 정말 편했어요!",
      "items": [
        {"placeName": "글리코상", "photoUrl": "...", "comment": "인증샷 필수!"}
      ],
      "polyline": "...",
      "tags": ["오사카", "식도락"]
    }
    ```
*   **상태 코드**:
    *   **201 Created**: 등록 성공 (내부 검증 통과 시 `isVerified: true` 반영)
    *   **400 Bad Request**: 필수 데이터 누락

#### 3.3 게시글 상세 조회 (Get Route Detail)
특정 게시글의 전체 동선, 사진 슬라이드, 지도 연동용 좌표 데이터를 조회합니다.

*   **HTTP 메서드**: `GET`
*   **엔드포인트**: `/api/route/:id`
*   **JSON 응답 형식 (성공)**:
    ```json
    {
      "id": "route-123",
      "author": {"id": "u1", "nickname": "여행마스터"},
      "title": "오사카 성 투어",
      "isVerified": true,
      "likes": 1300,
      "isLiked": false,
      "routeData": {
        "nodes": [{"lat": 34.68, "lng": 135.52, "photo": "..."}],
        "polyline": "..."
      }
    }
    ```

#### 3.4 게시글 좋아요 및 취소 (Like / Unlike)
게시물에 대한 반응을 관리합니다.

*   **HTTP 메서드**: `POST` (좋아요) / `DELETE` (취소)
*   **엔드포인트**: `/api/route/:id/like`
*   **상태 코드**: `200 OK`

#### 3.5 동선 가져오기 (Scrap / Add to My Plan)
타인의 검증된 동선을 내 여행 계획으로 복사하여 저장합니다.

*   **HTTP 메서드**: `POST`
*   **엔드포인트**: `/api/route/:id/scrap`
*   **상태 코드**: `200 OK` (성공 시 내 보관함에 원본 드래프트 id 저장)

#### 3.6 특정 유저의 게시글 목록 조회 (Get User's Routes)
특정 사용자가 작성한 모든 여행 동선 게시글을 최신순으로 조회합니다.

*   **HTTP 메서드**: `GET`
*   **엔드포인트**: `/api/route/user/:userId`
*   **Query Parameters (선택)**:
    *   `page`: 페이지 번호 (기본값: 1)
    *   `limit`: 한 페이지당 불러올 개수 (기본값: 10)
*   **JSON 응답 형식 (성공)**:
    ```json
    {
      "userId": "uuid-5678",
      "nickname": "니혼진데스",
      "posts": [
        {
          "id": "route-123",
          "title": "오사카 성 투어",
          "thumbnailUrl": "https://s3.routy.com/posts/123/thumb.jpg",
          "isVerified": true,
          "likeCount": 1300,
          "createdAt": "2024-06-10T09:00Z"
        },
        {
          "id": "route-456",
          "title": "도톤보리 먹방 로드",
          "thumbnailUrl": "https://s3.routy.com/posts/456/thumb.jpg",
          "isVerified": true,
          "likeCount": 850,
          "createdAt": "2024-06-08T15:00Z"
        }
      ],
      "totalCount": 12,
      "currentPage": 1
    }
    ```
*   **상태 코드**:
    *   **200 OK**: 목록 조회 성공
    *   **404 Not Found**: 해당 유저를 찾을 수 없음

---

### 4. Comment API 명세서

#### 4.1 댓글 작성 (Create Comment)
특정 여행 동선 게시물에 새로운 댓글을 등록합니다.

*   **HTTP 메서드**: `POST`
*   **엔드포인트**: `/api/comment`
*   **JSON 요청 형식**:
    ```json
    {
      "routeId": "route-123",
      "content": "동선이 정말 깔끔하네요! 다음 주에 참고해서 다녀오겠습니다."
    }
    ```
*   **JSON 응답 형식 (성공)**:
    ```json
    {
      "message": "댓글이 등록되었습니다.",
      "comment": {
        "id": "comment-999",
        "routeId": "route-123",
        "author": {
          "id": "uuid-1234",
          "nickname": "여행마스터",
          "profileImage": "..."
        },
        "content": "동선이 정말 깔끔하네요! 다음 주에 참고해서 다녀오겠습니다.",
        "createdAt": "2024-06-12T10:00:00Z"
      }
    }
    ```
*   **상태 코드**:
    *   **201 Created**: 등록 성공
    *   **400 Bad Request**: 필수 입력 값(내용 등) 누락
    *   **401 Unauthorized**: 인증되지 않은 사용자
    *   **404 Not Found**: 존재하지 않는 게시물에 대한 댓글 작성 시도

#### 4.2 댓글 목록 조회 (Get Comments List)
특정 게시물에 달린 모든 댓글을 조회합니다. 보통 최신순 또는 오래된순으로 정렬하여 제공합니다.

*   **HTTP 메서드**: `GET`
*   **엔드포인트**: `/api/comment/route/:routeId`
*   **JSON 응답 형식 (성공)**:
    ```json
    {
      "routeId": "route-123",
      "comments": [
        {
          "id": "comment-999",
          "author": {
            "nickname": "여행마스터",
            "profileImage": "..."
          },
          "content": "정말 유용한 정보네요!",
          "createdAt": "2024-06-12T10:00:00Z"
        }
      ],
      "totalCount": 1
    }
    ```
*   **상태 코드**:
    *   **200 OK**: 조회 성공
    *   **404 Not Found**: 해당 게시물을 찾을 수 없음

#### 4.3 댓글 삭제 (Delete Comment)
본인이 작성한 댓글을 삭제합니다.

*   **HTTP 메서드**: `DELETE`
*   **엔드포인트**: `/api/comment/:id`
*   **JSON 응답 형식 (성공)**:
    ```json
    {
      "message": "댓글이 삭제되었습니다."
    }
    ```
*   **상태 코드**:
    *   **200 OK**: 삭제 성공
    *   **401 Unauthorized**: 본인이 작성하지 않은 댓글을 삭제하려 할 때
    *   **404 Not Found**: 존재하지 않는 댓글

---

### 5. Search & Explore API 명세서

#### 5.1 키워드 기반 동선 검색 (Search Routes by Keyword)
도시명, 장소명, 또는 태그를 키워드로 하여 검증된 여행 동선 목록을 검색합니다.

*   **HTTP 메서드**: `GET`
*   **엔드포인트**: `/api/search`
*   **Query Parameters**:
    *   `q`: 검색어 (예: "오사카", "식도락")
    *   `sort`: 정렬 기준 (`latest`, `popular`, `verified`)
    *   `page`: 페이지 번호 (기본값: 1)
*   **JSON 응답 형식 (성공)**:
    ```json
    {
      "results": [
        {
          "id": "route-123",
          "title": "오사카 1박 2일 미식 여행",
          "thumbnailUrl": "https://s3.routy.com/posts/123/thumb.jpg",
          "author": "여행마스터",
          "isVerified": true,
          "likeCount": 1200,
          "tags": ["오사카", "우메다", "맛집"]
        }
      ],
      "totalCount": 45
    }
    ```
*   **상태 코드**:
    *   **200 OK**: 검색 성공

#### 5.2 지도 영역 내 동선 탐색 (Explore Routes by Map Bounds)
현재 사용자가 보고 있는 지도 화면 영역(Bounding Box) 내에 포함된 여행 동선의 마커 및 요약 정보를 조회합니다. **PostGIS의 지리 공간 쿼리**를 사용하여 처리됩니다.

*   **HTTP 메서드**: `GET`
*   **엔드포인트**: `/api/explore/map`
*   **Query Parameters** (지도 사각형 영역 좌표):
    *   `swLat`, `swLng`: 남서단 위도/경도
    *   `neLat`, `neLng`: 북동단 위도/경도
*   **JSON 응답 형식 (성공)**:
    ```json
    {
      "clusters": [
        {
          "id": "cluster-1",
          "center": {"lat": 34.66, "lng": 135.50},
          "routeCount": 53,
          "representativePost": {
            "id": "route-123",
            "title": "난바 근처 숨은 맛집 루트",
            "thumbnailUrl": "..."
          }
        }
      ]
    }
    ```
*   **상태 코드**:
    *   **200 OK**: 탐색 성공

#### 5.3 추천 키워드 및 테마 조회 (Get Trending Keywords & Themes)
실시간 인기 검색어와 '오사카 미식 탐험가' 같은 특별 배지 관련 테마를 추천합니다.

*   **HTTP 메서드**: `GET`
*   **엔드포인트**: `/api/explore/trending`
*   **JSON 응답 형식 (성공)**:
    ```json
    {
      "trendingKeywords": ["도쿄 야경", "제주도 일주일", "방콕 가성비"],
      "recommendedBadges": [
        {
          "badgeName": "오사카 미식 탐험가",
          "description": "오사카 주요 맛집 5곳 이상 방문 인증 시 획득",
          "relatedRouteCount": 120
        }
      ]
    }
    ```
*   **상태 코드**:
    *   **200 OK**: 조회 성공

---
