package com.spring.domain.entity;

import com.spring.vo.NoticeVO;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

@Entity
@Table(name = "notice")
@Getter
@Builder
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
public class Notice {

    private static final DateTimeFormatter FORMATTER = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer bid;

    @Column(nullable = false, length = 50)
    private String name;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String content;

    @Column(nullable = false)
    private LocalDateTime rdate;

    @Column(nullable = false)
    private int hit;

    @Column(nullable = false, length = 10)
    private String important;

    @PrePersist
    protected void onCreate() {
        if (this.rdate == null) {
            this.rdate = LocalDateTime.now();
        }
        if (this.important == null || this.important.isBlank()) {
            this.important = "false";
        }
    }

    public void incrementHit() {
        this.hit++;
    }

    public void update(String title, String content) {
        this.title = title;
        this.content = content;
    }

    public NoticeVO toVO() {
        return NoticeVO.builder()
                .bid(this.bid != null ? this.bid : 0)
                .name(this.name)
                .title(this.title)
                .content(this.content)
                .rdate(this.rdate != null ? this.rdate.format(FORMATTER) : "")
                .hit(this.hit)
                .important(this.important)
                .build();
    }
}
