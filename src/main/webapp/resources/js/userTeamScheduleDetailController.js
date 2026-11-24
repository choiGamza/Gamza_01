(function (window, $) {
    "use strict";

    let projectNumber = null;

    function resolveProjectNumber() {
        const root = document.getElementById("projectDetailRoot");
        const fromAttr = root && root.dataset.projectNumber ? root.dataset.projectNumber.trim() : "";
        const raw = fromAttr || GamzaApp.getQueryParam("number") || "";
        const parsed = parseInt(raw, 10);
        return isNaN(parsed) || parsed <= 0 ? null : parsed;
    }

    function updateProgressBar(percent) {
        const clamped = Math.max(0, Math.min(100, parseInt(percent, 10) || 0));
        const $bar = $("#projectProgressBar");
        $bar.css("width", clamped + "%").attr("aria-valuenow", clamped);
        $bar.removeClass("bg-info bg-success bg-warning");
        if (clamped >= 100) {
            $bar.addClass("bg-success");
        } else if (clamped >= 50) {
            $bar.addClass("bg-info");
        } else {
            $bar.addClass("bg-warning");
        }
        $("#projectProgressText").text(clamped + "%");
    }

    function loadProjectTitle() {
        axios.get(GamzaApp.apiUrl("/api/projects/me"))
            .then(function (res) {
                const projects = (res.data && Array.isArray(res.data.data)) ? res.data.data : [];
                const matched = projects.find(function (p) {
                    return Number(p.number) === Number(projectNumber);
                });
                const $title = $("#projectDetailTitle").empty();
                $title.append($("<i>").addClass("fas fa-project-diagram text-info mr-1"));
                $title.append(document.createTextNode(matched && matched.title ? matched.title : ("프로젝트 #" + projectNumber)));
            })
            .catch(function () {
                const $title = $("#projectDetailTitle").empty();
                $title.append($("<i>").addClass("fas fa-project-diagram text-info mr-1"));
                $title.append(document.createTextNode("프로젝트 #" + projectNumber));
            });
    }

    function loadProjectDetail() {
        const $board = $("#projectTaskBoard");
        renderBoardMessage($board, "프로젝트 업무를 불러오는 중...", "text-muted");

        axios.get(GamzaApp.apiUrl("/api/projects/" + encodeURIComponent(projectNumber)))
            .then(function (res) {
                const data = res.data || {};
                const tasks = Array.isArray(data.tasks) ? data.tasks : [];
                const details = Array.isArray(data.details) ? data.details : [];
                const files = Array.isArray(data.files) ? data.files : [];

                const completed = details.filter(function (d) {
                    return d.progress === "complete";
                }).length;
                const progress = details.length > 0 ? Math.round((completed * 100) / details.length) : 0;
                updateProgressBar(progress);

                renderTaskBoard(tasks, details);
                renderFiles(files);
            })
            .catch(function (err) {
                const msg = GamzaApp.handleError(err, "프로젝트 상세 정보를 불러오지 못했습니다.", true);
                renderBoardMessage($board, msg || "프로젝트 상세 정보를 불러오지 못했습니다.", "text-danger");
                renderFiles([]);
            });
    }

    function renderBoardMessage($board, text, textClass) {
        $board.empty().append(
            $("<div>").addClass("col-12 mb-3").append(
                $("<div>").addClass("card shadow-sm").append(
                    $("<div>").addClass("card-body text-center py-5 " + (textClass || "text-muted")).text(text)
                )
            )
        );
    }

    function renderTaskBoard(tasks, details) {
        const $board = $("#projectTaskBoard");
        $board.empty();

        const categoryNames = [];
        tasks.forEach(function (t) {
            if (t && categoryNames.indexOf(t) === -1) {
                categoryNames.push(t);
            }
        });
        details.forEach(function (d) {
            if (d && d.task && categoryNames.indexOf(d.task) === -1) {
                categoryNames.push(d.task);
            }
        });

        if (!categoryNames.length) {
            renderBoardMessage($board, "등록된 업무 분류가 없습니다. 상단의 '업무 분류 추가' 버튼을 눌러 시작하세요.", "text-muted");
            return;
        }

        categoryNames.forEach(function (category) {
            const items = details.filter(function (d) {
                return d.task === category;
            });

            const $col = $("<div>").addClass("col-lg-6 mb-4");
            const $card = $("<div>").addClass("card shadow-sm h-100");

            const $header = $("<div>").addClass("card-header d-flex justify-content-between align-items-center");
            $header.append($("<strong>").text(category));
            const $addSubBtn = $("<button>")
                .attr("type", "button")
                .addClass("btn btn-outline-info btn-sm")
                .text("+ 세부 업무")
                .on("click", function () {
                    openAddDetailModal(category);
                });
            $header.append($addSubBtn);

            const $list = $("<ul>").addClass("list-group list-group-flush");
            if (!items.length) {
                $list.append(
                    $("<li>").addClass("list-group-item text-muted small").text("등록된 세부 업무가 없습니다.")
                );
            } else {
                items.forEach(function (detail) {
                    const isDone = detail.progress === "complete";
                    const $li = $("<li>").addClass("list-group-item d-flex justify-content-between align-items-center");

                    const $left = $("<div>").addClass("pr-2");
                    const $badge = $("<span>")
                        .addClass("badge mr-2 " + (isDone ? "badge-success" : "badge-secondary"))
                        .text(isDone ? "완료" : "진행중");
                    const $text = $("<span>").text(detail.taskdetail || "");
                    if (isDone) {
                        $text.addClass("text-muted").css("text-decoration", "line-through");
                    }
                    $left.append($badge).append($text);

                    const $toggleBtn = $("<button>")
                        .attr("type", "button")
                        .addClass("btn btn-sm " + (isDone ? "btn-outline-secondary" : "btn-outline-success"))
                        .text(isDone ? "진행중으로" : "완료 처리")
                        .on("click", function () {
                            toggleDetailProgress(detail, isDone ? "process" : "complete", $(this));
                        });

                    $li.append($left).append($toggleBtn);
                    $list.append($li);
                });
            }

            $card.append($header).append($list);
            $col.append($card);
            $board.append($col);
        });
    }

    function renderFiles(files) {
        const $list = $("#projectFilesList");
        $list.empty();

        if (!files.length) {
            $list.append($("<li>").addClass("list-group-item text-muted small").text("등록된 첨부파일이 없습니다."));
            return;
        }

        files.forEach(function (fileName) {
            const $li = $("<li>").addClass("list-group-item d-flex align-items-center");
            $li.append($("<i>").addClass("far fa-file-alt text-info mr-2"));
            $li.append($("<span>").text(fileName));
            $list.append($li);
        });
    }

    function openAddDetailModal(category) {
        $("#detailCategoryInput").val(category);
        $("#detailCategoryLabel").text(category);
        $("#taskDetailInput").val("");
        $("#addTaskDetailModal").modal("show");
    }

    function handleAddCategory(e) {
        e.preventDefault();
        const task = ($("#taskCategoryInput").val() || "").trim();
        if (!task) {
            alert("업무 분류명을 입력하세요.");
            return;
        }

        const $btn = $("#addTaskCategorySubmitBtn");
        $btn.prop("disabled", true);

        axios.post(GamzaApp.apiUrl("/api/projects/" + encodeURIComponent(projectNumber) + "/tasks"), {
            task: task
        })
            .then(function () {
                $("#taskCategoryInput").val("");
                $("#addTaskCategoryModal").modal("hide");
                loadProjectDetail();
            })
            .catch(function (err) {
                GamzaApp.handleError(err, "업무 분류 추가에 실패했습니다.");
            })
            .finally(function () {
                $btn.prop("disabled", false);
            });
    }

    function handleAddDetail(e) {
        e.preventDefault();
        const task = ($("#detailCategoryInput").val() || "").trim();
        const taskdetail = ($("#taskDetailInput").val() || "").trim();
        if (!task || !taskdetail) {
            alert("세부 업무 내용을 입력하세요.");
            return;
        }

        const $btn = $("#addTaskDetailSubmitBtn");
        $btn.prop("disabled", true);

        axios.post(GamzaApp.apiUrl("/api/projects/" + encodeURIComponent(projectNumber) + "/details"), {
            task: task,
            taskdetail: taskdetail
        })
            .then(function () {
                $("#taskDetailInput").val("");
                $("#addTaskDetailModal").modal("hide");
                loadProjectDetail();
            })
            .catch(function (err) {
                GamzaApp.handleError(err, "세부 업무 추가에 실패했습니다.");
            })
            .finally(function () {
                $btn.prop("disabled", false);
            });
    }

    function toggleDetailProgress(detail, nextProgress, $btn) {
        $btn.prop("disabled", true);

        axios.put(GamzaApp.apiUrl("/api/projects/" + encodeURIComponent(projectNumber) + "/details/progress"), {
            task: detail.task,
            taskdetail: detail.taskdetail,
            progress: nextProgress
        })
            .then(function (res) {
                if (res.data && typeof res.data.progress === "number") {
                    updateProgressBar(res.data.progress);
                }
                loadProjectDetail();
            })
            .catch(function (err) {
                GamzaApp.handleError(err, "진행 상태 변경에 실패했습니다.");
                $btn.prop("disabled", false);
            });
    }

    document.addEventListener("DOMContentLoaded", function () {
        projectNumber = resolveProjectNumber();
        if (!projectNumber) {
            renderBoardMessage($("#projectTaskBoard"), "잘못된 프로젝트 번호입니다.", "text-danger");
            renderFiles([]);
            return;
        }

        $("#addTaskCategoryForm").on("submit", handleAddCategory);
        $("#addTaskDetailForm").on("submit", handleAddDetail);
        $("#addTaskCategoryModal").on("shown.bs.modal", function () {
            $("#taskCategoryInput").trigger("focus");
        });
        $("#addTaskDetailModal").on("shown.bs.modal", function () {
            $("#taskDetailInput").trigger("focus");
        });

        loadProjectTitle();
        loadProjectDetail();
    });
})(window, window.jQuery);
