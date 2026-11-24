<%@ page language="java" contentType="text/html; charset=UTF-8"
         pageEncoding="UTF-8"%>
<%@ taglib prefix="c" uri="http://java.sun.com/jsp/jstl/core"%>

<!DOCTYPE html>
<html lang="ko">
<head>
    <%@ include file="/WEB-INF/views/Common/header.jsp"%>
    <title>팀 일정</title>
</head>

<body id="page-top">
<div id="wrapper">
    <jsp:include page="/WEB-INF/views/Common/leftMenu.jsp" flush="false" />

    <div id="content-wrapper" class="app-content-wrapper">
        <jsp:include page="/WEB-INF/views/Common/topMenu.jsp" flush="false" />

        <div class="container-fluid app-container"
             id="teamScheduleRoot"
             data-can-manage="${user.position == '팀장' || user.id == 'admin'}">
            <div class="d-flex justify-content-between align-items-center mb-3">
                <h5 class="mb-0 font-weight-bold">
                    <i class="far fa-calendar-alt text-info"></i> 팀 프로젝트 목록
                </h5>
                <c:if test="${user.position == '팀장' || user.id == 'admin'}">
                    <button type="button" class="btn btn-info btn-sm" id="openCreateProjectBtn"
                            data-toggle="modal" data-target="#createProjectModal">
                        <i class="fas fa-plus"></i> 프로젝트 생성
                    </button>
                </c:if>
            </div>

            <div class="row" id="projectListContainer">
                <div class="col-12">
                    <div class="card shadow-sm">
                        <div class="card-body text-center text-muted py-5">
                            프로젝트 목록을 불러오는 중...
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>
</div>

<!-- 프로젝트 생성 모달 -->
<div class="modal fade" id="createProjectModal" tabindex="-1" role="dialog" aria-labelledby="createProjectModalLabel" aria-hidden="true">
    <div class="modal-dialog modal-lg" role="document">
        <div class="modal-content">
            <div class="modal-header">
                <h5 class="modal-title" id="createProjectModalLabel">새 팀 프로젝트 생성</h5>
                <button class="close" type="button" data-dismiss="modal" aria-label="Close">
                    <span aria-hidden="true">&times;</span>
                </button>
            </div>
            <form id="createProjectForm">
                <div class="modal-body">
                    <div class="form-group">
                        <label for="projectTitleInput">프로젝트명</label>
                        <input type="text" class="form-control" id="projectTitleInput"
                               maxlength="100" placeholder="프로젝트 제목을 입력하세요" required />
                    </div>
                    <div class="form-group mb-0">
                        <label>참여 팀원 선택</label>
                        <div id="projectMemberList" class="border rounded p-3 bg-light member-scroll-box">
                            <span class="text-muted small">직원 목록을 불러오는 중...</span>
                        </div>
                        <small class="form-text text-muted">본인은 자동으로 프로젝트 참여자에 포함됩니다.</small>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary btn-sm" type="button" data-dismiss="modal">취소</button>
                    <button class="btn btn-info btn-sm" type="submit" id="createProjectSubmitBtn">생성</button>
                </div>
            </form>
        </div>
    </div>
</div>

<jsp:include page="/WEB-INF/views/Common/footer.jsp" flush="false" />
<script src="${pageContext.request.contextPath}/resources/js/userTeamScheduleController.js"></script>
</body>
</html>
