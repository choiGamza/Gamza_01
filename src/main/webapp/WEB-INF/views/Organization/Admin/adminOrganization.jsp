<%@ page language="java" contentType="text/html; charset=UTF-8"
         pageEncoding="UTF-8"%>
<%@ taglib prefix="c" uri="http://java.sun.com/jsp/jstl/core"%>

<!DOCTYPE html>
<html lang="ko">
<head>
    <%@ include file="/WEB-INF/views/Common/header.jsp"%>
    <title>부서관리 (관리자)</title>
</head>

<body id="page-top">
<div id="wrapper">
    <jsp:include page="/WEB-INF/views/Common/leftMenu.jsp" flush="false" />

    <div id="content-wrapper" class="app-content-wrapper">
        <jsp:include page="/WEB-INF/views/Common/topMenu.jsp" flush="false" />

        <div class="container-fluid app-container">
            <div class="card shadow-sm">
                <div class="card-header d-flex justify-content-between align-items-center">
                    <strong><i class="far fa-building"></i> 부서관리</strong>
                    <button type="button" class="btn btn-info btn-sm" id="btnOpenDeptModal"
                            data-toggle="modal" data-target="#deptCreateModal">
                        <i class="fas fa-plus"></i> 부서 생성
                    </button>
                </div>
                <div class="card-body">
                    <table class="table table-striped table-hover text-center mb-0">
                        <thead class="thead-light">
                        <tr>
                            <th class="col-w-45">부서명</th>
                            <th class="col-w-25">소속 인원</th>
                            <th class="col-w-30">관리</th>
                        </tr>
                        </thead>
                        <tbody id="departmentListBody">
                        <tr>
                            <td colspan="3" class="text-muted">불러오는 중...</td>
                        </tr>
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    </div>
</div>

<!-- 부서 등록 모달 -->
<div class="modal fade" id="deptCreateModal" tabindex="-1" role="dialog" aria-labelledby="deptCreateModalLabel" aria-hidden="true">
    <div class="modal-dialog" role="document">
        <div class="modal-content">
            <div class="modal-header">
                <h5 class="modal-title" id="deptCreateModalLabel">부서 등록</h5>
                <button class="close" type="button" data-dismiss="modal" aria-label="Close">
                    <span aria-hidden="true">&times;</span>
                </button>
            </div>
            <form id="deptCreateForm">
                <div class="modal-body">
                    <div class="form-group mb-0">
                        <label for="departmentName">부서명</label>
                        <input type="text" id="departmentName" name="department" class="form-control"
                               placeholder="등록할 부서명을 입력하세요" required>
                    </div>
                </div>
                <div class="modal-footer">
                    <button type="submit" class="btn btn-primary">등록</button>
                    <button type="button" class="btn btn-secondary" data-dismiss="modal">닫기</button>
                </div>
            </form>
        </div>
    </div>
</div>

<jsp:include page="/WEB-INF/views/Common/footer.jsp" flush="false" />
<script src="${pageContext.request.contextPath}/resources/js/adminOrganizationController.js"></script>
</body>
</html>
