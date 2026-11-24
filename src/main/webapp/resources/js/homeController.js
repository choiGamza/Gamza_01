(function (window, $) {
    "use strict";

    function renderNoticeRows($tbody, list, isImportant, emptyMsg) {
        $tbody.empty();

        if (!Array.isArray(list) || list.length === 0) {
            $tbody.append(
                $("<tr>").append(
                    $("<td>").addClass("text-muted text-center").text(emptyMsg)
                )
            );
            return;
        }

        list.forEach(function (item) {
            const $td = $("<td>");
            if (isImportant) {
                $td.append($("<span>").addClass("badge badge-pill badge-primary mr-2").text("공지"));
            } else {
                $td.append($("<span>").addClass("mr-2 text-secondary").text("•"));
            }

            const $link = $("<a>")
                .attr("href", GamzaApp.apiUrl("/noticeView?bid=" + encodeURIComponent(item.bid != null ? item.bid : "")))
                .text(item.title != null ? item.title : "");
            $td.append($link);

            if (item.rdate) {
                $td.append($("<span>").addClass("task-date").text(item.rdate));
            }

            $tbody.append($("<tr>").append($td));
        });
    }

    function renderTasks(list) {
        const $ul = $("#homeTaskList");
        $ul.empty();

        if (!Array.isArray(list) || list.length === 0) {
            $ul.append($("<li>").addClass("list-group-item text-muted text-center").text("등록된 업무일지가 없습니다."));
            return;
        }

        list.slice(0, 5).forEach(function (item) {
            const $li = $("<li>").addClass("list-group-item d-flex justify-content-between align-items-center");
            $li.append($("<span>").text(item.task != null ? item.task : ""));
            $li.append($("<span>").addClass("text-muted small").text(item.rdate != null ? item.rdate : ""));
            $ul.append($li);
        });
    }

    function loadRecentCommunity() {
        axios.get(GamzaApp.apiUrl("/notice/recent"))
            .then(function (res) {
                const notices = res.data && Array.isArray(res.data.notices) ? res.data.notices : [];
                const boards = res.data && Array.isArray(res.data.boards) ? res.data.boards : [];
                renderNoticeRows($("#homeNoticeList"), notices, true, "등록된 공지사항이 없습니다.");
                renderNoticeRows($("#homeBoardList"), boards, false, "등록된 게시글이 없습니다.");
            })
            .catch(function (err) {
                const msg = GamzaApp.handleError(err, "데이터를 불러오지 못했습니다.", true);
                if (msg) {
                    renderNoticeRows($("#homeNoticeList"), [], true, msg);
                    renderNoticeRows($("#homeBoardList"), [], false, msg);
                }
            });
    }

    function loadRecentTasks() {
        axios.get(GamzaApp.apiUrl("/api/tasks/me"))
            .then(function (res) {
                const list = res.data && Array.isArray(res.data.data) ? res.data.data : [];
                renderTasks(list);
            })
            .catch(function (err) {
                const msg = GamzaApp.handleError(err, "업무일지를 불러오지 못했습니다.", true);
                if (msg) {
                    $("#homeTaskList").empty().append(
                        $("<li>").addClass("list-group-item text-muted text-center").text(msg)
                    );
                }
            });
    }

    document.addEventListener("DOMContentLoaded", function () {
        loadRecentCommunity();
        loadRecentTasks();
    });
})(window, window.jQuery);
