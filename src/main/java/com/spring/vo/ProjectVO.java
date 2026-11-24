package com.spring.vo;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProjectVO {

    private int number;
    private String title;
    private String id;
    private String date;
    private int progress;
    private int sucess;
    private int totalprogress;
    private int important;
}
