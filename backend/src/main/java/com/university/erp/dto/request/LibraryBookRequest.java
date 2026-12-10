package com.university.erp.dto.request;

import jakarta.validation.constraints.*;
import lombok.Data;

@Data
public class LibraryBookRequest {

    @NotBlank(message = "ISBN is required")
    @Size(max = 20, message = "ISBN is too long")
    private String isbn;

    @NotBlank(message = "Title is required")
    @Size(max = 300, message = "Title is too long")
    private String title;

    @NotBlank(message = "Author is required")
    @Size(max = 200, message = "Author is too long")
    private String author;

    @Size(max = 100, message = "Category is too long")
    private String category;

    @Size(max = 200, message = "Publisher is too long")
    private String publisher;

    @Min(value = 1000, message = "Publish year is not valid")
    @Max(value = 2100, message = "Publish year is not valid")
    private Integer publishYear;

    @Min(value = 1, message = "Total copies must be at least 1")
    @Max(value = 10000, message = "Total copies is too large")
    private Integer totalCopies;
}
