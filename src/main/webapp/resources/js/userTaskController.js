(function (window, $) {
    "use strict";

    function loadTasks() {
        const $tbody = $("#myTaskListBody");
        $tbody.empty().append(
            $("<tr>").append($("<td>").attr("colspan", 4).addClass("text-muted").text("불러오는 중..."))
        );

        axios.get(GamzaApp.apiUrl("/api/tasks/me"))
            .then(function (res) {
                const tasks = (res.data && Array.isArray(res.data.data)) ? res.data.data : [];
                renderTasks(tasks);
            })
            .catch(function (err) {
                const msg = GamzaApp.handleError(err, "업무 목록을 불러오지 못했습니다.", true);
                $tbody.empty().append(
                    $("<tr>").append($("<td>").attr("colspan", 4).addClass("text-danger").text(msg || "업무 목록을 불러오지 못했습니다."))
                );
            });
    }

    function renderTasks(tasks) {
        const $tbody = $("#myTaskListBody");
        $tbody.empty();

        if (!tasks.length) {
            $tbody.append(
                $("<tr>").append(
                    $("<td>").attr("colspan", 4).addClass("text-muted").text("등록된 업무가 없습니다.")
                )
            );
            return;
        }

        tasks.forEach(function (item, idx) {
            const $tr = $("<tr>");
            $tr.append($("<td>").text(String(idx + 1)));
            $tr.append($("<td>").addClass("task-date").text(item.rdate || "-"));
            $tr.append($("<td>").addClass("text-left").text(item.task || ""));

            const $actions = $("<td>");
            const $editBtn = $("<button>")
                .attr("type", "button")
                .addClass("btn btn-outline-info btn-sm mr-1")
                .text("수정")
                .on("click", function () {
                    openEditModal(item);
                });

            const $deleteBtn = $("<button>")
                .attr("type", "button")
                .addClass("btn btn-outline-danger btn-sm")
                .text("삭제")
                .on("click", function () {
                    deleteTask(item.bid);
                });

            $actions.append($editBtn).append($deleteBtn);
            $tr.append($actions);
            $tbody.append($tr);
        });
    }

    function openEditModal(item) {
        $("#editTaskBid").val(item.bid);
        $("#editTaskInput").val(item.task || "");
        $("#editTaskModal").modal("show");
    }

    function handleAddSubmit(e) {
        e.preventDefault();
        const task = ($("#newTaskInput").val() || "").trim();
        if (!task) {
            alert("업무 내용을 입력하세요.");
            return;
        }

        const $btn = $("#addTaskSubmitBtn");
        $btn.prop("disabled", true);

        axios.post(GamzaApp.apiUrl("/api/tasks"), { task: task })
            .then(function () {
                $("#newTaskInput").val("");
                $("#addTaskModal").modal("hide");
                loadTasks();
            })
            .catch(function (err) {
                GamzaApp.handleError(err, "업무 등록에 실패했습니다.");
            })
            .finally(function () {
                $btn.prop("disabled", false);
            });
    }

    function handleEditSubmit(e) {
        e.preventDefault();
        const bid = $("#editTaskBid").val();
        const task = ($("#editTaskInput").val() || "").trim();
        if (!bid || !task) {
            alert("업무 내용을 입력하세요.");
            return;
        }

        const $btn = $("#editTaskSubmitBtn");
        $btn.prop("disabled", true);

        axios.put(GamzaApp.apiUrl("/api/tasks/" + encodeURIComponent(bid)), { task: task })
            .then(function () {
                $("#editTaskModal").modal("hide");
                loadTasks();
            })
            .catch(function (err) {
                GamzaApp.handleError(err, "업무 수정에 실패했습니다.");
            })
            .finally(function () {
                $btn.prop("disabled", false);
            });
    }

    function deleteTask(bid) {
        if (!confirm("선택한 업무를 삭제하시겠습니까?")) {
            return;
        }

        axios.delete(GamzaApp.apiUrl("/api/tasks/" + encodeURIComponent(bid)))
            .then(function () {
                loadTasks();
            })
            .catch(function (err) {
                GamzaApp.handleError(err, "업무 삭제에 실패했습니다.");
            });
    }

    document.addEventListener("DOMContentLoaded", function () {
        $("#addTaskForm").on("submit", handleAddSubmit);
        $("#editTaskForm").on("submit", handleEditSubmit);
        $("#addTaskModal").on("shown.bs.modal", function () {
            $("#newTaskInput").trigger("focus");
        });
        $("#editTaskModal").on("shown.bs.modal", function () {
            $("#editTaskInput").trigger("focus");
        });
        loadTasks();
    });
})(window, window.jQuery);
