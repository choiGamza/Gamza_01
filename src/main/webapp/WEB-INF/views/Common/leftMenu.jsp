<%@ page contentType="text/html;charset=UTF-8" language="java" %>
<%@ taglib prefix="c" uri="http://java.sun.com/jsp/jstl/core"%>

<ul class="sidebar navbar-nav app-sidebar">
    <li class="nav-item">
        <a class="nav-link" href="${pageContext.request.contextPath}/home">
            <span class="brand-title"><i class="fab fa-audible brand-icon"></i><span>감자 코딩국</span></span>
        </a>
    </li>

    <c:if test="${user.id == 'admin'}">
        <li class="nav-item">
            <a href="#collapseAdmin" class="nav-link" data-toggle="collapse">
                <i class="fas fa-fw fa-cog"></i>
                <span class="menu-label">관리자메뉴</span>
                <i class="fas fa-angle-down"></i>
            </a>
        </li>
        <div class="collapse" id="collapseAdmin">
            <ul class="nav navbar-nav">
                <li class="nav-item">
                    <a href="#adminOrgz" class="nav-link sub-link-1" data-toggle="collapse">
                        <i class="far fa-fw fa-building"></i>
                        <span class="menu-label">조직관리(관리자)</span>
                        <i class="fas fa-angle-down"></i>
                    </a>
                </li>
                <div class="collapse" id="adminOrgz">
                    <ul class="nav navbar-nav" aria-expanded="true">
                        <li class="nav-item">
                            <a class="nav-link sub-link-2" href="${pageContext.request.contextPath}/adminOrganization" data-route="/adminOrganization">부서관리</a>
                        </li>
                        <li class="nav-item">
                            <a class="nav-link sub-link-2" href="${pageContext.request.contextPath}/adminRegister" data-route="/adminRegister">회원등록/삭제</a>
                        </li>
                    </ul>
                </div>
                <li class="nav-item">
                    <a class="nav-link sub-link-1" href="${pageContext.request.contextPath}/adminHoliday" data-route="/adminHoliday">
                        <i class="fas fa-fw fa-address-book"></i>
                        <span class="menu-label">휴가관리(관리자)</span>
                    </a>
                </li>
            </ul>
        </div>
    </c:if>

    <li class="nav-item">
        <a class="nav-link" href="${pageContext.request.contextPath}/userOrganization" data-route="/userOrganization">
            <i class="far fa-fw fa-building"></i>
            <span class="menu-label">회사조직도(사용자)</span>
        </a>
    </li>

    <li class="nav-item">
        <a href="#taskMenu" class="nav-link" data-toggle="collapse">
            <i class="far fa-fw fa-calendar-alt"></i>
            <span class="menu-label">업무관리(사용자)</span>
            <i class="fas fa-angle-down"></i>
        </a>
    </li>
    <div class="collapse" id="taskMenu">
        <ul class="nav navbar-nav" aria-expanded="true">
            <li class="nav-item">
                <a class="nav-link sub-link-2" href="${pageContext.request.contextPath}/userTeamSchedule" data-route="/userTeamSchedule">팀 일정</a>
            </li>
            <li class="nav-item">
                <a class="nav-link sub-link-2" href="${pageContext.request.contextPath}/userTask" data-route="/userTask">자신의 업무일지</a>
            </li>
        </ul>
    </div>

    <li class="nav-item">
        <a href="#holidayMenu" class="nav-link" data-toggle="collapse">
            <i class="fas fa-fw fa-address-book"></i>
            <span class="menu-label">휴가관리(사용자)</span>
            <i class="fas fa-angle-down"></i>
        </a>
    </li>
    <div class="collapse" id="holidayMenu">
        <ul class="nav navbar-nav" aria-expanded="true">
            <li class="nav-item">
                <a class="nav-link sub-link-2" href="${pageContext.request.contextPath}/userHolidayApply" data-route="/userHolidayApply">휴가신청</a>
            </li>
            <li class="nav-item">
                <a class="nav-link sub-link-2" href="${pageContext.request.contextPath}/userHolidayCheck" data-route="/userHolidayCheck">휴가조회</a>
            </li>
        </ul>
    </div>

    <li class="nav-item">
        <a href="#communityMenu" class="nav-link" data-toggle="collapse">
            <i class="fas fa-fw fa-atom"></i>
            <span class="menu-label">커뮤니티</span>
            <i class="fas fa-angle-down"></i>
        </a>
    </li>
    <div class="collapse" id="communityMenu">
        <ul class="nav navbar-nav" aria-expanded="true">
            <li class="nav-item">
                <a class="nav-link sub-link-2" href="${pageContext.request.contextPath}/notice" data-route="/notice">공지사항/게시판</a>
            </li>
        </ul>
    </div>

    <li class="nav-item">
        <a class="nav-link" href="${pageContext.request.contextPath}/chatting" data-route="/chatting">
            <i class="far fa-fw fa-comments"></i>
            <span class="menu-label">메신저</span>
        </a>
    </li>
</ul>
