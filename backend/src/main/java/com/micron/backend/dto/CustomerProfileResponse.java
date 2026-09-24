package com.micron.backend.dto;

import com.micron.backend.entity.Client;
import com.micron.backend.entity.CustomerCommunication;
import com.micron.backend.entity.CustomerInvoice;
import com.micron.backend.entity.CustomerOrder;
import com.micron.backend.entity.ProductReturn;

import java.util.List;

/** Everything the customer profile page shows in one round trip. */
public record CustomerProfileResponse(
        Client customer,
        List<CustomerOrder> orders,
        List<CustomerInvoice> invoices,
        List<ProductReturn> returns,
        List<CustomerCommunication> communications,
        List<CustomerDashboardResponse.ActivityRec> timeline
) {}
