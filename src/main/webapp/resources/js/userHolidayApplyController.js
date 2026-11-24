(function (window, $) {
    "use strict";

    function formatToday() {
        const now = new Date();
        const yyyy = now.getFullYear();
        const mm = String(now.getMonth() + 1).padStart(2, "0");
        const dd = String(now.getDate()).padStart(2, "0");
        return yyyy + "-" + mm + "-" + dd;
    }

    function submitHoliday(e) {
        e.preventDefault();

        const holidaytype = $("#holidayType").val();
        const startday = $("#holidayStartDay").val();
        const endday = $("#holidayEndDay").val();
        const content = $("#holidayContent").val().trim();

        if (!holidaytype || !startday || !endday) {
            alert("휴가 종류, 시작일, 종료일을 모두 입력해 주세요.");
            return;
        }
        if (endday < startday) {
            alert("종료일은 시작일보다 이전일 수 없습니다.");
            return;
        }
        if (!content) {
            alert("휴가 사유를 입력해 주세요.");
            return;
        }

        axios.post(GamzaApp.apiUrl("/api/holidays"), {
            holidaytype: holidaytype,
            startday: startday,
            endday: endday,
            content: content
        })
            .then(function () {
                alert("휴가 신청이 완료되었습니다.");
                window.location.href = GamzaApp.apiUrl("/userHolidayCheck");
            })
            .catch(function (err) {
                GamzaApp.handleError(err, "휴가 신청 중 오류가 발생했습니다.");
            });
    }

    document.addEventListener("DOMContentLoaded", function () {
        const today = formatToday();
        const $start = $("#holidayStartDay");
        const $end = $("#holidayEndDay");

        $start.attr("min", today).val(today);
        $end.attr("min", today).val(today);

        $start.on("change", function () {
            const val = $(this).val();
            if (val) {
                $end.attr("min", val);
                if ($end.val() && $end.val() < val) {
                    $end.val(val);
                }
            }
        });

        $("#holidayApplyForm").on("submit", submitHoliday);
    });
})(window, window.jQuery);
