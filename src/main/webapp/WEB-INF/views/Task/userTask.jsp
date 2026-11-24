<%@ page language="java" contentType="text/html; charset=UTF-8"
         pageEncoding="UTF-8"%>
<%@ taglib prefix="c" uri="http://java.sun.com/jsp/jstl/core"%>

<!DOCTYPE html>
<html lang="ko">
<head>
    <%@ include file="/WEB-INF/views/Common/header.jsp"%>
    <title>내 업무일지</title>
</head>

<body id="page-top">
<div id="wrapper">
    <jsp:include page="/WEB-INF/views/Common/leftMenu.jsp" flush="false" />

    <div id="content-wrapper" class="app-content-wrapper">
        <jsp:include page="/WEB-INF/views/Common/topMenu.jsp" flush="false" />

        <div class="container-fluid app-container">
            <div class="card shadow-sm">
                <div class="card-header d-flex justify-content-between align-items-center">
                    <strong><i class="fas fa-clipboard-list"></i> 내 업무일지</strong>
                    <button type="button" class="btn btn-info btn-sm" data-toggle="modal" data-target="#addTaskModal">
                        <i class="fas fa-plus"></i> 업무 추가
                    </button>
                </div>
                <div class="card-body">
                    <table class="table table-striped table-hover text-center mb-0">
                        <thead class="thead-light">
                        <tr>
                            <th class="col-w-10">번호</th>
                            <th class="col-w-22">작성일</th>
                            <th>업무 내용</th>
                            <th class="col-w-18">관리</th>
                        </tr>
                        </thead>
                        <tbody id="myTaskListBody">
                        <tr>
                            <td colspan="4" class="text-muted">불러오는 중...</td>
                        </tr>
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    </div>
</div>

<!-- 업무 추가 모달 -->
<div class="modal fade" id="addTaskModal" tabindex="-1" role="dialog" aria-labelledby="addTaskModalLabel" aria-hidden="true">
    <div class="modal-dialog" role="document">
        <div class="modal-content">
            <div class="modal-header">
                <h5 class="modal-title" id="addTaskModalLabel">새 업무 추가</h5>
                <button class="close" type="button" data-dismiss="modal" aria-label="Close">
                    <span aria-hidden="true">&times;</span>
                </button>
            </div>
            <form id="addTaskForm">
                <div class="modal-body">
                    <div class="form-group mb-0">
                        <label for="newTaskInput">업무 내용</label>
                        <textarea class="form-control" id="newTaskInput" rows="4" maxlength="500"
                                  placeholder="오늘 진행할 업무 내용을 입력하세요" required></textarea>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary btn-sm" type="button" data-dismiss="modal">취소</button>
                    <button class="btn btn-info btn-sm" type="submit" id="addTaskSubmitBtn">저장</button>
                </div>
            </form>
        </div>
    </div>
</div>

<!-- 업무 수정 모달 -->
<div class="modal fade" id="editTaskModal" tabindex="-1" role="dialog" aria-labelledby="editTaskModalLabel" aria-hidden="true">
    <div class="modal-dialog" role="document">
        <div class="modal-content">
            <div class="modal-header">
                <h5 class="modal-title" id="editTaskModalLabel">업무 수정</h5>
                <button class="close" type="button" data-dismiss="modal" aria-label="Close">
                    <span aria-hidden="true">&times;</span>
                </button>
            </div>
            <form id="editTaskForm">
                <input type="hidden" id="editTaskBid" />
                <div class="modal-body">
                    <div class="form-group mb-0">
                        <label for="editTaskInput">업무 내용</label>
                        <textarea class="form-control" id="editTaskInput" rows="4" maxlength="500" required></textarea>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary btn-sm" type="button" data-dismiss="modal">취소</button>
                    <button class="btn btn-info btn-sm" type="submit" id="editTaskSubmitBtn">수정 저장</button>
                </div>
            </form>
        </div>
    </div>
</div>

<jsp:include page="/WEB-INF/views/Common/footer.jsp" flush="false" />
<script src="${pageContext.request.contextPath}/resources/js/userTaskController.js"></script>
</body>
</html>
