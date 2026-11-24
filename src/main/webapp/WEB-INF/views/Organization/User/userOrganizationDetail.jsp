<%@ page language="java" contentType="text/html; charset=UTF-8"
         pageEncoding="UTF-8"%>
<%@ taglib prefix="c" uri="http://java.sun.com/jsp/jstl/core"%>

<!DOCTYPE html>
<html lang="ko">
<head>
    <%@ include file="/WEB-INF/views/Common/header.jsp"%>
    <title>부서 구성원</title>
</head>

<body id="page-top">
<div id="wrapper">
    <jsp:include page="/WEB-INF/views/Common/leftMenu.jsp" flush="false" />

    <div id="content-wrapper" class="app-content-wrapper">
        <jsp:include page="/WEB-INF/views/Common/topMenu.jsp" flush="false" />

        <div class="container-fluid app-container" id="orgDetailRoot"
             data-department="<c:out value='${department}' />">
            <div class="d-flex justify-content-between align-items-center mb-3">
                <h2 class="mb-0"><strong id="orgDetailHeading">감자국 조직도</strong></h2>
                <a href="${pageContext.request.contextPath}/userOrganization" class="btn btn-secondary btn-sm">
                    <i class="fas fa-sitemap"></i> 조직도 메인
                </a>
            </div>
            <hr>

            <!-- 부서 전환 네비게이션 -->
            <ul class="nav nav-pills mb-4" id="departmentNavPills"></ul>

            <!-- 구성원 카드 그리드 -->
            <div class="row" id="orgMemberGrid">
                <div class="col-12 text-center text-muted">불러오는 중...</div>
            </div>
        </div>
    </div>
</div>

<jsp:include page="/WEB-INF/views/Common/footer.jsp" flush="false" />
<script src="${pageContext.request.contextPath}/resources/js/userOrganizationDetailController.js?v=2.1"></script>
</body>
</html>
