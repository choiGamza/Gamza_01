<%@ page language="java" contentType="text/html; charset=UTF-8"
         pageEncoding="UTF-8"%>
<%@ taglib prefix="c" uri="http://java.sun.com/jsp/jstl/core"%>

<!DOCTYPE html>
<html lang="ko">
<head>
    <%@ include file="/WEB-INF/views/Common/header.jsp"%>
    <title>회사 조직도</title>
</head>

<body id="page-top">
<div id="wrapper">
    <jsp:include page="/WEB-INF/views/Common/leftMenu.jsp" flush="false" />

    <div id="content-wrapper" class="app-content-wrapper">
        <jsp:include page="/WEB-INF/views/Common/topMenu.jsp" flush="false" />

        <div class="container-fluid app-container">
            <h2 class="mb-3"><strong>감자국 조직도</strong></h2>
            <hr>

            <!-- 대표 카드 -->
            <div class="row justify-content-center mb-4">
                <div class="col-lg-4 col-md-6 text-center">
                    <div class="card shadow-sm">
                        <div class="card-body">
                            <img class="rounded-circle img-fluid d-block mx-auto mb-3 profile-avatar"
                                 src="${pageContext.request.contextPath}/resources/profileimg/master2.jpg"
                                 alt="대표 프로필">
                            <h4 class="mb-1">John Smith <small class="text-muted">사장님</small></h4>
                            <p class="text-muted mb-0">감자국 설립자</p>
                        </div>
                    </div>
                </div>
            </div>

            <!-- 부서별 조직도 카드 -->
            <div class="card shadow-sm">
                <div class="card-header">
                    <strong><i class="fas fa-sitemap"></i> 부서 목록</strong>
                </div>
                <div class="card-body">
                    <div class="row" id="orgDepartmentList">
                        <div class="col-12 text-center text-muted">불러오는 중...</div>
                    </div>
                </div>
            </div>
        </div>
    </div>
</div>

<jsp:include page="/WEB-INF/views/Common/footer.jsp" flush="false" />
<script src="${pageContext.request.contextPath}/resources/js/userOrganizationController.js"></script>
</body>
</html>
