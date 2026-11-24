(function (window, $) {
    "use strict";

    let currentItem = null;

    function renderStatusBadge(result) {
        const $badge = $("#holidayStatusBadge").removeClass("d-none badge-primary badge-danger badge-success badge-secondary");
        if (result === "승인") {
            $badge.addClass("badge-primary").text("승인");
        } else if (result === "반려" || result === "거절") {
            $badge.addClass("badge-danger").text("반려");
        } else {
            $badge.addClass("badge-success").text("대기");
        }
    }

    function renderDetail(item) {
        currentItem = item;
        $("#holidayDetailTitle").text((item.name || item.id || "") + "님의 휴가 신청서");
        $("#holidayTypeBadge").removeClass("d-none").text(item.holidaytype || "");
        renderStatusBadge(item.result);

        $("#holidayApplicant").text((item.name || "-") + " (" + (item.id || "-") + ")");
        $("#holidayDeptPos").text((item.department || "-") + " / " + (item.position || "-"));
        $("#holidayPeriod").text((item.startday || "") + " ~ " + (item.endday || ""));
        $("#holidayReason").text(item.content || "(입력된 사유 없음)");
    }

    function loadHolidayDetail() {
        const id = (GamzaApp.getQueryParam("id") || "").trim();
        const holidaytype = (GamzaApp.getQueryParam("holidaytype") || "").trim();
        const startday = (GamzaApp.getQueryParam("startday") || "").trim();

        if (!id || !holidaytype) {
            alert("조회할 휴가 정보가 올바르지 않습니다.");
            window.location.href = GamzaApp.apiUrl("/adminHoliday");
            return;
        }

        axios.get(GamzaApp.apiUrl("/api/admin/holidays"), { params: { pendingOnly: false } })
            .then(function (res) {
                const list = res.data && Array.isArray(res.data.data) ? res.data.data : [];
                const matched = list.find(function (item) {
                    const sameUserAndType = item.id === id && item.holidaytype === holidaytype;
                    if (!sameUserAndType) {
                        return false;
                    }
                    return !startday || item.startday === startday;
                });

                if (!matched) {
                    alert("해당 휴가 신청 내역을 찾을 수 없습니다.");
                    window.location.href = GamzaApp.apiUrl("/adminHoliday");
                    return;
                }
                renderDetail(matched);
            })
            .catch(function (err) {
                GamzaApp.handleError(err, "휴가 상세정보를 불러오지 못했습니다.");
            });
    }

    function processHoliday(status) {
        if (!currentItem) {
            return;
        }
        if (!window.confirm("이 휴가 신청을 '" + status + "' 처리하시겠습니까?")) {
            return;
        }

        axios.put(GamzaApp.apiUrl("/api/admin/holidays/status"), {
            id: currentItem.id,
            holidaytype: currentItem.holidaytype,
            startday: currentItem.startday,
            result: status
        })
            .then(function () {
                alert("휴가 신청이 '" + status + "' 처리되었습니다.");
                window.location.href = GamzaApp.apiUrl("/adminHoliday");
            })
            .catch(function (err) {
                GamzaApp.handleError(err, "휴가 상태 변경 중 오류가 발생했습니다.");
            });
    }

    document.addEventListener("DOMContentLoaded", function () {
        loadHolidayDetail();
        $("#btnApproveHoliday").on("click", function () {
            processHoliday("승인");
        });
        $("#btnRejectHoliday").on("click", function () {
            processHoliday("반려");
        });
    });
})(window, window.jQuery);
