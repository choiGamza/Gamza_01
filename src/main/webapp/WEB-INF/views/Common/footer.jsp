<%@ page language="java" contentType="text/html; charset=UTF-8"
         pageEncoding="UTF-8"%>
<%@ taglib prefix="c" uri="http://java.sun.com/jsp/jstl/core"%>

<div id="appMeta" hidden
     data-context-path="<c:out value='${pageContext.request.contextPath}' />"
     data-user-id="<c:out value='${user.id}' />"
     data-user-name="<c:out value='${user.name}' />"
     data-is-admin="${user.id == 'admin'}"></div>

<footer class="sticky-footer">
    <div class="container my-auto">
        <div class="copyright text-center my-auto">
            <span>Copyright &copy; Gamza WorkSpace</span>
        </div>
    </div>
</footer>

<a class="scroll-to-top rounded" href="#page-top">
    <i class="fas fa-angle-up"></i>
</a>

<!-- 내 정보 변경 모달 -->
<div class="modal fade" id="changeModal" tabindex="-1" role="dialog" aria-labelledby="changeModalLabel" aria-hidden="true">
    <div class="modal-dialog" role="document">
        <div class="modal-content">
            <div class="modal-header">
                <h5 class="modal-title" id="changeModalLabel">내 정보 변경</h5>
                <button class="close" type="button" data-dismiss="modal" aria-label="Close">
                    <span aria-hidden="true">&times;</span>
                </button>
            </div>
            <form id="changeProfileForm">
                <div class="modal-body">
                    <div class="text-center mb-3">
                        <c:choose>
                            <c:when test="${user.profileimg == 'true'}">
                                <img class="rounded-circle img-fluid profile-avatar"
                                     src="${pageContext.request.contextPath}/resources/profileimg/${user.id}.jpg"
                                     alt="프로필 이미지">
                            </c:when>
                            <c:otherwise>
                                <img class="rounded-circle img-fluid profile-avatar"
                                     src="${pageContext.request.contextPath}/resources/profileimg/human.png"
                                     alt="기본 프로필 이미지">
                            </c:otherwise>
                        </c:choose>
                    </div>

                    <div class="form-row mb-2">
                        <div class="col-6"><strong>아이디:</strong> <c:out value="${user.id}" /></div>
                        <div class="col-6"><strong>이름:</strong> <c:out value="${user.name}" /></div>
                    </div>
                    <div class="form-row mb-3">
                        <div class="col-6"><strong>부서:</strong> <c:out value="${user.department}" /></div>
                        <div class="col-6"><strong>직급:</strong> <c:out value="${user.position}" /></div>
                    </div>

                    <div class="form-group">
                        <label for="profileUserPw">새 비밀번호 (변경 시에만 입력)</label>
                        <input type="password" id="profileUserPw" name="userPw" class="form-control" placeholder="변경할 비밀번호를 입력하세요">
                    </div>
                    <div class="form-group">
                        <label for="profilePhonenum">전화번호</label>
                        <input type="text" id="profilePhonenum" name="phonenum" class="form-control" value="<c:out value='${user.phonenum}' />">
                    </div>
                    <div class="form-group">
                        <label for="profileAddress">주소</label>
                        <input type="text" id="profileAddress" name="address" class="form-control" value="<c:out value='${user.address}' />">
                    </div>
                    <div class="form-group mb-0">
                        <label for="profileEmail">이메일</label>
                        <input type="email" id="profileEmail" name="email" class="form-control" value="<c:out value='${user.email}' />">
                    </div>
                </div>
                <div class="modal-footer">
                    <button type="submit" class="btn btn-primary">변경</button>
                    <button type="button" class="btn btn-secondary" data-dismiss="modal">닫기</button>
                </div>
            </form>
        </div>
    </div>
</div>

<!-- 로그아웃 모달 -->
<div class="modal fade" id="logoutModal" tabindex="-1" role="dialog" aria-labelledby="logoutModalLabel" aria-hidden="true">
    <div class="modal-dialog" role="document">
        <div class="modal-content">
            <div class="modal-header">
                <h5 class="modal-title" id="logoutModalLabel">로그아웃 하시겠습니까?</h5>
                <button class="close" type="button" data-dismiss="modal" aria-label="Close">
                    <span aria-hidden="true">&times;</span>
                </button>
            </div>
            <div class="modal-body">로그아웃 하시려면 '로그아웃' 버튼을 클릭하세요.</div>
            <div class="modal-footer">
                <button class="btn btn-secondary" type="button" data-dismiss="modal">취소</button>
                <a class="btn btn-primary" href="${pageContext.request.contextPath}/logout">로그아웃</a>
            </div>
        </div>
    </div>
</div>

<jsp:include page="/WEB-INF/views/Common/js.jsp" flush="false" />
