<%@ page language="java" contentType="text/html; charset=UTF-8"
         pageEncoding="UTF-8"%>
<%@ taglib prefix="c" uri="http://java.sun.com/jsp/jstl/core"%>

<!DOCTYPE html>
<html lang="ko">
<head>
    <%@ include file="/WEB-INF/views/Common/header.jsp"%>
    <title>공지사항 / 게시판</title>
</head>

<body id="page-top">
<div id="wrapper">
    <jsp:include page="/WEB-INF/views/Common/leftMenu.jsp" flush="false" />

    <div id="content-wrapper" class="app-content-wrapper">
        <jsp:include page="/WEB-INF/views/Common/topMenu.jsp" flush="false" />

        <div class="container-fluid app-container">
            <div class="card shadow-sm">
                <div class="card-body">
                    <table class="table table-hover text-center board-table">
                        <caption>공지사항 / 게시판</caption>
                        <thead class="thead-light">
                        <tr>
                            <th class="col-w-10">번호</th>
                            <th class="col-w-45">제목</th>
                            <th class="col-w-15">작성자</th>
                            <th class="col-w-20">날짜</th>
                            <th class="col-w-10">조회수</th>
                        </tr>
                        </thead>
                        <tbody id="noticeList">
                        <tr>
                            <td colspan="5" class="text-muted">불러오는 중...</td>
                        </tr>
                        </tbody>
                    </table>

                    <div class="d-flex justify-content-end mb-3">
                        <button type="button" class="btn btn-info btn-sm" id="btnOpenNoticeModal"
                                data-toggle="modal" data-target="#noticeCreateModal">
                            <i class="fas fa-pen"></i> 글작성
                        </button>
                    </div>

                    <nav aria-label="게시글 페이지 이동">
                        <ul class="pagination justify-content-center" id="noticePagination"></ul>
                    </nav>

                    <form id="noticeSearchForm" class="form-inline justify-content-center mt-3">
                        <select id="searchType" name="searchType" class="form-control form-control-sm mr-2">
                            <option value="title">제목</option>
                            <option value="name">작성자</option>
                        </select>
                        <input type="text" id="searchKeyword" name="keyword"
                               class="form-control form-control-sm mr-2" placeholder="검색어를 입력하세요">
                        <button type="submit" class="btn btn-primary btn-sm mr-1">검색</button>
                        <button type="button" id="btnResetSearch" class="btn btn-outline-secondary btn-sm">초기화</button>
                    </form>
                </div>
            </div>
        </div>
    </div>
</div>

<!-- 게시글/공지사항 작성 모달 -->
<div class="modal fade" id="noticeCreateModal" tabindex="-1" role="dialog" aria-labelledby="noticeCreateModalLabel" aria-hidden="true">
    <div class="modal-dialog modal-lg" role="document">
        <div class="modal-content">
            <div class="modal-header">
                <h5 class="modal-title" id="noticeCreateModalLabel">
                    <c:choose>
                        <c:when test="${user.id == 'admin'}">공지사항 / 게시글 작성</c:when>
                        <c:otherwise>게시글 작성</c:otherwise>
                    </c:choose>
                </h5>
                <button class="close" type="button" data-dismiss="modal" aria-label="Close">
                    <span aria-hidden="true">&times;</span>
                </button>
            </div>
            <form id="noticeCreateForm">
                <div class="modal-body">
                    <div class="form-group">
                        <label for="noticeTitle">제목</label>
                        <input type="text" id="noticeTitle" name="title" class="form-control"
                               placeholder="제목을 입력하세요" required>
                    </div>
                    <c:if test="${user.id == 'admin'}">
                        <div class="form-group form-check">
                            <input type="checkbox" class="form-check-input" id="noticeImportant" checked>
                            <label class="form-check-label" for="noticeImportant">공지사항으로 상단 등록</label>
                        </div>
                    </c:if>
                    <div class="form-group mb-0">
                        <label for="noticeContent">내용</label>
                        <textarea id="noticeContent" name="content" class="form-control" rows="10"
                                  placeholder="내용을 입력하세요" required></textarea>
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
<script src="${pageContext.request.contextPath}/resources/js/noticeController.js"></script>
</body>
</html>
