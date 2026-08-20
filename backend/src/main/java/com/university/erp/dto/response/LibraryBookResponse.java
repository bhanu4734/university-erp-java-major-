package com.university.erp.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LibraryBookResponse {
    private Long id;
    private String isbn;
    private String title;
    private String author;
    private String category;
    private String publisher;
    private Integer publishYear;
    private Integer totalCopies;
    private Integer availableCopies;
    private boolean availability;
    private LocalDateTime createdAt;
}
