(function () {
    "use strict";

    function getBasePath() {
        if (document.body && document.body.dataset && document.body.dataset.contextPath !== undefined) {
            return document.body.dataset.contextPath;
        }
        return (typeof window.contextPath !== "undefined") ? window.contextPath : "";
    }

    function login() {
        const basePath = getBasePath();
        const id = $("#userId").val().trim();
        const pw = $("#userPw").val();

        if (!id || !pw) {
            alert("아이디와 비밀번호를 입력해 주세요.");
            return;
        }

        axios.post(basePath + "/login/loginStart", { userId: id, userPw: pw })
            .then(function (res) {
                if (res.data && res.data.Success === "true") {
                    window.location.href = basePath + "/home";
                } else {
                    alert((res.data && res.data.message) || "아이디 또는 비밀번호가 틀렸습니다.");
                }
            })
            .catch(function (err) {
                console.error(err);
                alert("로그인 처리 중 오류가 발생했습니다.");
            });
    }

    function findPassword(event) {
        event.preventDefault();
        const basePath = getBasePath();
        const data = {
            userId: $("#findUserId").val().trim(),
            userName: $("#findUserName").val().trim(),
            email: $("#findEmail").val().trim()
        };

        if (!data.userId || !data.userName || !data.email) {
            alert("아이디, 이름, 이메일을 모두 입력해 주세요.");
            return;
        }

        axios.post(basePath + "/login/findPassword", data)
            .then(function (res) {
                alert((res.data && res.data.message) || "요청이 처리되었습니다.");
                if (res.data && res.data.Success === "true") {
                    $("#myModal").modal("hide");
                    $("#findPwForm")[0].reset();
                }
            })
            .catch(function (err) {
                console.error(err);
                alert("비밀번호 찾기 요청 중 오류가 발생했습니다.");
            });
    }

    document.addEventListener("DOMContentLoaded", function () {
        $("#pwBtn").on("click", function () {
            $("#myModal").modal("show");
        });

        $("#loginForm").on("submit", function (e) {
            e.preventDefault();
            login();
        });

        $("#findPwForm").on("submit", findPassword);
    });
})();
