package com.university.erp.service.impl;

import com.university.erp.dto.request.LibraryBookRequest;
import com.university.erp.dto.response.BookIssueResponse;
import com.university.erp.dto.response.LibraryBookResponse;
import com.university.erp.entity.BookIssue;
import com.university.erp.entity.LibraryBook;
import com.university.erp.entity.Student;
import com.university.erp.exception.DuplicateResourceException;
import com.university.erp.exception.ResourceNotFoundException;
import com.university.erp.repository.BookIssueRepository;
import com.university.erp.repository.LibraryBookRepository;
import com.university.erp.repository.StudentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
@RequiredArgsConstructor
public class LibraryService {

    private final LibraryBookRepository bookRepository;
    private final BookIssueRepository issueRepository;
    private final StudentRepository studentRepository;

    private static final int LOAN_PERIOD_DAYS = 14;
    private static final double FINE_PER_DAY = 5.0;
    private static final int MAX_ACTIVE_ISSUES = 5;

    @Transactional
    public LibraryBookResponse addBook(LibraryBookRequest request) {
        String isbn = request.getIsbn().trim();
        if (bookRepository.existsByIsbn(isbn)) {
            throw new DuplicateResourceException("Book with ISBN already exists: " + isbn);
        }
        LibraryBook book = LibraryBook.builder()
                .isbn(isbn)
                .title(request.getTitle().trim())
                .author(request.getAuthor().trim())
                .category(request.getCategory())
                .publisher(request.getPublisher())
                .publishYear(request.getPublishYear())
                .totalCopies(request.getTotalCopies() != null ? request.getTotalCopies() : 1)
                .availableCopies(request.getTotalCopies() != null ? request.getTotalCopies() : 1)
                .availability(true)
                .build();
        bookRepository.save(book);
        return toBookResponse(book);
    }

    @Transactional(readOnly = true)
    public Page<LibraryBookResponse> getAllBooks(String search, Pageable pageable) {
        if (search != null && !search.isBlank()) {
            return bookRepository.findBySearch(search.trim(), pageable).map(this::toBookResponse);
        }
        return bookRepository.findAll(pageable).map(this::toBookResponse);
    }

    @Transactional(readOnly = true)
    public LibraryBookResponse getBookById(Long id) {
        return bookRepository.findById(id)
                .map(this::toBookResponse)
                .orElseThrow(() -> new ResourceNotFoundException("Book", id));
    }

    @Transactional
    public LibraryBookResponse updateBook(Long id, LibraryBookRequest request) {
        LibraryBook book = bookRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Book", id));

        // ISBN and total copies were silently ignored on update before
        String isbn = request.getIsbn().trim();
        if (!isbn.equals(book.getIsbn()) && bookRepository.existsByIsbn(isbn)) {
            throw new DuplicateResourceException("Book with ISBN already exists: " + isbn);
        }
        book.setIsbn(isbn);

        if (request.getTotalCopies() != null) {
            int issued = (int) issueRepository.countActiveByBook(id);
            if (request.getTotalCopies() < issued) {
                throw new IllegalArgumentException("Total copies cannot be less than the "
                        + issued + " copies currently issued");
            }
            book.setTotalCopies(request.getTotalCopies());
            book.setAvailableCopies(request.getTotalCopies() - issued);
            book.setAvailability(book.getAvailableCopies() > 0);
        }
        book.setTitle(request.getTitle().trim());
        book.setAuthor(request.getAuthor().trim());
        book.setCategory(request.getCategory());
        book.setPublisher(request.getPublisher());
        book.setPublishYear(request.getPublishYear());
        bookRepository.save(book);
        return toBookResponse(book);
    }

    @Transactional
    public void deleteBook(Long id) {
        if (!bookRepository.existsById(id)) throw new ResourceNotFoundException("Book", id);
        // ON DELETE CASCADE would silently wipe out the loan records of books still out
        long issued = issueRepository.countActiveByBook(id);
        if (issued > 0) {
            throw new IllegalArgumentException("Cannot delete this book: " + issued
                    + " copies are currently issued. Have them returned first.");
        }
        bookRepository.deleteById(id);
    }

    @Transactional
    public BookIssueResponse issueBook(Long studentId, Long bookId) {
        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new ResourceNotFoundException("Student", studentId));
        LibraryBook book = bookRepository.findByIdForUpdate(bookId)
                .orElseThrow(() -> new ResourceNotFoundException("Book", bookId));

        if (issueRepository.countActiveByStudent(studentId) >= MAX_ACTIVE_ISSUES) {
            throw new IllegalArgumentException("Student already has " + MAX_ACTIVE_ISSUES
                    + " books on loan. A book must be returned before another can be issued.");
        }
        if (!issueRepository.findOverdueByStudent(studentId, LocalDate.now()).isEmpty()) {
            throw new IllegalArgumentException("Student has overdue books. They must be returned before a new book is issued.");
        }
        if (book.getAvailableCopies() == null || book.getAvailableCopies() <= 0) {
            throw new IllegalArgumentException("No copies available for: " + book.getTitle());
        }
        boolean alreadyIssued = issueRepository
                .findByStudentIdAndBookIdAndReturned(studentId, bookId, false).isPresent();
        if (alreadyIssued) throw new IllegalArgumentException("Book already issued to this student");

        book.setAvailableCopies(book.getAvailableCopies() - 1);
        if (book.getAvailableCopies() == 0) book.setAvailability(false);
        bookRepository.save(book);

        BookIssue issue = BookIssue.builder()
                .student(student)
                .book(book)
                .issueDate(LocalDate.now())
                .dueDate(LocalDate.now().plusDays(LOAN_PERIOD_DAYS))
                .returned(false)
                .build();
        issueRepository.save(issue);
        return toIssueResponse(issue);
    }

    @Transactional
    public BookIssueResponse returnBook(Long issueId) {
        BookIssue issue = issueRepository.findById(issueId)
                .orElseThrow(() -> new ResourceNotFoundException("Book issue", issueId));

        if (issue.isReturned()) throw new IllegalArgumentException("Book already returned");

        LocalDate today = LocalDate.now();
        issue.setReturnDate(today);
        issue.setReturned(true);

        if (issue.getDueDate() != null && today.isAfter(issue.getDueDate())) {
            long overdueDays = java.time.temporal.ChronoUnit.DAYS.between(issue.getDueDate(), today);
            issue.setFineAmount(overdueDays * FINE_PER_DAY);
        }

        LibraryBook book = issue.getBook();
        int available = book.getAvailableCopies() != null ? book.getAvailableCopies() : 0;
        int total = book.getTotalCopies() != null ? book.getTotalCopies() : available + 1;
        book.setAvailableCopies(Math.min(available + 1, total));
        book.setAvailability(true);
        bookRepository.save(book);
        issueRepository.save(issue);

        return toIssueResponse(issue);
    }

    @Transactional(readOnly = true)
    public List<BookIssueResponse> getIssuesByStudent(Long studentId) {
        return issueRepository.findByStudentId(studentId)
                .stream().map(this::toIssueResponse).toList();
    }

    @Transactional(readOnly = true)
    public Page<BookIssueResponse> getAllActiveIssues(Pageable pageable) {
        return issueRepository.findByReturned(false, pageable).map(this::toIssueResponse);
    }

    private LibraryBookResponse toBookResponse(LibraryBook b) {
        return LibraryBookResponse.builder()
                .id(b.getId()).isbn(b.getIsbn()).title(b.getTitle()).author(b.getAuthor())
                .category(b.getCategory()).publisher(b.getPublisher()).publishYear(b.getPublishYear())
                .totalCopies(b.getTotalCopies()).availableCopies(b.getAvailableCopies())
                .availability(b.isAvailability()).createdAt(b.getCreatedAt()).build();
    }

    private BookIssueResponse toIssueResponse(BookIssue i) {
        Double fine = i.getFineAmount();
        if (!i.isReturned() && i.getDueDate() != null && LocalDate.now().isAfter(i.getDueDate())) {
            long overdueDays = java.time.temporal.ChronoUnit.DAYS.between(i.getDueDate(), LocalDate.now());
            fine = overdueDays * FINE_PER_DAY;
        }
        return BookIssueResponse.builder()
                .id(i.getId())
                .studentId(i.getStudent().getId())
                .studentName(i.getStudent().getUser().getFirstName() + " " + i.getStudent().getUser().getLastName())
                .rollNumber(i.getStudent().getRollNumber())
                .bookId(i.getBook().getId())
                .bookTitle(i.getBook().getTitle())
                .isbn(i.getBook().getIsbn())
                .issueDate(i.getIssueDate()).dueDate(i.getDueDate()).returnDate(i.getReturnDate())
                .fineAmount(fine).returned(i.isReturned()).createdAt(i.getCreatedAt()).build();
    }
}
