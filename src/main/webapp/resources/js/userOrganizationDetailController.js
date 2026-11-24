(function (window, $) {
    "use strict";

    let currentDepartment = "";

    function resolveDepartment() {
        const root = document.getElementById("orgDetailRoot");
        const attrDept = root && root.dataset ? root.dataset.department : "";
        return (attrDept || GamzaApp.getQueryParam("department") || "").trim();
    }

    function renderDepartmentPills(departments) {
        const $nav = $("#departmentNavPills");
        $nav.empty();

        const filtered = Array.isArray(departments)
            ? departments.filter(function (d) { return d.department && d.department !== "관리자"; })
            : [];

        filtered.forEach(function (dept) {
            const name = dept.department;
            const $li = $("<li>").addClass("nav-item mr-2 mb-2");
            const $a = $("<a>")
                .addClass("nav-link")
                .toggleClass("active", name === currentDepartment)
                .attr("href", GamzaApp.apiUrl("/userOrganizationDetail?department=" + encodeURIComponent(name)))
                .text(name);
            $li.append($a);
            $nav.append($li);
        });
    }

    function renderMembers(members) {
        const $grid = $("#orgMemberGrid");
        $grid.empty();

        if (!Array.isArray(members) || members.length === 0) {
            $grid.append(
                $("<div>").addClass("col-12 text-center text-muted py-4").text("소속된 구성원이 없습니다.")
            );
            return;
        }

        const simpsonPool = ["admin.jpg", "dev1.jpg", "dev2.jpg", "plan1.jpg", "human.png"];
        const knownAvatars = {
            admin: "admin.jpg",
            dev1: "dev1.jpg",
            dev2: "dev2.jpg",
            plan1: "plan1.jpg"
        };

        function resolveAvatarUrl(member, idx) {
            const uid = member && member.userId ? String(member.userId) : "";
            if (member && member.profileimg === "true" && uid) {
                return GamzaApp.apiUrl("/resources/profileimg/" + encodeURIComponent(uid) + ".jpg");
            }
            if (knownAvatars[uid]) {
                return GamzaApp.apiUrl("/resources/profileimg/" + knownAvatars[uid]);
            }
            const fallbackFile = simpsonPool[idx % simpsonPool.length];
            return GamzaApp.apiUrl("/resources/profileimg/" + fallbackFile);
        }

        members.forEach(function (member, idx) {
            const imgSrc = resolveAvatarUrl(member, idx);

            const $col = $("<div>").addClass("col-lg-4 col-md-6 mb-4");
            const $card = $("<div>").addClass("card shadow-sm h-100 text-center");
            const $body = $("<div>").addClass("card-body");

            const $img = $("<img>")
                .addClass("rounded-circle img-fluid d-block mx-auto mb-3 profile-avatar")
                .attr("src", imgSrc)
                .attr("alt", "프로필 이미지")
                .on("error", function () {
                    $(this).off("error").attr("src", GamzaApp.apiUrl("/resources/profileimg/human.png"));
                });
            $body.append($img);

            const $name = $("<h5>").addClass("mb-1").text(member.userName || member.userId || "");
            if (member.position) {
                $name.append(" ").append($("<small>").addClass("text-muted").text(member.position));
            }
            $body.append($name);

            $body.append($("<div>").addClass("badge badge-light mb-2").text(member.department || "-"));

            if (member.email) {
                $body.append($("<div>").addClass("small text-muted").text(member.email));
            }
            if (member.phonenum) {
                $body.append($("<div>").addClass("small text-muted").text(member.phonenum));
            }

            $card.append($body);
            $col.append($card);
            $grid.append($col);
        });
    }

    function loadPage() {
        currentDepartment = resolveDepartment();
        $("#orgDetailHeading").text(currentDepartment ? currentDepartment + " 구성원" : "전체 구성원");

        axios.get(GamzaApp.apiUrl("/api/departments"))
            .then(function (res) {
                const list = res.data && Array.isArray(res.data.data) ? res.data.data : [];
                renderDepartmentPills(list);
            })
            .catch(function (err) {
                GamzaApp.handleError(err, "부서 목록을 불러오지 못했습니다.", true);
            });

        const params = currentDepartment ? { department: currentDepartment } : {};
        axios.get(GamzaApp.apiUrl("/api/members"), { params: params })
            .then(function (res) {
                const list = res.data && Array.isArray(res.data.data) ? res.data.data : [];
                renderMembers(list);
            })
            .catch(function (err) {
                const msg = GamzaApp.handleError(err, "구성원 목록을 불러오지 못했습니다.", true);
                if (msg) {
                    $("#orgMemberGrid").empty().append(
                        $("<div>").addClass("col-12 text-center text-danger").text(msg)
                    );
                }
            });
    }

    document.addEventListener("DOMContentLoaded", function () {
        loadPage();
    });
})(window, window.jQuery);
