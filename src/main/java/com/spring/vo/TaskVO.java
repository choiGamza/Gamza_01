package com.spring.vo;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TaskVO {

    private int bid;
    private String id;
    private String task;
    private String rdate;
    private String color;
    private Integer posX;
    private Integer posY;
    private Integer width;
    private Integer height;

    @JsonProperty("zIndex")
    private Integer zIndex;
}
