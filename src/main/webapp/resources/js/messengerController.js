(function (window, $) {
    "use strict";

    const AVATAR_COLORS = [
        "#2196F3", "#32c787", "#00BCD4", "#ff5652",
        "#ffc107", "#ff85af", "#FF9800", "#39bbb0"
    ];

    let stompClient = null;
    let userName = "";
    let department = "공통";

    function getAvatarColor(sender) {
        const name = sender || "?";
        let hash = 0;
        for (let i = 0; i < name.length; i++) {
            hash = 31 * hash + name.charCodeAt(i);
        }
        const index = Math.abs(hash % AVATAR_COLORS.length);
        return AVATAR_COLORS[index];
    }

    function setConnectionStatus(label, badgeClass) {
        $("#chatConnectionStatus")
            .removeClass("badge-secondary badge-success badge-danger badge-warning")
            .addClass(badgeClass)
            .text(label);
    }

    function showErrorBanner(message) {
        $("#chatErrorBanner").text(message).removeClass("d-none");
    }

    function hideErrorBanner() {
        $("#chatErrorBanner").text("").addClass("d-none");
    }

    function connect(e) {
        e.preventDefault();

        if (!userName) {
            alert("로그인 사용자 정보를 확인할 수 없습니다.");
            return;
        }
        if (typeof window.SockJS === "undefined" || typeof window.Stomp === "undefined") {
            alert("채팅 라이브러리(SockJS/STOMP)를 불러오지 못했습니다. 네트워크 상태를 확인하세요.");
            return;
        }

        hideErrorBanner();
        $("#messageArea").empty();
        $("#messengerEntrySection").addClass("d-none");
        $("#messengerChatSection").removeClass("d-none");
        setConnectionStatus("연결 중...", "badge-warning");

        const socket = new window.SockJS(GamzaApp.apiUrl("/ws"));
        stompClient = window.Stomp.over(socket);
        stompClient.debug = null;

        stompClient.connect({}, onConnected, onError);
    }

    function onConnected() {
        setConnectionStatus("연결됨", "badge-success");
        hideErrorBanner();

        // 부서 채팅 토픽 구독
        stompClient.subscribe("/topic/public/" + department, function (payload) {
            onMessageReceived(payload, false);
        });

        // 입장/퇴장 알림 토픽 구독
        stompClient.subscribe("/topic/public", function (payload) {
            onMessageReceived(payload, true);
        });

        stompClient.send("/app/chat.addUser", {}, JSON.stringify({
            sender: userName,
            type: "JOIN"
        }));

        $("#chatMessageInput").trigger("focus");
    }

    function onError() {
        setConnectionStatus("연결 실패", "badge-danger");
        showErrorBanner("웹소켓 서버에 연결할 수 없습니다. 로그인 상태와 서버 연결을 확인한 뒤 다시 시도하세요.");
    }

    function sendMessage(e) {
        e.preventDefault();
        const $input = $("#chatMessageInput");
        const content = ($input.val() || "").trim();

        if (!content) {
            return;
        }
        if (!stompClient || !stompClient.connected) {
            showErrorBanner("채팅 서버에 연결되어 있지 않습니다.");
            return;
        }

        stompClient.send("/app/chat.sendMessage/" + department, {}, JSON.stringify({
            sender: userName,
            content: content,
            type: "CHAT"
        }));
        $input.val("").trigger("focus");
    }

    function onMessageReceived(payload, eventsOnly) {
        let message;
        try {
            message = JSON.parse(payload.body);
        } catch (err) {
            return;
        }
        if (!message) {
            return;
        }

        const type = message.type || "CHAT";
        if (eventsOnly && type !== "JOIN" && type !== "LEAVE") {
            return;
        }

        const sender = message.sender || "알 수 없음";
        const $area = $("#messageArea");

        if (type === "JOIN" || type === "LEAVE") {
            const eventText = type === "JOIN"
                ? (sender + "님이 채팅방에 입장했습니다.")
                : (sender + "님이 채팅방에서 나갔습니다.");
            const $li = $("<li>").addClass("messenger-event-msg").append(
                $("<span>").addClass("messenger-event-badge").text(eventText)
            );
            $area.append($li);
        } else {
            const isMine = sender === userName;
            const $li = $("<li>").addClass("messenger-chat-msg" + (isMine ? " is-mine" : ""));

            const avatarChar = isMine ? "나" : sender.charAt(0);
            const $avatar = $("<div>")
                .addClass("messenger-avatar")
                .css("background-color", getAvatarColor(sender))
                .text(avatarChar);

            const $body = $("<div>").addClass("messenger-msg-body");
            if (!isMine) {
                $body.append($("<span>").addClass("messenger-sender").text(sender));
            }
            $body.append($("<p>").addClass("messenger-bubble").text(message.content || ""));

            $li.append($avatar).append($body);
            $area.append($li);
        }

        const areaEl = $area.get(0);
        if (areaEl) {
            areaEl.scrollTop = areaEl.scrollHeight;
        }
    }

    function disconnect(resetUi) {
        if (stompClient) {
            try {
                if (stompClient.connected) {
                    stompClient.disconnect();
                }
            } catch (err) {
                // ignore disconnect errors during page unload
            }
            stompClient = null;
        }
        if (resetUi) {
            $("#messengerChatSection").addClass("d-none");
            $("#messengerEntrySection").removeClass("d-none");
            setConnectionStatus("연결 종료", "badge-secondary");
        }
    }

    document.addEventListener("DOMContentLoaded", function () {
        const root = document.getElementById("messengerRoot");
        const rawDept = root && root.dataset.department ? root.dataset.department.trim() : "";
        department = rawDept ? rawDept.replace(/\//g, "") : "공통";

        const rawName = root && root.dataset.userName ? root.dataset.userName.trim() : "";
        userName = rawName || GamzaApp.userName || GamzaApp.userId || "";

        $("#entryDepartmentBadge").text(department + " 채팅방");
        $("#entryUserNameLabel").text(userName || "사용자");
        $("#chatRoomTitle").text(department + " 채팅방");

        $("#joinChatForm").on("submit", connect);
        $("#chatMessageForm").on("submit", sendMessage);
        $("#leaveChatBtn").on("click", function () {
            disconnect(true);
        });

        window.addEventListener("beforeunload", function () {
            disconnect(false);
        });
    });
})(window, window.jQuery);
