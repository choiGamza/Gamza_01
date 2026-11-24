<%@ page language="java" contentType="text/html; charset=UTF-8"
         pageEncoding="UTF-8"%>
<%@ taglib prefix="c" uri="http://java.sun.com/jsp/jstl/core"%>

<!DOCTYPE html>
<html lang="ko">
<head>
    <%@ include file="/WEB-INF/views/Common/header.jsp"%>
    <title>내 휴가 조회</title>
</head>

<body id="page-top">
<div id="wrapper">
    <jsp:include page="/WEB-INF/views/Common/leftMenu.jsp" flush="false" />

    <div id="content-wrapper" class="app-content-wrapper">
        <jsp:include page="/WEB-INF/views/Common/topMenu.jsp" flush="false" />

        <div class="container-fluid app-container">
            <div class="card shadow-sm">
                <div class="card-header d-flex justify-content-between align-items-center">
                    <strong><i class="fas fa-calendar-check"></i> 내 휴가 승인 내역</strong>
                    <a href="${pageContext.request.contextPath}/userHolidayApply" class="btn btn-info btn-sm">
                        <i class="fas fa-plus"></i> 휴가 신청
                    </a>
                </div>
                <div class="card-body">
                    <table class="table table-striped table-hover text-center mb-0">
                        <thead class="thead-light">
                        <tr>
                            <th>휴가 종류</th>
                            <th>시작일</th>
                            <th>종료일</th>
                            <th>사유</th>
                            <th>처리 상태</th>
                            <th>관리</th>
                        </tr>
                        </thead>
                        <tbody id="myHolidayListBody">
                        <tr>
                            <td colspan="6" class="text-muted">불러오는 중...</td>
                        </tr>
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    </div>
</div>

<!-- 휴가 사유 상세 모달 -->
<div class="modal fade" id="holidayReasonModal" tabindex="-1" role="dialog" aria-labelledby="holidayReasonModalLabel" aria-hidden="true">
    <div class="modal-dialog" role="document">
        <div class="modal-content">
            <div class="modal-header">
                <h5 class="modal-title" id="holidayReasonModalLabel">휴가 신청 상세</h5>
                <button class="close" type="button" data-dismiss="modal" aria-label="Close">
                    <span aria-hidden="true">&times;</span>
                </button>
            </div>
            <div class="modal-body">
                <p class="mb-2"><strong>종류:</strong> <span id="modalHolidayType">-</span></p>
                <p class="mb-3"><strong>기간:</strong> <span id="modalHolidayPeriod">-</span></p>
                <div class="border rounded p-3 bg-light notice-content-body" id="modalHolidayContent"></div>
            </div>
            <div class="modal-footer">
                <button type="button" class="btn btn-secondary btn-sm" data-dismiss="modal">닫기</button>
            </div>
        </div>
    </div>
</div>

<jsp:include page="/WEB-INF/views/Common/footer.jsp" flush="false" />
<script src="${pageContext.request.contextPath}/resources/js/userHolidayCheckController.js"></script>
</body>
</html>
