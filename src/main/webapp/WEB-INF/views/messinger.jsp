<%@ page language="java" contentType="text/html; charset=UTF-8"
         pageEncoding="UTF-8"%>
<%@ taglib prefix="c" uri="http://java.sun.com/jsp/jstl/core"%>

<!DOCTYPE html>
<html lang="ko">
<head>
    <%@ include file="/WEB-INF/views/Common/header.jsp"%>
    <link rel="stylesheet" href="${pageContext.request.contextPath}/resources/css/messenger.css?v=2.1">
    <title>부서 메신저</title>
</head>

<body id="page-top">
<div id="wrapper">
    <jsp:include page="/WEB-INF/views/Common/leftMenu.jsp" flush="false" />

    <div id="content-wrapper" class="app-content-wrapper">
        <jsp:include page="/WEB-INF/views/Common/topMenu.jsp" flush="false" />

        <div class="container-fluid app-container messenger-page"
             id="messengerRoot"
             data-department="<c:out value='${user.department}' />"
             data-user-name="<c:out value='${user.name}' />">

            <!-- 입장 대기 화면 -->
            <div id="messengerEntrySection" class="card shadow-sm messenger-entry-card">
                <div class="card-header">
                    <strong><i class="far fa-comments"></i> 부서 실시간 메신저</strong>
                </div>
                <div class="card-body text-center">
                    <p class="mb-2">
                        <span class="badge badge-primary" id="entryDepartmentBadge">
                            <c:out value="${user.department}" /> 채팅방
                        </span>
                    </p>
                    <p class="text-muted mb-4">
                        <strong id="entryUserNameLabel"><c:out value="${user.name}" /></strong>님으로 부서 채팅방에 입장합니다.
                    </p>
                    <form id="joinChatForm">
                        <button type="submit" id="btnJoinMessenger" class="btn btn-primary btn-block">
                            <i class="fas fa-sign-in-alt"></i> 채팅방 입장
                        </button>
                    </form>
                </div>
            </div>

            <!-- 채팅방 화면 -->
            <div id="messengerChatSection" class="card shadow-sm messenger-chat-card d-none">
                <div class="card-header d-flex justify-content-between align-items-center">
                    <div>
                        <strong>
                            <i class="far fa-comments"></i>
                            <span id="chatRoomTitle"><c:out value="${user.department}" /> 채팅방</span>
                        </strong>
                        <span id="chatConnectionStatus" class="badge badge-secondary ml-2">연결 중...</span>
                    </div>
                    <button type="button" id="leaveChatBtn" class="btn btn-outline-secondary btn-sm">
                        나가기
                    </button>
                </div>

                <div id="chatErrorBanner" class="alert alert-danger rounded-0 mb-0 d-none" role="alert"></div>

                <ul id="messageArea" class="messenger-messages"></ul>

                <div class="card-footer bg-white">
                    <form id="chatMessageForm">
                        <div class="input-group">
                            <input type="text" id="chatMessageInput" class="form-control"
                                   placeholder="메시지를 입력하세요..." autocomplete="off" maxlength="1000">
                            <div class="input-group-append ml-2">
                                <button type="submit" id="btnSendMessenger" class="btn btn-primary">
                                    <i class="fas fa-paper-plane"></i> 전송
                                </button>
                            </div>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    </div>
</div>

<jsp:include page="/WEB-INF/views/Common/footer.jsp" flush="false" />
<script src="https://cdnjs.cloudflare.com/ajax/libs/sockjs-client/1.4.0/sockjs.min.js"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/stomp.js/2.3.3/stomp.min.js"></script>
<script src="${pageContext.request.contextPath}/resources/js/messengerController.js?v=2.1"></script>
</body>
</html>
