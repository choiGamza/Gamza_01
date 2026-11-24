package com.spring.domain.repository;

import com.spring.domain.entity.NoticeReply;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface NoticeReplyRepository extends JpaRepository<NoticeReply, Long> {

    List<NoticeReply> findByBidOrderBySeqAsc(Integer bid);

    void deleteByBid(Integer bid);

    long deleteByBidAndReplyidAndReplycontent(Integer bid, String replyid, String replycontent);
}
