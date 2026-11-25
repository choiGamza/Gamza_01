package com.spring.domain.entity;

import com.spring.vo.TaskVO;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Set;

@Entity
@Table(name = "task")
@Getter
@Builder
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
public class PersonalTask {

    private static final DateTimeFormatter FORMATTER = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");
    private static final Set<String> ALLOWED_COLORS = Set.of("yellow", "green", "blue", "pink", "purple", "white");

    public static final String DEFAULT_COLOR = "yellow";
    public static final int DEFAULT_POS_X = 28;
    public static final int DEFAULT_POS_Y = 28;
    public static final int DEFAULT_WIDTH = 276;
    public static final int DEFAULT_HEIGHT = 230;
    public static final int DEFAULT_Z_INDEX = 1;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer bid;

    @Column(name = "id", nullable = false, length = 50)
    private String userId;

    @Column(nullable = false, length = 500)
    private String task;

    @Column(nullable = false)
    private LocalDateTime rdate;

    @Column(length = 20)
    private String color;

    @Column(name = "pos_x")
    private Integer posX;

    @Column(name = "pos_y")
    private Integer posY;

    private Integer width;

    private Integer height;

    @Column(name = "z_index")
    private Integer zIndex;

    @PrePersist
    protected void onCreate() {
        if (this.rdate == null) {
            this.rdate = LocalDateTime.now();
        }
        this.color = normalizeColor(this.color);
        if (this.posX == null) this.posX = DEFAULT_POS_X;
        if (this.posY == null) this.posY = DEFAULT_POS_Y;
        if (this.width == null) this.width = DEFAULT_WIDTH;
        if (this.height == null) this.height = DEFAULT_HEIGHT;
        if (this.zIndex == null) this.zIndex = DEFAULT_Z_INDEX;
    }

    public void updateTask(String task) {
        this.task = task;
    }

    public void updateSticky(String task, String color, Integer posX, Integer posY,
                             Integer width, Integer height, Integer zIndex) {
        if (task != null) {
            this.task = task;
        }
        if (color != null && !color.isBlank()) {
            this.color = normalizeColor(color);
        }
        if (posX != null) {
            this.posX = clamp(posX, 0, 2400);
        }
        if (posY != null) {
            this.posY = clamp(posY, 0, 2400);
        }
        if (width != null) {
            this.width = clamp(width, 200, 560);
        }
        if (height != null) {
            this.height = clamp(height, 160, 520);
        }
        if (zIndex != null) {
            this.zIndex = Math.max(1, zIndex);
        }
    }

    public static String normalizeColor(String raw) {
        if (raw == null) return DEFAULT_COLOR;
        String lower = raw.trim().toLowerCase();
        return ALLOWED_COLORS.contains(lower) ? lower : DEFAULT_COLOR;
    }

    private static int clamp(int value, int min, int max) {
        return Math.max(min, Math.min(max, value));
    }

    public TaskVO toVO() {
        return TaskVO.builder()
                .bid(this.bid != null ? this.bid : 0)
                .id(this.userId)
                .task(this.task)
                .rdate(this.rdate != null ? this.rdate.format(FORMATTER) : "")
                .color(normalizeColor(this.color))
                .posX(this.posX != null ? this.posX : DEFAULT_POS_X)
                .posY(this.posY != null ? this.posY : DEFAULT_POS_Y)
                .width(this.width != null ? this.width : DEFAULT_WIDTH)
                .height(this.height != null ? this.height : DEFAULT_HEIGHT)
                .zIndex(this.zIndex != null ? this.zIndex : DEFAULT_Z_INDEX)
                .build();
    }
}
