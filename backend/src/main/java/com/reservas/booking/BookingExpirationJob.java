package com.reservas.booking;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class BookingExpirationJob {

    private static final Logger log = LoggerFactory.getLogger(BookingExpirationJob.class);
    private final BookingService bookingService;

    public BookingExpirationJob(BookingService bookingService) {
        this.bookingService = bookingService;
    }

    @Scheduled(fixedDelay = 30000)
    public void releaseExpiredHolds() {
        int count = bookingService.expirePendingBookings();
        if (count > 0) {
            log.info("Liberadas {} reservas con retención expirada.", count);
        }
    }
}
