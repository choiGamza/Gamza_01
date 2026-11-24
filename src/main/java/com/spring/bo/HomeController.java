package com.spring.bo;

import com.spring.global.security.SecuritySessionHelper;
import jakarta.servlet.http.HttpSession;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;

import java.text.DateFormat;
import java.util.Date;
import java.util.Locale;

/**
 * JSP 화면 뷰 라우팅 전용 컨트롤러 (데이터 조회·변경은 각 도메인 REST Controller 담당)
 */
@Slf4j
@Controller
public class HomeController {

    @GetMapping("/")
    public String loginPage(Locale locale, Model model) {
        log.debug("Login page requested, locale={}", locale);
        DateFormat dateFormat = DateFormat.getDateTimeInstance(DateFormat.LONG, DateFormat.LONG, locale);
        model.addAttribute("serverTime", dateFormat.format(new Date()));
        return "Main/login";
    }

    @GetMapping("/fail")
    public String loginFail() {
        return "Main/login";
    }

    @GetMapping("/home")
    public String home() {
        return "Main/home";
    }

    @GetMapping("/adminMain")
    public String adminMain() {
        return "redirect:/home";
    }

    @GetMapping("/logout")
    public String logout(HttpSession session) {
        SecuritySessionHelper.clear(session);
        if (session != null) {
            session.invalidate();
        }
        return "redirect:/";
    }

    /* ===================== 커뮤니티 (공지사항 / 게시판) ===================== */

    @GetMapping({"/notice", "/Notice"})
    public String noticeListPage() {
        return "Community/Notice";
    }

    @GetMapping("/noticeView")
    public String noticeViewPage(@RequestParam(value = "bid", required = false) Integer bid, Model model) {
        if (bid != null) {
            model.addAttribute("bid", bid);
        }
        return "Community/NoticeContentView";
    }

    /* ===================== 조직관리 (관리자 / 사용자) ===================== */

    @GetMapping("/adminOrganization")
    public String adminOrganizationPage() {
        return "Organization/Admin/adminOrganization";
    }

    @GetMapping("/adminRegister")
    public String adminRegisterPage() {
        return "Organization/Admin/adminRegister";
    }

    @GetMapping("/adminDetail")
    public String adminDetailPage(@RequestParam(value = "id", required = false) String userId, Model model) {
        if (userId != null) {
            model.addAttribute("targetUserId", userId);
        }
        return "Organization/Admin/adminDetailInfomation";
    }

    @GetMapping("/userOrganization")
    public String userOrganizationPage() {
        return "Organization/User/userOrganization";
    }

    @GetMapping("/userOrganizationDetail")
    public String userOrganizationDetailPage(@RequestParam(value = "department", required = false) String department,
                                             Model model) {
        if (department != null) {
            model.addAttribute("department", department);
        }
        return "Organization/User/userOrganizationDetail";
    }

    /* ===================== 휴가관리 (관리자 / 사용자) ===================== */

    @GetMapping("/adminHoliday")
    public String adminHolidayPage() {
        return "Holiday/Admin/adminHoliday";
    }

    @GetMapping("/adminHolidayDetail")
    public String adminHolidayDetailPage() {
        return "Holiday/Admin/adminHolidayDetail";
    }

    @GetMapping("/userHolidayApply")
    public String userHolidayApplyPage() {
        return "Holiday/User/userHolidayApply";
    }

    @GetMapping("/userHolidayCheck")
    public String userHolidayCheckPage() {
        return "Holiday/User/userHolidayCheck";
    }

    /* ===================== 업무관리 (개인 / 팀 일정) ===================== */

    @GetMapping("/userTask")
    public String userTaskPage() {
        return "Task/userTask";
    }

    @GetMapping("/userTeamSchedule")
    public String userTeamSchedulePage() {
        return "Task/userTeamSchedule";
    }

    @GetMapping("/userTeamScheduleDetail")
    public String userTeamScheduleDetailPage(@RequestParam(value = "number", required = false) Integer number,
                                             Model model) {
        if (number != null) {
            model.addAttribute("projectNumber", number);
        }
        return "Task/userTeamScheduleDetale";
    }

    /* ===================== 메신저 ===================== */

    @GetMapping("/chatting")
    public String chattingPage() {
        return "messinger";
    }
}
