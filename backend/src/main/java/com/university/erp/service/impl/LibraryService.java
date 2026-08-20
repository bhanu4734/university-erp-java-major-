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

    @Transactional
    public LibraryBookResponse addBook(LibraryBookRequest request) {
        if (bookRepository.existsByIsbn(request.getIsbn())) {
            throw new DuplicateResourceException("Book with ISBN already exists: " + request.getIsbn());
        }
        LibraryBook book = LibraryBook.builder()
                .isbn(request.getIsbn())
                .title(request.getTitle())
                .author(request.getAuthor())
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
        if (search != null && !search.isEmpty()) {
            return bookRepository.findBySearch(search, pageable).map(this::toBookResponse);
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
        book.setTitle(request.getTitle());
        book.setAuthor(request.getAuthor());
        book.setCategory(request.getCategory());
        book.setPublisher(request.getPublisher());
        book.setPublishYear(request.getPublishYear());
        bookRepository.save(book);
        return toBookResponse(book);
    }

    @Transactional
    public void deleteBook(Long id) {
        if (!bookRepository.existsById(id)) throw new ResourceNotFoundException("Book", id);
        bookRepository.deleteById(id);
    }

    @Transactional
    public BookIssueResponse issueBook(Long studentId, Long bookId) {
        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new ResourceNotFoundException("Student", studentId));
        LibraryBook book = bookRepository.findById(bookId)
                .orElseThrow(() -> new ResourceNotFoundException("Book", bookId));

        if (book.getAvailableCopies() <= 0) {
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

        if (today.isAfter(issue.getDueDate())) {
            long overdueDays = java.time.temporal.ChronoUnit.DAYS.between(issue.getDueDate(), today);
            issue.setFineAmount(overdueDays * FINE_PER_DAY);
        }

        LibraryBook book = issue.getBook();
        book.setAvailableCopies(book.getAvailableCopies() + 1);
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
        if (!i.isReturned() && LocalDate.now().isAfter(i.getDueDate())) {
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
