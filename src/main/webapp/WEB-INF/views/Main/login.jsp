<%@ page language="java" contentType="text/html; charset=UTF-8"
         pageEncoding="UTF-8"%>
<!DOCTYPE html>
<html lang="ko">

<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no">
    <title>Gamza WorkSpace - 로그인</title>

    <!-- Pretendard Modern Korean Webfont -->
    <link rel="stylesheet" as="style" crossorigin
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css" />

    <!-- Bootstrap core CSS -->
    <link href="${pageContext.request.contextPath}/resources/loginBootstrap/vendor/bootstrap/css/bootstrap.min.css" rel="stylesheet">
    <link href="${pageContext.request.contextPath}/resources/loginBootstrap/vendor/fontawesome-free/css/all.min.css" rel="stylesheet" type="text/css">

    <!-- Base & Modern Clean SaaS Theme -->
    <link href="${pageContext.request.contextPath}/resources/loginBootstrap/css/coming-soon.min.css" rel="stylesheet">
    <link href="${pageContext.request.contextPath}/resources/css/common.css?v=2.0" rel="stylesheet" type="text/css">
</head>

<body class="login-page" data-context-path="${pageContext.request.contextPath}">

<div class="masthead">
    <div class="container">
        <div class="row">
            <div class="col-12">
                <div class="masthead-content">
                    <div class="login-brand-badge">
                        <i class="fab fa-audible"></i>
                    </div>
                    <h1>Gamza WorkSpace</h1>
                    <p>감자 코딩국 사내 그룹웨어에 로그인하세요.</p>
                    <form id="loginForm">
                        <div>
                            <div class="input-group input-group-newsletter">
                                <input type="text" id="userId" name="ID" class="form-control"
                                       placeholder="아이디를 입력하세요" aria-label="아이디">
                            </div>
                            <div class="input-group input-group-newsletter">
                                <input type="password" id="userPw" name="PW" class="form-control"
                                       placeholder="비밀번호를 입력하세요" aria-label="비밀번호">
                            </div>
                            <div class="input-group-append d-block">
                                <button class="btn btn-primary" type="submit" id="login">로그인</button>
                            </div>
                        </div>
                    </form>
                    <div class="input-group-append d-block mt-2">
                        <button class="btn btn-secondary" type="button" value="pwFind" id="pwBtn">비밀번호 재설정</button>
                    </div>
                </div>
            </div>
        </div>
    </div>
</div>

<div class="social-icons">
    <ul class="list-unstyled text-center mb-0">
        <li class="list-unstyled-item">
            <a href="https://www.google.com/" title="Google"><i class="fab fa-google"></i></a>
        </li>
        <li class="list-unstyled-item">
            <a href="#" data-toggle="modal" data-target="#testModal" role="button" id="myBtn" title="비상연락망">
                <i class="fas fa-phone"></i>
            </a>
        </li>
    </ul>
</div>

<div class="modal fade" id="testModal" tabindex="-1" role="dialog">
    <div class="modal-dialog modal-sm modal-dialog-centered">
        <div class="modal-content">
            <div class="modal-header">
                <h5 class="modal-title"><i class="fas fa-phone text-primary mr-2"></i>비상연락망</h5>
                <button type="button" class="close" data-dismiss="modal" aria-label="Close">
                    <span aria-hidden="true">&times;</span>
                </button>
            </div>
            <div class="modal-body">
                <p class="mb-2"><strong>인사과</strong> : 02-255-1515</p>
                <p class="mb-2"><strong>개발팀</strong> : 02-255-1516</p>
                <p class="mb-2"><strong>행정팀</strong> : 02-255-1517</p>
                <p class="mb-0"><strong>사장실</strong> : 02-255-1518</p>
            </div>
            <div class="modal-footer">
                <button type="button" class="btn btn-secondary btn-sm" data-dismiss="modal">닫기</button>
            </div>
        </div>
    </div>
</div>

<div class="modal fade" id="myModal" tabindex="-1" role="dialog">
    <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content">
            <div class="modal-header">
                <h5 class="modal-title">비밀번호 재설정</h5>
                <button type="button" class="close" data-dismiss="modal" aria-label="Close">
                    <span aria-hidden="true">&times;</span>
                </button>
            </div>
            <form id="findPwForm">
                <div class="modal-body text-left">
                    <div class="form-group">
                        <label for="findUserId">아이디</label>
                        <input type="text" class="form-control" placeholder="아이디를 입력하세요" id="findUserId" name="userId">
                    </div>
                    <div class="form-group">
                        <label for="findUserName">이름</label>
                        <input type="text" class="form-control" placeholder="이름을 입력하세요" id="findUserName" name="userName">
                    </div>
                    <div class="form-group mb-0">
                        <label for="findEmail">이메일</label>
                        <input type="email" class="form-control" placeholder="등록된 이메일을 입력하세요" id="findEmail" name="email">
                    </div>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-secondary" data-dismiss="modal">닫기</button>
                    <button type="submit" class="btn btn-primary">임시 비밀번호 발송</button>
                </div>
            </form>
        </div>
    </div>
</div>

<!-- Bootstrap core JavaScript -->
<script src="${pageContext.request.contextPath}/resources/loginBootstrap/vendor/jquery/jquery.min.js"></script>
<script src="${pageContext.request.contextPath}/resources/loginBootstrap/vendor/bootstrap/js/bootstrap.min.js"></script>

<!-- Custom scripts for this template -->
<script src="${pageContext.request.contextPath}/resources/loginBootstrap/js/coming-soon.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/axios/dist/axios.min.js"></script>
<script src="${pageContext.request.contextPath}/resources/js/loginController.js"></script>

</body>
</html>
