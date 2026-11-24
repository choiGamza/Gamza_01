<%@ page language="java" contentType="text/html; charset=UTF-8"
         pageEncoding="UTF-8"%>
<%@ taglib prefix="c" uri="http://java.sun.com/jsp/jstl/core"%>

<!DOCTYPE html>
<html lang="ko">
<head>
    <%@ include file="/WEB-INF/views/Common/header.jsp"%>
    <title>업무관리 프로그램 - 홈</title>
</head>

<body id="page-top">
<div id="wrapper">
    <jsp:include page="/WEB-INF/views/Common/leftMenu.jsp" flush="false" />

    <div id="content-wrapper" class="app-content-wrapper">
        <jsp:include page="/WEB-INF/views/Common/topMenu.jsp" flush="false" />

        <div class="container-fluid app-container">
            <div class="row">
                <!-- 공지사항 카드 -->
                <div class="col-xl-6 col-md-6 mb-4">
                    <div class="card shadow-sm dashboard-card h-100">
                        <div class="card-header">
                            <i class="fas fa-newspaper"></i> <strong>공지사항</strong>
                            <a href="${pageContext.request.contextPath}/notice" class="more-view">더 보기</a>
                        </div>
                        <div class="card-body">
                            <table class="table table-hover mb-0">
                                <tbody id="homeNoticeList">
                                <tr>
                                    <td class="text-muted text-center">불러오는 중...</td>
                                </tr>
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>

                <!-- 게시판 카드 -->
                <div class="col-xl-6 col-md-6 mb-4">
                    <div class="card shadow-sm dashboard-card h-100">
                        <div class="card-header">
                            <i class="far fa-hand-point-up"></i> <strong>게시판</strong>
                            <a href="${pageContext.request.contextPath}/notice" class="more-view">더 보기</a>
                        </div>
                        <div class="card-body">
                            <table class="table table-hover mb-0">
                                <tbody id="homeBoardList">
                                <tr>
                                    <td class="text-muted text-center">불러오는 중...</td>
                                </tr>
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>

                <!-- 매일뉴스 카드 -->
                <div class="col-xl-6 col-md-6 mb-4">
                    <div class="card shadow-sm dashboard-card h-100">
                        <div class="card-header">
                            <i class="fab fa-youtube"></i> <strong>매일뉴스</strong>
                        </div>
                        <div class="card-body">
                            <iframe class="youtube-frame"
                                    src="https://www.youtube.com/embed/RBTFuGM6PAc"
                                    allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
                                    allowfullscreen></iframe>
                        </div>
                    </div>
                </div>

                <!-- 나의 업무일지 카드 -->
                <div class="col-xl-6 col-md-6 mb-4">
                    <div class="card shadow-sm dashboard-card h-100">
                        <div class="card-header">
                            <i class="fas fa-file-word"></i> <strong>업무일지</strong>
                            <a href="${pageContext.request.contextPath}/userTask" class="more-view">더 보기</a>
                        </div>
                        <div class="card-body">
                            <ul id="homeTaskList" class="list-group list-group-flush">
                                <li class="list-group-item text-muted text-center">불러오는 중...</li>
                            </ul>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>
</div>

<jsp:include page="/WEB-INF/views/Common/footer.jsp" flush="false" />
<script src="${pageContext.request.contextPath}/resources/js/homeController.js"></script>
</body>
</html>
