<%@ page language="java" contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" isErrorPage="true" %>
<%@ taglib prefix="c" uri="http://java.sun.com/jsp/jstl/core" %>
<!DOCTYPE html>
<html lang="ko">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>오류가 발생했습니다</title>
    <link href="${pageContext.request.contextPath}/resources/bootstrap/vendor/bootstrap/css/bootstrap.min.css" rel="stylesheet">
    <link href="${pageContext.request.contextPath}/resources/css/common.css?v=2.1" rel="stylesheet">
</head>
<body class="bg-light">
    <div class="container py-5">
        <div class="card shadow-sm mx-auto error-card">
            <div class="card-body text-center p-5">
                <h2 class="text-danger mb-3">요청을 처리할 수 없습니다</h2>
                <p class="text-muted mb-4">일시적인 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.</p>
                <a class="btn btn-primary" href="${pageContext.request.contextPath}/home">홈으로 이동</a>
                <a class="btn btn-outline-secondary ml-2" href="${pageContext.request.contextPath}/">로그인 화면</a>
            </div>
        </div>
    </div>
</body>
</html>
