(function (window, $) {
    "use strict";

    function populateDepartmentSelects(departments) {
        const $filter = $("#filterDepartment");
        const $regSelect = $("#regDepartment");
        const prevFilter = $filter.val();

        $filter.empty().append($("<option>").val("").text("전체 부서"));
        $regSelect.empty();

        if (Array.isArray(departments) && departments.length > 0) {
            departments.forEach(function (dept) {
                const name = dept.department || "";
                if (!name) {
                    return;
                }
                $filter.append($("<option>").val(name).text(name));
                $regSelect.append($("<option>").val(name).text(name));
            });
        } else {
            $regSelect.append($("<option>").val("미지정").text("미지정"));
        }

        if (prevFilter) {
            $filter.val(prevFilter);
        }
    }

    function renderMembers(list) {
        const $tbody = $("#memberListBody");
        $tbody.empty();

        if (!Array.isArray(list) || list.length === 0) {
            $tbody.append(
                $("<tr>").append(
                    $("<td>").attr("colspan", 6).addClass("text-muted").text("등록된 회원이 없습니다.")
                )
            );
            return;
        }

        list.forEach(function (member) {
            const uid = member.userId || "";
            const $tr = $("<tr>");

            $tr.append($("<td>").text(uid));
            $tr.append($("<td>").text(member.userName || ""));
            $tr.append($("<td>").text(member.department || "-"));
            $tr.append($("<td>").text(member.position || "-"));
            $tr.append($("<td>").text(member.email || "-"));

            const $detailLink = $("<a>")
                .addClass("badge badge-pill badge-primary p-2")
                .attr("href", GamzaApp.apiUrl("/adminDetail?id=" + encodeURIComponent(uid)))
                .text("상세정보");
            $tr.append($("<td>").append($detailLink));

            $tbody.append($tr);
        });
    }

    function loadDepartments() {
        axios.get(GamzaApp.apiUrl("/api/departments"))
            .then(function (res) {
                const list = res.data && Array.isArray(res.data.data) ? res.data.data : [];
                populateDepartmentSelects(list);
            })
            .catch(function (err) {
                GamzaApp.handleError(err, "부서 목록을 불러오지 못했습니다.", true);
            });
    }

    function loadMembers(department) {
        const params = department ? { department: department } : {};
        axios.get(GamzaApp.apiUrl("/api/members"), { params: params })
            .then(function (res) {
                const list = res.data && Array.isArray(res.data.data) ? res.data.data : [];
                renderMembers(list);
            })
            .catch(function (err) {
                const msg = GamzaApp.handleError(err, "회원 목록을 불러오지 못했습니다.", true);
                if (msg) {
                    $("#memberListBody").empty().append(
                        $("<tr>").append($("<td>").attr("colspan", 6).addClass("text-danger").text(msg))
                    );
                }
            });
    }

    function registerMember(e) {
        e.preventDefault();
        const payload = {
            userId: $("#regUserId").val().trim(),
            userPw: $("#regUserPw").val(),
            userName: $("#regUserName").val().trim(),
            sex: $("input[name='regSex']:checked").val() || "male",
            department: $("#regDepartment").val() || "미지정",
            position: $("#regPosition").val() || "사원",
            registernum: $("#regRegisternum").val().trim(),
            phonenum: $("#regPhonenum").val().trim(),
            address: $("#regAddress").val().trim(),
            email: $("#regEmail").val().trim()
        };

        if (!payload.userId || !payload.userPw || !payload.userName) {
            alert("아이디, 비밀번호, 이름은 필수 입력입니다.");
            return;
        }

        axios.post(GamzaApp.apiUrl("/api/admin/members"), payload)
            .then(function () {
                $("#memberCreateModal").modal("hide");
                $("#memberCreateForm")[0].reset();
                alert("회원이 등록되었습니다.");
                loadMembers($("#filterDepartment").val());
            })
            .catch(function (err) {
                GamzaApp.handleError(err, "회원 등록 중 오류가 발생했습니다.");
            });
    }

    document.addEventListener("DOMContentLoaded", function () {
        loadDepartments();
        loadMembers("");

        $("#filterDepartment").on("change", function () {
            loadMembers($(this).val());
        });

        $("#memberCreateForm").on("submit", registerMember);
    });
})(window, window.jQuery);
