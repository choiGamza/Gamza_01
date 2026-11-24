<%@ page language="java" contentType="text/html; charset=UTF-8"
         pageEncoding="UTF-8"%>
<%@ taglib prefix="c" uri="http://java.sun.com/jsp/jstl/core"%>

<!DOCTYPE html>
<html lang="ko">
<head>
    <%@ include file="/WEB-INF/views/Common/header.jsp"%>
    <title>게시글 상세보기</title>
</head>

<body id="page-top">
<div id="wrapper">
    <jsp:include page="/WEB-INF/views/Common/leftMenu.jsp" flush="false" />

    <div id="content-wrapper" class="app-content-wrapper">
        <jsp:include page="/WEB-INF/views/Common/topMenu.jsp" flush="false" />

        <div class="container-fluid app-container" id="noticeDetailRoot" data-bid="<c:out value='${bid}' />">
            <!-- 게시글 본문 카드 -->
            <div class="card shadow-sm mb-4">
                <div class="card-header d-flex justify-content-between align-items-center flex-wrap">
                    <div>
                        <span id="detailBadge" class="badge badge-pill badge-primary mr-2 d-none">공지</span>
                        <strong id="detailTitle" class="h5 mb-0">불러오는 중...</strong>
                    </div>
                    <div class="text-muted small">
                        <span class="mr-3">작성자: <strong id="detailAuthor">-</strong></span>
                        <span class="mr-3">작성일: <span id="detailDate">-</span></span>
                        <span>조회수: <span id="detailHit">0</span></span>
                    </div>
                </div>
                <div class="card-body">
                    <div id="detailContent" class="notice-content-body"></div>
                </div>
                <div class="card-footer d-flex justify-content-between align-items-center">
                    <a href="${pageContext.request.contextPath}/notice" class="btn btn-secondary btn-sm">
                        <i class="fas fa-list"></i> 목록으로
                    </a>
                    <div id="noticeActionButtons" class="d-none">
                        <button type="button" class="btn btn-info btn-sm mr-1" id="btnOpenEditModal">수정</button>
                        <button type="button" class="btn btn-danger btn-sm" id="btnDeleteNotice">삭제</button>
                    </div>
                </div>
            </div>

            <!-- 댓글 카드 -->
            <div class="card shadow-sm">
                <div class="card-header">
                    <strong><i class="far fa-comments"></i> 댓글</strong>
                </div>
                <div class="card-body">
                    <div id="replyList" class="mb-3">
                        <p class="text-muted mb-0">불러오는 중...</p>
                    </div>

                    <form id="replyForm">
                        <div class="form-group">
                            <textarea id="replyContent" class="form-control" rows="3"
                                      placeholder="댓글을 입력하세요" required></textarea>
                        </div>
                        <div class="text-right">
                            <button type="submit" class="btn btn-info btn-sm">댓글 등록</button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    </div>
</div>

<!-- 게시글 수정 모달 -->
<div class="modal fade" id="noticeEditModal" tabindex="-1" role="dialog" aria-labelledby="noticeEditModalLabel" aria-hidden="true">
    <div class="modal-dialog modal-lg" role="document">
        <div class="modal-content">
            <div class="modal-header">
                <h5 class="modal-title" id="noticeEditModalLabel">게시글 수정</h5>
                <button class="close" type="button" data-dismiss="modal" aria-label="Close">
                    <span aria-hidden="true">&times;</span>
                </button>
            </div>
            <form id="noticeEditForm">
                <div class="modal-body">
                    <div class="form-group">
                        <label for="editNoticeTitle">제목</label>
                        <input type="text" id="editNoticeTitle" class="form-control" required>
                    </div>
                    <div class="form-group mb-0">
                        <label for="editNoticeContent">내용</label>
                        <textarea id="editNoticeContent" class="form-control" rows="10" required></textarea>
                    </div>
                </div>
                <div class="modal-footer">
                    <button type="submit" class="btn btn-primary">저장</button>
                    <button type="button" class="btn btn-secondary" data-dismiss="modal">닫기</button>
                </div>
            </form>
        </div>
    </div>
</div>

<jsp:include page="/WEB-INF/views/Common/footer.jsp" flush="false" />
<script src="${pageContext.request.contextPath}/resources/js/noticeDetailController.js"></script>
</body>
</html>
