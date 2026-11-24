(function (window, $) {
    "use strict";

    function readMeta() {
        const metaEl = document.getElementById("appMeta");
        const ds = metaEl ? metaEl.dataset : (document.body ? document.body.dataset : {});
        return {
            contextPath: ds.contextPath || "",
            userId: ds.userId || "",
            userName: ds.userName || "",
            isAdmin: ds.isAdmin === "true"
        };
    }

    const meta = readMeta();
    window.contextPath = meta.contextPath;

    const GamzaApp = {
        contextPath: meta.contextPath,
        userId: meta.userId,
        userName: meta.userName,
        isAdmin: meta.isAdmin,

        apiUrl: function (path) {
            const normalized = path.startsWith("/") ? path : "/" + path;
            return this.contextPath + normalized;
        },

        getQueryParam: function (name) {
            const params = new URLSearchParams(window.location.search);
            return params.get(name);
        },

        getErrorMessage: function (err, fallback) {
            if (err && err.response && err.response.data) {
                if (typeof err.response.data === "string" && err.response.data.trim()) {
                    return err.response.data;
                }
                if (err.response.data.message) {
                    return err.response.data.message;
                }
            }
            return fallback || "요청 처리 중 오류가 발생했습니다.";
        },

        handleError: function (err, fallback, silent) {
            console.error(err);
            const status = err && err.response ? err.response.status : 0;
            if (status === 401) {
                if (!silent) {
                    alert("로그인이 필요합니다.");
                }
                window.location.href = this.apiUrl("/");
                return;
            }
            const msg = this.getErrorMessage(err, status === 403 ? "접근 권한이 없습니다." : fallback);
            if (!silent) {
                alert(msg);
            }
            return msg;
        },

        initSidebar: function () {
            const pathname = window.location.pathname || "";
            const relPath = this.contextPath && pathname.indexOf(this.contextPath) === 0
                ? pathname.substring(this.contextPath.length)
                : pathname;

            const routeAliases = {
                "/Notice": "/notice",
                "/noticeView": "/notice",
                "/adminDetail": "/adminRegister",
                "/userOrganizationDetail": "/userOrganization",
                "/adminHolidayDetail": "/adminHoliday",
                "/userTeamScheduleDetail": "/userTeamSchedule"
            };
            const targetPath = routeAliases[relPath] || relPath;

            $(".app-sidebar a.nav-link[data-route]").each(function () {
                const $link = $(this);
                if ($link.data("route") === targetPath) {
                    $link.addClass("active-menu");
                    $link.parents(".collapse").each(function () {
                        $(this).addClass("show");
                        const collapseId = $(this).attr("id");
                        if (collapseId) {
                            $('.app-sidebar a.nav-link[href="#' + collapseId + '"]').attr("aria-expanded", "true");
                        }
                    });
                }
            });
        },

        initProfileModal: function () {
            const $form = $("#changeProfileForm");
            if ($form.length === 0) {
                return;
            }

            $form.on("submit", function (e) {
                e.preventDefault();

                const payload = {
                    userPw: $("#profileUserPw").val(),
                    phonenum: $("#profilePhonenum").val().trim(),
                    address: $("#profileAddress").val().trim(),
                    email: $("#profileEmail").val().trim()
                };

                axios.put(GamzaApp.apiUrl("/api/members/me"), payload)
                    .then(function () {
                        $("#profileUserPw").val("");
                        $("#changeModal").modal("hide");
                        alert("회원 정보가 수정되었습니다.");
                    })
                    .catch(function (err) {
                        GamzaApp.handleError(err, "회원 정보 수정 중 오류가 발생했습니다.");
                    });
            });
        }
    };

    window.GamzaApp = GamzaApp;

    document.addEventListener("DOMContentLoaded", function () {
        const refreshed = readMeta();
        GamzaApp.contextPath = refreshed.contextPath;
        GamzaApp.userId = refreshed.userId;
        GamzaApp.userName = refreshed.userName;
        GamzaApp.isAdmin = refreshed.isAdmin;
        window.contextPath = refreshed.contextPath;

        GamzaApp.initSidebar();
        GamzaApp.initProfileModal();
    });
})(window, window.jQuery);
