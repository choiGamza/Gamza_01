<%@ page language="java" contentType="text/html; charset=UTF-8"
         pageEncoding="UTF-8"%>
<%@ taglib prefix="c" uri="http://java.sun.com/jsp/jstl/core"%>

<!DOCTYPE html>
<html lang="ko">
<head>
    <%@ include file="/WEB-INF/views/Common/header.jsp"%>
    <title>휴가 관리 (관리자)</title>
</head>

<body id="page-top">
<div id="wrapper">
    <jsp:include page="/WEB-INF/views/Common/leftMenu.jsp" flush="false" />

    <div id="content-wrapper" class="app-content-wrapper">
        <jsp:include page="/WEB-INF/views/Common/topMenu.jsp" flush="false" />

        <div class="container-fluid app-container">
            <div class="card shadow-sm">
                <div class="card-header d-flex justify-content-between align-items-center flex-wrap">
                    <strong><i class="fas fa-address-book"></i> 휴가 신청 조회 (관리자)</strong>
                    <div class="form-check">
                        <input type="checkbox" class="form-check-input" id="chkPendingOnly" checked>
                        <label class="form-check-label small" for="chkPendingOnly">승인 대기 내역만 보기</label>
                    </div>
                </div>
                <div class="card-body">
                    <table class="table table-striped table-hover text-center mb-0">
                        <thead class="thead-light">
                        <tr>
                            <th>이름</th>
                            <th>부서</th>
                            <th>직급</th>
                            <th>휴가 종류</th>
                            <th>휴가 기간</th>
                            <th>상태</th>
                            <th>관리</th>
                        </tr>
                        </thead>
                        <tbody id="adminHolidayListBody">
                        <tr>
                            <td colspan="7" class="text-muted">불러오는 중...</td>
                        </tr>
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    </div>
</div>

<jsp:include page="/WEB-INF/views/Common/footer.jsp" flush="false" />
<script src="${pageContext.request.contextPath}/resources/js/adminHolidayController.js"></script>
</body>
</html>
