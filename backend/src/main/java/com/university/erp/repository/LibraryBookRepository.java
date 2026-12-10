package com.university.erp.repository;

import com.university.erp.entity.LibraryBook;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface LibraryBookRepository extends JpaRepository<LibraryBook, Long> {

    Optional<LibraryBook> findByIsbn(String isbn);

    boolean existsByIsbn(String isbn);

    /** Row lock so concurrent issues cannot both take the last available copy. */
    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT b FROM LibraryBook b WHERE b.id = :id")
    Optional<LibraryBook> findByIdForUpdate(@Param("id") Long id);

    Page<LibraryBook> findByCategory(String category, Pageable pageable);

    Page<LibraryBook> findByAvailability(boolean availability, Pageable pageable);

    @Query("SELECT b FROM LibraryBook b WHERE " +
           "LOWER(b.title) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "LOWER(b.author) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "LOWER(b.isbn) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "LOWER(b.category) LIKE LOWER(CONCAT('%', :search, '%'))")
    Page<LibraryBook> findBySearch(@Param("search") String search, Pageable pageable);

    long countByAvailability(boolean availability);
}
