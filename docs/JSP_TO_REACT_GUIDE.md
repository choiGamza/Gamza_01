# Gamza WorkSpace: JSP → React (TypeScript) 전환 가이드

> 기존 **JSP + jQuery + Bootstrap 4** 코드와 새로 만든 **React + TypeScript + Vite + Tailwind CSS** 코드를 실제 우리 프로젝트 파일 기준으로 1:1 비교해 정리한 학습/참고 문서입니다.

---

## 1. 전체 구조가 어떻게 달라졌나요?

### 기존 방식 (MPA: Multi Page Application)
```text
브라우저 --(페이지 요청 /home)--> Tomcat (Spring MVC)
                                    ├─ DB 조회
                                    └─ home.jsp + leftMenu.jsp + topMenu.jsp 를 HTML로 합쳐서 통째로 전송
브라우저 <---(완성된 HTML 전체)--- Tomcat
  └─ 페이지가 완전히 새로고침됨 → DOMContentLoaded 실행 → JS가 다시 API 호출 & 사이드바 열기
```

### 새로운 방식 (SPA: Single Page Application)
```text
[개발 중]
브라우저 --(화면 요청 localhost:5173)--> Vite 개발 서버 (React/TypeScript 실시간 변환)
브라우저 --(API 요청 /api/**)----------> Vite Proxy --> Spring Boot (localhost:8080)
                                                            └─ JSON 데이터만 반환!
React: 사이드바·상단바는 그대로 두고, 우측 본문(<Outlet />)만 즉시 교체!
```

| 구분 | 기존 JSP 방식 | 새로운 React 방식 |
|---|---|---|
| 화면 렌더링 주체 | 서버 (Tomcat + Jasper) | 브라우저 (React) |
| 페이지 이동 시 | HTML 전체 새로고침 (사이드바 깜빡임 발생) | 필요한 본문 컴포넌트만 0ms 교체 |
| 서버의 역할 | HTML 생성 + API 응답 | 순수 JSON API 응답 (`/api/**`) |
| 개발 중 수정 반영 | Java 재시작(약 20초) 또는 브라우저 새로고침 | 저장 즉시 0.1초 자동 반영 (Vite HMR) |
| 최종 운영 배포 | WAR 단일 배포 | `npm run build:spring` 결과물(`static/app/`)을 Spring Boot에 올려 **단일 포트(8080/app)**로 서비스 |

---

## 2. 파일 확장자 & 폴더 1:1 비교

| React / TypeScript 파일 | 기존 프로젝트에서 해당하는 파일 | 역할 |
|---|---|---|
| **`.ts`** (TypeScript) | `UserVO.java` + 순수 로직 `.js` | **HTML 태그가 없는 순수 코드/타입 파일**<br>예: `frontend/src/types/auth.ts`, `frontend/src/api/auth.ts` |
| **`.tsx`** (TypeScript + JSX) | **`.jsp` + 화면 전용 `*Controller.js`** | **화면 태그(JSX)와 이벤트 로직을 하나로 합친 컴포넌트**<br>예: `frontend/src/pages/HomePage.tsx`, `Sidebar.tsx` |
| `frontend/vite.config.ts` | Tomcat `server.xml` / `web.xml` | 개발 서버 포트(`5173`), 프록시(`8080`), 청크 분리(`manualChunks`) 설정 |
| `frontend/package.json` | `pom.xml` | 라이브러리 의존성 관리 + 실행 스크립트(`dev`, `build`, `build:spring`) |
| `frontend/src/index.css` | `resources/css/common.css` | Tailwind CSS 및 전역 디자인 토큰 |

> 💡 **쉽게 구분하기**: 파일 안에 `<div>`, `<button>` 같은 태그가 들어가면 **`.tsx`**, 순수 함수/타입 정의만 있으면 **`.ts`**입니다.

---

## 3. 실제 우리 프로젝트 코드 1:1 비교

### ① 데이터 모델 정의: Java `VO` vs TypeScript `interface`

#### 기존 (`src/main/java/com/spring/vo/UserVO.java`)
```java
public class UserVO {
    private String userId;
    private String userName;
    private String department;
    private String position;
    private String email;
}
```

#### React / TypeScript (`frontend/src/types/auth.ts`)
```ts
export interface User {
  userId: string;
  userName: string;
  department?: string; // ? 는 null/undefined 허용(선택값)이라는 뜻
  position?: string;
  email?: string;
}
```
- **장점**: 오타(`user.usrName` 등)를 브라우저에서 실행하기 전에 **IntelliJ에서 빨간 줄로 바로 잡아줍니다.** (자바의 컴파일 타임 타입 체크와 동일!)

---

### ② 화면 렌더링: JSP + jQuery DOM 조작 vs React `useState` + `useEffect`

#### 기존 (`Main/home.jsp` + `resources/js/homeController.js`)
```html
<!-- home.jsp: 껍데기 HTML에 ID를 심어둠 -->
<tbody id="homeNoticeList">
  <tr><td class="text-muted text-center">불러오는 중...</td></tr>
</tbody>
```
```javascript
// homeController.js: ID를 찾아서 직접 비우고 HTML 요소를 하나씩 조립
document.addEventListener("DOMContentLoaded", function () {
    axios.get("/notice/recent").then(function (res) {
        const $tbody = $("#homeNoticeList");
        $tbody.empty();
        res.data.notices.forEach(function (item) {
            const $tr = $("<tr>").append($("<td>").text(item.title));
            $tbody.append($tr);
        });
    });
});
```
- **단점**: JSP의 `id="..."`와 JS의 `$("#...")`이 따로 놀기 때문에, ID 이름이 하나만 어긋나도 화면이 먹통이 됩니다. (실제로 아까 메신저 입장 버튼이 안 눌렸던 원인!)

#### React (`frontend/src/pages/HomePage.tsx`)
```tsx
export function HomePage() {
  // 1. 화면에 보여줄 데이터 상태(state) 선언
  const [notices, setNotices] = useState<NoticeSummary[]>([]);
  const [loading, setLoading] = useState(true);

  // 2. 화면이 처음 뜰 때(DOMContentLoaded와 동일) API 호출 → state에 저장
  useEffect(() => {
    fetchRecentCommunity()
      .then((res) => setNotices(res.notices))
      .finally(() => setLoading(false));
  }, []);

  // 3. state 값에 따라 화면이 자동으로 그려짐 (DOM ID 조작 0%)
  return (
    <div>
      {loading ? (
        <div>불러오는 중...</div>
      ) : (
        notices.map((item) => (
          <div key={item.bid}>
            <span>공지</span>
            <span>{item.title}</span>
            <span>{item.rdate}</span>
          </div>
        ))
      )}
    </div>
  );
}
```
- **핵심 차이**: `setNotices(...)`로 **데이터만 바꿔주면 React가 화면을 알아서 갱신**합니다.

---

### ③ 공통 레이아웃 & 사이드바: `<jsp:include>` + Bootstrap Collapse vs SPA `AppLayout` + `Sidebar`

#### 기존 (`Common/leftMenu.jsp` + `resources/js/common.js`)
- 모든 JSP 파일마다 `<jsp:include page="/WEB-INF/views/Common/leftMenu.jsp" />`를 반복 작성
- 메뉴 클릭 → 페이지 전체 새로고침 → `DOMContentLoaded`에서 `common.js`가 뒤늦게 `.collapse.addClass("show")` 실행
- Bootstrap jQuery가 매번 픽셀 높이를 계산하느라 **한 틱 지연/깜빡임** 발생

#### React (`frontend/src/components/layout/AppLayout.tsx` + `Sidebar.tsx`)
```tsx
// AppLayout.tsx: 사이드바와 상단바는 고정, <Outlet /> 자리만 페이지별로 교체!
export function AppLayout() {
  return (
    <div className="flex min-h-screen bg-[#f6f8fb]">
      <Sidebar />
      <div className="flex flex-1 flex-col">
        <Topbar />
        <main className="flex-1 px-7 py-7">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
```
```tsx
// Sidebar.tsx: 열림/닫힘을 state로 즉시 제어 (jQuery 0%)
const [openIds, setOpenIds] = useState<Record<string, boolean>>({});
const toggleGroup = (id: string) => {
  setOpenIds((prev) => ({ ...prev, [id]: !prev[id] }));
};
```
- **핵심 차이**: 페이지를 이동해도 `<Sidebar />`가 다시 그려지지 않으므로 **깜빡임·접힘 지연이 완전히 사라집니다.** 또한 `pathname === item.to` 비교로 **하위 메뉴만 활성 색상**을 깔끔하게 줄 수 있습니다.

---

### ④ 전역 로그인 세션: `HttpSession` + `${user.name}` vs `AuthContext` (`useAuth()`)

#### 기존 (JSP)
- 서버 세션에 저장된 객체를 JSP EL 표현식(`${user.name}`, `<c:if test="${user.id == 'admin'}">`)으로 직접 출력
- JS에서 쓰려면 `<div id="appMeta" data-user-id="${user.id}">`처럼 숨은 DOM 속성에 담아 넘겨야 했음

#### React (`frontend/src/context/AuthContext.tsx`)
- 앱이 켜질 때 `GET /api/auth/me` 한 번 호출해 현재 로그인 사용자(`User`)를 전역 Context에 저장
- 어떤 컴포넌트에서든 한 줄이면 바로 사용:
```tsx
const { user, isAdmin, logout } = useAuth();
```

---

### ⑤ 모달 & 컴포넌트 재사용: `footer.jsp` 모달 vs `ProfileModal` Props

#### 기존 (`Common/footer.jsp`)
- `data-toggle="modal" data-target="#changeModal"`로 전역 DOM ID에 의존
- 모든 페이지 하단에 숨겨진 모달 HTML을 항상 포함

#### React (`frontend/src/components/layout/ProfileModal.tsx`)
```tsx
// Topbar.tsx에서 자바 메서드 호출하듯 props 전달
<ProfileModal open={profileOpen} onClose={() => setProfileOpen(false)} />
```
- `open`이 `false`면 아예 DOM에 렌더링조차 되지 않고, `true`일 때만 깔끔하게 표시됩니다.

---

### ⑥ 스타일링: Bootstrap 4 + `common.css` vs Tailwind CSS v4

#### 기존 (`common.css` + Bootstrap 4)
- `sb-admin.css`와 `bootstrap.min.css`의 낡은 스타일을 덮어쓰기 위해 `!important`를 많이 써야 했음

#### React (`Tailwind CSS v4`)
```tsx
<button className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">
  변경 저장
</button>
```
- HTML 태그 바로 옆에서 여백(`px-4 py-2`), 색상(`bg-indigo-600`), 둥근 모서리(`rounded-xl`), 호버(`hover:bg-indigo-700`)를 직관적으로 조합합니다.
- 다른 페이지 CSS와 충돌할 일이 없고, 최종 빌드 시 실제로 쓴 클래스만 뽑아 CSS 파일 크기도 매우 작아집니다.

---

## 4. 자바/JSP 개발자를 위한 React 핵심 문법 치트시트

| React 문법 | 자바 / JSP / jQuery 비유 | 언제 쓰나요? |
|---|---|---|
| `useState(초기값)` | 화면과 자동 동기화되는 필드 변수 | 입력값, 목록 데이터, 모달 열림 여부, 로딩 상태 |
| `useEffect(() => { ... }, [])` | `$(document).ready(...)` / `DOMContentLoaded` | 화면 진입 시 백엔드 API 초기 호출 |
| `props` | 자바 메서드 매개변수 (`foo(int a)`) | 부모 컴포넌트 → 자식 컴포넌트로 데이터/콜백 전달 |
| `useContext` (`useAuth`) | Spring `@SessionAttribute` / 전역 빈 | 로그인 사용자처럼 여러 화면에서 공통으로 쓰는 상태 |
| `<Link to="/home">` | `<a href="/home">` (새로고침 없는 SPA 버전) | 사이드바/버튼으로 다른 화면 이동 |
| `{isAdmin && <Menu />}` | `<c:if test="${user.id == 'admin'}">` | 조건에 따라 화면 요소 보여주기 |
| `{list.map(item => ...)}` | `<c:forEach items="${list}" var="item">` | 배열 데이터를 카드/테이블 행으로 반복 출력 |
| `className="..."` | HTML의 `class="..."` | JS 예약어 `class`와 겹치지 않게 React에서만 `className` 사용 |

---

## 5. 실행 방법 요약

### A. 개발 모드 (실시간 수정 반영 · HMR)
1. **백엔드 실행 (포트 `8080`)**: IntelliJ에서 `GamzaApplication` 실행 (로컬 H2 DB 자동 초기화)
2. **프론트엔드 실행 (포트 `5173`)**: IntelliJ에서 `frontend/package.json`의 `"dev": "vite"` 실행 (또는 `frontend` 폴더에서 `npm.cmd run dev`)
3. **접속**: `http://localhost:5173` (`admin` / `admin` 또는 `dev1` / `1234`)

### B. 단일 포트 통합 배포 모드 (Vite 없이 8080 포트 단독 실행!)
1. `frontend` 폴더에서 `npm.cmd run build:spring` 실행 → `src/main/resources/static/app/`에 최적화된 React 번들 생성
2. Spring Boot(`GamzaApplication`)만 실행
3. **React 앱 접속**: `http://localhost:8080/app`
4. **기존 JSP 화면 비교**: `http://localhost:8080/` 에서 기존 화면도 그대로 확인 가능

---

## 6. 점진적 전환 로드맵 (전체 완료 🎉)

- [x] **7-1**: React + TypeScript + Vite + Tailwind CSS 초기 세팅, 로그인, SPA 레이아웃/사이드바, 홈 대시보드
- [x] **7-2**: 회사 조직도(심슨 아바타) + 부서별 구성원 + 관리자 부서/회원 관리
- [x] **7-3**: 공지사항 / 게시판 (목록, 검색, 페이지네이션, 글쓰기/수정/삭제, 댓글)
- [x] **7-4**: 휴가 관리 (사용자 신청/조회 + 관리자 승인/반려)
- [x] **7-5**: 개인 업무일지 + 팀 프로젝트(진행률/상세 체크) + 실시간 부서 메신저(WebSocket)
- [x] **7-6**: 코드 스플리팅 최적화, 미사용 파일 정리, Spring Boot 단일 포트(`/app`) 통합 빌드 및 전체 테스트 검증
