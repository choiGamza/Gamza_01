(function (window, $) {
    "use strict";

    function createStatusBadge(result) {
        if (result === "승인") {
            return $("<span>").addClass("badge badge-pill badge-primary").text("승인");
        }
        if (result === "반려" || result === "거절") {
            return $("<span>").addClass("badge badge-pill badge-danger").text("반려");
        }
        return $("<span>").addClass("badge badge-pill badge-success").text("대기");
    }

    function renderList(list) {
        const $tbody = $("#adminHolidayListBody");
        $tbody.empty();

        if (!Array.isArray(list) || list.length === 0) {
            $tbody.append(
                $("<tr>").append(
                    $("<td>").attr("colspan", 7).addClass("text-muted").text("조회된 휴가 신청 내역이 없습니다.")
                )
            );
            return;
        }

        list.forEach(function (item) {
            const $tr = $("<tr>");
            $tr.append($("<td>").text(item.name || item.id || "-"));
            $tr.append($("<td>").text(item.department || "-"));
            $tr.append($("<td>").text(item.position || "-"));
            $tr.append($("<td>").text(item.holidaytype || "-"));
            $tr.append($("<td>").text((item.startday || "") + " ~ " + (item.endday || "")));
            $tr.append($("<td>").append(createStatusBadge(item.result)));

            const detailUrl = GamzaApp.apiUrl(
                "/adminHolidayDetail?id=" + encodeURIComponent(item.id || "")
                + "&holidaytype=" + encodeURIComponent(item.holidaytype || "")
                + "&startday=" + encodeURIComponent(item.startday || "")
            );
            const $detailLink = $("<a>")
                .addClass("badge badge-pill badge-primary p-2")
                .attr("href", detailUrl)
                .text("상세보기");
            $tr.append($("<td>").append($detailLink));

            $tbody.append($tr);
        });
    }

    function loadHolidays() {
        const pendingOnly = $("#chkPendingOnly").is(":checked");
        axios.get(GamzaApp.apiUrl("/api/admin/holidays"), { params: { pendingOnly: pendingOnly } })
            .then(function (res) {
                const list = res.data && Array.isArray(res.data.data) ? res.data.data : [];
                renderList(list);
            })
            .catch(function (err) {
                const msg = GamzaApp.handleError(err, "휴가 신청 목록을 불러오지 못했습니다.", true);
                if (msg) {
                    $("#adminHolidayListBody").empty().append(
                        $("<tr>").append($("<td>").attr("colspan", 7).addClass("text-danger").text(msg))
                    );
                }
            });
    }

    document.addEventListener("DOMContentLoaded", function () {
        loadHolidays();
        $("#chkPendingOnly").on("change", loadHolidays);
    });
})(window, window.jQuery);
