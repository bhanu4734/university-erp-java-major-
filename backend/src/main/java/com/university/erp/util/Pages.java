package com.university.erp.util;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;

/** Builds page requests with sane bounds, so a client cannot ask for millions of rows at once. */
public final class Pages {

    public static final int MAX_PAGE_SIZE = 500;

    private Pages() {
    }

    public static PageRequest of(int page, int size) {
        return PageRequest.of(Math.max(page, 0), clamp(size));
    }

    public static PageRequest of(int page, int size, Sort sort) {
        return PageRequest.of(Math.max(page, 0), clamp(size), sort);
    }

    public static Sort sort(String sortBy, String sortDir) {
        Sort sort = Sort.by(sortBy);
        return "desc".equalsIgnoreCase(sortDir) ? sort.descending() : sort.ascending();
    }

    private static int clamp(int size) {
        return Math.min(Math.max(size, 1), MAX_PAGE_SIZE);
    }
}
