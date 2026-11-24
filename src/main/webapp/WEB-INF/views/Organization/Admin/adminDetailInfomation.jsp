<%@ page language="java" contentType="text/html; charset=UTF-8"
         pageEncoding="UTF-8"%>
<%@ taglib prefix="c" uri="http://java.sun.com/jsp/jstl/core"%>

<!DOCTYPE html>
<html lang="ko">
<head>
    <%@ include file="/WEB-INF/views/Common/header.jsp"%>
    <title>회원 상세정보 (관리자)</title>
</head>

<body id="page-top">
<div id="wrapper">
    <jsp:include page="/WEB-INF/views/Common/leftMenu.jsp" flush="false" />

    <div id="content-wrapper" class="app-content-wrapper">
        <jsp:include page="/WEB-INF/views/Common/topMenu.jsp" flush="false" />

        <div class="container-fluid app-container" id="adminDetailRoot"
             data-user-id="<c:out value='${targetUserId}' />">
            <div class="card shadow-sm">
                <div class="card-header d-flex justify-content-between align-items-center">
                    <strong id="memberDetailTitle">회원 상세정보</strong>
                    <a href="${pageContext.request.contextPath}/adminRegister" class="btn btn-secondary btn-sm">
                        <i class="fas fa-list"></i> 목록으로
                    </a>
                </div>
                <form id="adminMemberUpdateForm">
                    <div class="card-body">
                        <table class="table table-bordered mb-0">
                            <tbody>
                            <tr>
                                <th class="bg-light col-w-20">아이디</th>
                                <td id="detailUserId" class="col-w-30">-</td>
                                <th class="bg-light col-w-20">이름</th>
                                <td id="detailUserName" class="col-w-30">-</td>
                            </tr>
                            <tr>
                                <th class="bg-light">성별</th>
                                <td id="detailSex">-</td>
                                <th class="bg-light">주민번호 / 사번</th>
                                <td id="detailRegisternum">-</td>
                            </tr>
                            <tr>
                                <th class="bg-light">부서</th>
                                <td>
                                    <select id="editDepartment" class="form-control form-control-sm"></select>
                                </td>
                                <th class="bg-light">직급</th>
                                <td>
                                    <select id="editPosition" class="form-control form-control-sm">
                                        <option value="관리자">관리자</option>
                                        <option value="팀장">팀장</option>
                                        <option value="과장">과장</option>
                                        <option value="대리">대리</option>
                                        <option value="사원">사원</option>
                                    </select>
                                </td>
                            </tr>
                            <tr>
                                <th class="bg-light">전화번호</th>
                                <td id="detailPhonenum">-</td>
                                <th class="bg-light">이메일</th>
                                <td id="detailEmail">-</td>
                            </tr>
                            <tr>
                                <th class="bg-light">주소</th>
                                <td colspan="3" id="detailAddress">-</td>
                            </tr>
                            </tbody>
                        </table>
                    </div>
                    <div class="card-footer d-flex justify-content-end">
                        <button type="submit" class="btn btn-primary btn-sm mr-2" id="btnUpdateMember">부서/직급 수정</button>
                        <button type="button" class="btn btn-danger btn-sm" id="btnDeleteMember">회원 삭제</button>
                    </div>
                </form>
            </div>
        </div>
    </div>
</div>

<jsp:include page="/WEB-INF/views/Common/footer.jsp" flush="false" />
<script src="${pageContext.request.contextPath}/resources/js/adminDetailController.js"></script>
</body>
</html>
