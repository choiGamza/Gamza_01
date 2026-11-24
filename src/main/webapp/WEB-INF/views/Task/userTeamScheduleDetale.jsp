<%@ page language="java" contentType="text/html; charset=UTF-8"
         pageEncoding="UTF-8"%>
<%@ taglib prefix="c" uri="http://java.sun.com/jsp/jstl/core"%>

<!DOCTYPE html>
<html lang="ko">
<head>
    <%@ include file="/WEB-INF/views/Common/header.jsp"%>
    <title>팀 프로젝트 상세</title>
</head>

<body id="page-top">
<div id="wrapper">
    <jsp:include page="/WEB-INF/views/Common/leftMenu.jsp" flush="false" />

    <div id="content-wrapper" class="app-content-wrapper">
        <jsp:include page="/WEB-INF/views/Common/topMenu.jsp" flush="false" />

        <div class="container-fluid app-container"
             id="projectDetailRoot"
             data-project-number="<c:out value='${projectNumber}' />">

            <!-- 프로젝트 상단 요약 카드 -->
            <div class="card shadow-sm mb-4">
                <div class="card-header d-flex flex-wrap justify-content-between align-items-center">
                    <div>
                        <strong id="projectDetailTitle">
                            <i class="fas fa-project-diagram text-info"></i> 프로젝트 상세
                        </strong>
                    </div>
                    <div class="mt-2 mt-sm-0">
                        <button type="button" class="btn btn-info btn-sm mr-1" data-toggle="modal" data-target="#addTaskCategoryModal">
                            <i class="fas fa-plus"></i> 업무 분류 추가
                        </button>
                        <a href="${pageContext.request.contextPath}/userTeamSchedule" class="btn btn-secondary btn-sm">
                            <i class="fas fa-arrow-left"></i> 목록으로
                        </a>
                    </div>
                </div>
                <div class="card-body">
                    <div class="d-flex justify-content-between small mb-1">
                        <span>전체 진행률</span>
                        <strong id="projectProgressText">0%</strong>
                    </div>
                    <div class="progress project-progress">
                        <div class="progress-bar bg-info progress-bar-init" id="projectProgressBar" role="progressbar"
                             aria-valuenow="0" aria-valuemin="0" aria-valuemax="100"></div>
                    </div>
                </div>
            </div>

            <!-- 업무 분류별 카드 보드 -->
            <div class="row" id="projectTaskBoard">
                <div class="col-12">
                    <div class="card shadow-sm">
                        <div class="card-body text-center text-muted py-5">
                            프로젝트 업무를 불러오는 중...
                        </div>
                    </div>
                </div>
            </div>

            <!-- 프로젝트 첨부파일 목록 (읽기 전용) -->
            <div class="card shadow-sm mt-2">
                <div class="card-header">
                    <strong><i class="fas fa-paperclip text-secondary"></i> 프로젝트 첨부파일</strong>
                </div>
                <div class="card-body">
                    <ul class="list-group list-group-flush" id="projectFilesList">
                        <li class="list-group-item text-muted small">불러오는 중...</li>
                    </ul>
                </div>
            </div>
        </div>
    </div>
</div>

<!-- 업무 분류(카테고리) 추가 모달 -->
<div class="modal fade" id="addTaskCategoryModal" tabindex="-1" role="dialog" aria-labelledby="addTaskCategoryModalLabel" aria-hidden="true">
    <div class="modal-dialog" role="document">
        <div class="modal-content">
            <div class="modal-header">
                <h5 class="modal-title" id="addTaskCategoryModalLabel">업무 분류 추가</h5>
                <button class="close" type="button" data-dismiss="modal" aria-label="Close">
                    <span aria-hidden="true">&times;</span>
                </button>
            </div>
            <form id="addTaskCategoryForm">
                <div class="modal-body">
                    <div class="form-group mb-0">
                        <label for="taskCategoryInput">업무 분류명</label>
                        <input type="text" class="form-control" id="taskCategoryInput"
                               maxlength="100" placeholder="예: 기획, 백엔드 개발, 테스트" required />
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary btn-sm" type="button" data-dismiss="modal">취소</button>
                    <button class="btn btn-info btn-sm" type="submit" id="addTaskCategorySubmitBtn">추가</button>
                </div>
            </form>
        </div>
    </div>
</div>

<!-- 세부 업무 추가 모달 -->
<div class="modal fade" id="addTaskDetailModal" tabindex="-1" role="dialog" aria-labelledby="addTaskDetailModalLabel" aria-hidden="true">
    <div class="modal-dialog" role="document">
        <div class="modal-content">
            <div class="modal-header">
                <h5 class="modal-title" id="addTaskDetailModalLabel">세부 업무 추가</h5>
                <button class="close" type="button" data-dismiss="modal" aria-label="Close">
                    <span aria-hidden="true">&times;</span>
                </button>
            </div>
            <form id="addTaskDetailForm">
                <input type="hidden" id="detailCategoryInput" />
                <div class="modal-body">
                    <div class="form-group">
                        <label>선택된 업무 분류</label>
                        <p class="form-control-plaintext font-weight-bold text-info mb-0" id="detailCategoryLabel">-</p>
                    </div>
                    <div class="form-group mb-0">
                        <label for="taskDetailInput">세부 업무 내용</label>
                        <input type="text" class="form-control" id="taskDetailInput"
                               maxlength="200" placeholder="세부 할 일을 입력하세요" required />
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary btn-sm" type="button" data-dismiss="modal">취소</button>
                    <button class="btn btn-info btn-sm" type="submit" id="addTaskDetailSubmitBtn">추가</button>
                </div>
            </form>
        </div>
    </div>
</div>

<jsp:include page="/WEB-INF/views/Common/footer.jsp" flush="false" />
<script src="${pageContext.request.contextPath}/resources/js/userTeamScheduleDetailController.js"></script>
</body>
</html>
