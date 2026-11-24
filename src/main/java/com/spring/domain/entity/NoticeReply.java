package com.spring.domain.entity;

import com.spring.vo.NoticeReplyVO;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "noticereply", indexes = {
        @Index(name = "idx_noticereply_bid", columnList = "bid")
})
@Getter
@Builder
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
public class NoticeReply {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long seq;

    @Column(nullable = false)
    private Integer bid;

    @Column(nullable = false, length = 50)
    private String replyid;

    @Column(nullable = false, length = 500)
    private String replycontent;

    public NoticeReplyVO toVO() {
        return NoticeReplyVO.builder()
                .bid(this.bid != null ? this.bid : 0)
                .replyid(this.replyid)
                .replycontent(this.replycontent)
                .build();
    }
}
