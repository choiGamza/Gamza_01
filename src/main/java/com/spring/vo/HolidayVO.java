package com.spring.vo;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class HolidayVO {

    private String id;
    private String name;
    private String department;
    private String holidaytype;
    private String startday;
    private String endday;
    private String content;
    private String position;
    private String result;
}
