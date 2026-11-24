(function (window, $) {
    "use strict";

    const state = {
        searchType: "title",
        keyword: "",
        page: 1,
        size: 10,
        totalPages: 1
    };

    function renderNoticeList(list) {
        const $tbody = $("#noticeList");
        $tbody.empty();

        if (!Array.isArray(list) || list.length === 0) {
            $tbody.append(
                $("<tr>").append(
                    $("<td>").attr("colspan", 5).addClass("text-muted").text("등록된 게시글이 없습니다.")
                )
            );
            return;
        }

        list.forEach(function (item) {
            const isNotice = String(item.important).toLowerCase() === "true";
            const $tr = $("<tr>");

            const $numTd = $("<td>");
            if (isNotice) {
                $numTd.append($("<span>").addClass("badge badge-pill badge-primary").text("공지"));
            } else {
                $numTd.text(item.bid != null ? item.bid : "");
            }
            $tr.append($numTd);

            const $link = $("<a>")
                .attr("href", GamzaApp.apiUrl("/noticeView?bid=" + encodeURIComponent(item.bid != null ? item.bid : "")))
                .text(item.title != null ? item.title : "");
            $tr.append($("<td>").addClass("text-left").append($link));

            $tr.append($("<td>").text(item.name != null ? item.name : ""));
            $tr.append($("<td>").text(item.rdate != null ? item.rdate : ""));
            $tr.append($("<td>").text(item.hit != null ? item.hit : 0));

            $tbody.append($tr);
        });
    }

    function renderPagination(currentPage, totalPages) {
        const $ul = $("#noticePagination");
        $ul.empty();

        const safeTotal = Math.max(Number(totalPages) || 1, 1);
        const safeCurrent = Math.min(Math.max(Number(currentPage) || 1, 1), safeTotal);

        function createPageItem(label, targetPage, disabled, active) {
            const $li = $("<li>").addClass("page-item");
            if (disabled) {
                $li.addClass("disabled");
            }
            if (active) {
                $li.addClass("active");
            }
            const $a = $("<a>")
                .addClass("page-link")
                .attr("href", "#")
                .text(label)
                .on("click", function (e) {
                    e.preventDefault();
                    if (!disabled && !active) {
                        loadNotices(targetPage);
                    }
                });
            $li.append($a);
            return $li;
        }

        $ul.append(createPageItem("이전", safeCurrent - 1, safeCurrent <= 1, false));
        for (let p = 1; p <= safeTotal; p++) {
            $ul.append(createPageItem(String(p), p, false, p === safeCurrent));
        }
        $ul.append(createPageItem("다음", safeCurrent + 1, safeCurrent >= safeTotal, false));
    }

    function loadNotices(page) {
        state.page = page || 1;
        const payload = {
            searchType: state.searchType,
            keyword: state.keyword,
            page: state.page,
            size: state.size
        };

        axios.post(GamzaApp.apiUrl("/notice/noticeLoad"), payload)
            .then(function (res) {
                const body = res.data || {};
                const list = Array.isArray(body.data) ? body.data : [];
                state.totalPages = body.totalPages || 1;
                state.page = body.page || state.page;

                renderNoticeList(list);
                renderPagination(state.page, state.totalPages);
            })
            .catch(function (err) {
                const msg = GamzaApp.handleError(err, "공지사항을 불러오지 못했습니다.", true);
                if (msg) {
                    $("#noticeList").empty().append(
                        $("<tr>").append($("<td>").attr("colspan", 5).addClass("text-danger").text(msg))
                    );
                    $("#noticePagination").empty();
                }
            });
    }

    function createNotice(e) {
        e.preventDefault();
        const title = $("#noticeTitle").val().trim();
        const content = $("#noticeContent").val().trim();
        const $important = $("#noticeImportant");
        const important = ($important.length > 0 && $important.is(":checked")) ? "true" : "false";

        if (!title || !content) {
            alert("제목과 내용을 모두 입력해 주세요.");
            return;
        }

        axios.post(GamzaApp.apiUrl("/notice/create"), {
            title: title,
            content: content,
            important: important
        })
            .then(function () {
                $("#noticeCreateModal").modal("hide");
                $("#noticeCreateForm")[0].reset();
                alert("게시글이 등록되었습니다.");
                loadNotices(1);
            })
            .catch(function (err) {
                GamzaApp.handleError(err, "게시글 등록 중 오류가 발생했습니다.");
            });
    }

    document.addEventListener("DOMContentLoaded", function () {
        loadNotices(1);

        $("#noticeSearchForm").on("submit", function (e) {
            e.preventDefault();
            state.searchType = $("#searchType").val() || "title";
            state.keyword = $("#searchKeyword").val().trim();
            loadNotices(1);
        });

        $("#btnResetSearch").on("click", function () {
            $("#searchType").val("title");
            $("#searchKeyword").val("");
            state.searchType = "title";
            state.keyword = "";
            loadNotices(1);
        });

        $("#noticeCreateForm").on("submit", createNotice);
    });
})(window, window.jQuery);
