# 🗄️ Gamza WorkSpace 데이터베이스 스키마 명세서

> **기준**: Spring Boot 3.3.6 + Spring Data JPA (Hibernate) / MySQL 8.0 (`utf8mb4`) · 로컬 H2 (`MODE=MySQL`)  
> **엔티티 경로**: `src/main/java/com/spring/domain/entity/` (총 **20개 테이블**)

---

## 1. DB 연결 시 알아두어야 할 핵심 사항

### ✅ 빈 DB 스키마만 만들어도 테이블은 자동 생성됩니다!
`src/main/resources/application.yml`의 `mysql` 프로파일에 `spring.jpa.hibernate.ddl-auto: update`가 설정되어 있습니다.

1. MySQL에 빈 데이터베이스만 먼저 생성합니다.
   ```sql
   CREATE DATABASE IF NOT EXISTS spring_gamza
     DEFAULT CHARACTER SET utf8mb4
     DEFAULT COLLATE utf8mb4_unicode_ci;
   ```
2. `src/main/resources/application-local.yml` (`.gitignore` 대상)에 실제 DB 계정 정보를 넣거나 환경변수를 설정합니다.
   ```yaml
   spring:
     profiles:
       active: mysql
     datasource:
       url: jdbc:mysql://localhost:3306/spring_gamza?useUnicode=true&characterEncoding=UTF-8&serverTimezone=Asia/Seoul
       username: YOUR_DB_USER
       password: YOUR_DB_PASSWORD
   ```
3. Spring Boot를 실행하면 Hibernate가 아래 **20개 테이블과 누락된 컬럼을 자동 생성(`update`)** 합니다.
4. 직접 테이블을 수동 생성하거나 운영 환경에서 `ddl-auto: validate`로 전환하려면 문서 하단의 **[5. MySQL 8.0 전체 DDL 스크립트](#5-mysql-80-전체-ddl-스크립트)**를 그대로 실행하세요.

> **⚠️ 주의 (최초 MySQL 기동 시 관리자 계정)**  
> `LocalDataInitializer`는 `@Profile("local")` 전용이므로 `mysql` 프로파일에서는 샘플 데이터가 자동 주입되지 않습니다.  
> 최초 MySQL 연결 시 아래 부서 + 관리자 계정(`admin`) 1건은 직접 `INSERT`하거나, 로그인 페이지 테스트용으로 `auth.temp-admin.enabled: true`를 잠시 켜서 계정을 등록해야 합니다.

---

## 2. 전체 테이블 목록 (20개)

| # | 도메인 | 테이블명 | JPA Entity | 설명 |
| :-: | --- | --- | --- | --- |
| 1 | 조직/회원 | `department` | `Department` | 사내 부서 및 소속 인원 수 |
| 2 | 조직/회원 | `` `user` `` | `Member` | 직원 계정 및 프로필 정보 (Soft Delete) |
| 3 | 근태 | `attendance` | `Attendance` | 직원 일일 출퇴근·근무시간·지각/조퇴·메모 🆕 |
| 4 | 알림 | `notification` | `Notification` | 실시간 알림 센터 (공지·댓글·휴가·프로젝트·캘린더·전자결재 알림) 🆕 |
| 5 | 캘린더 | `calendar_event` | `CalendarEvent` | 전사·부서·개인 공유 캘린더 일정 🆕 |
| 6 | 파일/이미지 | `uploaded_file` | `UploadedFile` | 게시글·프로젝트·전자결재·메신저 첨부파일 및 사원 프로필 이미지 메타데이터 🆕 |
| 7 | 전자결재 | `approval_document` | `ApprovalDocument` | 전자결재 기안 문서 (지출결의서·품의서·외근/출장·일반기안) 🆕 |
| 8 | 전자결재 | `approval_line` | `ApprovalLine` | 전자결재 다단계 결재선 · 승인/반려 도장 및 의견 🆕 |
| 9 | 전자결재 | `approval_reference` | `ApprovalReference` | 전자결재 참조인(CC · 열람/알림 공유 대상) 🆕 |
| 10 | 게시판 | `notice` | `Notice` | 공지사항 및 사내 자유게시판 게시글 |
| 11 | 게시판 | `noticereply` | `NoticeReply` | 게시글 댓글 |
| 12 | 휴가 | `holiday` | `Holiday` | 직원 휴가 신청 및 결재 상태 |
| 13 | 개인업무 | `task` | `PersonalTask` | 개인 스티커 메모 (위치·크기·색상·zIndex 포함) |
| 14 | 팀 프로젝트 | `projectmember` | `ProjectMember` | 프로젝트 메타 정보·참여자·진행률 |
| 15 | 팀 프로젝트 | `projecttask` | `ProjectTask` | 프로젝트 내 업무 대분류 |
| 16 | 팀 프로젝트 | `projecttaskdetail` | `ProjectTaskDetail` | 업무 대분류 하위의 세부 체크리스트 |
| 17 | 팀 프로젝트 | `projectfile` | `ProjectFile` | 프로젝트 첨부파일 메타 정보 (레거시 호환) |
| 18 | 메신저 | `chat_room` | `ChatRoom` | 멀티 채팅방 (전사/부서/1:1 DM/그룹) |
| 19 | 메신저 | `chat_room_member` | `ChatRoomMember` | 채팅방 참여 멤버 매핑 |
| 20 | 메신저 | `chat_message` | `ChatMessageEntity` | 채팅방 실시간 메시지 · 이미지 · 업무 스티커 · 시스템 안내 |

---

## 3. 논리 ERD (테이블 관계도)

```mermaid
erDiagram
    department ||--o{ user : "department"
    user ||--o{ attendance : "user_id"
    user ||--o{ notification : "recipient_id"
    user ||--o{ calendar_event : "creator_id"
    user ||--o{ uploaded_file : "uploader_id"
    user ||--o{ approval_document : "drafter_id"
    approval_document ||--o{ approval_line : "document_id"
    user ||--o{ approval_line : "approver_id"
    approval_document ||--o{ approval_reference : "document_id"
    user ||--o{ approval_reference : "referrer_id"
    user ||--o{ notice : "name = user_id"
    notice ||--o{ noticereply : "bid"
    user ||--o{ holiday : "id = user_id"
    user ||--o{ task : "id = user_id"
    user ||--o{ projectmember : "id = user_id"
    projectmember ||--o{ projecttask : "number"
    projecttask ||--o{ projecttaskdetail : "number + task"
    projectmember ||--o{ projectfile : "number"
    chat_room ||--o{ chat_room_member : "room_id"
    user ||--o{ chat_room_member : "user_id"
    chat_room ||--o{ chat_message : "room_id"
```

> 현재 스키마는 기존 레거시 테이블과의 호환성 및 유연한 삭제를 위해 물리적 Foreign Key 대신 **애플리케이션 서비스 계층에서 참조 무결성**을 관리합니다.

---

## 4. 테이블별 상세 컬럼 명세

### 4-1. `department` (부서)
* Entity: `com.spring.domain.entity.Department`

| 컬럼명 | MySQL 타입 | NULL | 키 / 제약 | 기본값 | Java 필드 | 설명 |
| --- | --- | :-: | --- | --- | --- | --- |
| `department` | `VARCHAR(50)` | NO | **PK** | - | `department` | 부서명 (예: `관리팀`, `개발팀`, `기획팀`) |
| `totalnum` | `INT` | NO | - | `0` | `totalnum` | 소속 활성 직원 수 |

---

### 4-2. `` `user` `` (직원 / 회원)
* Entity: `com.spring.domain.entity.Member`
* ⚠️ `user`는 MySQL 예약어와 겹칠 수 있으므로 SQL 작성 시 반드시 백틱(`` `user` ``)으로 감쌉니다.

| 컬럼명 | MySQL 타입 | NULL | 키 / 제약 | 기본값 | Java 필드 | 설명 |
| --- | --- | :-: | --- | --- | --- | --- |
| `seq` | `INT` | NO | **PK**, `AUTO_INCREMENT` | - | `seq` | 회원 일련번호 |
| `user_id` | `VARCHAR(50)` | NO | **UNIQUE** | - | `userId` | 로그인 아이디 |
| `user_pw` | `VARCHAR(100)` | NO | - | - | `userPw` | BCrypt 암호화 비밀번호 |
| `user_name` | `VARCHAR(50)` | NO | - | - | `userName` | 직원 이름 |
| `department` | `VARCHAR(50)` | YES | - | `'미지정'` | `department` | 소속 부서명 |
| `position` | `VARCHAR(50)` | YES | - | `'사원'` | `position` | 직급 (`관리자`, `팀장`, `대리`, `사원` 등) |
| `sex` | `VARCHAR(10)` | YES | - | - | `sex` | 성별 (`남` / `여`) |
| `registernum` | `VARCHAR(30)` | YES | - | - | `registernum` | 사번 / 주민등록 앞자리 등 식별번호 |
| `phonenum` | `VARCHAR(30)` | YES | - | - | `phonenum` | 연락처 |
| `address` | `VARCHAR(255)` | YES | - | - | `address` | 주소 |
| `email` | `VARCHAR(100)` | YES | - | - | `email` | 이메일 |
| `profileimg` | `VARCHAR(255)` | YES | - | `'false'` | `profileimg` | 프로필 이미지 보유 여부 (`'true'` / `'false'`) |
| `create_date` | `DATETIME(6)` | YES | - | `NOW()` | `createDate` | 가입(등록) 일시 |
| `delete_flag` | `INT` | NO | - | `0` | `deleteFlag` | 소프트 삭제 여부 (`0`: 활성, `1`: 삭제/퇴사) |

---

### 4-3. `attendance` (근태 · 출퇴근 기록) 🆕
* Entity: `com.spring.domain.entity.Attendance`
* 유니크 제약: `uk_attendance_user_date (user_id, work_date)` / 인덱스: `idx_attendance_work_date (work_date)`

| 컬럼명 | MySQL 타입 | NULL | 키 / 제약 | 기본값 | Java 필드 | 설명 |
| --- | --- | :-: | --- | --- | --- | --- |
| `id` | `BIGINT` | NO | **PK**, `AUTO_INCREMENT` | - | `id` | 근태 기록 일련번호 |
| `user_id` | `VARCHAR(50)` | NO | **UNIQUE** (`uk_attendance_user_date`) | - | `userId` | 직원 `user_id` |
| `work_date` | `DATE` | NO | **UNIQUE**, **INDEX** (`idx_attendance_work_date`) | - | `workDate` | 근무 일자 (`YYYY-MM-DD`) |
| `check_in_at` | `DATETIME(6)` | YES | - | `NULL` | `checkInAt` | 출근 시각 |
| `check_out_at` | `DATETIME(6)` | YES | - | `NULL` | `checkOutAt` | 퇴근 시각 |
| `work_minutes` | `INT` | NO | - | `0` | `workMinutes` | 누적 근무시간 (분 단위) |
| `status` | `VARCHAR(20)` | NO | - | `'NORMAL'` | `status` | 근태 구분 (`NORMAL`: 정상, `LATE`: 지각, `EARLY_LEAVE`: 조퇴) |
| `memo` | `VARCHAR(255)` | YES | - | `NULL` | `memo` | 근태 메모 (재택·외근·지각 사유 등) |
| `created_at` | `DATETIME(6)` | NO | - | `NOW()` | `createdAt` | 생성 일시 |
| `updated_at` | `DATETIME(6)` | NO | - | `NOW()` | `updatedAt` | 수정 일시 |

---

### 4-4. `notification` (실시간 알림 센터) 🆕
* Entity: `com.spring.domain.entity.Notification`
* 인덱스: `idx_notification_recipient_created (recipient_id, created_at)`

| 컬럼명 | MySQL 타입 | NULL | 키 / 제약 | 기본값 | Java 필드 | 설명 |
| --- | --- | :-: | --- | --- | --- | --- |
| `id` | `BIGINT` | NO | **PK**, `AUTO_INCREMENT` | - | `id` | 알림 일련번호 |
| `recipient_id` | `VARCHAR(50)` | NO | **INDEX** (`idx_notification_recipient_created`) | - | `recipientId` | 수신자 `user_id` |
| `type` | `VARCHAR(30)` | NO | - | `'SYSTEM'` | `type` | 알림 유형 (`NOTICE`, `REPLY`, `HOLIDAY`, `PROJECT`, `CALENDAR`, `SYSTEM`) |
| `title` | `VARCHAR(120)` | NO | - | - | `title` | 알림 제목 |
| `message` | `VARCHAR(400)` | NO | - | - | `message` | 알림 상세 메시지 |
| `link` | `VARCHAR(200)` | YES | - | `NULL` | `link` | 클릭 시 이동할 프론트 경로 (`/notice`, `/adminHoliday` 등) |
| `is_read` | `BIT(1)` / `TINYINT(1)` | NO | - | `0` | `isRead` | 읽음 여부 (`false`/`0`: 미확인, `true`/`1`: 읽음) |
| `created_at` | `DATETIME(6)` | NO | **INDEX** | `NOW()` | `createdAt` | 발생 일시 |

---

### 4-5. `calendar_event` (공유 캘린더 일정) 🆕
* Entity: `com.spring.domain.entity.CalendarEvent`
* 인덱스: `idx_calendar_date_range (start_date, end_date)`, `idx_calendar_scope_dept (scope, department)`

| 컬럼명 | MySQL 타입 | NULL | 키 / 제약 | 기본값 | Java 필드 | 설명 |
| --- | --- | :-: | --- | --- | --- | --- |
| `id` | `BIGINT` | NO | **PK**, `AUTO_INCREMENT` | - | `id` | 일정 일련번호 |
| `title` | `VARCHAR(120)` | NO | - | - | `title` | 일정 제목 |
| `description` | `TEXT` | YES | - | `NULL` | `description` | 상세 설명/메모 |
| `scope` | `VARCHAR(20)` | NO | **INDEX** | `'DEPARTMENT'` | `scope` | 공개 범위 (`COMPANY`, `DEPARTMENT`, `PERSONAL`) |
| `department` | `VARCHAR(50)` | YES | **INDEX** | `NULL` | `department` | 부서 일정 시 대상 부서명 |
| `category` | `VARCHAR(30)` | NO | - | `'MEETING'` | `category` | 카테고리 (`MEETING`, `EVENT`, `DEADLINE`, `PERSONAL`, `ETC`) |
| `color` | `VARCHAR(20)` | NO | - | `'indigo'` | `color` | UI 색상 (`indigo`, `emerald`, `amber`, `rose`, `violet`, `sky`) |
| `start_date` | `DATE` | NO | **INDEX** | - | `startDate` | 시작일 (`YYYY-MM-DD`) |
| `end_date` | `DATE` | NO | **INDEX** | - | `endDate` | 종료일 (`YYYY-MM-DD`) |
| `start_time` | `VARCHAR(5)` | YES | - | `NULL` | `startTime` | 시작 시간 (`HH:mm`, 종일이면 NULL) |
| `end_time` | `VARCHAR(5)` | YES | - | `NULL` | `endTime` | 종료 시간 (`HH:mm`, 종일이면 NULL) |
| `all_day` | `BIT(1)` / `TINYINT(1)` | NO | - | `0` | `allDay` | 종일 일정 여부 |
| `location` | `VARCHAR(120)` | YES | - | `NULL` | `location` | 회의실 / 장소 |
| `creator_id` | `VARCHAR(50)` | NO | - | - | `creatorId` | 작성자 `user_id` |
| `creator_name` | `VARCHAR(50)` | NO | - | - | `creatorName` | 작성자 이름 |
| `created_at` | `DATETIME(6)` | NO | - | `NOW()` | `createdAt` | 생성 일시 |
| `updated_at` | `DATETIME(6)` | NO | - | `NOW()` | `updatedAt` | 수정 일시 |

---

### 4-5-1. `uploaded_file` (통합 첨부파일 & 이미지) 🆕
* Entity: `com.spring.domain.entity.UploadedFile`
* 인덱스: `idx_uploaded_file_target (target_type, target_id)`
* 실제 바이너리는 `file.upload-dir` (`./uploads`) 경로에 UUID 파일명으로 안전하게 저장됩니다.

| 컬럼명 | MySQL 타입 | NULL | 키 / 제약 | 기본값 | Java 필드 | 설명 |
| --- | --- | :-: | --- | --- | --- | --- |
| `id` | `BIGINT` | NO | **PK**, `AUTO_INCREMENT` | - | `id` | 파일 일련번호 |
| `target_type` | `VARCHAR(30)` | NO | **INDEX** | - | `targetType` | 첨부 대상 (`NOTICE`, `PROJECT`, `PROFILE`, `APPROVAL`, `CHAT`) |
| `target_id` | `VARCHAR(60)` | NO | **INDEX** | - | `targetId` | 대상 ID (게시글 `bid`, 프로젝트 `number`, 결재 문서 `id`, 채팅방 `room_id`, 직원 `user_id`) |
| `original_name` | `VARCHAR(255)` | NO | - | - | `originalName` | 원본 파일명 |
| `stored_name` | `VARCHAR(255)` | NO | **UNIQUE** | - | `storedName` | 디스크 저장 UUID 파일명 |
| `content_type` | `VARCHAR(120)` | NO | - | `'application/octet-stream'` | `contentType` | MIME 타입 (`image/png`, `application/pdf` 등) |
| `file_size` | `BIGINT` | NO | - | `0` | `fileSize` | 파일 크기 (bytes) |
| `uploader_id` | `VARCHAR(50)` | NO | - | - | `uploaderId` | 업로더 `user_id` |
| `uploader_name` | `VARCHAR(50)` | NO | - | - | `uploaderName` | 업로더 이름 |
| `created_at` | `DATETIME(6)` | NO | - | `NOW()` | `createdAt` | 업로드 일시 |

---

### 4-5-2. `approval_document` (전자결재 기안 문서) 🆕
* Entity: `com.spring.domain.entity.ApprovalDocument`
* 인덱스: `idx_approval_doc_drafter (drafter_id)`, `idx_approval_doc_status (status)`

| 컬럼명 | MySQL 타입 | NULL | 키 / 제약 | 기본값 | Java 필드 | 설명 |
| --- | --- | :-: | --- | --- | --- | --- |
| `id` | `BIGINT` | NO | **PK**, `AUTO_INCREMENT` | - | `id` | 결재 문서 일련번호 |
| `doc_no` | `VARCHAR(30)` | NO | **UNIQUE** | - | `docNo` | 자동 채번 문서번호 (`GAMZA-2026-0001`) |
| `doc_type` | `VARCHAR(30)` | NO | - | - | `docType` | 문서 유형 (`EXPENSE`, `PROPOSAL`, `TRIP`, `GENERAL`) |
| `title` | `VARCHAR(200)` | NO | - | - | `title` | 기안 제목 |
| `content` | `TEXT` | NO | - | - | `content` | 기안 상세 내용 |
| `amount` | `BIGINT` | YES | - | - | `amount` | 지출·예산 금액(원) |
| `start_date` | `VARCHAR(20)` | YES | - | - | `startDate` | 시작일 / 시행일 (`YYYY-MM-DD`) |
| `end_date` | `VARCHAR(20)` | YES | - | - | `endDate` | 종료일 (`YYYY-MM-DD`) |
| `drafter_id` | `VARCHAR(50)` | NO | **INDEX** | - | `drafterId` | 기안자 `user_id` |
| `drafter_name` | `VARCHAR(50)` | NO | - | - | `drafterName` | 기안자 이름 |
| `drafter_dept` | `VARCHAR(50)` | YES | - | - | `drafterDept` | 기안자 부서 |
| `drafter_position` | `VARCHAR(50)` | YES | - | - | `drafterPosition` | 기안자 직급 |
| `status` | `VARCHAR(20)` | NO | **INDEX** | `'PENDING'` | `status` | 문서 상태 (`PENDING`, `IN_PROGRESS`, `APPROVED`, `REJECTED`, `CANCELED`) |
| `current_step` | `INT` | NO | - | `1` | `currentStep` | 현재 결재 대기 순서 (1~5) |
| `total_steps` | `INT` | NO | - | - | `totalSteps` | 총 결재 단계 수 |
| `created_at` | `DATETIME(6)` | NO | - | `NOW()` | `createdAt` | 기안 일시 |
| `updated_at` | `DATETIME(6)` | NO | - | `NOW()` | `updatedAt` | 수정 일시 |
| `completed_at` | `DATETIME(6)` | YES | - | - | `completedAt` | 최종 승인·반려·회수 일시 |

---

### 4-5-3. `approval_line` (전자결재 다단계 결재선) 🆕
* Entity: `com.spring.domain.entity.ApprovalLine`
* 인덱스: `idx_approval_line_doc (document_id, step_order)`, `idx_approval_line_approver (approver_id, status)`

| 컬럼명 | MySQL 타입 | NULL | 키 / 제약 | 기본값 | Java 필드 | 설명 |
| --- | --- | :-: | --- | --- | --- | --- |
| `id` | `BIGINT` | NO | **PK**, `AUTO_INCREMENT` | - | `id` | 결재선 일련번호 |
| `document_id` | `BIGINT` | NO | **INDEX** | - | `documentId` | 대상 결재 문서 `approval_document.id` |
| `step_order` | `INT` | NO | **INDEX** | - | `stepOrder` | 결재 순서 (`1`, `2`, `3`...) |
| `approver_id` | `VARCHAR(50)` | NO | **INDEX** | - | `approverId` | 결재자 `user_id` |
| `approver_name` | `VARCHAR(50)` | NO | - | - | `approverName` | 결재자 이름 |
| `approver_dept` | `VARCHAR(50)` | YES | - | - | `approverDept` | 결재자 부서 |
| `approver_position` | `VARCHAR(50)` | YES | - | - | `approverPosition` | 결재자 직급 |
| `status` | `VARCHAR(20)` | NO | **INDEX** | `'WAITING'` | `status` | 단계 상태 (`WAITING`, `APPROVED`, `REJECTED`) |
| `comment` | `VARCHAR(500)` | YES | - | - | `comment` | 결재 승인/반려 의견 |
| `acted_at` | `DATETIME(6)` | YES | - | - | `actedAt` | 결재 처리 일시 |

---

### 4-5-4. `approval_reference` (전자결재 참조인 / CC) 🆕
* Entity: `com.spring.domain.entity.ApprovalReference`
* 인덱스: `idx_approval_ref_doc (document_id)`, `idx_approval_ref_user (referrer_id)`

| 컬럼명 | MySQL 타입 | NULL | 키 / 제약 | 기본값 | Java 필드 | 설명 |
| --- | --- | :-: | --- | --- | --- | --- |
| `id` | `BIGINT` | NO | **PK**, `AUTO_INCREMENT` | - | `id` | 참조인 매핑 일련번호 |
| `document_id` | `BIGINT` | NO | **INDEX** | - | `documentId` | 대상 결재 문서 `approval_document.id` |
| `referrer_id` | `VARCHAR(50)` | NO | **INDEX** | - | `referrerId` | 참조인 `user_id` |
| `referrer_name` | `VARCHAR(50)` | NO | - | - | `referrerName` | 참조인 이름 |
| `referrer_dept` | `VARCHAR(50)` | YES | - | - | `referrerDept` | 참조인 부서 |
| `referrer_position` | `VARCHAR(50)` | YES | - | - | `referrerPosition` | 참조인 직급 |
| `created_at` | `DATETIME(6)` | NO | - | `NOW()` | `createdAt` | 등록 일시 |

---

### 4-6. `notice` (공지사항 및 게시판)
* Entity: `com.spring.domain.entity.Notice`

| 컬럼명 | MySQL 타입 | NULL | 키 / 제약 | 기본값 | Java 필드 | 설명 |
| --- | --- | :-: | --- | --- | --- | --- |
| `bid` | `INT` | NO | **PK**, `AUTO_INCREMENT` | - | `bid` | 게시글 번호 |
| `name` | `VARCHAR(50)` | NO | - | - | `name` | 작성자 `user_id` |
| `title` | `VARCHAR(200)` | NO | - | - | `title` | 게시글 제목 |
| `content` | `TEXT` | NO | - | - | `content` | 게시글 본문 |
| `rdate` | `DATETIME(6)` | NO | - | `NOW()` | `rdate` | 작성 일시 |
| `hit` | `INT` | NO | - | `0` | `hit` | 조회수 |
| `important` | `VARCHAR(10)` | NO | - | `'false'` | `important` | 중요 공지 상단 고정 여부 (`'true'` / `'false'`) |

---

### 4-6. `noticereply` (게시글 댓글)
* Entity: `com.spring.domain.entity.NoticeReply`
* 인덱스: `idx_noticereply_bid (bid)`

| 컬럼명 | MySQL 타입 | NULL | 키 / 제약 | 기본값 | Java 필드 | 설명 |
| --- | --- | :-: | --- | --- | --- | --- |
| `seq` | `BIGINT` | NO | **PK**, `AUTO_INCREMENT` | - | `seq` | 댓글 일련번호 |
| `bid` | `INT` | NO | **INDEX** (`idx_noticereply_bid`) | - | `bid` | 대상 게시글 `notice.bid` |
| `replyid` | `VARCHAR(50)` | NO | - | - | `replyid` | 댓글 작성자 `user_id` |
| `replycontent` | `VARCHAR(500)` | NO | - | - | `replycontent` | 댓글 내용 |

---

### 4-7. `holiday` (휴가 신청 및 결재)
* Entity: `com.spring.domain.entity.Holiday`

| 컬럼명 | MySQL 타입 | NULL | 키 / 제약 | 기본값 | Java 필드 | 설명 |
| --- | --- | :-: | --- | --- | --- | --- |
| `seq` | `BIGINT` | NO | **PK**, `AUTO_INCREMENT` | - | `seq` | 휴가 신청 일련번호 |
| `id` | `VARCHAR(50)` | NO | - | - | `userId` | 신청자 `user_id` |
| `name` | `VARCHAR(50)` | NO | - | - | `name` | 신청자 이름 |
| `department` | `VARCHAR(50)` | NO | - | - | `department` | 신청자 부서 |
| `holidaytype` | `VARCHAR(50)` | NO | - | - | `holidaytype` | 휴가 유형 (`연차`, `반차`, `병가`, `경조사` 등) |
| `startday` | `VARCHAR(20)` | NO | - | - | `startday` | 시작일 (`YYYY-MM-DD`) |
| `endday` | `VARCHAR(20)` | NO | - | - | `endday` | 종료일 (`YYYY-MM-DD`) |
| `content` | `TEXT` | YES | - | - | `content` | 휴가 사유 |
| `position` | `VARCHAR(50)` | YES | - | - | `position` | 신청자 직급 |
| `result` | `VARCHAR(20)` | NO | - | `'대기'` | `result` | 결재 상태 (`대기` / `승인` / `반려`) |

---

### 4-8. `task` (개인 업무 / 스티커 메모 보드)
* Entity: `com.spring.domain.entity.PersonalTask`
* ⚠️ 기존 `task` 테이블에 스티커 메모 보드용 컬럼 6개(`color`, `pos_x`, `pos_y`, `width`, `height`, `z_index`)가 추가되었습니다.

| 컬럼명 | MySQL 타입 | NULL | 키 / 제약 | 기본값 | Java 필드 | 설명 |
| --- | --- | :-: | --- | --- | --- | --- |
| `bid` | `INT` | NO | **PK**, `AUTO_INCREMENT` | - | `bid` | 메모 일련번호 |
| `id` | `VARCHAR(50)` | NO | - | - | `userId` | 작성자 `user_id` |
| `task` | `VARCHAR(500)` | NO | - | - | `task` | 메모/업무 내용 |
| `rdate` | `DATETIME(6)` | NO | - | `NOW()` | `rdate` | 등록 일시 |
| `color` | `VARCHAR(20)` | YES | - | `'yellow'` | `color` | 스티커 색상 (`yellow`, `green`, `blue`, `pink`, `purple`, `white`) |
| `pos_x` | `INT` | YES | - | `28` | `posX` | 보드 X 좌표 (`0 ~ 2400`) |
| `pos_y` | `INT` | YES | - | `28` | `posY` | 보드 Y 좌표 (`0 ~ 2400`) |
| `width` | `INT` | YES | - | `276` | `width` | 스티커 가로 크기 (`200 ~ 560`) |
| `height` | `INT` | YES | - | `230` | `height` | 스티커 세로 크기 (`160 ~ 520`) |
| `z_index` | `INT` | YES | - | `1` | `zIndex` | 스티커 겹침 순서 (클릭 시 최상단 상승) |

---

### 4-9. `projectmember` (팀 프로젝트 & 참여자)
* Entity: `com.spring.domain.entity.ProjectMember`
* ⚠️ `number`, `date` 컬럼은 예약어 충돌 방지를 위해 백틱(`` `number` ``, `` `date` ``) 사용

| 컬럼명 | MySQL 타입 | NULL | 키 / 제약 | 기본값 | Java 필드 | 설명 |
| --- | --- | :-: | --- | --- | --- | --- |
| `seq` | `BIGINT` | NO | **PK**, `AUTO_INCREMENT` | - | `seq` | 행 일련번호 |
| `` `number` `` | `INT` | NO | - | - | `projectNumber` | 프로젝트 고유 번호 (참여자별 동일 번호 공유) |
| `title` | `VARCHAR(200)` | NO | - | - | `title` | 프로젝트명 |
| `id` | `VARCHAR(50)` | NO | - | - | `userId` | 참여자 `user_id` |
| `` `date` `` | `DATETIME(6)` | NO | - | `NOW()` | `createdAt` | 프로젝트 생성 일시 |
| `progress` | `INT` | NO | - | `0` | `progress` | 진행률 (`0 ~ 100`, 자동 계산) |
| `sucess` | `INT` | NO | - | `0` | `sucess` | 완료된 세부 업무 수 (레거시 컬럼명 유지) |
| `totalprogress` | `INT` | NO | - | `0` | `totalprogress` | 전체 세부 업무 수 |
| `important` | `INT` | NO | - | `0` | `important` | 중요 표시 여부 (`0` / `1`) |

---

### 4-10. `projecttask` (팀 프로젝트 업무 대분류)
* Entity: `com.spring.domain.entity.ProjectTask`

| 컬럼명 | MySQL 타입 | NULL | 키 / 제약 | 기본값 | Java 필드 | 설명 |
| --- | --- | :-: | --- | --- | --- | --- |
| `seq` | `BIGINT` | NO | **PK**, `AUTO_INCREMENT` | - | `seq` | 행 일련번호 |
| `` `number` `` | `INT` | NO | - | - | `projectNumber` | 소속 프로젝트 번호 |
| `task` | `VARCHAR(200)` | NO | - | - | `task` | 업무 분류명 |

---

### 4-11. `projecttaskdetail` (팀 프로젝트 세부 업무 체크리스트)
* Entity: `com.spring.domain.entity.ProjectTaskDetail`

| 컬럼명 | MySQL 타입 | NULL | 키 / 제약 | 기본값 | Java 필드 | 설명 |
| --- | --- | :-: | --- | --- | --- | --- |
| `seq` | `BIGINT` | NO | **PK**, `AUTO_INCREMENT` | - | `seq` | 행 일련번호 |
| `` `number` `` | `INT` | NO | - | - | `projectNumber` | 소속 프로젝트 번호 |
| `task` | `VARCHAR(200)` | NO | - | - | `task` | 소속 업무 분류명 |
| `taskdetail` | `VARCHAR(500)` | NO | - | - | `taskdetail` | 세부 업무 내용 |
| `progress` | `VARCHAR(20)` | NO | - | `'process'` | `progress` | 진행 상태 (`'process'`: 진행 중, `'complete'`: 완료) |

---

### 4-12. `projectfile` (팀 프로젝트 첨부파일)
* Entity: `com.spring.domain.entity.ProjectFile`

| 컬럼명 | MySQL 타입 | NULL | 키 / 제약 | 기본값 | Java 필드 | 설명 |
| --- | --- | :-: | --- | --- | --- | --- |
| `seq` | `BIGINT` | NO | **PK**, `AUTO_INCREMENT` | - | `seq` | 행 일련번호 |
| `` `number` `` | `INT` | NO | - | - | `projectNumber` | 소속 프로젝트 번호 |
| `projectname` | `VARCHAR(255)` | NO | - | - | `projectname` | 저장 파일명 |
| `id` | `VARCHAR(50)` | NO | - | - | `userId` | 업로드한 사용자 `user_id` |

---

### 4-13. `chat_room` (멀티 채팅방) 🆕
* Entity: `com.spring.domain.entity.ChatRoom`

| 컬럼명 | MySQL 타입 | NULL | 키 / 제약 | 기본값 | Java 필드 | 설명 |
| --- | --- | :-: | --- | --- | --- | --- |
| `id` | `BIGINT` | NO | **PK**, `AUTO_INCREMENT` | - | `id` | 채팅방 고유 ID |
| `name` | `VARCHAR(100)` | NO | - | - | `name` | 채팅방 이름 |
| `room_type` | `VARCHAR(20)` | NO | - | `'GROUP'` | `roomType` | 유형 (`PUBLIC`: 전사, `DEPARTMENT`: 부서, `DIRECT`: 1:1, `GROUP`: 그룹) |
| `room_key` | `VARCHAR(120)` | YES | **UNIQUE** | `NULL` | `roomKey` | 중복 생성 방지 키 (`PUBLIC:ALL`, `DEPT:개발팀`, `DM:a:b` / `GROUP`은 `NULL`) |
| `creator_id` | `VARCHAR(50)` | YES | - | - | `creatorId` | 방 개설자 `user_id` (삭제 권한 판단 기준) |
| `created_at` | `DATETIME(6)` | NO | - | `NOW()` | `createdAt` | 채팅방 생성 일시 |

---

### 4-14. `chat_room_member` (채팅방 참여자) 🆕
* Entity: `com.spring.domain.entity.ChatRoomMember`
* 유니크 제약: `uk_chat_room_member (room_id, user_id)`

| 컬럼명 | MySQL 타입 | NULL | 키 / 제약 | 기본값 | Java 필드 | 설명 |
| --- | --- | :-: | --- | --- | --- | --- |
| `id` | `BIGINT` | NO | **PK**, `AUTO_INCREMENT` | - | `id` | 매핑 일련번호 |
| `room_id` | `BIGINT` | NO | **UNIQUE** (`uk_chat_room_member`) | - | `roomId` | `chat_room.id` |
| `user_id` | `VARCHAR(50)` | NO | **UNIQUE** (`uk_chat_room_member`) | - | `userId` | 참여자 `user_id` |
| `joined_at` | `DATETIME(6)` | NO | - | `NOW()` | `joinedAt` | 채팅방 입장(초대) 일시 |

---

### 4-15. `chat_message` (채팅 메시지 / 업무 스티커) 🆕
* Entity: `com.spring.domain.entity.ChatMessageEntity`
* 인덱스: `idx_chat_message_room_id (room_id)`

| 컬럼명 | MySQL 타입 | NULL | 키 / 제약 | 기본값 | Java 필드 | 설명 |
| --- | --- | :-: | --- | --- | --- | --- |
| `id` | `BIGINT` | NO | **PK**, `AUTO_INCREMENT` | - | `id` | 메시지 일련번호 |
| `room_id` | `BIGINT` | NO | **INDEX** (`idx_chat_message_room_id`) | - | `roomId` | `chat_room.id` |
| `sender_id` | `VARCHAR(50)` | NO | - | - | `senderId` | 발신자 `user_id` (시스템 메시지는 `'SYSTEM'`) |
| `sender_name` | `VARCHAR(60)` | NO | - | - | `senderName` | 발신자 표시 이름 |
| `message_type` | `VARCHAR(20)` | NO | - | `'CHAT'` | `messageType` | 유형 (`CHAT`: 일반, `IMAGE`: 이미지 전송, `STICKER`: 원클릭 스티커, `SYSTEM`: 안내) |
| `content` | `VARCHAR(1000)` | NO | - | - | `content` | 본문 (이미지 예: `IMAGE:12\|/api/files/12/view\|photo.png\|설명`, 스티커 예: `STICKER:confirm\|🫡\|확인 완료!`) |
| `created_at` | `DATETIME(6)` | NO | - | `NOW()` | `createdAt` | 전송 일시 |

---

## 5. MySQL 8.0 전체 DDL 스크립트

수동으로 DB와 모든 테이블을 한 번에 생성할 때 아래 SQL을 그대로 실행하면 됩니다.

```sql
-- 1. 데이터베이스 생성
CREATE DATABASE IF NOT EXISTS spring_gamza
  DEFAULT CHARACTER SET utf8mb4
  DEFAULT COLLATE utf8mb4_unicode_ci;

USE spring_gamza;

-- 2. 부서
CREATE TABLE IF NOT EXISTS department (
  department VARCHAR(50) NOT NULL,
  totalnum   INT         NOT NULL DEFAULT 0,
  PRIMARY KEY (department)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. 직원(회원)
CREATE TABLE IF NOT EXISTS `user` (
  seq         INT          NOT NULL AUTO_INCREMENT,
  user_id     VARCHAR(50)  NOT NULL,
  user_pw     VARCHAR(100) NOT NULL,
  user_name   VARCHAR(50)  NOT NULL,
  department  VARCHAR(50)  NULL DEFAULT '미지정',
  position    VARCHAR(50)  NULL DEFAULT '사원',
  sex         VARCHAR(10)  NULL,
  registernum VARCHAR(30)  NULL,
  phonenum    VARCHAR(30)  NULL,
  address     VARCHAR(255) NULL,
  email       VARCHAR(100) NULL,
  profileimg  VARCHAR(255) NULL DEFAULT 'false',
  create_date DATETIME(6)  NULL DEFAULT CURRENT_TIMESTAMP(6),
  delete_flag INT          NOT NULL DEFAULT 0,
  PRIMARY KEY (seq),
  UNIQUE KEY uk_user_user_id (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. 근태(출퇴근 기록)
CREATE TABLE IF NOT EXISTS attendance (
  id           BIGINT       NOT NULL AUTO_INCREMENT,
  user_id      VARCHAR(50)  NOT NULL,
  work_date    DATE         NOT NULL,
  check_in_at  DATETIME(6)  NULL,
  check_out_at DATETIME(6)  NULL,
  work_minutes INT          NOT NULL DEFAULT 0,
  status       VARCHAR(20)  NOT NULL DEFAULT 'NORMAL',
  memo         VARCHAR(255) NULL,
  created_at   DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updated_at   DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  UNIQUE KEY uk_attendance_user_date (user_id, work_date),
  KEY idx_attendance_work_date (work_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. 실시간 알림 센터
CREATE TABLE IF NOT EXISTS notification (
  id           BIGINT       NOT NULL AUTO_INCREMENT,
  recipient_id VARCHAR(50)  NOT NULL,
  type         VARCHAR(30)  NOT NULL DEFAULT 'SYSTEM',
  title        VARCHAR(120) NOT NULL,
  message      VARCHAR(400) NOT NULL,
  link         VARCHAR(200) NULL,
  is_read      TINYINT(1)   NOT NULL DEFAULT 0,
  created_at   DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  KEY idx_notification_recipient_created (recipient_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5-1. 공유 캘린더 일정
CREATE TABLE IF NOT EXISTS calendar_event (
  id           BIGINT       NOT NULL AUTO_INCREMENT,
  title        VARCHAR(120) NOT NULL,
  description  TEXT         NULL,
  scope        VARCHAR(20)  NOT NULL DEFAULT 'DEPARTMENT',
  department   VARCHAR(50)  NULL,
  category     VARCHAR(30)  NOT NULL DEFAULT 'MEETING',
  color        VARCHAR(20)  NOT NULL DEFAULT 'indigo',
  start_date   DATE         NOT NULL,
  end_date     DATE         NOT NULL,
  start_time   VARCHAR(5)   NULL,
  end_time     VARCHAR(5)   NULL,
  all_day      TINYINT(1)   NOT NULL DEFAULT 0,
  location     VARCHAR(120) NULL,
  creator_id   VARCHAR(50)  NOT NULL,
  creator_name VARCHAR(50)  NOT NULL,
  created_at   DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updated_at   DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  KEY idx_calendar_date_range (start_date, end_date),
  KEY idx_calendar_scope_dept (scope, department)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5-2. 통합 첨부파일 및 이미지
CREATE TABLE IF NOT EXISTS uploaded_file (
  id            BIGINT       NOT NULL AUTO_INCREMENT,
  target_type   VARCHAR(30)  NOT NULL,
  target_id     VARCHAR(60)  NOT NULL,
  original_name VARCHAR(255) NOT NULL,
  stored_name   VARCHAR(255) NOT NULL,
  content_type  VARCHAR(120) NOT NULL DEFAULT 'application/octet-stream',
  file_size     BIGINT       NOT NULL DEFAULT 0,
  uploader_id   VARCHAR(50)  NOT NULL,
  uploader_name VARCHAR(50)  NOT NULL,
  created_at    DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  UNIQUE KEY uk_uploaded_file_stored_name (stored_name),
  KEY idx_uploaded_file_target (target_type, target_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. 공지사항 및 게시판
CREATE TABLE IF NOT EXISTS notice (
  bid       INT          NOT NULL AUTO_INCREMENT,
  name      VARCHAR(50)  NOT NULL,
  title     VARCHAR(200) NOT NULL,
  content   TEXT         NOT NULL,
  rdate     DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  hit       INT          NOT NULL DEFAULT 0,
  important VARCHAR(10)  NOT NULL DEFAULT 'false',
  PRIMARY KEY (bid)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. 게시글 댓글
CREATE TABLE IF NOT EXISTS noticereply (
  seq          BIGINT       NOT NULL AUTO_INCREMENT,
  bid          INT          NOT NULL,
  replyid      VARCHAR(50)  NOT NULL,
  replycontent VARCHAR(500) NOT NULL,
  PRIMARY KEY (seq),
  KEY idx_noticereply_bid (bid)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. 휴가 관리
CREATE TABLE IF NOT EXISTS holiday (
  seq         BIGINT      NOT NULL AUTO_INCREMENT,
  id          VARCHAR(50) NOT NULL,
  name        VARCHAR(50) NOT NULL,
  department  VARCHAR(50) NOT NULL,
  holidaytype VARCHAR(50) NOT NULL,
  startday    VARCHAR(20) NOT NULL,
  endday      VARCHAR(20) NOT NULL,
  content     TEXT        NULL,
  position    VARCHAR(50) NULL,
  result      VARCHAR(20) NOT NULL DEFAULT '대기',
  PRIMARY KEY (seq)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. 개인 업무 (스티커 메모 보드)
CREATE TABLE IF NOT EXISTS task (
  bid     INT          NOT NULL AUTO_INCREMENT,
  id      VARCHAR(50)  NOT NULL,
  task    VARCHAR(500) NOT NULL,
  rdate   DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  color   VARCHAR(20)  NULL DEFAULT 'yellow',
  pos_x   INT          NULL DEFAULT 28,
  pos_y   INT          NULL DEFAULT 28,
  width   INT          NULL DEFAULT 276,
  height  INT          NULL DEFAULT 230,
  z_index INT          NULL DEFAULT 1,
  PRIMARY KEY (bid)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. 팀 프로젝트 참여자 & 진행률
CREATE TABLE IF NOT EXISTS projectmember (
  seq           BIGINT       NOT NULL AUTO_INCREMENT,
  `number`      INT          NOT NULL,
  title         VARCHAR(200) NOT NULL,
  id            VARCHAR(50)  NOT NULL,
  `date`        DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  progress      INT          NOT NULL DEFAULT 0,
  sucess        INT          NOT NULL DEFAULT 0,
  totalprogress INT          NOT NULL DEFAULT 0,
  important     INT          NOT NULL DEFAULT 0,
  PRIMARY KEY (seq)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 11. 팀 프로젝트 업무 대분류
CREATE TABLE IF NOT EXISTS projecttask (
  seq      BIGINT       NOT NULL AUTO_INCREMENT,
  `number` INT          NOT NULL,
  task     VARCHAR(200) NOT NULL,
  PRIMARY KEY (seq)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 12. 팀 프로젝트 세부 업무
CREATE TABLE IF NOT EXISTS projecttaskdetail (
  seq        BIGINT       NOT NULL AUTO_INCREMENT,
  `number`   INT          NOT NULL,
  task       VARCHAR(200) NOT NULL,
  taskdetail VARCHAR(500) NOT NULL,
  progress   VARCHAR(20)  NOT NULL DEFAULT 'process',
  PRIMARY KEY (seq)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 13. 팀 프로젝트 첨부파일
CREATE TABLE IF NOT EXISTS projectfile (
  seq         BIGINT       NOT NULL AUTO_INCREMENT,
  `number`    INT          NOT NULL,
  projectname VARCHAR(255) NOT NULL,
  id          VARCHAR(50)  NOT NULL,
  PRIMARY KEY (seq)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 14. 멀티 채팅방
CREATE TABLE IF NOT EXISTS chat_room (
  id         BIGINT       NOT NULL AUTO_INCREMENT,
  name       VARCHAR(100) NOT NULL,
  room_type  VARCHAR(20)  NOT NULL DEFAULT 'GROUP',
  room_key   VARCHAR(120) NULL,
  creator_id VARCHAR(50)  NULL,
  created_at DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  UNIQUE KEY uk_chat_room_key (room_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 15. 채팅방 참여 멤버
CREATE TABLE IF NOT EXISTS chat_room_member (
  id        BIGINT      NOT NULL AUTO_INCREMENT,
  room_id   BIGINT      NOT NULL,
  user_id   VARCHAR(50) NOT NULL,
  joined_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  UNIQUE KEY uk_chat_room_member (room_id, user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 16. 채팅 메시지 & 스티커
CREATE TABLE IF NOT EXISTS chat_message (
  id           BIGINT        NOT NULL AUTO_INCREMENT,
  room_id      BIGINT        NOT NULL,
  sender_id    VARCHAR(50)   NOT NULL,
  sender_name  VARCHAR(60)   NOT NULL,
  message_type VARCHAR(20)   NOT NULL DEFAULT 'CHAT',
  content      VARCHAR(1000) NOT NULL,
  created_at   DATETIME(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  KEY idx_chat_message_room_id (room_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 17. 전자결재 기안 문서
CREATE TABLE IF NOT EXISTS approval_document (
  id               BIGINT       NOT NULL AUTO_INCREMENT,
  doc_no           VARCHAR(30)  NOT NULL,
  doc_type         VARCHAR(30)  NOT NULL,
  title            VARCHAR(200) NOT NULL,
  content          TEXT         NOT NULL,
  amount           BIGINT       NULL,
  start_date       VARCHAR(20)  NULL,
  end_date         VARCHAR(20)  NULL,
  drafter_id       VARCHAR(50)  NOT NULL,
  drafter_name     VARCHAR(50)  NOT NULL,
  drafter_dept     VARCHAR(50)  NULL,
  drafter_position VARCHAR(50)  NULL,
  status           VARCHAR(20)  NOT NULL DEFAULT 'PENDING',
  current_step     INT          NOT NULL DEFAULT 1,
  total_steps      INT          NOT NULL,
  created_at       DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updated_at       DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  completed_at     DATETIME(6)  NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_approval_doc_no (doc_no),
  KEY idx_approval_doc_drafter (drafter_id),
  KEY idx_approval_doc_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 18. 전자결재 다단계 결재선
CREATE TABLE IF NOT EXISTS approval_line (
  id                BIGINT       NOT NULL AUTO_INCREMENT,
  document_id       BIGINT       NOT NULL,
  step_order        INT          NOT NULL,
  approver_id       VARCHAR(50)  NOT NULL,
  approver_name     VARCHAR(50)  NOT NULL,
  approver_dept     VARCHAR(50)  NULL,
  approver_position VARCHAR(50)  NULL,
  status            VARCHAR(20)  NOT NULL DEFAULT 'WAITING',
  comment           VARCHAR(500) NULL,
  acted_at          DATETIME(6)  NULL,
  PRIMARY KEY (id),
  KEY idx_approval_line_doc (document_id, step_order),
  KEY idx_approval_line_approver (approver_id, status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 19. 전자결재 참조인(CC)
CREATE TABLE IF NOT EXISTS approval_reference (
  id                BIGINT      NOT NULL AUTO_INCREMENT,
  document_id       BIGINT      NOT NULL,
  referrer_id       VARCHAR(50) NOT NULL,
  referrer_name     VARCHAR(50) NOT NULL,
  referrer_dept     VARCHAR(50) NULL,
  referrer_position VARCHAR(50) NULL,
  created_at        DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  KEY idx_approval_ref_doc (document_id),
  KEY idx_approval_ref_user (referrer_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

---

## 6. 기존 DB가 이미 있는 경우 (업그레이드용 ALTER 참고)

예전에 만들어둔 MySQL DB에 최신 기능을 붙일 때 필요한 변경점만 모았습니다. (`ddl-auto: update` 사용 시 자동 반영됩니다.)

1. **`task` 테이블에 스티커 메모 컬럼 6개 추가**:
   ```sql
   ALTER TABLE task
     ADD COLUMN color   VARCHAR(20) NULL DEFAULT 'yellow',
     ADD COLUMN pos_x   INT         NULL DEFAULT 28,
     ADD COLUMN pos_y   INT         NULL DEFAULT 28,
     ADD COLUMN width   INT         NULL DEFAULT 276,
     ADD COLUMN height  INT         NULL DEFAULT 230,
     ADD COLUMN z_index INT         NULL DEFAULT 1;
   ```
2. **신규 테이블 7개 생성**: `attendance`, `notification`, `calendar_event`, `uploaded_file`, `chat_room`, `chat_room_member`, `chat_message` (위 5번 스크립트의 4~5-2번, 14~16번 실행)
3. **참고 (비밀번호 마이그레이션)**: `AuthService`는 기존 평문 비밀번호로 로그인 시도 시 자동으로 BCrypt 해시로 업그레이드 저장합니다.
