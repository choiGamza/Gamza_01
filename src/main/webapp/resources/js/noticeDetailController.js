(function (window, $) {
    "use strict";

    let currentBid = null;
    let currentNotice = null;
    let currentReplies = [];

    function resolveBid() {
        const root = document.getElementById("noticeDetailRoot");
        const attrBid = root && root.dataset ? root.dataset.bid : "";
        const raw = attrBid || GamzaApp.getQueryParam("bid") || "";
        const parsed = parseInt(raw, 10);
        return isNaN(parsed) ? null : parsed;
    }

    function canModify(ownerId) {
        if (GamzaApp.isAdmin) {
            return true;
        }
        return Boolean(ownerId && (ownerId === GamzaApp.userId || ownerId === GamzaApp.userName));
    }

    function renderNotice(notice) {
        currentNotice = notice;
        const isImportant = String(notice.important).toLowerCase() === "true";

        $("#detailBadge").toggleClass("d-none", !isImportant);
        $("#detailTitle").text(notice.title != null ? notice.title : "");
        $("#detailAuthor").text(notice.name != null ? notice.name : "-");
        $("#detailDate").text(notice.rdate != null ? notice.rdate : "-");
        $("#detailHit").text(notice.hit != null ? notice.hit : 0);
        $("#detailContent").text(notice.content != null ? notice.content : "");

        $("#noticeActionButtons").toggleClass("d-none", !canModify(notice.name));
    }

    function renderReplies(replies) {
        currentReplies = Array.isArray(replies) ? replies : [];
        const $container = $("#replyList");
        $container.empty();

        if (currentReplies.length === 0) {
            $container.append($("<p>").addClass("text-muted mb-0").text("등록된 댓글이 없습니다."));
            return;
        }

        const $ul = $("<ul>").addClass("list-group list-group-flush");
        currentReplies.forEach(function (reply, idx) {
            const $li = $("<li>").addClass("list-group-item d-flex justify-content-between align-items-start");

            const $left = $("<div>");
            $left.append($("<strong>").addClass("d-block small text-secondary mb-1").text(reply.replyid || ""));
            $left.append($("<div>").text(reply.replycontent || ""));
            $li.append($left);

            if (canModify(reply.replyid)) {
                const $delBtn = $("<button>")
                    .attr("type", "button")
                    .addClass("btn btn-outline-danger btn-sm ml-3")
                    .text("삭제")
                    .on("click", function () {
                        deleteReply(reply, idx);
                    });
                $li.append($delBtn);
            }

            $ul.append($li);
        });
        $container.append($ul);
    }

    function loadNoticeDetail() {
        currentBid = resolveBid();
        if (!currentBid) {
            $("#detailTitle").text("잘못된 요청입니다.");
            $("#detailContent").text("게시글 번호가 올바르지 않습니다.");
            $("#replyList").empty();
            return;
        }

        axios.get(GamzaApp.apiUrl("/notice/" + currentBid))
            .then(function (res) {
                const body = res.data || {};
                if (!body.notice) {
                    $("#detailTitle").text("게시글을 찾을 수 없습니다.");
                    $("#replyList").empty();
                    return;
                }
                renderNotice(body.notice);
                renderReplies(body.replies);
            })
            .catch(function (err) {
                const msg = GamzaApp.handleError(err, "게시글을 불러오지 못했습니다.", true);
                if (msg) {
                    $("#detailTitle").text("조회 실패");
                    $("#detailContent").text(msg);
                    $("#replyList").empty();
                }
            });
    }

    function openEditModal() {
        if (!currentNotice) {
            return;
        }
        $("#editNoticeTitle").val(currentNotice.title || "");
        $("#editNoticeContent").val(currentNotice.content || "");
        $("#noticeEditModal").modal("show");
    }

    function updateNotice(e) {
        e.preventDefault();
        if (!currentBid) {
            return;
        }
        const title = $("#editNoticeTitle").val().trim();
        const content = $("#editNoticeContent").val().trim();

        if (!title || !content) {
            alert("제목과 내용을 모두 입력해 주세요.");
            return;
        }

        axios.put(GamzaApp.apiUrl("/notice/" + currentBid), {
            title: title,
            content: content
        })
            .then(function () {
                currentNotice.title = title;
                currentNotice.content = content;
                renderNotice(currentNotice);
                $("#noticeEditModal").modal("hide");
                alert("게시글이 수정되었습니다.");
            })
            .catch(function (err) {
                GamzaApp.handleError(err, "게시글 수정 중 오류가 발생했습니다.");
            });
    }

    function deleteNotice() {
        if (!currentBid) {
            return;
        }
        if (!window.confirm("정말 이 게시글을 삭제하시겠습니까?")) {
            return;
        }

        axios.delete(GamzaApp.apiUrl("/notice/" + currentBid))
            .then(function () {
                alert("게시글이 삭제되었습니다.");
                window.location.href = GamzaApp.apiUrl("/notice");
            })
            .catch(function (err) {
                GamzaApp.handleError(err, "게시글 삭제 중 오류가 발생했습니다.");
            });
    }

    function addReply(e) {
        e.preventDefault();
        if (!currentBid) {
            return;
        }
        const replycontent = $("#replyContent").val().trim();
        if (!replycontent) {
            alert("댓글 내용을 입력해 주세요.");
            return;
        }

        axios.post(GamzaApp.apiUrl("/notice/" + currentBid + "/replies"), {
            replycontent: replycontent
        })
            .then(function (res) {
                const created = res.data && res.data.data
                    ? res.data.data
                    : { bid: currentBid, replyid: GamzaApp.userId, replycontent: replycontent };
                currentReplies.push(created);
                renderReplies(currentReplies);
                $("#replyContent").val("");
            })
            .catch(function (err) {
                GamzaApp.handleError(err, "댓글 등록 중 오류가 발생했습니다.");
            });
    }

    function deleteReply(reply, index) {
        if (!currentBid) {
            return;
        }
        if (!window.confirm("댓글을 삭제하시겠습니까?")) {
            return;
        }

        axios.delete(GamzaApp.apiUrl("/notice/" + currentBid + "/replies"), {
            data: {
                replyid: reply.replyid,
                replycontent: reply.replycontent
            }
        })
            .then(function () {
                currentReplies.splice(index, 1);
                renderReplies(currentReplies);
            })
            .catch(function (err) {
                GamzaApp.handleError(err, "댓글 삭제 중 오류가 발생했습니다.");
            });
    }

    document.addEventListener("DOMContentLoaded", function () {
        loadNoticeDetail();

        $("#btnOpenEditModal").on("click", openEditModal);
        $("#btnDeleteNotice").on("click", deleteNotice);
        $("#noticeEditForm").on("submit", updateNotice);
        $("#replyForm").on("submit", addReply);
    });
})(window, window.jQuery);
