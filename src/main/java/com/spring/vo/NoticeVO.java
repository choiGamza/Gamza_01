package com.spring.vo;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class NoticeVO {

    private int bid;
    private String name;
    private String title;
    private String content;
    private String rdate;
    private int hit;
    private String important;
}
