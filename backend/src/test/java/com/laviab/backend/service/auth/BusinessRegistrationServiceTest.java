package com.laviab.backend.service.auth;

import org.junit.jupiter.api.Test;

import java.nio.charset.StandardCharsets;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class BusinessRegistrationServiceTest {

    @Test
    void acceptsPdfHeaderWithinInitial1024Bytes() {
        byte[] prefix = new byte[100];
        byte[] pdf = "%PDF-1.7".getBytes(StandardCharsets.US_ASCII);
        byte[] content = new byte[prefix.length + pdf.length];
        System.arraycopy(pdf, 0, content, prefix.length, pdf.length);

        assertTrue(BusinessRegistrationService.hasPdfHeader(content));
    }

    @Test
    void rejectsPdfHeaderAfterInitial1024Bytes() {
        byte[] prefix = new byte[1025];
        byte[] pdf = "%PDF-1.7".getBytes(StandardCharsets.US_ASCII);
        byte[] content = new byte[prefix.length + pdf.length];
        System.arraycopy(pdf, 0, content, prefix.length, pdf.length);

        assertFalse(BusinessRegistrationService.hasPdfHeader(content));
    }

    @Test
    void rejectsDataWithoutPdfHeader() {
        assertFalse(BusinessRegistrationService.hasPdfHeader(
                "not a pdf".getBytes(StandardCharsets.US_ASCII)
        ));
    }
}
