-- ============================================================================
-- Gamza WorkSpace (spring_gamza) MySQL 8 스키마 및 초기 데이터 스크립트
-- Spring Boot 3 + Spring Data JPA 엔티티 호환 버전
-- ----------------------------------------------------------------------------
-- [신규 DB 생성 시] 이 파일 전체를 MySQL에서 실행하면 바로 사용할 수 있습니다.
-- [기존 집 PC DB 업그레이드 시] 하단의 "기존 DB JPA 업그레이드 가이드" 주석 참고
-- ============================================================================

CREATE DATABASE IF NOT EXISTS spring_gamza
    DEFAULT CHARACTER SET utf8mb4
    DEFAULT COLLATE utf8mb4_unicode_ci;

USE spring_gamza;

-- ----------------------------------------------------------------------------
-- 1. 사용자 계정 테이블 (user)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `user` (
    seq          INT AUTO_INCREMENT PRIMARY KEY,
    user_id      VARCHAR(50)  NOT NULL UNIQUE,
    user_pw      VARCHAR(100) NOT NULL COMMENT 'BCrypt 해시(60자) 저장',
    user_name    VARCHAR(50)  NOT NULL,
    department   VARCHAR(50)  DEFAULT '미지정',
    position     VARCHAR(50)  DEFAULT '사원',
    sex          VARCHAR(10)  DEFAULT NULL,
    registernum  VARCHAR(30)  DEFAULT NULL,
    phonenum     VARCHAR(30)  DEFAULT NULL,
    address      VARCHAR(255) DEFAULT NULL,
    email        VARCHAR(100) DEFAULT NULL,
    profileimg   VARCHAR(255) DEFAULT 'false',
    create_date  DATETIME     DEFAULT CURRENT_TIMESTAMP,
    delete_flag  TINYINT(1)   NOT NULL DEFAULT 0 COMMENT '0: 활성, 1: 삭제'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 초기 관리자 계정 (아이디: admin / 비밀번호: admin -> BCrypt 해시)
INSERT IGNORE INTO `user` (user_id, user_pw, user_name, department, position, email, profileimg, delete_flag)
VALUES (
    'admin',
    '$2a$10$I4gRX8gI5hQuwS9FU.Me8.E.xvBjqIcq6ib9hCGW1hRagnVmDH6GO',
    '관리자',
    '관리팀',
    '관리자',
    'admin@example.com',
    'false',
    0
);

-- ----------------------------------------------------------------------------
-- 2. 부서 테이블 (department)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS department (
    department VARCHAR(50) PRIMARY KEY,
    totalnum   INT NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO department (department, totalnum) VALUES ('관리팀', 1);

-- ----------------------------------------------------------------------------
-- 3. 공지사항 / 게시판 테이블 (notice, noticereply)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS notice (
    bid       INT AUTO_INCREMENT PRIMARY KEY,
    name      VARCHAR(50)  NOT NULL,
    title     VARCHAR(200) NOT NULL,
    content   TEXT         NOT NULL,
    rdate     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    hit       INT          NOT NULL DEFAULT 0,
    important VARCHAR(10)  NOT NULL DEFAULT 'false'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS noticereply (
    seq          BIGINT AUTO_INCREMENT PRIMARY KEY,
    replyid      VARCHAR(50)  NOT NULL,
    replycontent VARCHAR(500) NOT NULL,
    bid          INT          NOT NULL,
    INDEX idx_noticereply_bid (bid)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 4. 휴가 테이블 (holiday)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS holiday (
    seq         BIGINT AUTO_INCREMENT PRIMARY KEY,
    id          VARCHAR(50)  NOT NULL,
    name        VARCHAR(50)  NOT NULL,
    department  VARCHAR(50)  NOT NULL,
    holidaytype VARCHAR(50)  NOT NULL,
    startday    VARCHAR(20)  NOT NULL,
    endday      VARCHAR(20)  NOT NULL,
    content     TEXT         DEFAULT NULL,
    position    VARCHAR(50)  DEFAULT NULL,
    result      VARCHAR(20)  NOT NULL DEFAULT '대기'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 5. 개인/팀 업무 테이블 (task, projectmember, projecttask, projecttaskdetail, projectfile)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS task (
    bid   INT AUTO_INCREMENT PRIMARY KEY,
    id    VARCHAR(50)  NOT NULL,
    task  VARCHAR(500) NOT NULL,
    rdate DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS projectmember (
    seq           BIGINT AUTO_INCREMENT PRIMARY KEY,
    `number`      INT          NOT NULL,
    title         VARCHAR(200) NOT NULL,
    id            VARCHAR(50)  NOT NULL,
    `date`        DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    progress      INT          NOT NULL DEFAULT 0,
    sucess        INT          NOT NULL DEFAULT 0,
    totalprogress INT          NOT NULL DEFAULT 0,
    important     INT          NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS projecttask (
    seq      BIGINT AUTO_INCREMENT PRIMARY KEY,
    `number` INT          NOT NULL,
    task     VARCHAR(200) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS projecttaskdetail (
    seq        BIGINT AUTO_INCREMENT PRIMARY KEY,
    `number`   INT          NOT NULL,
    task       VARCHAR(200) NOT NULL,
    taskdetail VARCHAR(500) NOT NULL,
    progress   VARCHAR(20)  NOT NULL DEFAULT 'process'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS projectfile (
    seq         BIGINT AUTO_INCREMENT PRIMARY KEY,
    `number`    INT          NOT NULL,
    projectname VARCHAR(255) NOT NULL,
    id          VARCHAR(50)  NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- [기존 집 PC DB JPA 업그레이드 가이드]
-- 기존 MySQL 테이블에 seq PK가 없는 경우 아래 구문을 1회 실행하거나,
-- mysql 프로파일의 spring.jpa.hibernate.ddl-auto=update 로 자동 반영할 수 있습니다.
--
-- ALTER TABLE noticereply       ADD COLUMN seq BIGINT AUTO_INCREMENT PRIMARY KEY FIRST;
-- ALTER TABLE holiday           ADD COLUMN seq BIGINT AUTO_INCREMENT PRIMARY KEY FIRST;
-- ALTER TABLE projectmember     ADD COLUMN seq BIGINT AUTO_INCREMENT PRIMARY KEY FIRST;
-- ALTER TABLE projecttask       ADD COLUMN seq BIGINT AUTO_INCREMENT PRIMARY KEY FIRST;
-- ALTER TABLE projecttaskdetail ADD COLUMN seq BIGINT AUTO_INCREMENT PRIMARY KEY FIRST;
-- ALTER TABLE projectfile       ADD COLUMN seq BIGINT AUTO_INCREMENT PRIMARY KEY FIRST;
-- ============================================================================
