(function (window, $) {
    "use strict";

    function renderDepartments(list) {
        const $container = $("#orgDepartmentList");
        $container.empty();

        const filtered = Array.isArray(list)
            ? list.filter(function (d) { return d.department && d.department !== "관리자"; })
            : [];

        if (filtered.length === 0) {
            $container.append(
                $("<div>").addClass("col-12 text-center text-muted").text("등록된 부서가 없습니다.")
            );
            return;
        }

        filtered.forEach(function (dept) {
            const name = dept.department;
            const count = dept.totalnum != null ? dept.totalnum : 0;

            const $col = $("<div>").addClass("col-lg-3 col-md-4 col-sm-6 mb-3");
            const $card = $("<a>")
                .addClass("card h-100 text-decoration-none text-dark shadow-sm")
                .attr("href", GamzaApp.apiUrl("/userOrganizationDetail?department=" + encodeURIComponent(name)));

            const $body = $("<div>").addClass("card-body text-center");
            $body.append($("<i>").addClass("far fa-building fa-2x text-primary mb-2"));
            $body.append($("<h5>").addClass("card-title mb-1").text(name));
            $body.append($("<span>").addClass("badge badge-pill badge-secondary").text(count + "명"));

            $card.append($body);
            $col.append($card);
            $container.append($col);
        });
    }

    function loadDepartments() {
        axios.get(GamzaApp.apiUrl("/api/departments"))
            .then(function (res) {
                const list = res.data && Array.isArray(res.data.data) ? res.data.data : [];
                renderDepartments(list);
            })
            .catch(function (err) {
                const msg = GamzaApp.handleError(err, "부서 목록을 불러오지 못했습니다.", true);
                if (msg) {
                    $("#orgDepartmentList").empty().append(
                        $("<div>").addClass("col-12 text-center text-danger").text(msg)
                    );
                }
            });
    }

    document.addEventListener("DOMContentLoaded", function () {
        loadDepartments();
    });
})(window, window.jQuery);
