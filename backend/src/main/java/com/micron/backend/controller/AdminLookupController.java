package com.micron.backend.controller;

import com.micron.backend.dto.CustomerAnalyticsResponse;
import com.micron.backend.dto.SerialSuggestion;
import com.micron.backend.service.AdminLookupService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Lookups and analytics for the admin screens.
 *
 * Shares the /api/admin base with AdminController and AdminStockController —
 * the sub-paths do not collide, so the existing access rules already cover it.
 */
@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminLookupController {

    private final AdminLookupService service;

    /**
     * Serial suggestions for the job form. Units the store has issued out come
     * first; picking one auto-fills the product details.
     */
    @GetMapping("/lookup/serials")
    public List<SerialSuggestion> serials(@RequestParam(required = false) String q,
                                          @RequestParam(defaultValue = "15") int limit) {
        return service.serials(q, limit);
    }

    /** Item suggestions, for products that carry no serial. */
    @GetMapping("/lookup/items")
    public List<SerialSuggestion> items(@RequestParam(required = false) String q,
                                        @RequestParam(defaultValue = "15") int limit) {
        return service.items(q, limit);
    }

    /** Customer Analytics. month = yyyy-MM, or omit for the current month. */
    @GetMapping("/insights/customers")
    public CustomerAnalyticsResponse customerAnalytics(@RequestParam(required = false) String month) {
        return service.customerAnalytics(month);
    }
}
