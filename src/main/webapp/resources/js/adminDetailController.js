(function (window, $) {
    "use strict";

    let targetUserId = "";

    function resolveUserId() {
        const root = document.getElementById("adminDetailRoot");
        const attrId = root && root.dataset ? root.dataset.userId : "";
        return (attrId || GamzaApp.getQueryParam("id") || "").trim();
    }

    function renderDepartments(departments, selectedDept) {
        const $select = $("#editDepartment");
        $select.empty();

        const names = [];
        if (Array.isArray(departments)) {
            departments.forEach(function (d) {
                if (d.department) {
                    names.push(d.department);
                }
            });
        }
        if (selectedDept && names.indexOf(selectedDept) === -1) {
            names.unshift(selectedDept);
        }
        if (names.length === 0) {
            names.push("미지정");
        }

        names.forEach(function (name) {
            $select.append($("<option>").val(name).text(name));
        });

        if (selectedDept) {
            $select.val(selectedDept);
        }
    }

    function renderMember(member, departments) {
        const name = member.userName || member.userId || "";
        $("#memberDetailTitle").text(name + "님의 상세정보");
        $("#detailUserId").text(member.userId || "-");
        $("#detailUserName").text(member.userName || "-");
        $("#detailSex").text(member.sex || "-");
        $("#detailRegisternum").text(member.registernum || "-");
        $("#detailPhonenum").text(member.phonenum || "-");
        $("#detailEmail").text(member.email || "-");
        $("#detailAddress").text(member.address || "-");

        renderDepartments(departments, member.department);

        const $pos = $("#editPosition");
        if (member.position) {
            if ($pos.find("option[value='" + member.position.replace(/'/g, "\\'") + "']").length === 0) {
                $pos.append($("<option>").val(member.position).text(member.position));
            }
            $pos.val(member.position);
        }

        if (String(member.userId).toLowerCase() === "admin") {
            $("#btnDeleteMember").addClass("d-none");
        }
    }

    function loadDetail() {
        targetUserId = resolveUserId();
        if (!targetUserId) {
            alert("조회할 회원 아이디가 지정되지 않았습니다.");
            window.location.href = GamzaApp.apiUrl("/adminRegister");
            return;
        }

        Promise.all([
            axios.get(GamzaApp.apiUrl("/api/members/" + encodeURIComponent(targetUserId))),
            axios.get(GamzaApp.apiUrl("/api/departments"))
        ])
            .then(function (results) {
                const member = results[0].data ? results[0].data.data : null;
                const departments = results[1].data && Array.isArray(results[1].data.data)
                    ? results[1].data.data
                    : [];
                if (!member) {
                    alert("존재하지 않는 회원입니다.");
                    window.location.href = GamzaApp.apiUrl("/adminRegister");
                    return;
                }
                renderMember(member, departments);
            })
            .catch(function (err) {
                GamzaApp.handleError(err, "회원 상세정보를 불러오지 못했습니다.");
            });
    }

    function updateMember(e) {
        e.preventDefault();
        if (!targetUserId) {
            return;
        }

        const payload = {
            department: $("#editDepartment").val(),
            position: $("#editPosition").val()
        };

        axios.put(GamzaApp.apiUrl("/api/admin/members/" + encodeURIComponent(targetUserId)), payload)
            .then(function () {
                alert("부서 및 직급이 수정되었습니다.");
            })
            .catch(function (err) {
                GamzaApp.handleError(err, "회원 정보 수정 중 오류가 발생했습니다.");
            });
    }

    function deleteMember() {
        if (!targetUserId) {
            return;
        }
        if (!window.confirm("'" + targetUserId + "' 회원을 삭제하시겠습니까?")) {
            return;
        }

        axios.delete(GamzaApp.apiUrl("/api/admin/members/" + encodeURIComponent(targetUserId)))
            .then(function () {
                alert("회원이 삭제되었습니다.");
                window.location.href = GamzaApp.apiUrl("/adminRegister");
            })
            .catch(function (err) {
                GamzaApp.handleError(err, "회원 삭제 중 오류가 발생했습니다.");
            });
    }

    document.addEventListener("DOMContentLoaded", function () {
        loadDetail();
        $("#adminMemberUpdateForm").on("submit", updateMember);
        $("#btnDeleteMember").on("click", deleteMember);
    });
})(window, window.jQuery);
