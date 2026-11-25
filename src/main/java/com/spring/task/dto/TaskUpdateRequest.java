package com.spring.task.dto;

import jakarta.validation.constraints.Size;

/**
 * 개인 업무일지(스티커 메모) 부분 수정 DTO.
 * 내용만 수정하거나, 드래그 이동(posX/posY)·크기 조절(width/height)·색상·zIndex만 변경할 수 있습니다.
 */
public record TaskUpdateRequest(
        @Size(max = 500, message = "업무 내용은 500자 이내로 입력해 주세요.")
        String task,

        String color,
        Integer posX,
        Integer posY,
        Integer width,
        Integer height,
        Integer zIndex
) {
}
