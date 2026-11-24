(function (window, $) {
    "use strict";

    function createStatusBadge(result) {
        if (result === "승인") {
            return $("<span>").addClass("badge badge-pill badge-primary").text("승인 완료");
        }
        if (result === "반려" || result === "거절") {
            return $("<span>").addClass("badge badge-pill badge-danger").text("반려");
        }
        return $("<span>").addClass("badge badge-pill badge-success").text("승인 대기");
    }

    function openReasonModal(item) {
        $("#modalHolidayType").text(item.holidaytype || "-");
        $("#modalHolidayPeriod").text((item.startday || "") + " ~ " + (item.endday || ""));
        $("#modalHolidayContent").text(item.content || "(입력된 사유 없음)");
        $("#holidayReasonModal").modal("show");
    }

    function cancelHoliday(item) {
        if (!window.confirm("해당 휴가 신청을 취소하시겠습니까?")) {
            return;
        }

        axios.delete(GamzaApp.apiUrl("/api/holidays"), {
            data: {
                holidaytype: item.holidaytype,
                startday: item.startday
            }
        })
            .then(function () {
                alert("휴가 신청이 취소되었습니다.");
                loadMyHolidays();
            })
            .catch(function (err) {
                GamzaApp.handleError(err, "휴가 취소 중 오류가 발생했습니다.");
            });
    }

    function renderHolidays(list) {
        const $tbody = $("#myHolidayListBody");
        $tbody.empty();

        if (!Array.isArray(list) || list.length === 0) {
            $tbody.append(
                $("<tr>").append(
                    $("<td>").attr("colspan", 6).addClass("text-muted").text("신청한 휴가 내역이 없습니다.")
                )
            );
            return;
        }

        list.forEach(function (item) {
            const $tr = $("<tr>");
            $tr.append($("<td>").text(item.holidaytype || "-"));
            $tr.append($("<td>").text(item.startday || "-"));
            $tr.append($("<td>").text(item.endday || "-"));

            const $reasonBtn = $("<button>")
                .attr("type", "button")
                .addClass("btn btn-outline-secondary btn-sm")
                .text("사유 보기")
                .on("click", function () {
                    openReasonModal(item);
                });
            $tr.append($("<td>").append($reasonBtn));

            $tr.append($("<td>").append(createStatusBadge(item.result)));

            const $actionTd = $("<td>");
            if (item.result === "대기") {
                const $cancelBtn = $("<button>")
                    .attr("type", "button")
                    .addClass("btn btn-danger btn-sm")
                    .text("신청 취소")
                    .on("click", function () {
                        cancelHoliday(item);
                    });
                $actionTd.append($cancelBtn);
            } else {
                $actionTd.append($("<span>").addClass("text-muted small").text("-"));
            }
            $tr.append($actionTd);

            $tbody.append($tr);
        });
    }

    function loadMyHolidays() {
        axios.get(GamzaApp.apiUrl("/api/holidays/me"))
            .then(function (res) {
                const list = res.data && Array.isArray(res.data.data) ? res.data.data : [];
                renderHolidays(list);
            })
            .catch(function (err) {
                const msg = GamzaApp.handleError(err, "휴가 내역을 불러오지 못했습니다.", true);
                if (msg) {
                    $("#myHolidayListBody").empty().append(
                        $("<tr>").append($("<td>").attr("colspan", 6).addClass("text-danger").text(msg))
                    );
                }
            });
    }

    document.addEventListener("DOMContentLoaded", function () {
        loadMyHolidays();
    });
})(window, window.jQuery);
