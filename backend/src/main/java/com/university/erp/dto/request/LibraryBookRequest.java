package com.university.erp.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class LibraryBookRequest {

    @NotBlank
    private String isbn;

    @NotBlank
    private String title;

    @NotBlank
    private String author;

    private String category;

    private String publisher;

    private Integer publishYear;

    private Integer totalCopies;
}
