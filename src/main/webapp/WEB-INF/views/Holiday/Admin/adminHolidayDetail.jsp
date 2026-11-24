<%@ page language="java" contentType="text/html; charset=UTF-8"
         pageEncoding="UTF-8"%>
<%@ taglib prefix="c" uri="http://java.sun.com/jsp/jstl/core"%>

<!DOCTYPE html>
<html lang="ko">
<head>
    <%@ include file="/WEB-INF/views/Common/header.jsp"%>
    <title>휴가 신청 상세 (관리자)</title>
</head>

<body id="page-top">
<div id="wrapper">
    <jsp:include page="/WEB-INF/views/Common/leftMenu.jsp" flush="false" />

    <div id="content-wrapper" class="app-content-wrapper">
        <jsp:include page="/WEB-INF/views/Common/topMenu.jsp" flush="false" />

        <div class="container-fluid app-container">
            <div class="card shadow-sm">
                <div class="card-header d-flex justify-content-between align-items-center flex-wrap">
                    <div>
                        <strong id="holidayDetailTitle">휴가 신청서</strong>
                        <span id="holidayTypeBadge" class="badge badge-pill badge-info ml-2 d-none"></span>
                        <span id="holidayStatusBadge" class="badge badge-pill badge-secondary ml-1 d-none"></span>
                    </div>
                    <a href="${pageContext.request.contextPath}/adminHoliday" class="btn btn-secondary btn-sm">
                        <i class="fas fa-list"></i> 목록으로
                    </a>
                </div>
                <div class="card-body">
                    <table class="table table-bordered mb-0">
                        <tbody>
                        <tr>
                            <th class="bg-light col-w-20">신청자</th>
                            <td id="holidayApplicant" class="col-w-30">-</td>
                            <th class="bg-light col-w-20">부서 / 직급</th>
                            <td id="holidayDeptPos" class="col-w-30">-</td>
                        </tr>
                        <tr>
                            <th class="bg-light">휴가 기간</th>
                            <td colspan="3" id="holidayPeriod">-</td>
                        </tr>
                        <tr>
                            <th class="bg-light">휴가 사유</th>
                            <td colspan="3">
                                <div id="holidayReason" class="notice-content-body">불러오는 중...</div>
                            </td>
                        </tr>
                        </tbody>
                    </table>
                </div>
                <div class="card-footer d-flex justify-content-end">
                    <button type="button" class="btn btn-primary btn-sm mr-2" id="btnApproveHoliday">승인</button>
                    <button type="button" class="btn btn-danger btn-sm" id="btnRejectHoliday">반려</button>
                </div>
            </div>
        </div>
    </div>
</div>

<jsp:include page="/WEB-INF/views/Common/footer.jsp" flush="false" />
<script src="${pageContext.request.contextPath}/resources/js/adminHolidayDetailController.js"></script>
</body>
</html>
