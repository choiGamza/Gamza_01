(function (window, $) {
    "use strict";

    let canManage = false;
    let membersLoaded = false;

    function loadProjects() {
        const $container = $("#projectListContainer");
        renderMessageCard($container, "프로젝트 목록을 불러오는 중...", "text-muted");

        axios.get(GamzaApp.apiUrl("/api/projects/me"))
            .then(function (res) {
                const projects = (res.data && Array.isArray(res.data.data)) ? res.data.data : [];
                renderProjects(projects);
            })
            .catch(function (err) {
                const msg = GamzaApp.handleError(err, "프로젝트 목록을 불러오지 못했습니다.", true);
                renderMessageCard($container, msg || "프로젝트 목록을 불러오지 못했습니다.", "text-danger");
            });
    }

    function renderMessageCard($container, text, textClass) {
        $container.empty().append(
            $("<div>").addClass("col-12").append(
                $("<div>").addClass("card shadow-sm").append(
                    $("<div>").addClass("card-body text-center py-5 " + (textClass || "text-muted")).text(text)
                )
            )
        );
    }

    function clampProgress(raw) {
        const num = parseInt(raw, 10);
        if (isNaN(num) || num < 0) {
            return 0;
        }
        return num > 100 ? 100 : num;
    }

    function renderProjects(projects) {
        const $container = $("#projectListContainer");
        $container.empty();

        if (!projects.length) {
            renderMessageCard($container, "참여 중인 팀 프로젝트가 없습니다.", "text-muted");
            return;
        }

        projects.forEach(function (project) {
            const progress = clampProgress(project.progress);
            const isCompleted = progress >= 100 || project.sucess === "complete";
            const barClass = isCompleted ? "bg-success" : (progress >= 50 ? "bg-info" : "bg-warning");

            const $col = $("<div>").addClass("col-xl-4 col-md-6 mb-4");
            const $card = $("<div>").addClass("card shadow-sm h-100");

            const $header = $("<div>").addClass("card-header d-flex justify-content-between align-items-center");
            const $title = $("<strong>").addClass("text-truncate mr-2").text(project.title || "제목 없음");
            const $badge = $("<span>")
                .addClass("badge " + (isCompleted ? "badge-success" : "badge-info"))
                .text(isCompleted ? "완료" : "진행중");
            $header.append($title).append($badge);

            const $body = $("<div>").addClass("card-body");
            const $dateRow = $("<p>").addClass("small text-muted mb-3");
            $dateRow.append($("<i>").addClass("far fa-clock mr-1"));
            $dateRow.append(document.createTextNode("생성일: " + (project.date || "-")));
            $body.append($dateRow);

            const $progressLabel = $("<div>").addClass("d-flex justify-content-between small mb-1");
            $progressLabel.append($("<span>").text("진행률"));
            $progressLabel.append($("<strong>").text(progress + "%"));
            $body.append($progressLabel);

            const $progressWrap = $("<div>").addClass("progress").css("height", "12px");
            const $progressBar = $("<div>")
                .addClass("progress-bar " + barClass)
                .attr({
                    role: "progressbar",
                    "aria-valuenow": progress,
                    "aria-valuemin": 0,
                    "aria-valuemax": 100
                })
                .css("width", progress + "%");
            $progressWrap.append($progressBar);
            $body.append($progressWrap);

            const $footer = $("<div>").addClass("card-footer bg-white d-flex justify-content-between align-items-center");
            const detailUrl = GamzaApp.apiUrl("/userTeamScheduleDetail?number=" + encodeURIComponent(project.number));
            const $detailLink = $("<a>")
                .attr("href", detailUrl)
                .addClass("btn btn-outline-info btn-sm")
                .text("상세 보기");
            $footer.append($detailLink);

            if (canManage) {
                const $deleteBtn = $("<button>")
                    .attr("type", "button")
                    .addClass("btn btn-outline-danger btn-sm")
                    .text("삭제")
                    .on("click", function () {
                        deleteProject(project.number, project.title);
                    });
                $footer.append($deleteBtn);
            }

            $card.append($header).append($body).append($footer);
            $col.append($card);
            $container.append($col);
        });
    }

    function loadMembersForModal() {
        if (membersLoaded) {
            return;
        }
        const $list = $("#projectMemberList");
        $list.empty().append($("<span>").addClass("text-muted small").text("직원 목록을 불러오는 중..."));

        axios.get(GamzaApp.apiUrl("/api/members"))
            .then(function (res) {
                const members = (res.data && Array.isArray(res.data.data)) ? res.data.data : [];
                renderMemberCheckboxes(members);
                membersLoaded = true;
            })
            .catch(function (err) {
                const msg = GamzaApp.handleError(err, "직원 목록을 불러오지 못했습니다.", true);
                $list.empty().append($("<span>").addClass("text-danger small").text(msg || "직원 목록을 불러오지 못했습니다."));
            });
    }

    function renderMemberCheckboxes(members) {
        const $list = $("#projectMemberList");
        $list.empty();

        if (!members.length) {
            $list.append($("<span>").addClass("text-muted small").text("선택 가능한 직원이 없습니다."));
            return;
        }

        const $row = $("<div>").addClass("row");
        members.forEach(function (member, idx) {
            const memberId = member.userId || member.id || "";
            const memberName = member.userName || member.name || memberId;
            const isMe = memberId === GamzaApp.userId;
            const checkId = "projMember_" + idx;

            const $col = $("<div>").addClass("col-md-6 mb-2");
            const $wrap = $("<div>").addClass("custom-control custom-checkbox");
            const $input = $("<input>")
                .attr({
                    type: "checkbox",
                    id: checkId,
                    name: "projectMembers",
                    value: memberId
                })
                .addClass("custom-control-input")
                .prop("checked", isMe);

            const labelText = memberName
                + (member.department ? " (" + member.department + (member.position ? " / " + member.position : "") + ")" : "");
            const $label = $("<label>")
                .attr("for", checkId)
                .addClass("custom-control-label")
                .text(labelText);

            $wrap.append($input).append($label);
            $col.append($wrap);
            $row.append($col);
        });

        $list.append($row);
    }

    function handleCreateSubmit(e) {
        e.preventDefault();
        const title = ($("#projectTitleInput").val() || "").trim();
        if (!title) {
            alert("프로젝트명을 입력하세요.");
            return;
        }

        const members = [];
        $('input[name="projectMembers"]:checked').each(function () {
            const val = $(this).val();
            if (val && members.indexOf(val) === -1) {
                members.push(val);
            }
        });
        if (GamzaApp.userId && members.indexOf(GamzaApp.userId) === -1) {
            members.push(GamzaApp.userId);
        }

        const $btn = $("#createProjectSubmitBtn");
        $btn.prop("disabled", true);

        axios.post(GamzaApp.apiUrl("/api/projects"), {
            title: title,
            members: members
        })
            .then(function () {
                $("#projectTitleInput").val("");
                $("#createProjectModal").modal("hide");
                loadProjects();
            })
            .catch(function (err) {
                GamzaApp.handleError(err, "프로젝트 생성에 실패했습니다.");
            })
            .finally(function () {
                $btn.prop("disabled", false);
            });
    }

    function deleteProject(number, title) {
        const label = title ? "'" + title + "' 프로젝트를" : "해당 프로젝트를";
        if (!confirm(label + " 삭제하시겠습니까? 관련 업무 내역도 함께 삭제됩니다.")) {
            return;
        }

        axios.delete(GamzaApp.apiUrl("/api/projects/" + encodeURIComponent(number)))
            .then(function () {
                loadProjects();
            })
            .catch(function (err) {
                GamzaApp.handleError(err, "프로젝트 삭제에 실패했습니다.");
            });
    }

    document.addEventListener("DOMContentLoaded", function () {
        const root = document.getElementById("teamScheduleRoot");
        canManage = !!(root && root.dataset.canManage === "true");

        $("#createProjectModal").on("show.bs.modal", loadMembersForModal);
        $("#createProjectModal").on("shown.bs.modal", function () {
            $("#projectTitleInput").trigger("focus");
        });
        $("#createProjectForm").on("submit", handleCreateSubmit);

        loadProjects();
    });
})(window, window.jQuery);
