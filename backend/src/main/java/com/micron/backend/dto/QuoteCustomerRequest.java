package com.micron.backend.dto;

/**
 * Quick "add customer" from the quotation screen - the short form, so a
 * procurement or sales officer never has to leave the quote to register a
 * client. customerName and contactNo are mandatory.
 */
public record QuoteCustomerRequest(
        String customerName,
        String company,
        String contactNo,
        String email,
        String address,
        String city
) {}
