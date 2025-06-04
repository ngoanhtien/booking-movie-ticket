package com.booking.movieticket.service;

import com.booking.movieticket.dto.response.BookingResponse;

public interface MailSendService {
    void sendMail(String mailTo, String newPass);

    void sendSeatMail(String mailTo, BookingResponse bookingResponse);
}
