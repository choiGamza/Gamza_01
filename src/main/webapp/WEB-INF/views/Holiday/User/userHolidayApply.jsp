<%@ page language="java" contentType="text/html; charset=UTF-8"
         pageEncoding="UTF-8"%>
<%@ taglib prefix="c" uri="http://java.sun.com/jsp/jstl/core"%>

<!DOCTYPE html>
<html lang="ko">
<head>
    <%@ include file="/WEB-INF/views/Common/header.jsp"%>
    <title>휴가 신청</title>
</head>

<body id="page-top">
<div id="wrapper">
    <jsp:include page="/WEB-INF/views/Common/leftMenu.jsp" flush="false" />

    <div id="content-wrapper" class="app-content-wrapper">
        <jsp:include page="/WEB-INF/views/Common/topMenu.jsp" flush="false" />

        <div class="container-fluid app-container">
            <div class="card shadow-sm">
                <div class="card-header d-flex justify-content-between align-items-center">
                    <strong><i class="fas fa-calendar-plus"></i> 휴가 신청서</strong>
                    <span class="text-muted small">
                        신청자: <c:out value="${user.department}" /> <c:out value="${user.name}" /> <c:out value="${user.position}" />
                    </span>
                </div>
                <form id="holidayApplyForm">
                    <div class="card-body">
                        <div class="form-row">
                            <div class="form-group col-md-4">
                                <label for="holidayType">휴가 종류</label>
                                <select id="holidayType" name="holidaytype" class="form-control" required>
                                    <option value="연차">연차</option>
                                    <option value="반차">반차</option>
                                    <option value="특별사유">특별사유</option>
                                </select>
                            </div>
                            <div class="form-group col-md-4">
                                <label for="holidayStartDay">휴가 시작일</label>
                                <input type="date" id="holidayStartDay" name="startday" class="form-control" required>
                            </div>
                            <div class="form-group col-md-4">
                                <label for="holidayEndDay">휴가 종료일</label>
                                <input type="date" id="holidayEndDay" name="endday" class="form-control" required>
                            </div>
                        </div>

                        <div class="form-group mb-0">
                            <label for="holidayContent">휴가 사유</label>
                            <textarea id="holidayContent" name="content" class="form-control" rows="10"
                                      maxlength="2048" placeholder="휴가 사유를 입력해 주세요" required></textarea>
                        </div>
                    </div>
                    <div class="card-footer d-flex justify-content-between align-items-center">
                        <a href="${pageContext.request.contextPath}/userHolidayCheck" class="btn btn-secondary btn-sm">
                            <i class="fas fa-list"></i> 내 휴가 내역 보기
                        </a>
                        <button type="submit" class="btn btn-primary btn-sm">신청하기</button>
                    </div>
                </form>
            </div>
        </div>
    </div>
</div>

<jsp:include page="/WEB-INF/views/Common/footer.jsp" flush="false" />
<script src="${pageContext.request.contextPath}/resources/js/userHolidayApplyController.js"></script>
</body>
</html>
