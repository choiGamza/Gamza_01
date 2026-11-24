<%@ page language="java" contentType="text/html; charset=UTF-8"
         pageEncoding="UTF-8"%>
<%@ taglib prefix="c" uri="http://java.sun.com/jsp/jstl/core"%>

<!DOCTYPE html>
<html lang="ko">
<head>
    <%@ include file="/WEB-INF/views/Common/header.jsp"%>
    <title>회원등록 / 관리 (관리자)</title>
</head>

<body id="page-top">
<div id="wrapper">
    <jsp:include page="/WEB-INF/views/Common/leftMenu.jsp" flush="false" />

    <div id="content-wrapper" class="app-content-wrapper">
        <jsp:include page="/WEB-INF/views/Common/topMenu.jsp" flush="false" />

        <div class="container-fluid app-container">
            <div class="card shadow-sm">
                <div class="card-header d-flex justify-content-between align-items-center flex-wrap">
                    <div class="d-flex align-items-center">
                        <strong class="mr-3"><i class="fas fa-users-cog"></i> 회원관리</strong>
                        <select id="filterDepartment" class="form-control form-control-sm filter-select-sm">
                            <option value="">전체 부서</option>
                        </select>
                    </div>
                    <button type="button" class="btn btn-info btn-sm" id="btnOpenMemberModal"
                            data-toggle="modal" data-target="#memberCreateModal">
                        <i class="fas fa-user-plus"></i> 회원 등록
                    </button>
                </div>
                <div class="card-body">
                    <table class="table table-striped table-hover text-center mb-0">
                        <thead class="thead-light">
                        <tr>
                            <th>아이디</th>
                            <th>이름</th>
                            <th>부서</th>
                            <th>직급</th>
                            <th>이메일</th>
                            <th>관리</th>
                        </tr>
                        </thead>
                        <tbody id="memberListBody">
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

<!-- 회원 등록 모달 -->
<div class="modal fade" id="memberCreateModal" tabindex="-1" role="dialog" aria-labelledby="memberCreateModalLabel" aria-hidden="true">
    <div class="modal-dialog modal-lg" role="document">
        <div class="modal-content">
            <div class="modal-header">
                <h5 class="modal-title" id="memberCreateModalLabel">신규 회원 등록</h5>
                <button class="close" type="button" data-dismiss="modal" aria-label="Close">
                    <span aria-hidden="true">&times;</span>
                </button>
            </div>
            <form id="memberCreateForm">
                <div class="modal-body">
                    <div class="form-row">
                        <div class="form-group col-md-6">
                            <label for="regUserId">아이디</label>
                            <input type="text" id="regUserId" class="form-control" placeholder="아이디" required>
                        </div>
                        <div class="form-group col-md-6">
                            <label for="regUserPw">초기 비밀번호</label>
                            <input type="password" id="regUserPw" class="form-control" placeholder="초기 비밀번호" required>
                        </div>
                    </div>

                    <div class="form-row">
                        <div class="form-group col-md-6">
                            <label for="regUserName">이름</label>
                            <input type="text" id="regUserName" class="form-control" placeholder="이름" required>
                        </div>
                        <div class="form-group col-md-6">
                            <label class="d-block">성별</label>
                            <div class="form-check form-check-inline mt-2">
                                <input class="form-check-input" type="radio" name="regSex" id="regSexMale" value="male" checked>
                                <label class="form-check-label" for="regSexMale">남</label>
                            </div>
                            <div class="form-check form-check-inline mt-2">
                                <input class="form-check-input" type="radio" name="regSex" id="regSexFemale" value="female">
                                <label class="form-check-label" for="regSexFemale">여</label>
                            </div>
                        </div>
                    </div>

                    <div class="form-row">
                        <div class="form-group col-md-6">
                            <label for="regDepartment">부서</label>
                            <select id="regDepartment" class="form-control"></select>
                        </div>
                        <div class="form-group col-md-6">
                            <label for="regPosition">직급</label>
                            <select id="regPosition" class="form-control">
                                <option value="사원">사원</option>
                                <option value="대리">대리</option>
                                <option value="과장">과장</option>
                                <option value="팀장">팀장</option>
                                <option value="관리자">관리자</option>
                            </select>
                        </div>
                    </div>

                    <div class="form-row">
                        <div class="form-group col-md-6">
                            <label for="regRegisternum">주민번호 / 사번</label>
                            <input type="text" id="regRegisternum" class="form-control" placeholder="예: 900101-1******">
                        </div>
                        <div class="form-group col-md-6">
                            <label for="regPhonenum">전화번호</label>
                            <input type="text" id="regPhonenum" class="form-control" placeholder="예: 010-1234-5678">
                        </div>
                    </div>

                    <div class="form-group">
                        <label for="regAddress">주소</label>
                        <input type="text" id="regAddress" class="form-control" placeholder="주소">
                    </div>
                    <div class="form-group mb-0">
                        <label for="regEmail">이메일</label>
                        <input type="email" id="regEmail" class="form-control" placeholder="email@example.com">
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
<script src="${pageContext.request.contextPath}/resources/js/adminRegisterController.js"></script>
</body>
</html>
