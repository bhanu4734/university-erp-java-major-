package com.university.erp.controller;

import com.university.erp.dto.request.LibraryBookRequest;
import com.university.erp.dto.response.ApiResponse;
import com.university.erp.dto.response.BookIssueResponse;
import com.university.erp.dto.response.LibraryBookResponse;
import com.university.erp.service.impl.LibraryService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import com.university.erp.security.CurrentUserService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/library")
@RequiredArgsConstructor
@Tag(name = "Library", description = "Library management endpoints")
public class LibraryController {

    private final LibraryService libraryService;

    private final CurrentUserService currentUserService;

    // ── Books ──────────────────────────────────────────────────────────────

    @PostMapping("/books")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<LibraryBookResponse>> addBook(
            @Valid @RequestBody LibraryBookRequest request) {
        return ResponseEntity.ok(ApiResponse.success(libraryService.addBook(request), "Book added"));
    }

    @GetMapping("/books")
    public ResponseEntity<ApiResponse<Page<LibraryBookResponse>>> getAllBooks(
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(ApiResponse.success(
                libraryService.getAllBooks(search, com.university.erp.util.Pages.of(page, size))));
    }

    @GetMapping("/books/{id}")
    public ResponseEntity<ApiResponse<LibraryBookResponse>> getBookById(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(libraryService.getBookById(id)));
    }

    @PutMapping("/books/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<LibraryBookResponse>> updateBook(
            @PathVariable Long id, @Valid @RequestBody LibraryBookRequest request) {
        return ResponseEntity.ok(ApiResponse.success(libraryService.updateBook(id, request), "Book updated"));
    }

    @DeleteMapping("/books/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Void>> deleteBook(@PathVariable Long id) {
        libraryService.deleteBook(id);
        return ResponseEntity.ok(ApiResponse.success(null, "Book deleted"));
    }

    // ── Issues ─────────────────────────────────────────────────────────────

    /** Books are issued at the library counter, so only staff (ADMIN) can record an issue. */
    @PostMapping("/issue")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<BookIssueResponse>> issueBook(
            @RequestParam Long studentId, @RequestParam Long bookId) {
        return ResponseEntity.ok(ApiResponse.success(
                libraryService.issueBook(studentId, bookId), "Book issued"));
    }

    @PatchMapping("/return/{issueId}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<BookIssueResponse>> returnBook(@PathVariable Long issueId) {
        return ResponseEntity.ok(ApiResponse.success(libraryService.returnBook(issueId), "Book returned"));
    }

    @GetMapping("/issues/student/{studentId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'STUDENT')")
    public ResponseEntity<ApiResponse<List<BookIssueResponse>>> getIssuesByStudent(
            @PathVariable Long studentId) {
        currentUserService.assertStudentAccess(studentId);
        return ResponseEntity.ok(ApiResponse.success(libraryService.getIssuesByStudent(studentId)));
    }

    @GetMapping("/issues/active")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Page<BookIssueResponse>>> getAllActiveIssues(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(ApiResponse.success(
                libraryService.getAllActiveIssues(com.university.erp.util.Pages.of(page, size))));
    }
}
