(function (window, $) {
    "use strict";

    function renderDepartments(list) {
        const $tbody = $("#departmentListBody");
        $tbody.empty();

        if (!Array.isArray(list) || list.length === 0) {
            $tbody.append(
                $("<tr>").append(
                    $("<td>").attr("colspan", 3).addClass("text-muted").text("등록된 부서가 없습니다.")
                )
            );
            return;
        }

        list.forEach(function (item) {
            const deptName = item.department || "";
            const totalNum = item.totalnum != null ? item.totalnum : 0;

            const $tr = $("<tr>");
            $tr.append($("<td>").text(deptName));
            $tr.append($("<td>").text(totalNum + "명"));

            const $actionTd = $("<td>");
            const $delBtn = $("<button>")
                .attr("type", "button")
                .addClass("btn btn-danger btn-sm")
                .text("부서삭제")
                .on("click", function () {
                    deleteDepartment(deptName, totalNum);
                });
            if (totalNum > 0) {
                $delBtn.prop("disabled", true).attr("title", "소속 인원이 있는 부서는 삭제할 수 없습니다.");
            }
            $actionTd.append($delBtn);
            $tr.append($actionTd);

            $tbody.append($tr);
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
                    $("#departmentListBody").empty().append(
                        $("<tr>").append($("<td>").attr("colspan", 3).addClass("text-danger").text(msg))
                    );
                }
            });
    }

    function addDepartment(e) {
        e.preventDefault();
        const deptName = $("#departmentName").val().trim();
        if (!deptName) {
            alert("부서명을 입력해 주세요.");
            return;
        }

        axios.post(GamzaApp.apiUrl("/api/admin/departments"), { department: deptName })
            .then(function () {
                $("#deptCreateModal").modal("hide");
                $("#deptCreateForm")[0].reset();
                alert("부서가 등록되었습니다.");
                loadDepartments();
            })
            .catch(function (err) {
                GamzaApp.handleError(err, "부서 등록 중 오류가 발생했습니다.");
            });
    }

    function deleteDepartment(deptName, totalNum) {
        if (totalNum > 0) {
            alert("소속 인원이 남아 있는 부서는 삭제할 수 없습니다.");
            return;
        }
        if (!window.confirm("'" + deptName + "' 부서를 삭제하시겠습니까?")) {
            return;
        }

        axios.delete(GamzaApp.apiUrl("/api/admin/departments/" + encodeURIComponent(deptName)))
            .then(function () {
                alert("부서가 삭제되었습니다.");
                loadDepartments();
            })
            .catch(function (err) {
                GamzaApp.handleError(err, "부서 삭제 중 오류가 발생했습니다.");
            });
    }

    document.addEventListener("DOMContentLoaded", function () {
        loadDepartments();
        $("#deptCreateForm").on("submit", addDepartment);
    });
})(window, window.jQuery);
